const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function mount(backend) {
  const slots = [], effects = [], cleanups = [], timers = new Set(), listeners = new Set();
  let cursor = 0;
  const react = {
    createContext: () => ({ Provider: 'provider' }),
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = initial;
      return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value; }];
    },
    useEffect(effect, deps) {
      const i = cursor++;
      if (!slots[i] || deps.some((value, j) => value !== slots[i][j])) {
        effects.push(() => { cleanups[i]?.(); cleanups[i] = effect(); });
      }
      slots[i] = deps;
    },
  };
  const imports = {
    react,
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
    'react-native': { AppState: {
      currentState: 'active',
      addEventListener(event, listener) {
        listeners.add(listener);
        return { remove: () => listeners.delete(listener) };
      },
    } },
    '../../data/sampleData': { sampleAnswers: [], sampleGuides: [] },
    './adviceApi': backend,
  };
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync('src/features/advice/AnswersProvider.tsx', 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(source, {
    exports: module.exports,
    require(name) { assert.ok(name in imports, `Unexpected import: ${name}`); return imports[name]; },
    setInterval(fn, delay) { assert.equal(delay, 3000); timers.add(fn); return fn; },
    clearInterval(fn) { timers.delete(fn); },
  });
  return {
    render() {
      cursor = 0;
      const value = module.exports.AnswersProvider({ accountId: 'author', children: null }).props.value;
      effects.splice(0).forEach(fn => fn());
      return value;
    },
    async settle() { await new Promise(setImmediate); return this.render(); },
    tick() { timers.forEach(fn => fn()); },
    changeState(state) { listeners.forEach(fn => fn(state)); },
    unmount() { cleanups.forEach(fn => fn?.()); },
    timers, listeners,
  };
}

const answer = id => ({ id, question_id: 'question', author_id: 'author', body: `Answer ${id}`, author: { full_name: 'Demo guide' } });

test('another phone’s answers and deletions appear automatically without clearing existing answers', async () => {
  let rows = [answer('first')], fail = false;
  const app = mount({ async fetchAnswerFeed() { if (fail) throw new Error('Offline'); return rows; } });
  app.render();
  let feed = await app.settle();
  assert.equal(feed.answersFor('question').length, 1);
  rows = [...rows, answer('second')];
  app.tick();
  assert.equal(app.render().ready, true);
  feed = await app.settle();
  assert.equal(feed.answersFor('question').length, 2);
  assert.equal(feed.findAnswer('second').body, 'Answer second');
  assert.equal(feed.findGuide('author').name, 'Demo guide');
  fail = true; app.tick(); feed = await app.settle();
  assert.equal(feed.ready, true); assert.equal(feed.loadError, '');
  assert.equal(feed.answersFor('question').length, 2);
  fail = false; rows = [answer('second')]; app.tick(); feed = await app.settle();
  assert.equal(feed.answersFor('question').length, 1);
  assert.equal(feed.findAnswer('first'), undefined);
  app.unmount();
});

test('refresh pauses in the background, resumes on return and never overlaps pending reads', async () => {
  let reads = 0, resolve;
  const app = mount({ fetchAnswerFeed() { reads++; return new Promise(done => { resolve = done; }); } });
  app.render(); app.tick(); app.tick();
  assert.equal(reads, 1);
  resolve([]); await app.settle();
  app.changeState('background'); app.tick();
  assert.equal(reads, 1);
  app.changeState('active');
  assert.equal(reads, 2);
  app.unmount();
  assert.equal(app.timers.size, 0); assert.equal(app.listeners.size, 0);
  resolve([answer('late')]);
  assert.equal((await app.settle()).findAnswer('late'), undefined);
});

test('automatic refresh recovers from a failed first load', async () => {
  let fail = true;
  const app = mount({ async fetchAnswerFeed() { if (fail) throw new Error('Offline'); return [answer('recovered')]; } });
  app.render(); let feed = await app.settle();
  assert.equal(feed.ready, false); assert.ok(feed.loadError);
  fail = false; app.tick(); feed = await app.settle();
  assert.equal(feed.ready, true); assert.equal(feed.loadError, '');
  assert.ok(feed.findAnswer('recovered'));
  app.unmount();
});


test('only the author can edit or delete an answer, and failed writes keep it visible', async () => {
  let rows = [answer('mine'), { ...answer('theirs'), author_id: 'someone-else' }];
  let failDelete = true;
  const app = mount({
    async fetchAnswerFeed() { return rows; },
    async updateAnswer(id, body) {
      assert.equal(id, 'mine');
      rows = rows.map(row => row.id === id ? { ...row, body } : row);
    },
    async deleteAnswer(id) {
      assert.equal(id, 'mine');
      if (failDelete) throw new Error('Offline');
      rows = rows.filter(row => row.id !== id);
    },
  });
  app.render();
  let feed = await app.settle();
  await assert.rejects(() => feed.editAnswer('theirs', 'Overwrite'), /only manage your own answers/);
  await assert.rejects(() => feed.removeAnswer('theirs'), /only manage your own answers/);
  await assert.rejects(() => feed.editAnswer('mine', '   '), /1–5000 characters/);
  await feed.editAnswer('mine', '  Updated advice  ');
  feed = await app.settle();
  assert.equal(feed.findAnswer('mine').body, 'Updated advice');
  await assert.rejects(() => feed.removeAnswer('mine'), /Offline/);
  assert.equal(app.render().findAnswer('mine').body, 'Updated advice');
  failDelete = false;
  await feed.removeAnswer('mine');
  feed = await app.settle();
  assert.equal(feed.findAnswer('mine'), undefined);
  assert.ok(feed.findAnswer('theirs'));
  app.unmount();
});
