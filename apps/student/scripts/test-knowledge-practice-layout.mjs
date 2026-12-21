import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function load(file,deps={},globals={}){
 const output=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const exports={};vm.runInNewContext(output,{exports,...globals,require:name=>{if(!(name in deps))throw Error(name);return deps[name];}});return exports;
}
const config=load('data/knowledgePracticeConfig.ts');
const details=load('components/PersonalizedLearning/pointKnowledgeDetails.ts');
const resources=load('data/bookKnowledgeResources.ts',{'./knowledgePracticeConfig':config,'../components/PersonalizedLearning/pointKnowledgeDetails':details});
const allocations={基础:[1,2,0,0,0],进阶:[0,1,2,0,0],拓展:[0,0,0,2,1]};
for(const [difficulty,allocation] of Object.entries(allocations))for(const name of ['数轴','未接入知识点']){
 const paper=resources.getBookPointPractice('数学',{id:name,name},difficulty);
 assert.equal(paper.questions.length,3);
 assert.deepEqual(Array.from({length:5},(_,index)=>paper.questions.filter(q=>q.difficulty===index+1).length),allocation);
 assert.equal(new Set(paper.questions.map(q=>q.id)).size,3);
 assert.equal(new Set(paper.questions.map(q=>q.content.stem)).size,3);
 assert.equal(paper.simulated,true);
 for(const question of paper.questions.filter(q=>q.id.startsWith('book-practice-preview-')))assert.ok(question.content.stem.includes('流程模拟题'));
}
const savedPoints=new Map();
const pointProgress=load('services/bookKnowledgeProgress.ts',{}, {localStorage:{getItem:key=>savedPoints.get(key)??null,setItem:(key,value)=>savedPoints.set(key,value)}});
const stages=['基础','进阶','拓展'];
const ranks={unknown:0,exploring:0,weak:0,reviewing:1,mastered:2};
assert.equal(pointProgress.getRecommendedStagePractice({}),'基础');
for(const stage of stages)for(const before of Object.keys(ranks))for(const after of Object.keys(ranks)){
 const expected=stages[Math.max(0,Math.min(2,stages.indexOf(stage)+Math.sign(ranks[after]-ranks[before])))];
 assert.equal(pointProgress.nextStagePractice(stage,before,after),expected,`${stage}: ${before} → ${after}`);
}
const result={sessionId:'stage-result',correctCount:3,totalCount:3,questions:[{questionId:'a',isCorrect:true},{questionId:'b',isCorrect:true},{questionId:'c',isCorrect:true}]};
const practiced=pointProgress.applyStagePractice({},result,'基础','unknown');
assert.equal(practiced.stagePracticeRecommendation.afterStatus,'reviewing');
assert.equal(pointProgress.getRecommendedStagePractice(practiced),'进阶','rise from unknown advances only one stage');
assert.equal(pointProgress.applyStagePractice(practiced,result,'基础','unknown'),practiced,'same result must not shift the recommendation twice');
const improved=pointProgress.applyStagePractice(practiced,{...result,sessionId:'second'},'进阶','reviewing');
assert.equal(pointProgress.getRecommendedStagePractice(improved),'拓展');
const dropped=pointProgress.applyStagePractice(improved,{...result,sessionId:'third',correctCount:0,questions:result.questions.map(q=>({...q,isCorrect:false}))},'拓展','mastered');
assert.equal(pointProgress.getRecommendedStagePractice(dropped),'进阶','even a two-rank decline moves only one practice stage');
const simulated=pointProgress.applyStagePractice({},result,'进阶','weak',true);
assert.equal(pointProgress.getRecommendedStagePractice(simulated),'进阶','same rank follows the completed stage, including a manually selected stage');
pointProgress.writeBookPointProgress('bookA','point1',practiced);
assert.equal(pointProgress.getRecommendedStagePractice(pointProgress.readBookPointProgress('bookA','point1')),'进阶','saved recommendation survives returning to the point');
assert.equal(pointProgress.getRecommendedStagePractice(pointProgress.readBookPointProgress('bookB','point1')),'基础','recommendations cannot leak between books');
assert.equal(pointProgress.getRecommendedStagePractice(pointProgress.readBookPointProgress('bookA','point2')),'基础','recommendations cannot leak between points');
const prototypeHealth=load('components/PersonalizedLearning/prototypePointHealth.ts',{'../../services/bookKnowledgeProgress':pointProgress});
assert.equal(prototypeHealth.getPrototypePointHealth('bookA','point1').status,'reviewing','completed practice health replaces the initial display-only seed');
const graph=load('components/PersonalizedLearning/bookLearningGraph.ts');
const savedVideos=new Map();
const syncProgress=load('services/syncMicroLessonProgress.ts',{}, {localStorage:{getItem:key=>savedVideos.get(key)??null}});
const videoProgress=load('components/PersonalizedLearning/knowledgeVideoProgress.ts',{
 '../../services/syncMicroLessonProgress':syncProgress,
 '../../services/bookKnowledgeProgress':{readBookPointProgress:()=>({})},
});
const videos=[{id:'v1',title:'数轴',durationSec:100},{id:'v2',title:'例题1',durationSec:100},{id:'v3',title:'例题2',durationSec:100}];
const cover = '/assets/knowledge-video-point-line-plane-solid-demo.jpg';
const {ChapterTrainingPanel} = load('components/PersonalizedLearning/ChapterTrainingPanel.tsx', {
 '../../data/knowledgePracticeConfig': config,
 'react': React,
 'react/jsx-runtime': jsxRuntime,
 'lucide-react': new Proxy({}, {get: () => () => null}),
 '../../assets/knowledge-video-point-line-plane-solid-demo.jpg': {default: cover},
 './knowledgeVideoProgress': videoProgress,
 '../../services/bookKnowledgeProgress': pointProgress,
});
const renderPanel = (context, source = videos) => renderToStaticMarkup(React.createElement(ChapterTrainingPanel, {
 context, chapterId:'point1', knowledgeTitle:'数轴', subject:'数学', videos:source, onVideo() {}, onTraining() {},
}));
const firstCover = renderPanel('book1');
assert(firstCover.includes(cover) && firstCover.includes('clip-path=') && firstCover.includes('feGaussianBlur'));
assert.match(firstCover, /<h2>数轴<\/h2>/);
assert(firstCover.includes("播放列表") && firstCover.includes("bkl-inline-play"));
assert(!firstCover.includes("开始学习") && !firstCover.includes("已学习"));
const playingPanel = renderToStaticMarkup(React.createElement(ChapterTrainingPanel, {
 context:'book1', chapterId:'point1', knowledgeTitle:'数轴', subject:'数学', videos,
 player:React.createElement('div', {'data-inline-player':true}, '播放器'), playingTitle:'例题2', onVideo() {}, onTraining() {},
}));
assert.match(playingPanel, /<h2>例题2<\/h2>/);
assert.match(playingPanel, /class="bkl-video-window"><div data-inline-player="true">播放器<\/div><\/div>/);
assert.equal(playingPanel.slice(playingPanel.indexOf('<section class="bkl-chapter-training"')), firstCover.slice(firstCover.indexOf('<section class="bkl-chapter-training"')), 'playing preserves all stage practice content');
assert.equal((playingPanel.match(/class="bkl-video-list-dropdown"/g)??[]).length,1);
const parentSource=fs.readFileSync(path.join(root,'components/PersonalizedLearning/BookKnowledgeLearning.tsx'),'utf8');
assert(parentSource.includes('aria-label="返回知识图谱" onClick={returnResultToGraph}'));

