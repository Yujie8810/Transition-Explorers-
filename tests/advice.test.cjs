const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

// Mock the database boundary, while exercising the real question provider.
function mount(api) {
  const slots = [], effects = [], cleanups = [], timers = new Set(), listeners = new Set();
  let cursor = 0;
  const react = {
    createContext: () => ({ Provider: 'provider' }),
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
    useEffect(effect, deps) {
      const index = cursor++;
      if (!slots[index] || deps.some((value, i) => value !== slots[index][i])) effects.push(() => {
        cleanups[index]?.(); cleanups[index] = effect();
      });
      slots[index] = deps;
    },
  };
  const jsx = (type, props) => ({ type, props });
  const imports = { react, 'react/jsx-runtime': { jsx }, './adviceApi': api,
    'react-native': { AppState: {
      currentState: 'active',
      addEventListener(event, listener) { listeners.add(listener); return { remove: () => listeners.delete(listener) }; },
    } },
    '../../data/sampleData': { sampleAdvice: [{ id: 'seed', title: 'Seeded question', body: '', topic: 'Work life', authorId: 'community' }] } };
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync('src/features/advice/AdviceProvider.tsx', 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(source, { exports: module.exports,
    setInterval(fn, delay) { assert.equal(delay, 3000); timers.add(fn); return fn; },
    clearInterval(fn) { timers.delete(fn); },
    require(name) {
    if (name in imports) return imports[name];
    throw new Error(`Unexpected import: ${name}`);
  }});
  const render = () => {
    cursor = 0;
    const result = module.exports.AdviceProvider({ accountId: api.owner, children: null }).props.value;
    effects.splice(0).forEach(effect => effect());
    return result;
  };
  return { render, async ready() { render(); await new Promise(setImmediate); return render(); },
    tick() { timers.forEach(fn => fn()); },
    changeState(state) { listeners.forEach(fn => fn(state)); },
    timers, listeners,
    unmount() { cleanups.forEach(cleanup => cleanup?.()); } };
}
const rowId = '11111111-1111-4111-8111-111111111111';
const followId = '22222222-2222-4222-8222-222222222222';
const draft = { title: 'How do I prepare for work?', body: 'Details', topic: 'First job', visibility: 'Public' };
function backend(owner = 'account-a') {
  return { owner, rows: [], failRead: false, failWrite: false,
    async fetchQuestions() {
      if (this.failRead) throw new Error('Offline');
      return this.rows.map(row => ({ ...row, is_mine: row.owner === owner,
        author_id: row.visibility === 'Anonymous' ? null : row.owner,
        author_name: row.visibility === 'Anonymous' ? null : 'Public Author' }));
    },
    async createQuestion(input) {
      if (this.failWrite) throw new Error('Write failed');
      this.rows.push({ id: rowId, ...input, owner, follow_up_of: input.followUpOf ?? null,
        created_at: '2026-11-10T12:00:00.000Z' });
      return rowId;
    },
    async editQuestion(id, input) {
      if (this.failWrite) throw new Error('Write failed');
      this.rows = this.rows.map(row => row.id === id ? { ...row, ...input } : row);
    },
    async removeQuestion(id) {
      if (this.failWrite) throw new Error('Write failed');
      this.rows = this.rows.filter(row => row.id !== id).map(row =>
        row.follow_up_of === id ? { ...row, follow_up_of: null } : row);
    },
  };
}
// Bind methods as real imported functions, rather than relying on a receiver.
function adapter(server) {
  return { owner: server.owner, ...Object.fromEntries(['fetchQuestions', 'createQuestion', 'editQuestion', 'removeQuestion']
    .map(name => [name, server[name].bind(server)])) };
}

test('shared questions load for both accounts while posted questions include only the owner', async () => {
  const a = backend(); a.rows = [
    { id: rowId, ...draft, owner: 'account-a', created_at: '2026-11-10T12:00:00Z' },
    { id: followId, ...draft, visibility: 'Anonymous', owner: 'account-b', created_at: '2026-11-10T12:01:00Z' },
  ];
  const appA = mount(adapter(a)); const feedA = await appA.ready();
  assert.equal(feedA.posts.length, 3);
  assert.equal(feedA.postedQuestions.length, 1);
  assert.equal(feedA.findPost(rowId).authorName, 'Public Author');
  assert.equal(feedA.findPost(followId).authorId, 'anonymous');
  assert.equal(feedA.findPost(followId).authorName, null);
  const b = backend('account-b'); b.rows = a.rows;
  const appB = mount(adapter(b)); const feedB = await appB.ready();
  assert.equal(feedB.postedQuestions.length, 1);
  assert.equal(feedB.postedQuestions[0].id, followId);
  appA.unmount(); appB.unmount();
});

test('create/edit/delete use the backend and preserve independent follow-ups', async () => {
  const server = backend(), app = mount(adapter(server)); await app.ready();
  const created = await app.render().postQuestion(draft);
  assert.equal(created.id, rowId);
  assert.equal((await app.ready()).findPost(rowId).postedAt, '2026-11-10T12:00:00.000Z');
  await app.render().updateQuestion(rowId, { ...draft, title: 'How do I prepare for interviews?', visibility: 'Anonymous' });
  await app.ready();
  assert.equal(app.render().findPost(rowId).visibility, 'Anonymous');
  server.rows.push({ id: followId, ...draft, owner: server.owner, follow_up_of: rowId, created_at: '2026-11-10T12:01:00Z' });
  app.render().reload(); await app.ready();
  await app.render().deleteQuestion(rowId); await app.ready();
  assert.equal(app.render().findPost(rowId), undefined);
  assert.equal(app.render().findPost(followId).followUpOf, undefined);
  app.unmount();
});

test('failed reads support retry and failed writes never show a published question', async () => {
  const server = backend(); server.failRead = true;
  const app = mount(adapter(server));
  assert.equal((await app.ready()).ready, false);
  await assert.rejects(app.render().postQuestion(draft), /Wait/);
  server.failRead = false; app.render().reload(); await app.ready();
  server.failWrite = true;
  await assert.rejects(app.render().postQuestion(draft), /Write failed/);
  assert.equal(app.render().postedQuestions.length, 0);
  server.failWrite = false;
  await app.render().postQuestion(draft); await app.ready();
  server.failWrite = true;
  await assert.rejects(app.render().updateQuestion(rowId, draft), /Write failed/);
  await assert.rejects(app.render().deleteQuestion(rowId), /Write failed/);
  assert.equal(app.render().postedQuestions.length, 1);
  app.unmount();
});

test('custom topics are validated and survive saving, editing, and feed reloads', async () => {
  const server = backend(), app = mount(adapter(server));
  await app.ready();
  for (const topic of [' \t ', 'x'.repeat(61)]) {
    await assert.rejects(app.render().postQuestion({ ...draft, topic }), /within 60 characters/);
  }
  assert.equal(server.rows.length, 0);
  await app.render().postQuestion({ ...draft, topic: ' Salary negotiation ' });
  assert.equal(server.rows[0].topic, 'Salary negotiation');
  assert.equal((await app.ready()).findPost(rowId).topic, 'Salary negotiation');
  await app.render().updateQuestion(rowId, { ...draft, topic: 'Remote work' });
  assert.equal((await app.ready()).findPost(rowId).topic, 'Remote work');
  app.unmount();
});

test('other users and seeded questions cannot be edited through the provider', async () => {
  const server = backend(); server.rows = [{ id: rowId, ...draft, owner: 'account-b', created_at: '2026-11-10T12:00:00Z' }];
  const app = mount(adapter(server)); await app.ready();
  for (const id of [rowId, 'seed']) {
    await assert.rejects(app.render().updateQuestion(id, draft), /does not belong/);
    await assert.rejects(app.render().deleteQuestion(id), /does not belong/);
  }
  await assert.rejects(app.render().postQuestion({ ...draft, followUpOf: 'seed' }), /Follow-ups/);
  app.unmount();
});

test('a late feed response is ignored after the account provider unmounts', async () => {
  let release;
  const api = { owner: 'account-a', fetchQuestions: () => new Promise(resolve => { release = resolve; }) };
  const app = mount(api); app.render(); app.unmount();
  release([{ id: rowId, ...draft, author_id: 'account-a', is_mine: true }]);
  await new Promise(setImmediate);
  assert.equal(app.render().postedQuestions.length, 0);
});

test('another account’s new questions, edits and deletions appear on automatic refresh', async () => {
  const a = backend('account-a'), b = backend('account-b');
  const appA = mount(adapter(a)), appB = mount(adapter(b));
  await appA.ready(); await appB.ready();
  await appA.render().postQuestion(draft);
  b.rows = a.rows;
  appB.tick();
  assert.equal(appB.render().ready, true);
  let feed = await appB.ready();
  assert.equal(feed.findPost(rowId).title, draft.title);
  assert.equal(feed.postedQuestions.length, 0);
  await appA.ready();
  await appA.render().updateQuestion(rowId, { ...draft, title: 'How do I get ready for interviews?' });
  b.rows = a.rows; appB.tick(); feed = await appB.ready();
  assert.equal(feed.findPost(rowId).title, 'How do I get ready for interviews?');
  b.failRead = true; appB.tick(); feed = await appB.ready();
  assert.equal(feed.ready, true); assert.equal(feed.loadError, '');
  assert.ok(feed.findPost(rowId));
  await appA.ready(); await appA.render().deleteQuestion(rowId);
  b.failRead = false; b.rows = a.rows; appB.tick(); feed = await appB.ready();
  assert.equal(feed.findPost(rowId), undefined);
  appA.unmount(); appB.unmount();
});

test('question refresh pauses in the background and cleans up without overlapping requests', async () => {
  let reads = 0, release;
  const app = mount({ owner: 'account-a', fetchQuestions() {
    reads++; return new Promise(resolve => { release = resolve; });
  } });
  app.render(); app.tick(); app.tick();
  assert.equal(reads, 1);
  release([]); await app.ready();
  app.changeState('background'); app.tick();
  assert.equal(reads, 1);
  app.changeState('active');
  assert.equal(reads, 2);
  app.unmount();
  assert.equal(app.timers.size, 0); assert.equal(app.listeners.size, 0);
  release([{ id: rowId, ...draft, author_id: 'account-a', is_mine: true }]);
  await new Promise(setImmediate);
  assert.equal(app.render().findPost(rowId), undefined);
});

test('automatic question refresh recovers after the first load fails', async () => {
  const server = backend(); server.failRead = true;
  const app = mount(adapter(server));
  let feed = await app.ready();
  assert.equal(feed.ready, false); assert.ok(feed.loadError);
  server.failRead = false; app.tick(); feed = await app.ready();
  assert.equal(feed.ready, true); assert.equal(feed.loadError, '');
  app.unmount();
});
