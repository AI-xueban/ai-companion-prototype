const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const file = path.resolve(__dirname, '../services/practicedQuestionStore.ts');
const service = new Module(file, module);
service.filename = file;
service.paths = Module._nodeModulePaths(path.dirname(file));
service._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, file);
const { pickUnseenQuestions, markQuestionsPracticed } = service.exports;
const data = new Map();
global.window = {};
global.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
const pool = [{ id: 'a' }, { id: 'b' }, { id: 'b' }, { id: 'c' }];
let passed = 0;
function check(name, fn) { data.clear(); fn(); passed++; }
check('new textbook papers never repeat one ID within the paper', () => assert.equal(pickUnseenQuestions(pool, 9, { allowRepeat: false }).length, 3));
check('practiced IDs are excluded and shortages return the actual number', () => {
  markQuestionsPracticed(['a', 'b']);
  assert.deepEqual(pickUnseenQuestions(pool, 5, { allowRepeat: false }), [{ id: 'c' }]);
});
check('exhaustion does not silently refill with practiced questions', () => {
  markQuestionsPracticed(['a', 'b', 'c']);
  assert.deepEqual(pickUnseenQuestions(pool, 5, { allowRepeat: false }), []);
});
check('an explicit existing repeat flow can still use practiced questions', () => {
  markQuestionsPracticed(['a', 'b', 'c']);
  assert.equal(pickUnseenQuestions([{ id: 'a' }, { id: 'b' }], 2, { allowRepeat: true }).length, 2);
});
check('unrelated existing callers keep their repeat policy', () => {
  markQuestionsPracticed(['a']);
  assert.equal(pickUnseenQuestions([{ id: 'a' }], 1).length, 1);
});
check('zero requests and empty pools cannot create a question', () => {
  assert.deepEqual(pickUnseenQuestions(pool, 0, { allowRepeat: false }), []);
  assert.deepEqual(pickUnseenQuestions([], 5, { allowRepeat: false }), []);
});
console.log(JSON.stringify({ passed, result: '新题去重、耗尽拦截、实际不足及明确再练边界通过' }));