assert(!renderPanel('book1', []).includes(cover));
const saveWatch=(context,index,sec,updatedAt)=>{
 const id=syncProgress.makeSectionVideoProgressId(videoProgress.knowledgeVideoItemId(context,videos[index].id),index);
 savedVideos.set('sync-lesson-progress-'+id,JSON.stringify({currentSec:sec,maxPlayedSec:sec,effectiveSec:sec,durationSec:100,updatedAt}));
};
assert.equal(videoProgress.getKnowledgeVideoEntry('book1','point1',videos).video.id,'v1');
assert.equal(videoProgress.getKnowledgeVideoEntry('book1','point1',videos).hasHistory,false);
saveWatch('book1',0,30,10);saveWatch('book1',2,50,20);
let entry=videoProgress.getKnowledgeVideoEntry('book1','point1',videos);
assert.equal(entry.video.id,'v3','latest watched video, not first unfinished video');
assert.equal(entry.watch.ratio,50);
saveWatch('book1',1,100,30);
entry=videoProgress.getKnowledgeVideoEntry('book1','point1',videos);
assert.equal(entry.video.id,'v2','a finished last-viewed video remains the resume target');
assert.equal(entry.watchedCount,1);
const resumeCover = renderPanel('book1');
assert(resumeCover.includes(cover) && resumeCover.includes('已看完'));
assert.match(resumeCover, /<h2>例题1<\/h2>/);
assert(!resumeCover.includes("继续学习"));
assert.equal(videoProgress.getKnowledgeVideoEntry('book2','point1',videos).hasHistory,false,'book progress remains isolated');
assert.equal(videoProgress.getKnowledgeVideoEntry('book1','point1',[]).video,undefined);
const leaf=(id)=>({point:{id,name:'一个需要两行显示的较长知识点名称'},children:[]});
const branch={point:{id:'branch',name:'章节知识点'},children:[leaf('c1'),{point:{id:'deep',name:'多层知识点'},children:[leaf('d1'),leaf('d2')]},leaf('c3'),leaf('c4')]};
for(const roots of [Array.from({length:9},(_,i)=>leaf('p'+i)),[branch,...Array.from({length:5},(_,i)=>leaf('root'+i))]]){
 const layout=graph.layoutBookGraph([{catalog:{},points:[],roots}]);
 const rootNodes=layout.nodes.filter(node=>node.depth===0);
 assert.ok(rootNodes.every((node,i)=>node.y===rootNodes[i%2].y) && rootNodes[1].y<rootNodes[0].y,'long mainlines alternate between two heights');
 assert.ok(rootNodes.every((node,index)=>!index||node.x>rootNodes[index-1].x),'mainline keeps textbook order from left to right');
 // Match the two-line captions at the default 14px font and their actual side of the node.
 const caption = node => {
  const x=node.x+(node.captionX ?? 0), half=Math.min(54,(node.shortName ?? node.point.name).length*7);
  const height=half<54?20:40, gap=node.depth?19:30, top=node.y+(node.labelAbove ? -gap-height : gap);
  return {left:x-half,right:x+half,top,bottom:top+height};
 };
 const boxes = node => {
  const r=node.depth?10:20;
  return [caption(node),{left:node.x-r,right:node.x+r,top:node.y-r,bottom:node.y+r}];
 };
 for(let a=0;a<layout.nodes.length;a++)for(let b=a+1;b<layout.nodes.length;b++){
  const n=layout.nodes[a],m=layout.nodes[b];
  for(const u of boxes(n)) for(const v of boxes(m)) assert.ok(u.right<=v.left||v.right<=u.left||u.bottom<=v.top||v.bottom<=u.top,'node and two-line label boxes overlap');
 }
 for(const edge of layout.edges){
  const commands=graph.knowledgeEdgePath(edge,false,'branch').match(/[ML][\d.,-]+/g);
  const vertices=commands.map(command=>command.slice(1).split(',').map(Number));
  if(edge.kind==='child'){
   assert.equal(commands.length,2,'child connection must be one straight arrow without elbows');
   assert.ok(vertices[0][1]>edge.from.y,'small branches point downwards');
   assert.equal(Math.sign(vertices[0][0]-edge.from.x),Math.sign(edge.to.x-edge.from.x),'child arrow leaves from its own side of the parent caption');
  }
  for(let i=1;i<vertices.length;i++)for(const node of layout.nodes){
   const label=caption(node);
   const [a,b]=[vertices[i-1],vertices[i]];
   for(let step=0;step<=100;step++){
    const x=a[0]+(b[0]-a[0])*step/100,y=a[1]+(b[1]-a[1])*step/100;
    assert.ok(!(x>label.left&&x<label.right&&y>label.top&&y<label.bottom),`line crosses label ${node.point.id}: ${JSON.stringify({vertices,label})}`);
   }
  }
 }
}
const focusLayout=graph.layoutBookGraph([{catalog:{},points:[],roots:Array.from({length:9},(_,i)=>leaf('f'+i))}]);
for(const [id,expected] of [['f0',['f0','f1','f2','f3','f4']],['f4',['f2','f3','f4','f5','f6']],['f8',['f4','f5','f6','f7','f8']]]){
 assert.deepEqual(Array.from(graph.bookGraphFocus(focusLayout.nodes,focusLayout.edges,id),node=>node.point.id),expected,'focus includes nearest five siblings');
}
const childLayout=graph.layoutBookGraph([{catalog:{},points:[],roots:[branch,leaf('other')]}]);
assert.deepEqual(Array.from(graph.bookGraphFocus(childLayout.nodes,childLayout.edges,'d2'),node=>node.point.id),['d1','d2','deep'],'focus stays within the selected parent branch');
console.log('PASS: three-question allocations, stage transitions and persistence, explicit simulation, two-line label spacing and edge clearance.');

