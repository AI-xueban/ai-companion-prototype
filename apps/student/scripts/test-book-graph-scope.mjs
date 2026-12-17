import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'components/PersonalizedLearning/bookLearningGraph.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
const { buildBookGraph, catalogPath, initialSection, layoutBookGraph, knowledgeEdgePath, bookGraphFocus, bookLearningOrder } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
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
        for (const parent of nodes) {
          const children = edges.filter(e => e.kind === 'child' && e.from === parent);
          assert.equal(children.filter(e => e.radial).length, children.length >= 6 ? children.length : 0);
          if (children.length < 6) continue;
          const left = edges.some(e => e.kind === 'order' && e.to === parent);
          const right = edges.some(e => e.kind === 'order' && e.from === parent);
          if (left !== right) {
            const open = left ? 1 : -1;
            assert.ok(children.some(({to}) => (to.x-parent.x)*open > 0 &&
              Math.abs(to.y-parent.y) < Math.abs(to.x-parent.x) * .6), node.name + ' unused open side');
          }
          if (left || right) {
            for (const {to} of children) {
              if (to.x < parent.x ? !left : !right) continue;
              const angle = Math.atan2(Math.abs(to.y-parent.y), Math.abs(to.x-parent.x));
              assert.ok(angle >= 22 * Math.PI / 180 - 1e-6, node.name + ' branch crowds main line');
            }
          }
          const radii = children.map(({to}) => Math.hypot(to.x-parent.x,to.y-parent.y));
          const staggered = !parent.depth && children.length >= 12 &&
            children.every(c => !edges.some(e => e.from === c.to && e.kind === 'child'));
          if (staggered) {
            const angles = children.map(({to}) => (Math.atan2(to.x-parent.x, parent.y-to.y) + 2*Math.PI) % (2*Math.PI));
            for (let i = 0; i < children.length; i++) {
              const edge = children[i], dot = edge.to;
              assert.ok(dot.dense);
              assert.equal(!!dot.labelAbove, dot.y < parent.y - 1e-6);
              const [x,y] = knowledgeEdgePath(edge,layout === 'ring').split(' L')[1].split(',').map(Number);
              assert.ok(Math.abs(Math.hypot(x-dot.x,y-dot.y)-16) < 1e-6, node.name + ' arrow tip');
              if (i) {
                assert.ok(angles[i] > angles[i-1], node.name + ' clockwise order');
                assert.ok(Math.abs(radii[i] - radii[i-1]) >= 79.99, node.name + ' missing stagger');
              }
              assert.ok(Math.abs(radii[i] - radii[i % 2]) < 1e-6);
            }
          } else assert.ok(Math.max(...radii) - Math.min(...radii) < 1e-6);
          assert.ok(children.some(e => e.to.y < parent.y) && children.some(e => e.to.y > parent.y));
          for (const a of children) for (const b of children) {
            if (a === b) continue;
            const dense = a.to.dense && b.to.dense;
            const width = dense ? 74 : a.to.shortName && b.to.shortName ? 82 : 124;
            assert.ok(Math.abs(a.to.x-b.to.x) >= width - 1e-6 || Math.abs(a.to.y-b.to.y) >= (dense ? 86 : 112) - 1e-6, node.name);
          }
        }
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
const shanghai = math.find(b => b.id === '3410b582-2757-46fb-9e67-87de8541a832');
const mixed = layoutBookGraph(buildBookGraph(catalogPath(shanghai.children, 'e0111966-3450-476d-9e9e-e48cbe1dd911')));
const hubs = mixed.nodes.filter(n => !n.depth);
assert.deepEqual(hubs.map(h => mixed.edges.filter(e => e.radial && e.from === h).length), [0,7,20]);
assert.equal(new Set(hubs.map(n => n.y)).size,1);
for (const hub of hubs.slice(1)) {
  const children = mixed.edges.filter(e => e.from === hub && e.radial).map(e => e.to);
  if (hub === hubs[2]) assert.ok(children.some(c => c.x > hub.x && Math.abs(c.y-hub.y) < 1e-6));
  assert.ok(children.every(c => (hub === hubs[2] && c.x > hub.x) || Math.abs(c.y-hub.y) >= 100));
  assert.equal(new Set(children.map(c => c.shortName)).size, children.length);
  assert.ok(children.some(c => c.shortName === (children.length === 7 ? '轨迹问题' : '基本型_三角形')));
  const maxAngle = children.length === 7 ? 42 : 64;
  const maxRadius = children.length === 7 ? 201 : 305;
  for (const c of children) {
    const dx = Math.abs(c.x-hub.x), dy = Math.abs(c.y-hub.y);
    if (hub === hubs[1] || c.x < hub.x) assert.ok(Math.atan2(dx,dy) * 180 / Math.PI <= maxAngle + 1e-6);
    assert.ok(Math.hypot(dx,dy) <= maxRadius);
  }
  assert.equal(children.filter(c => c.y > hub.y + 1e-6).length, Math.ceil(children.length / 2));
  assert.deepEqual(bookGraphFocus(mixed.nodes,mixed.edges,children[0].point.id),[hub,...children]);
}
const section = math.flatMap(b => b.children.flatMap(c => c.children)).find(n => n.name === '9.2 一元一次不等式');
assert.deepEqual(buildBookGraph([section])[0].points.map(p => p.id), ['222c5','222c6','222c7','222c8','222c9']);
console.log('PASS: leaf scope, code order, nearest parent, layout thresholds', directories, counts);
