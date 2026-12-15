const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const l=require('../miniprogram/services/learningMock.ts'),c=require('../miniprogram/services/correctionLearning.ts');
const source=c.correctionSource(l.queryLearning('30d','c1','all','all',true),'all');
const template=source.answers.find(a=>a.kind==='首次'&&!a.correct&&a.subject==='数学'),activity=source.activities.find(a=>a.id===template.activityId);
const records=[
 {id:'old',day:41,kind:'首次',correct:false,questionId:'archive',answerText:'旧原答'},
 {id:'old-submit',day:0,kind:'订正',originalAttemptId:'old',correct:true,questionId:'archive',time:'18:10'},
 {id:'independent',day:1,kind:'首次',correct:false,questionId:'archive'},
 {id:'pending',day:0,kind:'订正',originalAttemptId:'independent',correct:false,questionId:'archive',pending:true,time:'19:20'},
 {id:'not-in-period',day:9,kind:'订正',originalAttemptId:'old',correct:true,questionId:'archive'}
];
const report={...source,activities:records.map(r=>({...activity,id:r.id,studentId:'c1-s01',classId:'c1',subject:'数学',day:r.day,start:r.time||'17:00'})),answers:records.filter(r=>!r.pending).map(r=>({...template,...r,activityId:r.id,studentId:'c1-s01',classId:'c1',subject:'数学'})),pendingAnswers:records.filter(r=>r.pending).map(r=>({...template,...r,activityId:r.id,studentId:'c1-s01',classId:'c1',subject:'数学'}))};
report.pendingAnswers.push({...report.pendingAnswers[0]});const original=JSON.stringify(report);
const ctx={role:'homeroom',subject:'all',days:7};
const page=route=>{const vm=c.correctionPage(report,ctx,route);return c.withCorrectionTimes(report,ctx,route,vm)};
const roster=page({page:'roster'}),row=roster.cards.flatMap(c=>c.rows).find(r=>r.route?.studentId==='c1-s01');
assert.equal(row.correctionTime,'10/12 19:20');assert.equal(roster.filters.length,3);
assert.equal(roster.cards.flatMap(c=>c.rows).find(r=>r.route?.studentId==='c1-s30').correctionTime,'');
const detail=page(row.route);assert.deepEqual(detail.cards[0].correctionTimes.map(e=>e.id),['pending','old-submit']);
assert(!JSON.stringify(detail.cards[0].correctionTimes).includes('旧原答'));
const daily=page({page:'student',studentId:'c1-s01',days:1});assert.equal(daily.cards[0].correctionTimes.length,2);
assert.equal(daily.cards[0].text,'错题 0 道 · 有订正 0 道 · 已改对 0 道');
const progress=page({page:'progress'});assert.equal(progress.cards.flatMap(c=>c.rows)[0].correctionTime,'10/12 19:20');
const home=c.correctionPage(report,ctx);assert.deepEqual(c.withCorrectionTimes(report,ctx,{page:'home'},home),home);
const school={...ctx,role:'school'},blocked=c.correctionPage(report,school,{page:'student',studentId:'c1-s01'});assert.deepEqual(c.withCorrectionTimes(report,school,{page:'student',studentId:'c1-s01'},blocked),blocked);
const wrongSubject=page({page:'student',studentId:'c1-s01',subject:'英语'});assert.equal(wrongSubject.cards[0].correctionTimes.length,0);
const noAccess={...report,roster:report.roster.filter(s=>s.id!=='c1-s01')},vm=c.correctionPage(noAccess,ctx,{page:'roster'});assert(!JSON.stringify(c.withCorrectionTimes(noAccess,ctx,{page:'roster'},vm)).includes('19:20'));
assert.equal(JSON.stringify(report),original);
console.log('PASS correction times: existing roster/progress/detail, 41-day original, pending latest, period/subject, dedup, no cohort mutation, school/roster authorization; no new entry or filter.');
