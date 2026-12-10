const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const sourcePath = path.resolve(__dirname, '../services/questionStock.ts');
const compiled = new Module(sourcePath, module);
compiled.filename = sourcePath;
compiled.paths = Module._nodeModulePaths(path.dirname(sourcePath));
compiled._compile(ts.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, sourcePath);
const { questionLimits, selectedStock, loadBookStock } = compiled.exports;
let passed = 0;
function check(name, fn) { fn(); passed++; }

check('0 and unknown cannot start', () => {
  assert.deepEqual(questionLimits(0), { min: 0, max: 0 });
  assert.deepEqual(questionLimits(null), { min: 0, max: 0 });
  assert.deepEqual(questionLimits(NaN), { min: 0, max: 0 });
});
for (const n of [1, 2, 3, 4]) check(`${n} questions start at 1`, () => assert.deepEqual(questionLimits(n), { min: 1, max: n }));
for (const n of [5, 18, 20, 101]) check(`normal bounds ${n}`, () => assert.deepEqual(questionLimits(n), { min: 5, max: Math.min(n, 20) }));
const tree = [{ id: 'parent', children: [{ id: 'a' }, { id: 'b' }] }];
const stock = { bookId: 'test', counts: { parent: [1, 7, 0, 0, 101], a: [1, 3, 0, 0, 40], b: [0, 4, 0, 0, 53] } };
check('a complete chapter uses its own count, never child sum', () => assert.equal(selectedStock(tree, ['a', 'b'], stock).counts[4], 101));
check('parent and child selection does not double count', () => assert.equal(selectedStock(tree, ['parent', 'a'], stock).counts[4], 101));
check('a partial selection stays in scope', () => assert.deepEqual(selectedStock(tree, ['a'], stock).counts, stock.counts.a));
check('missing scope remains unknown', () => assert.equal(selectedStock(tree, ['unknown'], stock).counts, null));
check('missing node data does not become zero', () => assert.equal(selectedStock(tree, ['a'], { bookId: 'test', counts: {} }).counts, null));
check('negative counts are not valid inventory', () => assert.equal(selectedStock(tree, ['a'], { bookId: 'test', counts: { a: [-1, 0, 0, 0, 0] } }).counts, null));
check('real supplied inventory matches the reviewed 1/7/0/0/0 example', () => {
  const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../public/question-stock/7113af7c-81a0-4912-9a01-89d00ffb28d4.json')));
  assert.deepEqual(data.counts['ea99ba23-9124-44b8-ab77-8dfa8752b5d9'], [1, 7, 0, 0, 0]);
  assert.equal(data.counts['cd64bb7b-0050-4eb0-a0d0-4457054aa005'][4], 101);
});
(async () => {
  global.window = { location: { href: 'https://example.test/app/' } };
  let requests = 0;
  global.fetch = async () => { requests++; throw new Error('offline'); };
  await assert.rejects(loadBookStock('retry-example'));
  global.fetch = async () => { requests++; return { ok: true, json: async () => ({ bookId: 'retry-example', counts: {} }) }; };
  const [a, b] = await Promise.all([loadBookStock('retry-example'), loadBookStock('retry-example')]);
  assert.equal(a, b);
  assert.equal(requests, 2);
  passed++;
  process.stdout.write(JSON.stringify({ passed, result: '库存边界、父子覆盖、真实样例和加载重试通过' }) + '\n');
})().catch(error => { console.error(error); process.exitCode = 1; });
