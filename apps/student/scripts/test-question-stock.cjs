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
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText, sourcePath);
const { questionLimits, selectedStock, selectedPointCoverage, coveredPracticeScope, loadBookStock } = compiled.exports;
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
const coverageTree = [{ id: 'chapter', title: '第一章', children: [
  { id: 'a::p1', kind: 'knowledge', title: '有中等题' },
  { id: 'b::p2', kind: 'knowledge', title: '无中等题' },
  { id: 'c::p1', kind: 'knowledge', title: '有中等题' },
] }];
const coverageStock = { bookId: 'test', counts: { chapter: [9, 9, 99, 0, 0], 'a::p1': [1, 2, 4, 0, 0], 'b::p2': [3, 0, 0, 0, 0], 'c::p1': [1, 2, 4, 0, 0] } };
check('chapter totals never replace point coverage and repeated placements count once', () => {
  const points = selectedPointCoverage(coverageTree, ['chapter', 'a::p1'], coverageStock);
  assert.equal(points.length, 2);
  assert.deepEqual(points[0].sourceIds, ['a::p1', 'c::p1']);
  assert.equal(points[1].counts[2], 0);
});
check('partial start excludes missing points while retaining the original selection', () => {
  const original = new Set(['a::p1', 'b::p2']);
  const request = coveredPracticeScope(selectedPointCoverage(coverageTree, original, coverageStock), 3);
  assert.deepEqual(request.selectedIds, ['a::p1']);
  assert.deepEqual(request.pointNos, ['p1']);
  assert.deepEqual(request.coverage.omitted, [{ id: 'b::p2', title: '无中等题' }]);
  assert.equal(original.size, 2);
});
check('changing difficulty recomputes effective scope', () => {
  const points = selectedPointCoverage(coverageTree, ['chapter'], coverageStock);
  assert.equal(coveredPracticeScope(points, 1).coverage.included.length, 2);
  assert.equal(coveredPracticeScope(points, 3).coverage.included.length, 1);
  assert.equal(coveredPracticeScope(points, 5), null);
});
check('the same selected point under different catalogue paths does not double inventory', () => {
  assert.deepEqual(selectedStock(coverageTree, ['a::p1', 'c::p1'], coverageStock).counts, [1, 2, 4, 0, 0]);
});
check('unresolved leaves block submitting even when their parent has stock', () => {
  const data = { ...coverageStock, counts: { chapter: coverageStock.counts.chapter } };
  const points = selectedPointCoverage(coverageTree, ['chapter'], data);
  assert.equal(points[0].counts, null);
  assert.equal(coveredPracticeScope(points, 3), null);
});
check('conflicting duplicate snapshots remain unknown', () => {
  const data = { ...coverageStock, counts: { ...coverageStock.counts, 'c::p1': [1, 2, 5, 0, 0] } };
  assert.equal(selectedPointCoverage(coverageTree, ['chapter'], data)[0].counts, null);
});
check('unknown selected IDs are not silently dropped', () => {
  const points = selectedPointCoverage(coverageTree, ['absent', 'a::p1'], coverageStock);
  assert.equal(coveredPracticeScope(points, 3), null);
});
check('a leaf catalogue without points remains a catalogue scope', () => {
  const points = selectedPointCoverage([{ id: 'leaf', title: '综合与实践', kind: 'catalog' }], ['leaf'], { bookId: 'test', counts: { leaf: [1, 0, 0, 0, 0] } });
  assert.deepEqual(coveredPracticeScope(points, 1).pointNos, []);
  assert.deepEqual(coveredPracticeScope(points, 1).selectedIds, ['leaf']);
});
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