const sharedPlayerSource=fs.readFileSync(path.join(root,'components/Learning/VideoLesson.tsx'),'utf8');
assert(!sharedPlayerSource.includes('if (embedded) return'), 'embedded mode must use the same player render path');
assert(!sharedPlayerSource.includes('bkl-inline-controls'), 'no separate simplified controls');
assert.equal((sharedPlayerSource.match(/Bottom Overlay: Controls/g)??[]).length,1);
assert(sharedPlayerSource.includes('setVideoQuality') && sharedPlayerSource.includes('setPlaybackSpeed') && sharedPlayerSource.includes('handlePlaylistNext'));
console.log('PASS: embedded and sync learning share the player and control render path.');

assert(sharedPlayerSource.includes("aria-label={fullscreen ? '退出全屏观看' : '全屏观看'}"));
assert(sharedPlayerSource.includes('setShowEndPrompt(!embedded)'));
assert(sharedPlayerSource.includes('Math.min(playbackDuration, prev + 0.5 * playbackSpeed)'));
assert(firstCover.includes('bkl-playlist-button'));
console.log('PASS: fullscreen entry, inline end pause policy and visible playlist button.');

const playlistMarkup=resumeCover.match(/<div class="bkl-video-list-dropdown"[\s\S]*?<div class="bkl-video-window">/g)[0];
assert(playlistMarkup.includes('学习中') && playlistMarkup.includes('已学完'));
assert.equal((playlistMarkup.match(/class="bkl-video-list-item"/g)??[]).length,3);
assert(!playlistMarkup.includes('progressbar') && !playlistMarkup.includes('duration') && !playlistMarkup.includes('svg'));
assert(firstCover.match(/<div class="bkl-video-list-dropdown"[\s\S]*?<div class="bkl-video-window">/)[0].includes('未学习'));
const panelSource=fs.readFileSync(path.join(root,'components/PersonalizedLearning/ChapterTrainingPanel.tsx'),'utf8');
assert(!panelSource.includes('showModal') && !panelSource.includes('<dialog'));
assert(panelSource.includes('ref={playlistAnchor}'));
console.log('PASS: anchored dropdown playlist with titles and persisted learning states only.');

