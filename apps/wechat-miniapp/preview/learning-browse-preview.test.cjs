const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,file);
const l=require('../miniprogram/services/learningMock.ts'),c=require('../miniprogram/services/correctionLearning.ts');
const source=c.correctionSource(l.queryLearning('30d','c1','数学','all',true),'数学');
const context={role:'subject',subject:'数学',days:1,browseMode:'source'};
const page=(data=source,ctx=context,route)=>c.correctionPage(data,ctx,route);
const daily=page(),card=daily.cards.find(x=>x.browseModes);
assert.equal(card.rows.length,1);assert.equal(card.action,undefined);assert.equal(card.route,undefined);
const questions=page(source,context,card.rows[0].route);
assert.equal(questions.cards[0].rows.length,5);assert.equal(questions.days,1);assert.equal(questions.date,daily.date);
for(const mode of ['source','knowledge']){const p=page(source,{...context,days:7,browseMode:mode}),full=page(source,{...context,days:7,browseMode:mode},{page:'wrong',browseMode:mode});const preview=p.cards.find(x=>x.browseModes);assert.equal(preview.rows.length,full.cards[0].rows.length);assert.equal(preview.action,undefined);}
const a=source.answers.find(x=>x.kind==='首次'&&!x.correct&&x.question),activity=source.activities.find(x=>x.id===a.activityId);
const extra=Array.from({length:6},(_,i)=>({activity:{...activity,id:'preview-activity-'+i,day:0},answer:{...a,id:'preview-answer-'+i,activityId:'preview-activity-'+i,questionId:'preview-question-'+i,knowledge:'测试知识点'+i,question:{...a.question,id:'preview-question-'+i,source:{id:'preview-source-'+i,name:'测试材料'+i,date:'2026-10-12',number:i+1}}}}));
const many={...source,activities:extra.map(x=>x.activity),answers:extra.map(x=>x.answer),pendingAnswers:[]};
for(const mode of ['source','knowledge']){const ctx={...context,browseMode:mode},home=page(many,ctx),preview=home.cards.find(x=>x.browseModes);assert.equal(preview.rows.length,5);assert.equal(preview.action,mode==='source'?'全部来源':'全部知识点');assert.equal(preview.route.days,1);assert.equal(preview.route.browseMode,mode);const full=page(many,ctx,preview.route);assert.equal(full.cards[0].rows.length,6);assert.equal(full.date,home.date);for(const row of full.cards[0].rows)assert.equal(page(many,ctx,row.route).cards[0].rows.length,1);}
const unknown={...many,answers:many.answers.map((x,i)=>({...x,knowledge:i===5?'':x.knowledge}))};
const reserved=page(unknown,{...context,browseMode:'knowledge'}).cards.find(x=>x.browseModes);
assert.equal(reserved.rows.length,5);assert(reserved.rows.some(x=>x.title==='未关联知识点的题目'));assert.equal(reserved.action,'全部知识点');
const empty=page({...many,answers:[]}).cards.find(x=>x.browseModes);assert.equal(empty.rows.length,0);assert.equal(empty.action,undefined);
console.log('PASS browse preview: no duplicate all entrance for complete/empty lists; six groups expose all with scope; unknown group remains accessible.');
