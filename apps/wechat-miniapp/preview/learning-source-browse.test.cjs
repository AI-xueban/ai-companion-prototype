const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const l=require('../miniprogram/services/learningMock.ts'),c=require('../miniprogram/services/correctionLearning.ts');
const source=c.correctionSource(l.queryLearning('30d','c1','数学','all',true),'数学');
const before=JSON.stringify(source),ctx={role:'subject',subject:'数学',days:7};
const home=c.correctionPage(source,ctx),total=home.cards[0].summary;
assert.deepEqual([total.questions,total.people,total.submitted,total.fixed],[7,18,6,0]);
assert.deepEqual(home.cards[1].browseModes.map(m=>[m.id,m.active]),[['source',true],['knowledge',false]]);
const all=c.correctionPage(source,ctx,{page:'wrong'}),rows=all.cards[0].rows;
assert(rows.some(r=>r.title==='数学周末练习'));assert(rows.every(r=>r.route.page==='source'));
assert.equal(rows.reduce((n,r)=>n+Number(r.value.split('道')[0]),0),total.questions);
for(const row of rows){const page=c.correctionPage(source,ctx,row.route);assert.equal(page.title,row.title);
  for(const q of page.cards[0].rows){const detail=c.correctionPage(source,ctx,q.route);assert(!detail.blocked);assert(detail.cards.some(card=>card.title==='答错学生'));assert.equal(q.route.sourceId,row.route.sourceId);assert.equal(q.route.days,7);}
}
// Losing all knowledge associations must not change the source path or counts.
const unknown={...source,answers:source.answers.map(a=>({...a,knowledge:''}))};
const unknownHome=c.correctionPage(unknown,ctx);
assert.deepEqual(unknownHome.cards[0].summary,total);
assert.deepEqual(unknownHome.cards[1].rows.map(r=>[r.title,r.value]),home.cards[1].rows.map(r=>[r.title,r.value]));
const knowledge=c.correctionPage(unknown,ctx,{page:'wrong',browseMode:'knowledge'});
assert.equal(knowledge.cards[0].rows.length,1);assert.equal(knowledge.cards[0].rows[0].title,'未关联知识点的题目');
const unknownList=c.correctionPage(unknown,ctx,knowledge.cards[0].rows[0].route);assert.equal(unknownList.cards[0].rows.length,total.questions);
// Names are display values; distinct source IDs with identical names stay separate.
const sameNames={...source,answers:source.answers.map(a=>a.question?.source?{...a,question:{...a.question,source:{...a.question.source,name:'同名作业'}}}:a)};
assert.equal(c.correctionPage(sameNames,ctx,{page:'wrong'}).cards[0].rows.length,rows.length);
// Missing source metadata remains reachable without inventing a source association.
const noSource={...unknown,answers:unknown.answers.map(a=>({...a,question:a.question?{...a.question,source:undefined}:a.question}))};
const fallback=c.correctionPage(noSource,ctx,{page:'wrong'}).cards[0].rows;
assert.equal(fallback.length,1);assert.equal(fallback[0].title,'未标明来源的题目');
assert.equal(c.correctionPage(noSource,ctx,fallback[0].route).cards[0].rows.length,total.questions);
for(const role of ['school','homeroom'])assert(c.correctionPage(source,{...ctx,role},rows[0].route).blocked);
assert.equal(c.correctionPage(source,ctx,{...rows[0].route,sourceId:'not-authorized'}).cards[0].rows.length,0);
assert.equal(JSON.stringify(source),before);
// Native switches in place and restores the selected grouping after detail/back.
let def;global.Page=x=>def=x;global.wx={getStorageSync:()=>({expiresAt:Date.now()+600000,profile:{userId:'source-test',displayName:'老师',roles:['teacher'],teachingAssignments:[{subject:'数学',classIds:['c1']}]}}),pageScrollTo(){},reLaunch(){}};
require('../miniprogram/pages/teacher/learning/index.ts');
const p={...def,data:structuredClone(def.data),savedLearningScopes:{},correctionTrail:[],setData(x,cb){Object.assign(this.data,x);cb?.()}};
p.onShow();p.changeView({currentTarget:{dataset:{view:'subject'}}});
const event=dataset=>({currentTarget:{dataset}});
p.correctionMode(event({mode:'knowledge'}));assert(p.data.correctionPage.cards[1].browseModes[1].active);
p.correctionGo(event({route:p.data.correctionPage.cards[1].rows.at(-1).route}));
p.backFromDetail();assert(p.data.correctionPage.cards[1].browseModes[1].active);
p.correctionMode(event({mode:'source'}));const nativeSource=p.data.correctionPage.cards[1].rows[0];
p.correctionGo(event({route:nativeSource.route}));assert.equal(p.data.correctionPage.title,nativeSource.title);
p.correctionGo(event({route:p.data.correctionPage.cards[0].rows[0].route}));p.backFromDetail();assert.equal(p.data.correctionPage.title,nativeSource.title);
console.log('PASS source-first browsing: unknown knowledge, source identity/fallback, question evidence, role isolation, unchanged counts, native mode and return.');
