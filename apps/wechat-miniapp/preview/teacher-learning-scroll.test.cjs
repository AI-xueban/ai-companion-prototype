const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const learning=require('../miniprogram/services/learningMock.ts');
const roster=require('../miniprogram/services/schoolDemoRoster.ts');
const correction=require('../miniprogram/services/correctionLearning.ts');
let currentPanel={scrollTop:0},renders=0;
const document={addEventListener(){},getElementById:id=>id==='teacher-tab-panel'?currentPanel:null,querySelector:()=>null};
const window={learningData:learning,schoolDemoRoster:roster,correctionLearning:correction};
// The real host replaces app.innerHTML. The old panel becomes detached on every render.
function teacherDesk(){renders++;currentPanel={scrollTop:0};window.workbenchPrototype.renderLearning();}
vm.runInNewContext(fs.readFileSync(__dirname+'/workbench-prototype.js','utf8'),{window,document,teacherDesk,location:{search:''},URLSearchParams});
const api=window.workbenchPrototype;
api.view('subject');
currentPanel.scrollTop=480;const homePanel=currentPanel;
api.correctionMode('source');
assert.notEqual(currentPanel,homePanel);
assert.equal(currentPanel.scrollTop,480,'home grouping must restore the newly rendered panel, not the detached one');
assert(api.getCorrectionModel().cards.find(c=>c.browseModes).browseModes.find(x=>x.id==='source').active);
currentPanel.scrollTop=610;api.correctionMode('knowledge');assert.equal(currentPanel.scrollTop,610);
const beforeSame=renders;api.correctionMode('knowledge');assert.equal(renders,beforeSame,'selecting the current mode must not rebuild the page');
api.correctionGo({page:'wrong',days:7});currentPanel.scrollTop=355;
api.correctionMode('source');assert.equal(currentPanel.scrollTop,355,'the full list keeps its scroll position too');
api.correctionMode('knowledge');assert.equal(currentPanel.scrollTop,355);
const group=api.getCorrectionModel().cards[0].rows[0];api.correctionGo(group.route);api.backLearning();assert.equal(currentPanel.scrollTop,355);
api.navigateLearningHome();api.openKnowledgeReview();currentPanel.scrollTop=275;
api.materialMode('knowledge');assert.equal(currentPanel.scrollTop,275,'stage review also restores the replacement panel');
api.materialMode('source');assert.equal(currentPanel.scrollTop,275);
console.log('PASS teacher scrolling: recreated panels, both home grouping directions, unchanged mode, complete list, group detail/back and stage-review grouping.');