const exceptionDemo=load('data/knowledgeExceptionDemo.ts');
const demoA=exceptionDemo.createKnowledgeExceptionDemo('bookA'),demoB=exceptionDemo.createKnowledgeExceptionDemo('bookB');
assert.equal(demoA.name,'异常情况演示');
assert.deepEqual(Array.from(demoA.children,c=>c.name),[
 '节内无知识点','节内知识点全部已掌握','有视频 · 仅前两个阶段','有视频 · 仅第一阶段',
 '无视频 · 全部三个阶段','无视频 · 仅前两个阶段','无视频 · 仅第一阶段',
]);
assert.equal(graph.buildBookGraph([demoA.children[0]]).length,0);
assert.equal(graph.buildBookGraph([demoA.children[4]])[0].points.length,1);
assert.notEqual(demoA.children[4].id,demoB.children[4].id);
assert(exceptionDemo.isNoVideoDemo(demoA.children[4].points[0].id));
assert(!exceptionDemo.isNoVideoDemo('real-point'));
assert.equal(demoA.children.length,7);
for (const [i, section] of demoA.children.filter(c=>exceptionDemo.demoQuestionCounts(c.id)).entries()) {
 const point = section.points[0];
 const counts = exceptionDemo.demoQuestionCounts(point.id);
 const noVideo = exceptionDemo.isNoVideoDemo(point.id);
 const size = i % 2 === 0 ? 2 : 1;
 assert.equal(noVideo, i >= 2);
 assert.equal(point.id, section.id);
 const html = renderToStaticMarkup(React.createElement(ChapterTrainingPanel, {
   context:'demo', chapterId:point.id, knowledgeTitle:point.name, subject:'数学', questionCounts:counts,
   videos:noVideo ? [] : resources.getBookPointVideos('数学',point), onVideo(){}, onTraining(){},
 }));
 assert.equal(html.includes('播放列表'), !noVideo);
 assert.equal(html.includes('bkl-practice-only'), noVideo);
 assert.equal((html.match(/class="bkl-practice-option /g)??[]).length,size);
 assert.equal((html.match(/class="bkl-practice-recommend"/g)??[]).length,1);
 for (const [j, stage] of stages.entries()) {
   assert.equal(html.includes(['专项攻克','巩固强化','挑战高阶'][j]), j<size);
   const paper = resources.getBookPointPractice('数学',point,stage,counts);
   assert.equal(paper.questions.length,j<size ? 3 : 0);
   assert(paper.questions.every(q=>counts[q.difficulty-1]>0 && allocations[stage][q.difficulty-1]>0));
 }
}
assert.deepEqual(Array.from(config.knowledgePracticeLevels('进阶',[0,1,0,0,0])),[2]);
console.log('PASS: four video and stage combinations, missing difficulty pairs and practice allocations.');
const noVideoPanel=renderPanel('book1',[]);
assert(noVideoPanel.includes('bkl-practice-only'));
assert(!noVideoPanel.includes('bkl-text-video-module') && !noVideoPanel.includes('bkl-video-window'));
assert.equal((noVideoPanel.match(/class="bkl-practice-option /g)??[]).length,3);
assert(noVideoPanel.indexOf('专项攻克') < noVideoPanel.indexOf('巩固强化') && noVideoPanel.indexOf('巩固强化') < noVideoPanel.indexOf('挑战高阶'));
assert(!noVideoPanel.includes('bkl-inline-play') && !noVideoPanel.includes('播放列表') && !noVideoPanel.includes(cover));
assert(noVideoPanel.includes('专项攻克') && noVideoPanel.includes('巩固强化') && noVideoPanel.includes('挑战高阶'));
console.log('PASS: per-book exception catalogs, empty chapter, missing-video state and preserved practice.');

const masteredDemoPoints=graph.buildBookGraph([demoA.children[1]])[0].points;
assert.equal(masteredDemoPoints.length,3);
const masteredDemoHealth=Object.fromEntries(masteredDemoPoints.map(point=>[point.id,exceptionDemo.getExceptionDemoHealth(point.id)]));
assert(masteredDemoPoints.every(point=>masteredDemoHealth[point.id].status==='mastered' && masteredDemoHealth[point.id].score===100));
assert.equal(pointProgress.recommendSectionPoint(masteredDemoPoints,masteredDemoHealth),undefined);
assert.equal(exceptionDemo.getExceptionDemoHealth('real-point'),undefined);
console.log('PASS: all-mastered demo has three mastered points and no recommendation.');
