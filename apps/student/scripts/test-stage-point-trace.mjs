import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import postcss from 'postcss';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'components/PersonalizedLearning/stagePointTrace.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
const { buildStagePointIndex, buildStageTrace, flattenStageTrace } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const p = (id, children = []) => ({ id, name: id, children });
const index = buildStagePointIndex([p('group', [p('a'), p('b'), p('category', [p('c1'), p('c2', [p('deepWeak'), p('deepDone')]), p('blocked', [p('hiddenWeak')]), p('c3')]), p('origin')]), p('other', [p('x')])]);
const states = { a: 'weak', b: 'mastered', category: 'weak', c1: 'weak', c2: 'weak', deepWeak: 'weak', deepDone: 'reviewing', blocked: 'mastered', hiddenWeak: 'weak', c3: 'weak' };
const status = id => states[id] ?? 'unknown';
const route = buildStageTrace(index, 'origin', status);
assert.deepEqual(route.map(n => n.point.id), ['category']);
assert.deepEqual(route[0].children.map(n => n.point.id), ['c1', 'c2', 'c3']);
assert.deepEqual(route[0].children[1].children.map(n => n.point.id), ['deepWeak']);
const ids = flattenStageTrace(route).map(n => n.point.id);
assert(!ids.includes('b')); // The first non-weak previous sibling is excluded.
assert(!ids.includes('a')); // Traversal never skips past it.
assert(!ids.includes('hiddenWeak')); // never tunnel through a non-weak parent.
assert(!ids.includes('x')); // never jump to another sibling group.
assert(!ids.includes('deepDone')); // non-weak child branches are not entered.
for (const nonWeakStatus of ['unknown', 'exploring', 'reviewing', 'mastered']) {
  const r = buildStageTrace(index, 'origin', id => id === 'category' ? nonWeakStatus : 'weak');
  assert.deepEqual(r, []);
}
assert.equal(buildStageTrace(index, 'a', status).length, 0);
assert.equal(buildStageTrace(index, 'missing', status).length, 0);
assert.deepEqual(buildStageTrace(index, 'category', status).map(n => n.point.id), ['c1', 'c2', 'c3']); // non-leaf origin can trace downward.
assert.equal(buildStageTrace(index, 'category', () => 'mastered').length, 0);
let trees = 0, origins = 0, branches = 0;
for (const file of fs.readdirSync(path.join(root, 'data/learning-books/point-trees'))) {
  if (!file.endsWith('.json')) continue;
  const stage = buildStagePointIndex(JSON.parse(fs.readFileSync(path.join(root, 'data/learning-books/point-trees', file), 'utf8')));
  const health = id => [...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 4 === 0 ? 'mastered' : 'weak';
  for (const origin of Object.values(stage)) {
    const nodes = buildStageTrace(stage, origin.id, health), all = flattenStageTrace(nodes);
    const seen = new Set();
    for (const n of all) { assert(!seen.has(n.point.id)); seen.add(n.point.id); assert.equal(health(n.point.id), 'weak'); }
    const walk = ns => { for (const n of ns) { for (const child of n.children) assert.equal(child.point.parentId, n.point.id); walk(n.children); } }; walk(nodes);
    assert(!seen.has(origin.id));
    branches += all.filter(n => n.children.length).length;
    origins++;
  }
  trees++;
}
console.log(`PASS: weak-only previous chains and children, blocked branches, non-leaf origin, empty path; ${trees} real trees / ${origins} origins / ${branches} branches.`);
const require = createRequire(import.meta.url);
const mistakeService = {};
const mistakeRecords = new Map();
const mistakeSource = fs.readFileSync(path.join(root, 'services/knowledgePointMistakes.ts'), 'utf8');
vm.runInNewContext(ts.transpileModule(mistakeSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: mistakeService, localStorage: { getItem: key => mistakeRecords.get(key), setItem: (key, val) => mistakeRecords.set(key, val) } });
const mistake = (id, knowledgePoints, status = 'new', subject = '数学') => ({
  id, knowledgePoints, status, subject, lastAttemptAt: '2024-01-01',
});
const scoredMistakes = [
  mistake('shared', ['c1', 'c2', 'c3']),
  mistake('shared', ['c1', 'c2', 'c3']),
  mistake('extra', ['c2']),
  mistake('checked', ['c1'], 'reviewing'),
  mistake('checked', ['c1'], 'mastered'),
  mistake('other-subject', ['c1'], 'new', '物理'),
  mistake('boundary', ['b']),
  mistake('boundary-2', ['b']),
];
const weights = mistakeService.getPointMistakeWeights(scoredMistakes, '数学', index);
assert.equal(weights.get('c1'), 0.7);
assert(Math.abs(weights.get('c2') - 1.105) < 1e-9);
assert(Math.abs(weights.get('c3') - 0.105) < 1e-9);
assert.equal(weights.get('b'), 2);
const duplicateNameIndex = { ...index, c2: { ...index.c2, name: 'c1' } };
assert.equal(mistakeService.getPointMistakeWeights([mistake('ambiguous', ['c1'])], '数学', duplicateNameIndex).size, 0);
assert.equal(mistakeService.getPointMistakeWeights([
  { ...mistake('verified', ['c1']), knowledgePointId: 'c2' },
], '数学', duplicateNameIndex).get('c2'), 1);
const [practiceMistake] = mistakeService.registerPointMistakes('数学', index.c1,
  [{ id: 'sample', knowledgePoints: ['c1'], content: { stem: 'Sample' } }], [{ questionId: 'sample', isCorrect: false }]);
assert.equal(practiceMistake.knowledgePointId, 'c1');
assert.equal(mistakeService.getPointMistakeWeights([practiceMistake], '数学', index).get('c1'), 1);
const corrected = mistakeService.recordPointCorrections([practiceMistake], [{ questionId: 'sample', isCorrect: true }], 'corrected');
assert.equal(mistakeService.getPointMistakeWeights(corrected, '数学', index).size, 0);
const exports = {};
const output = ts.transpileModule(fs.readFileSync(path.join(root, 'components/PersonalizedLearning/KnowledgeTracePage.tsx'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
const colors = { weak: '#e75b75', mastered: '#2cb8a4', reviewing: '#ebac4f', unknown: '#aaa', exploring: '#999' };
const deps = {
  './stagePointTrace': { buildStageTrace, flattenStageTrace },
  './PointLearningCard': { pointColors: colors, PointLearningCard: ({ point, onTrace }) =>
    React.createElement('button', { 'data-shared-point': point.id, 'data-has-trace': Boolean(onTrace) }, '去学习') },
  '../../services/bookKnowledgeProgress': { pointStatusLabels: { weak: '待攻克', mastered: '已掌握' } },
  './prototypePointHealth': { getPrototypePointHealth: (_, id) => ({ status: status(id), score: 30, weak: 7, reviewing: 0, mastered: 3 }) },
  '../../services/knowledgePointMistakes': mistakeService,
  './knowledgeTracePage.css': {},
};
vm.runInNewContext(output, { exports, require: name => name in deps ? deps[name] : require(name) });
const markup = renderToStaticMarkup(React.createElement(exports.KnowledgeTracePage, {
  origin: index.origin, selected: index.c2, index, subject: '数学', context: 'test',
  commonTypes: {}, mistakes: [], onSelect() {}, onBack() {}, onLearn() {}, onCorrect() {},
}));
for (const id of ['category', 'c1', 'c2', 'deepWeak', 'c3']) assert(markup.includes(`data-point-id="${id}"`));
for (const id of ['hiddenWeak', 'blocked', 'deepDone', 'a', 'b', 'x']) assert(!markup.includes(`data-point-id="${id}"`));
assert.equal((markup.match(/<line /g) ?? []).length, 5);
assert(markup.includes('查漏补缺')); assert(markup.includes('去学习'));
assert(markup.includes('data-shared-point="c2" data-has-trace="false"'));
for (const removed of ['完整知识树', '跨教材溯源', 'trace-overview', '溯源起点', '截止知识点', 'trace-detail-stats', 'trace-detail-note', '溯源到此', 'trace-tree-path', 'trace-pane-heading']) assert(!markup.includes(removed), removed);
const initial = renderToStaticMarkup(React.createElement(exports.KnowledgeTracePage, {
  origin: index.category, selected: null, index: { ...index, c1: { ...index.c1, name: index.category.name } },
  healthOverrides: { category: { status: 'mastered', score: 96 } }, subject: '数学', context: 'test',
  commonTypes: {}, mistakes: [], onSelect() {}, onBack() {}, onLearn() {}, onCorrect() {},
}));
assert(initial.includes('已选溯源知识点'));
assert(initial.includes('data-shared-point="c1"'));
assert.match(initial, /class="trace-node trace-origin"[^>]*aria-label="当前学习，category，已掌握"[\s\S]*?background:#2cb8a4/);
assert(initial.includes('aria-label="category，下级知识点，待攻克"'));
assert.doesNotMatch(initial, /<small>下级知识点<\/small>|当前学习 · /);
assert(!initial.includes('关闭知识点详情'));
assert(initial.indexOf('已选溯源知识点') < initial.indexOf('知识点溯源图谱'));
assert.equal((initial.match(/aria-pressed="true"/g) ?? []).length, 1);
assert(initial.includes('data-point-id="deepWeak"'));
assert.equal((initial.match(/<line /g) ?? []).length, 4);
assert(initial.includes('orient="auto"'));
const traceWith = (mistakes, selected = null) => renderToStaticMarkup(React.createElement(exports.KnowledgeTracePage, {
  origin: index.origin, selected, index, subject: '数学', context: 'test',
  commonTypes: {}, mistakes, onSelect() {}, onBack() {}, onLearn() {}, onCorrect() {},
}));
const recommended = traceWith(scoredMistakes);
assert.match(recommended, /data-point-id="c2"[^>]*aria-pressed="true"[^>]*推荐学习/);
assert.equal((recommended.match(/class="trace-node-recommend"/g) ?? []).length, 1);
assert(recommended.includes('data-point-id="c1"') && !recommended.includes('data-point-id="b"'));
const manual = traceWith(scoredMistakes, index.c1);
assert.match(manual, /data-point-id="c1"[^>]*aria-pressed="true"/);
assert.match(manual, /data-point-id="c2"[^>]*aria-pressed="false"[^>]*推荐学习/);
assert.match(traceWith(scoredMistakes, index.a), /data-point-id="c2"[^>]*aria-pressed="true"/);
assert.match(traceWith([mistake('first', ['c1']), mistake('second', ['c2'])]), /data-point-id="c1"[^>]*aria-pressed="true"[^>]*推荐学习/);
const unrelatedEvidence = traceWith([
  mistake('first', ['c1']), mistake('second', ['c2']),
  mistake('parent1', ['category']), mistake('parent2', ['category']),
  mistake('descendant1', ['deepWeak']), mistake('descendant2', ['deepWeak']),
]);
assert.match(unrelatedEvidence, /data-point-id="c1"[^>]*aria-pressed="true"[^>]*推荐学习/);
assert.equal((unrelatedEvidence.match(/class="trace-node-recommend"/g) ?? []).length, 1);
assert(!traceWith([mistake('only-previous', ['category']), mistake('only-grandchild', ['deepWeak'])]).includes('trace-node-recommend'));
assert(!traceWith([]).includes('trace-node-recommend'));
const demoSource = fs.readFileSync(path.join(root, 'data/traceRecommendationDemo.ts'), 'utf8');
const demoCompiled = ts.transpileModule(demoSource, { compilerOptions: { module: ts.ModuleKind.ES2022 } }).outputText;
const { traceRecommendationDemo, getTraceDemoWeights } = await import(`data:text/javascript;base64,${Buffer.from(demoCompiled).toString('base64')}`);
const mathIndex = buildStagePointIndex(JSON.parse(fs.readFileSync(path.join(root, 'data/learning-books/point-trees/math.json'), 'utf8')));
const demoOrigin = mathIndex['223ga'];
const demoWeights = traceRecommendationDemo[demoOrigin.id];
const demoHealth = Object.fromEntries([demoOrigin.id, ...demoOrigin.childIds].map(id => [id, { status: 'weak', score: 40 }]));
const renderDemo = (overrides = {}) => renderToStaticMarkup(React.createElement(exports.KnowledgeTracePage, {
  origin: demoOrigin, selected: null, index: mathIndex, subject: '数学', context: 'demo',
  commonTypes: {}, mistakes: [], healthOverrides: demoHealth, demoWeights,
  onSelect() {}, onBack() {}, onLearn() {}, onCorrect() {}, ...overrides,
}));
const inverseProportionProperties = mathIndex['223g4'];
const symmetry = mathIndex['223g3'];
assert.equal(inverseProportionProperties.previousId, symmetry.id);
const blockedPrevious = renderDemo({
  origin: inverseProportionProperties,
  selected: symmetry,
  healthOverrides: {
    [inverseProportionProperties.id]: { status: 'reviewing', score: 68 },
    [symmetry.id]: { status: 'mastered', score: 100 },
  },
});
assert(blockedPrevious.includes(inverseProportionProperties.name));
assert(!blockedPrevious.includes(symmetry.name));
assert(!blockedPrevious.includes('已选溯源知识点'));
assert(blockedPrevious.includes('当前没有可继续溯源的知识点'));
assert.equal((blockedPrevious.match(/<line /g) ?? []).length, 0);
const demo = renderDemo();
assert.match(demo, /data-point-id="223ga3"[^>]*aria-pressed="true"[^>]*推荐学习/);
assert.match(demo, /class="trace-node-recommend" title="演示权重"/);
assert.equal((demo.match(/data-point-id="223ga[123]"/g) ?? []).length, 3);
const realOverDemo = renderDemo({ mistakes: [{
  ...mistake('real', [mathIndex['223ga1'].name]), knowledgePointId: '223ga1',
}] });
assert.match(realOverDemo, /data-point-id="223ga1"[^>]*aria-pressed="true"[^>]*推荐学习/);
assert(!realOverDemo.includes('演示权重'));
assert.match(renderDemo({ healthOverrides: { ...demoHealth, '223ga3': { status: 'mastered', score: 100 } } }),
  /data-point-id="223ga2"[^>]*aria-pressed="true"[^>]*推荐学习/);
assert(!renderDemo({
  healthOverrides: { ...demoHealth, '223ga1': { status: 'mastered', score: 100 }, '223ga2': { status: 'mastered', score: 100 } },
  mistakes: [{ ...mistake('single', [mathIndex['223ga3'].name]), knowledgePointId: '223ga3' }],
}).includes('trace-node-recommend'));
const previousOnly = renderDemo({
  origin: mathIndex['224j6'],
  healthOverrides: { '224j5': { status: 'weak', score: 40 }, '224j4': { status: 'weak', score: 50 } },
  mistakes: [mistake('prev-first', [mathIndex['224j5'].name]), mistake('prev-second', [mathIndex['224j4'].name])],
});
assert(previousOnly.includes('data-point-id="224j5"') && previousOnly.includes('data-point-id="224j4"'));
assert(!previousOnly.includes('trace-node-recommend'));
const triangle = Object.values(mathIndex).find(point => point.name === '三角形综合题');
assert(triangle);
const triangleWeights = getTraceDemoWeights(mathIndex);
const triangleMarkup = renderDemo({
  origin: triangle,
  healthOverrides: Object.fromEntries(triangle.childIds.map(id => [id, {status:'weak',score:40}])),
  demoWeights: triangleWeights,
});
assert.equal((triangleMarkup.match(/class="trace-node-recommend"/g) ?? []).length, 1);
const winner = triangle.childIds.reduce((best, id) => triangleWeights[id] > triangleWeights[best] ? id : best);
assert(triangleMarkup.includes(`data-point-id="${winner}"`));
assert.equal(triangleWeights[winner],getTraceDemoWeights(mathIndex)[winner]);
postcss.parse(fs.readFileSync(path.join(root, 'components/PersonalizedLearning/knowledgeTracePage.css'), 'utf8'));
console.log('PASS: branch rendering, total weight recommendation, demo weighting, stable ties, manual selection, corrected evidence and CSS parsing.');
