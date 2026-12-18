import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const records = new Map();
const localStorage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) };
function load(file, dependencies = {}) {
  const js = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
  }).outputText;
  const exports = {};
  vm.runInNewContext(js, { exports, localStorage, performance, cancelAnimationFrame:()=>{}, window:{matchMedia:()=>({matches:true})}, require: name => {
    if (!(name in dependencies)) throw Error(`Unexpected dependency: ${name}`);
    return dependencies[name];
  } });
  return exports;
}
const progress = load('services/bookKnowledgeProgress.ts');
// Recommendation respects state priority, graph traversal order, and manual-learning evidence boundaries.
const points=[{id:'u'},{id:'e'},{id:'r1'},{id:'r2'},{id:'w1'},{id:'w2'},{id:'m'}];
const health={u:{status:'unknown'},e:{status:'exploring'},r1:{status:'reviewing'},r2:{status:'reviewing'},w1:{status:'weak'},w2:{status:'weak'},m:{status:'mastered'}};
assert.equal(progress.recommendSectionPoint(points,health).id,'w1');
assert.equal(progress.recommendSectionPoint([...points].reverse(),health).id,'w2');
assert.equal(progress.recommendSectionPoint(points.slice(0,4),health).id,'r1');
assert.equal(progress.recommendSectionPoint(points.slice(0,4).reverse(),health).id,'r2');
assert.equal(progress.recommendSectionPoint(points.slice(0,2),health).id,'e');
assert.equal(progress.recommendSectionPoint([points[0],points[6]],health).id,'u');
assert.equal(progress.recommendSectionPoint([points[6]],health),undefined);
assert.equal(progress.recommendSectionPoint([],health),undefined);
const beforeWatch=progress.recommendSectionPoint(points,health);
progress.writeBookPointProgress('book','w1',{watched:true});
assert.equal(progress.recommendSectionPoint(points,health),beforeWatch);
assert.equal(progress.applyPointPractice({}, {sessionId:'sample',questions:[{questionId:'q',isCorrect:true}],totalCount:1,correctCount:1}, true).questionStates.q, undefined);
const prototype = load('components/PersonalizedLearning/prototypePointHealth.ts', {'../../services/bookKnowledgeProgress':progress});
const entrySource=fs.readFileSync(path.join(root,'components/PersonalizedLearning/BookKnowledgeLearning.tsx'),'utf8');
assert.equal(/openPretest|pretestAvailable|开始学前测/.test(entrySource),false);
assert.equal(entrySource.includes('children[1]'),false);
assert.equal(progress.readBookPointProgress('book',progress.prototypeChapterId('chapter')).prototypeRevision,undefined);
progress.resetPrototypeChapter('book','chapter');
assert.equal(progress.readBookPointProgress('book',progress.prototypeChapterId('chapter')).prototypeRevision,1);
progress.writeBookPointProgress('book|chapter-demo:chapter:1','point',{questionStates:{q:'weak'}});
progress.resetPrototypeChapter('book','chapter');
assert.equal(progress.readBookPointProgress('book',progress.prototypeChapterId('chapter')).prototypeRevision,2);
assert.equal(prototype.getPrototypePointHealth('book|chapter-demo:chapter:2','point',true).score,null);
assert.equal(prototype.getPrototypePointHealth('book|chapter-demo:chapter:1','point',true).status,'weak');
assert.equal(progress.readBookPointProgress('book',progress.prototypeChapterId('other')).prototypeRevision,undefined);
assert.equal(progress.readBookPointProgress('other-book',progress.prototypeChapterId('chapter')).prototypeRevision,undefined);
assert.equal(prototype.getPrototypePointHealth('book|section-demo','point',true).score,null);
progress.writeBookPointProgress('book|section-demo','point',{questionStates:{q:'weak'}});
assert.equal(prototype.getPrototypePointHealth('book|section-demo','point',true).status,'weak');
assert.equal(prototype.getPrototypePointHealth('book|other-demo','point',true).score,null);
progress.writeBookPointProgress('book','point',{lastHealthSessionId:'original',questionStates:{q:'mastered'}});
progress.resetPrototypeChapter('book','chapter','simulated');
assert.equal(progress.readBookPointProgress('book',progress.prototypeChapterId('chapter')).prototypeMode,'simulated');
const seeded = prototype.getPrototypePointHealth('book|chapter-demo:chapter:3','point',false,'book');
assert.notEqual(seeded.score,null);
assert.notEqual(seeded.status,'unknown');
assert.equal(seeded.score,prototype.getPrototypePointHealth('book|unused','point',false,'book').score);
assert.equal(prototype.getPrototypePointHealth('book','point').score,100);
progress.resetPrototypeChapter('book','chapter');
assert.equal(progress.readBookPointProgress('book',progress.prototypeChapterId('chapter')).prototypeMode,'unknown');
assert.equal(prototype.getPrototypePointHealth('book|chapter-demo:chapter:4','point',true).score,null);

