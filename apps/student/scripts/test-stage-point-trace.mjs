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
assert.deepEqual(route.map(n => n.point.id), ['category', 'b']);
assert.equal(route[1].boundary, true);
assert.deepEqual(route[0].children.map(n => n.point.id), ['c1', 'c2', 'c3']);
assert.deepEqual(route[0].children[1].children.map(n => n.point.id), ['deepWeak']);
const ids = flattenStageTrace(route).map(n => n.point.id);
assert(!ids.includes('a')); // first non-weak previous sibling ends the sequence.
assert(!ids.includes('hiddenWeak')); // never tunnel through a non-weak parent.
assert(!ids.includes('x')); // never jump to another sibling group.
assert(!ids.includes('deepDone')); // non-weak child branches are not entered.
for (const boundaryStatus of ['unknown', 'exploring', 'reviewing', 'mastered']) {
  const r = buildStageTrace(index, 'origin', id => id === 'category' ? boundaryStatus : 'weak');
  assert.deepEqual(r.map(n => n.point.id), ['category']); assert(r[0].boundary); assert.equal(r[0].children.length, 0);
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
    for (const n of all) { assert(!seen.has(n.point.id)); seen.add(n.point.id); if (n.boundary) assert.equal(n.children.length, 0); else assert.equal(health(n.point.id), 'weak'); }
    const walk = ns => { for (const n of ns) { for (const child of n.children) assert.equal(child.point.parentId, n.point.id); walk(n.children); } }; walk(nodes);
    assert(!seen.has(origin.id));
    branches += all.filter(n => n.children.length).length;
    origins++;
  }
  trees++;
}
console.log(`PASS: previous boundary, multiple weak children, recursive descent, blocked descendants, non-leaf origin, empty path; ${trees} real trees / ${origins} origins / ${branches} branches.`);
const require = createRequire(import.meta.url);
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
  '../../services/knowledgePointMistakes': { selectPointMistakes: () => [] },
  './knowledgeTracePage.css': {},
};
vm.runInNewContext(output, { exports, require: name => name in deps ? deps[name] : require(name) });
const markup = renderToStaticMarkup(React.createElement(exports.KnowledgeTracePage, {
  origin: index.origin, selected: index.c2, index, subject: '数学', context: 'test',
  commonTypes: {}, mistakes: [], onSelect() {}, onBack() {}, onLearn() {}, onCorrect() {},
}));
for (const id of ['category', 'c1', 'c2', 'deepWeak', 'c3', 'b']) assert(markup.includes(`data-point-id="${id}"`));
for (const id of ['hiddenWeak', 'blocked', 'deepDone', 'a', 'x']) assert(!markup.includes(`data-point-id="${id}"`));
assert.equal((markup.match(/<line /g) ?? []).length, 6);
assert(markup.includes('查漏补缺')); assert(/class="trace-node\s+is-boundary"/.test(markup)); assert(markup.includes('去学习'));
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
postcss.parse(fs.readFileSync(path.join(root, 'components/PersonalizedLearning/knowledgeTracePage.css'), 'utf8'));
console.log('PASS: recursive branch component rendering, boundary styling, selected detail, learning action and CSS parsing.');
