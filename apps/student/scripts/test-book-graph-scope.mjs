import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'components/PersonalizedLearning/bookLearningGraph.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
const { buildBookGraph, catalogPath, initialSection, layoutBookGraph, bookLearningOrder } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const point = (id, name = id, children) => ({ id, name, children });
const catalog = (id, name, points = [], children = []) => ({ id, name, points, children });
const empty = catalog('empty', '空节');
const a = catalog('a', '甲', [point('01', '同名'), point('02', '同名'), point('01a2')]);
const b = catalog('b', '乙');
const chapter = catalog('chapter', '章', [point('01a2'), point('01', '同名', [point('extra')])],
  [catalog('section', '节', [], [a, b])]);
const chapters = [empty, chapter];
assert.equal(initialSection(chapters), a);
assert.equal(initialSection(chapters, 'section'), a);
assert.equal(initialSection(chapters, 'empty'), empty);
assert.equal(initialSection([empty]), empty);
assert.deepEqual(buildBookGraph([chapter]), []);
const graph = id => buildBookGraph(catalogPath(chapters, id));
assert.deepEqual(graph('empty'), []);
assert.deepEqual(bookLearningOrder(graph('a')).map(p => p.id), ['01a2', '01', '02']);
assert.deepEqual(bookLearningOrder(graph('b')).map(p => p.id), ['01a2', '01']);
const layout = ids => layoutBookGraph(buildBookGraph([catalog('x', '节', ids.map(id => point(id)))]));
const ids = Array.from({length:11}, (_, i) => 'a' + i.toString(16));
assert.equal(layout(ids.slice(0, 10)).layout, 'line');
assert.equal(layout(ids).layout, 'snake');
assert.equal(layout(ids).nodes[10].x, layout(ids).nodes[0].x);
assert.equal(layout(['a', ...ids.slice(0, 5)]).layout, 'tree');
const ring = layout(['a', ...ids.slice(0, 6)]);
assert.equal(ring.layout, 'ring');
assert.equal(ring.nodes[1].x, ring.nodes[0].x);
assert.ok(ring.nodes[1].y < ring.nodes[0].y && ring.nodes[2].x > ring.nodes[0].x);
assert.equal(layout(['a', ...ids, 'a01']).layout, 'tree');
assert.equal(layout(['a', ...ids, 'b']).layout, 'tree');
const counts = {};
let directories = 0;
const data = path.join(root, 'data/learning-books');
for (const folder of [data, path.join(data, 'grade7-first-term')]) {
  for (const name of fs.readdirSync(folder).filter(n => /^(?:math3?|physics|chemistry|bio|geography|history|politics3?|science3?)\.json$/.test(n))) {
    for (const book of JSON.parse(fs.readFileSync(path.join(folder, name)))) {
      function check(node, ancestors = []) {
        const chain = [...ancestors, node];
        if (node.children.length) {
          node.children.forEach(child => check(child, chain));
          return;
        }
        const ids = [...new Set(chain.flatMap(item => item.points.map(p => p.id)))].sort();
        const groups = buildBookGraph(catalogPath(book.children, node.id));
        assert.deepEqual(groups.flatMap(g => g.points.map(p => p.id)), ids, name + '/' + node.name);
        const { nodes, edges, layout } = layoutBookGraph(groups);
        assert.equal(nodes.length, ids.length);
        assert.equal(edges.length, Math.max(0, ids.length - 1));
        for (const id of ids) {
          const parent = ids.filter(k => k !== id && id.startsWith(k)).at(-1);
          assert.equal(edges.find(e => e.kind === 'child' && e.to.point.id === id)?.from.point.id, parent);
        }
        const key = ids.length ? layout : 'empty';
        counts[key] = (counts[key] ?? 0) + 1;
        directories++;
      }
      book.children.forEach(chapter => check(chapter));
    }
  }
}
const math = JSON.parse(fs.readFileSync(path.join(data, 'math.json')));
const section = math.flatMap(b => b.children.flatMap(c => c.children)).find(n => n.name === '9.2 一元一次不等式');
assert.deepEqual(buildBookGraph([section])[0].points.map(p => p.id), ['222c5','222c6','222c7','222c8','222c9']);
console.log('PASS: leaf scope, code order, nearest parent, layout thresholds', directories, counts);