// Exercise the actual pointer handlers: blank taps restore, gestures/cancels do not.
const node = {point:{id:'node',name:'知识点'},x:100,y:100,depth:0};
let camera;
const React = {useMemo:fn=>fn(), useId:()=>'test', createElement:(tag,props,...children)=>({tag,props:{...props,children}}), useCallback:fn=>fn, useEffect:()=>{}, useRef:value=>({current:value}), useState:value=>[value,next=>{if (typeof next === 'object') camera=next;}]};
const nodes = [node];
const graph = load('components/PersonalizedLearning/BookBranchGraph.tsx', {'react': {...React,default:React}, './bookLearningGraph':{...load('components/PersonalizedLearning/bookLearningGraph.ts'), layoutBookGraph:()=>({nodes,edges:[]})}});
let selected = 0, restored = 0;
const view = graph.BookBranchGraph({groups:[],onSelect:()=>selected++,onBackgroundClick:()=>restored++});
const element = {clientWidth:500,clientHeight:300,getBoundingClientRect:()=>({left:0,top:0,width:500,height:300}),setPointerCapture:()=>{},hasPointerCapture:()=>false};
view.props.ref.current = element;
const event = (x,y,pointId='',pointerId=1)=>({button:0,clientX:x,clientY:y,pointerId,currentTarget:element,target:{closest:()=>pointId?{getAttribute:()=>pointId}:null}});
view.props.onPointerDown(event(100,100,'node')); view.props.onPointerUp(event(100,100,'node'));
assert.equal(selected,1); assert.equal(restored,0);
view.props.onPointerDown(event(200,200)); view.props.onPointerUp(event(200,200));
assert.equal(restored,1);
view.props.onPointerDown(event(200,200));
for(let x=201;x<=210;x++) view.props.onPointerMove(event(x,200));
view.props.onPointerUp(event(210,200)); assert.equal(restored,1);
view.props.onPointerDown(event(200,200)); view.props.onPointerCancel(event(200,200)); assert.equal(restored,1);
view.props.onPointerDown(event(100,100)); view.props.onPointerDown(event(200,200,'',2));
view.props.onPointerUp(event(200,200,'',2)); view.props.onPointerUp(event(100,100)); assert.equal(restored,1);
// Pinch to minimum zoom, then drag to both corners and back.
view.props.onPointerDown(event(0,0)); view.props.onPointerDown(event(400,0,'',2));
view.props.onPointerMove(event(80,0,'',2));
view.props.onPointerUp(event(80,0,'',2)); view.props.onPointerUp(event(0,0));
assert.equal(camera.scale, .3);
view.props.onPointerDown(event(250,150));
view.props.onPointerMove(event(-800,-800));
const radius = 20 * camera.scale;
const assertEdge = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `Expected ${expected}, got ${actual}`);
const overflow = radius; // Half of the single node can leave the viewport.
assertEdge(camera.x + node.x * camera.scale - radius, -overflow);
assertEdge(camera.y + node.y * camera.scale - radius, -overflow);
view.props.onPointerMove(event(900,900));
assertEdge(camera.x + node.x * camera.scale + radius, element.clientWidth + overflow);
assertEdge(camera.y + node.y * camera.scale + radius, element.clientHeight + overflow);
view.props.onPointerUp(event(900,900));
assert.equal(restored,1);
// A selected caption taller than the normal node must also fit between the overlays.
const expanded = graph.BookBranchGraph({groups:[],selected:'node',onSelect:()=>{}});
expanded.props.ref.current = {...element,querySelector:()=>({offsetWidth:144,offsetHeight:205,offsetTop:80})};
expanded.props.onPointerDown(event(100,100,'node'));
expanded.props.onPointerUp(event(100,100,'node'));
assert.ok(camera.y + 285 * camera.scale <= element.clientHeight - 44 + 1e-6);
assert.ok(camera.y + (node.y - 24) * camera.scale >= 52 - 1e-6);

// Oversized at 1x, smaller than the pane at 0.3x.
nodes.push({...node, point:{id:'child',name:'子知识点'}, depth:1, x:1100, y:700});
const multi = graph.BookBranchGraph({groups:[],onSelect:()=>{}});
multi.props.ref.current = element;
for (const scale of [1, .3]) {
  if (scale < 1) {
    multi.props.onPointerDown(event(0,0)); multi.props.onPointerDown(event(400,0,'',2));
    multi.props.onPointerMove(event(80,0,'',2));
    multi.props.onPointerUp(event(80,0,'',2)); multi.props.onPointerUp(event(0,0));
  }
  multi.props.onPointerDown(event(250,150));
  multi.props.onPointerMove(event(-2000,-2000));
  assert.equal(camera.scale,scale);
  // At 1x the 500 × 300 viewport limits the extra pan. At 0.3x the graph does.
  const extraX = scale === 1 ? 250 : 154.5;
  const extraY = scale === 1 ? 150 : 94.5;
  assertEdge(camera.x + 1110 * scale, Math.min(element.clientWidth, 1030 * scale) - extraX);
  assertEdge(camera.y + 710 * scale, Math.min(element.clientHeight, 630 * scale) - extraY);
  multi.props.onPointerMove(event(2000,2000));
  assertEdge(camera.x + 80 * scale, Math.max(0, element.clientWidth - 1030 * scale) + extraX);
  assertEdge(camera.y + 80 * scale, Math.max(0, element.clientHeight - 630 * scale) + extraY);
  multi.props.onPointerMove(event(1900,1900));
  assert.ok(camera.x + 80 * scale < element.clientWidth - 100);
  assert.ok(camera.y + 80 * scale < element.clientHeight - 100);
  multi.props.onPointerUp(event(1900,1900));
}
console.log('PASS: 50% pan limits on all edges for single and multi-node graphs.');
console.log('PASS: recommendation priority, graph traversal order, mastered/empty states, activity isolation, chapter reset and blank-tap vs gesture behavior.');
