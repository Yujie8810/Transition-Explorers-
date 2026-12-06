const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, imports, globals = {}) {
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(source, { ...globals, exports: module.exports, require(name) {
    if (name in imports) return imports[name];
    throw new Error(`Unexpected import: ${name}`);
  }});
  return module.exports;
}

function mount(storage, publishError) {
  const slots = [];
  let cursor = 0;
  let published;
  const react = {
    createContext: () => ({}),
    useEffect(effect) { effect(); },
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], value => { slots[index] = value; }];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = { current: initial };
      return slots[index];
    },
  };
  const jsx = (type, props) => ({ type, props });
  const imports = { react, 'react/jsx-runtime': { jsx, jsxs: jsx } };
  const { questionRules } = load('src/features/advice/AdviceProvider.tsx', {
    ...imports,
    'react-native': {},
    './adviceApi': {},
    '../../data/sampleData': {},
  });
  const screenImports = {
    ...imports,
    '../../components/Typography': { Text: 'Text', TextInput: 'TextInput' },
    'expo-router': { router: {}, useLocalSearchParams: () => ({}) },
    'react-native': { Platform: { OS: storage ? 'web' : 'ios' }, Keyboard: { dismiss() {} },
      StyleSheet: { create: value => value }, Text: 'Text', TextInput: 'TextInput', View: 'View' },
    '../../theme': { theme: { colors: {}, spacing: {} } },
    '../advice/AdviceCard': {},
    '../auth/AuthProvider': { useAuth: () => ({ account: { id: 'student' } }) },
    '../advice/AdviceProvider': { questionRules, useAdvice: () => ({ posts: [], findPost() {},
      async postQuestion(draft) {
        if (publishError) throw publishError;
        published = draft;
        return { ...draft, id: 'posted' };
      } }) },
    '../advice/search': { findSimilar: () => [] },
    '../advice/ui': Object.fromEntries(['ActionButton', 'AdviceScreen', 'Chip', 'ConfirmDialog', 'SectionLabel', 'TextLink']
      .map(name => [name, name]).concat([['announce', () => {}]])),
  };
  const picker = load('src/features/advice/TopicPicker.tsx', {
    ...screenImports,
    './AdviceProvider': { questionRules },
    './ui': screenImports['../advice/ui'],
  });
  const Screen = load('src/features/ask/AskScreen.tsx', {
    ...screenImports, '../advice/TopicPicker': picker,
  }, { window: { sessionStorage: storage } }).default;
  let tree;
  const render = () => { cursor = 0; tree = Screen(); };
  const nodes = node => !node || typeof node !== 'object' ? []
    : Array.isArray(node) ? node.flatMap(nodes)
    : node.type === picker.TopicPicker ? nodes(picker.TopicPicker(node.props))
    : [node, ...nodes(node.props?.children)];
  const find = predicate => nodes(tree).find(predicate);
  const change = (label, value) => {
    find(node => node.props?.accessibilityLabel === label).props.onChangeText(value);
    render();
  };
  const press = async label => {
    await find(node => node.props?.label === label).props.onPress();
    render();
  };
  render();
  const chooseVisibility = () => {
    find(node => node.props?.accessibilityLabel?.startsWith('Everyone, anonymously')).props.onPress();
    render();
  };
  return { change, press, find, chooseVisibility, published: () => published };
}

test('a short title can be corrected to exactly 10 characters, reviewed, and published', async () => {
  const app = mount();
  await app.press('First job');
  app.change('Your question', 'Too short');
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.children === 'Before you can review your question:'));
  app.change('Your question', 'First job?');
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.children === 'Choose how your name will appear.'));
  app.chooseVisibility();
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.title === 'Look good?'));
  await app.press('Publish question');
  assert.equal(app.published().title, 'First job?');
});

test('correcting the title keeps a visible topic reminder until a topic is selected', async () => {
  const app = mount();
  app.change('Your question', 'Short');
  app.change('Question details', 'These details are longer than ten characters.');
  await app.press('Review question →');
  app.change('Your question', 'How do I prepare for work?');
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.children === 'Choose a preset or select Custom topic.'));
  await app.press('Work life');
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.children === 'Choose how your name will appear.'));
  app.chooseVisibility();
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.title === 'Look good?'));
});

test('optional details and surrounding whitespace do not satisfy the title minimum', async () => {
  const app = mount();
  await app.press('Interviews');
  app.change('Your question', '  Short  ');
  app.change('Question details', 'These details are longer than ten characters.');
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.children === 'Before you can review your question:'));
  assert.equal(app.find(node => node.props?.title === 'Look good?'), undefined);
});

test('a custom topic is required, retained when editing the review, and published trimmed', async () => {
  const app = mount();
  await app.press('Custom topic');
  app.change('Your question', 'How can I negotiate my starting salary?');
  app.chooseVisibility();
  app.change('Enter your topic', '   ');
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.children === 'Enter your custom topic.'));
  assert.equal(app.find(node => node.props?.title === 'Look good?'), undefined);

  app.change('Enter your topic', ' Salary negotiation ');
  await app.press('Review question →');
  assert.ok(app.find(node => node.props?.children === 'SALARY NEGOTIATION'));
  await app.press('Edit question');
  assert.equal(app.find(node => node.props?.accessibilityLabel === 'Enter your topic').props.value, ' Salary negotiation ');
  await app.press('Review question →');
  await app.press('Publish question');
  assert.equal(app.published().topic, 'Salary negotiation');
});

test('web draft restoration accepts the old preset format and restores custom topic text', async () => {
  let draft = JSON.stringify({ title: '', body: '', topic: 'First job' });
  const storage = {
    getItem: () => draft,
    setItem: (_, value) => { draft = value; },
    removeItem: () => { draft = null; },
  };
  const app = mount(storage);
  assert.equal(app.find(node => node.props?.label === 'First job').props.selected, true);
  await app.press('Custom topic');
  app.change('Enter your topic', 'Starting a business');

  const restored = mount(storage);
  assert.equal(restored.find(node => node.props?.label === 'Custom topic').props.selected, true);
  assert.equal(restored.find(node => node.props?.accessibilityLabel === 'Enter your topic').props.value, 'Starting a business');
});

test('a database topic rejection explains the failure and preserves the draft', async () => {
  const app = mount(undefined, {
    code: '23514',
    message: 'new row for relation "questions" violates check constraint "questions_topic_check"',
  });
  await app.press('Custom topic');
  app.change('Enter your topic', 'Salary negotiation');
  app.change('Your question', 'How can I negotiate my starting salary?');
  app.chooseVisibility();
  await app.press('Review question →');
  await app.press('Publish question');
  assert.ok(app.find(node => node.props?.children?.startsWith?.('The database rejected your topic.')));
  await app.press('Edit question');
  assert.equal(app.find(node => node.props?.accessibilityLabel === 'Enter your topic').props.value, 'Salary negotiation');
});
