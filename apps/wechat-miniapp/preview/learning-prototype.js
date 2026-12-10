/* 家长学情：仅在已绑定孩子的数据范围内计算和查看详情。 */
window.learningPrototype = (() => {
  const data = window.learningData;
  const roster = window.schoolDemoRoster;
  const state = { tab:'overview', detail:'home', day:0, period:'30d', subject:'all', activityId:'', mistakeId:'', compare:false };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button = (label, action, active) => `<button aria-pressed="${!!active}" class="lp-chip${active?' active':''}" onclick="learningPrototype.${action}">${label}</button>`;
  const link = (label, action, value='') => `<button class="lr-preview-link" onclick="learningPrototype.${action}"><span>${label}</span><b>${esc(value)} ›</b></button>`;
  const panel = (label, body, hero=false,action='') => `<section class="lr-preview-card${hero?' lr-preview-hero':''}"><div class="lr-panel-head"><h3>${label}</h3>${action}</div>${body}</section>`;
  const evidence = row => `<div class="lr-preview-evidence"><strong>${esc(row.stem)}</strong><p>孩子作答：${esc(row.answer)}</p><p>${esc(row.step)} ${esc(row.result)}</p></div>`;
  const metrics = rows => `<div class="lr-preview-metrics">${rows.map(([value,label])=>`<div><strong>${esc(value)}</strong><small>${label}</small></div>`).join('')}</div>`;
  const records = (rows, singleDay=false) => rows.length ? rows.map(row=>link(`<strong>${esc(row.title)}</strong><small>${singleDay?'':esc(row.date)+' '}${esc(row.start)}${row.title.includes(row.feature)?'':' · '+esc(row.feature)}</small>`,`activity('${esc(row.id)}')`)).join('') : '<p class="lr-preview-muted">暂无学习活动记录。</p>';
  const activitySheet = report => {
    const selected = state.activityId && data.activityEvidence(report,state.activityId);
    if (!selected) return '';
    return `<div class="lp-evidence-mask" onclick="learningPrototype.activity('')"><section class="lp-evidence-sheet" role="dialog" aria-label="学习活动详情" onclick="event.stopPropagation()"><button class="lp-evidence-close" onclick="learningPrototype.activity('')">关闭 ×</button><h3>${esc(selected.activity.title)}</h3><p>${esc(selected.date)} ${esc(selected.activity.start)} · ${esc(selected.activity.status)}</p>${selected.questions.length?selected.questions.map(row=>`<div class="lp-evidence-question"><strong>${esc(row.stem)}</strong><p>${esc(row.kind)}作答：${esc(row.answer)} · ${esc(row.result)}</p><p>参考答案：${esc(row.reference)}</p></div>`).join(''):'<p>本次活动暂无逐题作答记录。</p>'}</section></div>`;
  };
  function renderParent(index) {
    if (index===0 && window.guardianLearning) return window.guardianLearning.render(index);
    const child = roster.getDemoStudent(roster.DEMO_GUARDIAN_CHILD_IDS[index]);
    if (!child) return '<div class="lp-page">当前暂无可查看的孩子。</div>';
    const all = data.queryLearning('30d',child.classId,'all',child.id,true);
    const current = state.period==='30d'?all:data.queryLearning('7d',child.classId,'all',child.id,true);
    const today = data.timelineRows(data.learningOnDay(all,state.day));
    const mistakes = data.reportMistakes(all,state.day);
    const corrected = mistakes.filter(row=>row.correction).length;
    const subjects = data.reportSubjects(current);
    const summary = metrics([[new Set(current.activities.map(row=>row.day)).size+' 天','有学习记录'],[current.activities.length+' 项','学习活动'],[subjects.length+' 科','有记录']]);
    const date = `<div class="lr-preview-date"><strong>${data.learningReportDays[state.day]}</strong><select aria-label="回看日期" onchange="learningPrototype.day(this.value)">${data.learningReportDays.map((value,i)=>`<option value="${i}" ${state.day===i?'selected':''}>${i===0?'今天':value}</option>`).join('')}</select></div>`;
    const tabs = state.detail==='home'?`<div class="lr-preview-tabs">${button('总览',"tab('overview')",state.tab==='overview')}${button('周报',"tab('week')",state.tab==='week')}</div>`:link('‹ 返回学情',"detail('home')");
    const correctionLabel = `${corrected} 道有订正记录 · ${mistakes.length-corrected} 道暂无订正记录`;
    let body;
    if(state.detail==='mistakes'){
      body=date+panel('错题与订正',`<h2>${mistakes.length} 道首次答错</h2><p>${correctionLabel}</p>`,true)+mistakes.map((item,i)=>{
        const expanded=state.mistakeId===item.id||!state.mistakeId&&i===0;
        return panel(esc(item.knowledge),`<p class="lr-preview-muted">${esc(item.time)} · ${esc(item.title)} · ${item.correction?'有订正记录':'暂无订正记录'}</p>`+
          link(expanded?'收起原题与作答':'查看原题与作答',`mistake('${esc(item.id)}',${expanded})`)+
          (expanded?evidence(item)+`<p>参考答案：${esc(item.reference)}</p>`+(item.correction?`<p>订正：${esc(item.correction.answer)} · ${esc(item.correction.result)}</p>`:''):''));
      }).join('');
    }else if(state.detail==='child'){
      const chosen=subjects.filter(row=>state.subject==='all'||row.subject===state.subject);
      body=`<div class="lr-preview-tabs">${button('近 7 天',"period('7d')",state.period==='7d')}${button('近 30 天',"period('30d')",state.period==='30d')}</div>`+
        panel('孩子整体学情',summary,true)+`<div class="lr-preview-subjects">${button('全部学科',"subject('all')",state.subject==='all')}${subjects.map(row=>button(esc(row.subject),`subject('${esc(row.subject)}')`,state.subject===row.subject)).join('')}</div>`+
        chosen.map(row=>panel(`${esc(row.subject)} · ${row.count} 项活动`,`<p>${esc(row.contents)}</p>${row.first?`<p>首次答对 ${row.firstCorrect} / ${row.first} 题次</p>`:''}${row.corrections?`<p>订正答对 ${row.correctionCorrect} / ${row.corrections} 次</p>`:''}`)).join('')+
        panel('学习记录',records(data.timelineRows(current).filter(row=>state.subject==='all'||row.subject===state.subject)));
    }else if(state.detail==='today'){
      body=date+panel('学习记录',records(today,true));
    }else if(state.tab==='week'){
      const report=data.queryLearning('7d',child.classId,'all',child.id,true);
      const week=data.reportWeeklyComparison(report);
      const pair=week?.pairs[0];
      body='<p class="lr-preview-muted">'+data.learningReportDays[6]+' 至 '+data.learningReportDays[0]+'</p>'+
        (pair?panel(week.label==='找整体'&&!pair.beforeCorrect&&pair.afterCorrect?'找整体，这次找对了':esc(week.label)+'的变化',
          '<div class="lr-step-comparison">'+[[week.beforeDate,pair.beforeCorrect],[week.afterDate,pair.afterCorrect]].map(([date,correct])=>'<div><strong>'+esc(date)+'</strong><small>'+esc(week.label)+'</small><b class="'+(correct?'lr-step-good':'')+'">'+(correct?'正确':'有误')+'</b></div>').join('')+'</div>'+
          '<div class="lr-whole-result"><span>整题结果</span><strong>'+esc(pair.before.result===pair.after.result?'两次均'+pair.after.result.replace(/^整题/,''):pair.before.result+' → '+pair.after.result)+'</strong></div>'+
          link(state.compare?'收起原题与作答':'两次原题与作答','toggleComparison()')+(state.compare?'<div class="lr-week-evidence"><small>'+esc(week.beforeDate)+'</small>'+evidence(pair.before)+'<small>'+esc(week.afterDate)+'</small>'+evidence(pair.after)+'</div>':'')+
          (week.label==='找整体'?'<details class="lr-parent-talk"><summary>一起聊聊</summary><p>请孩子挑一道做过的题，说说题里哪个量是整体，为什么这样列式。</p></details>':''),true):
          panel('本周学习记录','<p>本周有 '+report.activities.length+' 项学习活动，暂无两次可比较的作答。</p>'))+
        panel('整体学情',link('各科学习与作答',"detail('child')"));
    }else{
      const label=state.day===0?'今日':'当天';
      body=date+panel(label+'学习',records(today.slice(0,2),true),true,link('全部'+today.length+'项',"detail('today')"))+
        panel(label+'错题','<div class="lr-mistake-metrics">'+link('<strong>'+mistakes.length+' 道</strong><small>首次答错</small>',"detail('mistakes')")+link('<strong>'+corrected+' 道</strong><small>有订正记录</small>',"detail('mistakes')")+'</div>')+
        panel('整体学情',summary+link('各科学习与作答',"detail('child')"));
    }
    return `<div class="lp-page pl-page lr-preview lr-preview-parent"><p class="lr-preview-muted">演示数据 · 截至 ${data.learningReportDays[0]}</p>${tabs}${body}${activitySheet(all)}</div>`;
  }
  const refresh=()=>window.parentPrototype?.render();
  return {
    getDemoContext:()=>({...state}), renderParent,
    tab(tab){if(['overview','week'].includes(tab)){state.tab=tab;state.detail='home';state.compare=false;state.activityId='';refresh();}},
    detail(detail){if(['home','today','mistakes','child'].includes(detail)){state.detail=detail;state.mistakeId='';state.subject='all';state.activityId='';refresh();}},
    day(value){const day=Number(value);if(Number.isInteger(day)&&day>=0&&day<data.learningReportDays.length){state.day=day;state.mistakeId='';state.activityId='';refresh();}},
    period(period){if(['7d','30d'].includes(period)){state.period=period;state.subject='all';state.activityId='';refresh();}},
    subject(subject){state.subject=subject;state.activityId='';refresh();},
    mistake(id,expanded){state.mistakeId=expanded?'closed':id;refresh();},
    toggleComparison(){state.compare=!state.compare;refresh();},
    activity(id){state.activityId=id;refresh();},
    resetDetail(){window.guardianLearning?.reset();Object.assign(state,{tab:'overview',detail:'home',subject:'all',activityId:'',mistakeId:'',compare:false});},
  };
})();

/* 家长学情：合入既有家长模块，共用宿主身份、顶部返回与底部导航。 */
window.guardianLearning = (() => {

'use strict';
const records=[
{id:'P1',date:'2026-11-27',time:'19:00',subject:'数学',type:'视频',title:'分数应用题',summary:'观看至60%',progress:60},
{id:'P2',date:'2026-11-29',time:'19:10',subject:'语文',type:'阅读',title:'春',summary:'阅读了课文《春》'},
{id:'P3',date:'2026-12-02',time:'18:30',subject:'语文',type:'习作',title:'运动会',summary:'提交了习作初稿'},
{id:'P4',date:'2026-12-03',time:'19:20',subject:'数学',type:'视频',title:'分数应用题',summary:'本节视频已看完',progress:100},
{id:'R1',date:'2026-12-04',time:'18:10',subject:'数学',type:'原答',title:'分数应用题 · 第3题',summary:'原答错误',chain:'math',answer:'60×¾＝45元'},
{id:'R2',date:'2026-12-05',time:'19:00',subject:'语文',type:'阅读',title:'春',summary:'阅读了课文《春》'},
{id:'R3',date:'2026-12-06',time:'18:30',subject:'英语',type:'原答',title:'一般现在时 · 第2题',summary:'原答错误',chain:'english'},
{id:'R4',date:'2026-12-07',time:'19:10',subject:'数学',type:'视频',title:'分数应用题',summary:'观看至60%',progress:60},
{id:'R5',date:'2026-12-08',time:'18:50',subject:'语文',type:'习作修改',title:'运动会',summary:'林老师看到了习作的具体变化',comment:'交接棒的动作比上一稿具体了，能看到你先伸手、再接棒。'},
{id:'R6',date:'2026-12-09',time:'19:20',subject:'英语',type:'订正',title:'一般现在时 · 第2题',summary:'第2题还需订正',chain:'english',correctionResult:'incorrect',comment:'第2题再检查一下：主语是she，动词应该怎样变化？'},
{id:'R7',date:'2026-12-10',time:'18:05',subject:'数学',type:'订正',title:'分数应用题 · 第3题',summary:'求原价这道题，这次订正答对了',chain:'math',correctionResult:'correct',answer:'60÷¾＝80元'},
{id:'R9',date:'2026-12-10',time:'20:25',subject:'数学',type:'练习',title:'分数应用题练习',summary:'作答3题，尝试5次'},
{id:'R8',date:'2026-12-10',time:'20:00',subject:'英语',type:'视频',title:'一般现在时',summary:'本节视频已看完',progress:100}
];
const fullRecords=[
{id:'F1',date:'2026-12-10',time:'16:30',subject:'数学',type:'原答',title:'分数练习 · 第4题',summary:'原答错误',chain:'full-pending',sampleChain:'pending',answer:'3/5＋1/4＝4/9'},
{id:'F2',date:'2026-12-10',time:'18:50',subject:'数学',type:'订正',title:'分数练习 · 第4题',summary:'已提交订正，待老师核对',chain:'full-pending',sampleChain:'pending',correctionResult:'pending',answer:'3/5＋1/4＝12/20＋5/20＝17/20'},
{id:'F3',date:'2026-12-09',time:'17:30',subject:'英语',type:'原答',title:'一般现在时 · 第4题',summary:'原答错误',chain:'full-english',sampleChain:'english',answer:'He play football on Sundays.'},
{id:'F4',date:'2026-12-10',time:'19:05',subject:'英语',type:'订正',title:'一般现在时 · 第4题',summary:'本次仍需订正',chain:'full-english',sampleChain:'english',correctionResult:'incorrect',answer:'He playing football on Sundays.',comment:'再想一想：主语是He，一般现在时的动词需要怎样变化？'},
{id:'F5',date:'2026-12-10',time:'19:20',subject:'语文',type:'阅读',title:'春 · 课文阅读',summary:'阅读了课文《春》'},
{id:'F6',date:'2026-12-10',time:'19:35',subject:'语文',type:'习作修改',title:'校园一角',summary:'林老师：补充观察细节后，景物描写更具体了',comment:'补充了叶片的形状和风吹过的变化，比上一稿更具体了。',writing:{original:'校园里有一棵树，非常漂亮。我喜欢在树下玩。',revised:'操场边的银杏树铺开扇形的叶片。风一吹，金黄的叶子轻轻晃动，树下的影子也跟着摇起来。'}},
{id:'F7',date:'2026-12-10',time:'20:10',subject:'数学',type:'视频',title:'分数加减法',summary:'观看至60%',progress:60}
];
const fullAttempts=[{id:'FA1',date:'2026-12-10',time:'16:30',question:'full-pending',record:'F1',kind:'首次作答'},{id:'FA2',date:'2026-12-10',time:'18:50',question:'full-pending',record:'F2',kind:'订正作答'},{id:'FA3',date:'2026-12-09',time:'17:30',question:'full-english',record:'F3',kind:'首次作答'},{id:'FA4',date:'2026-12-10',time:'19:05',question:'full-english',record:'F4',kind:'订正作答'}];
const fullAiSessions=[{id:'FS1',date:'2026-12-10',time:'16:40',question:'full-pending'},{id:'FS2',date:'2026-12-10',time:'18:35',question:'full-pending'},{id:'FS3',date:'2026-12-10',time:'18:55',question:'full-english'}];
const $=id=>id==='view'?document.querySelector('.parent-main'):document.getElementById(id), fmt=d=>d.slice(5).replace('-','/'), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateAdd=(d,n)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const base=(scenario='current')=>({scenario,page:'home',tab:scenario==='ordinary'?'week':'overview',date:scenario==='ordinary'?'2026-12-03':scenario==='quiet'?'2026-12-11':'2026-12-10',weekEnd:scenario==='ordinary'?'2026-12-03':'2026-12-10',period:7,subject:'全部',scroll:0});
let state=base(window.location?.search?.includes('learnSample=full')?'full':'current');let stack=[];let activeIndex=0;
const observation=()=>state.scenario==='pending'?'2026-12-10T18:10':state.scenario==='ordinary'?'2026-12-03T23:59':state.scenario==='quiet'?'2026-12-11T20:30':'2026-12-10T20:30';
const available=()=>state.scenario==='empty'?[]:[...records,...(state.scenario==='full'?fullRecords:[])].filter(r=>r.date+'T'+r.time<=observation()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const periodRows=(start,end)=>available().filter(r=>r.date>=start&&r.date<=end);
const summary=r=>r.id==='R7'&&state.scenario==='pending'?'这道题已提交订正，待老师核对':r.summary;
const link=(text,action,attrs='')=>`<button class="link" data-gl-action="${action}" ${attrs}>${text}<span aria-hidden="true">›</span></button>`;
const openLink=(r,text)=>link(text,'record',`data-id="${r.id}"`);
const notice=t=>`<div class="notice">${t}</div>`;
const navigation=()=>({detail:state.page!=='home',title:({ledger:'学习记录',overall:'整体学情',practiceRecords:state.metricKind==='ai'?'AI1对1解题记录':'作答记录',mistakes:state.mistakeKind==='corrections'?'订正记录':'新增错题',detail:detailTitle()}[state.page])||'学习报告'});
function redraw(){window.parentPrototype?.render();}
function go(patch){stack.push({...state,scroll:$('view')?.scrollTop||0});state={...state,...(patch.page==='ledger'?{contentType:null}:{}),...patch,scroll:0};redraw();}
function back(){if(stack.length){state=stack.pop();redraw();}}
function change(patch){if(Object.entries(patch).every(([key,value])=>state[key]===value))return;state={...state,...patch,scroll:0};redraw();}
function reset(scenario='current'){state=base(scenario);stack=[];}
const reportEnd=()=>state.rangeEnd||observation().slice(0,10);
const validDay=date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&date>='2026-11-27'&&date<=observation().slice(0,10)&&!Number.isNaN(Date.parse(date+'T12:00:00Z'));
function setDay(date){if(validDay(date))change({date});else if($('gl-day'))$('gl-day').value=state.date;}

// Explicit prototype events: attempts and AI sessions are distinct from activity summaries.
const practiceQuestions={'full-pending':{subject:'数学',title:'分数练习 · 第4题'},'full-english':{subject:'英语',title:'一般现在时 · 第4题'},math:{subject:'数学',title:'分数应用题 · 第3题'},english:{subject:'英语',title:'一般现在时 · 第2题'},d1:{subject:'数学',title:'分数练习 · 第1题'},d2:{subject:'数学',title:'分数练习 · 第2题'},d3:{subject:'数学',title:'分数练习 · 第3题'}};
const attemptEvents=[
{id:'A1',date:'2026-12-04',time:'18:10',question:'math',record:'R1',kind:'首次作答'},
{id:'A2',date:'2026-12-06',time:'18:30',question:'english',record:'R3',kind:'首次作答'},
{id:'A3',date:'2026-12-09',time:'19:20',question:'english',record:'R6',kind:'订正作答'},
{id:'A4',date:'2026-12-10',time:'18:05',question:'math',record:'R7',kind:'订正作答'},
{id:'A5',date:'2026-12-10',time:'20:10',question:'d1',record:'R9',kind:'首次作答'},
{id:'A6',date:'2026-12-10',time:'20:13',question:'d1',record:'R9',kind:'再次作答'},
{id:'A7',date:'2026-12-10',time:'20:16',question:'d2',record:'R9',kind:'首次作答'},
{id:'A8',date:'2026-12-10',time:'20:20',question:'d2',record:'R9',kind:'再次作答'},
{id:'A9',date:'2026-12-10',time:'20:25',question:'d3',record:'R9',kind:'首次作答'}];
const aiSolutionEvents=[
{id:'S1',date:'2026-12-06',time:'18:45',question:'english'},
{id:'S2',date:'2026-12-09',time:'19:05',question:'english'},
{id:'S3',date:'2026-12-10',time:'17:40',question:'math'},
{id:'S4',date:'2026-12-10',time:'17:55',question:'math'},
{id:'S5',date:'2026-12-10',time:'20:06',question:'d1'}];
function metricEvents(kind,start,end){
 if(state.scenario==='empty')return [];
 const source=kind==='ai'?[...aiSolutionEvents,...(state.scenario==='full'?fullAiSessions:[])]:[...attemptEvents,...(state.scenario==='full'?fullAttempts:[])],unique=new Map();
 for(const e of source)if(e.date>=start&&e.date<=end&&e.date+'T'+e.time<=observation())unique.set(e.id,e);
 return [...unique.values()].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
}
function practiceSummary(start,end,weekly=false){
 const attempts=metricEvents('attempts',start,end),ai=metricEvents('ai',start,end),rows=periodRows(start,end),isToday=start===observation().slice(0,10);
 const title=weekly?(end===observation().slice(0,10)?'本周的学习':'本期的学习'):(isToday?'今天的学习':fmt(start)+'的学习');
 const items=[{kind:'attempts',label:'作答',number:new Set(attempts.map(e=>e.question)).size,unit:'题',secondary:'尝试'+attempts.length+'次',aria:'查看作答记录：作答'+new Set(attempts.map(e=>e.question)).size+'题，尝试'+attempts.length+'次',count:attempts.length},{kind:'ai',label:'AI1对1解题',number:ai.length,unit:'次',secondary:'涉及'+new Set(ai.map(e=>e.question)).size+'题',aria:'查看AI1对1解题记录：解题'+ai.length+'次，涉及'+new Set(ai.map(e=>e.question)).size+'题',count:ai.length}];
 const all=rows.length?link('全部 '+rows.length+'项',weekly?'weekly':'daily','aria-label="查看'+(weekly?'本期':'当天')+'全部记录'+rows.length+'项"'+(weekly?'':' data-date="'+start+'"')):'';
 return '<section class="card gl-practice-summary gl-reading-summary"><div class="gl-panel-heading"><h2>'+title+'</h2>'+all+'</div>'+(weekly?'<p class="gl-scope-line">'+new Set(rows.map(r=>r.date)).size+'天有记录 · '+new Set(rows.map(r=>r.subject)).size+'科学习</p>':'')+items.map(item=>{const content='<span class="gl-paired-label">'+item.label+'</span><span class="gl-paired-values"><span><strong>'+item.number+'</strong>'+item.unit+'</span><span class="gl-paired-secondary">'+item.secondary+'</span></span>'+(item.count?'<span class="gl-card-arrow" aria-hidden="true">›</span>':'');return item.count?'<button type="button" class="gl-paired-metric" data-gl-action="practiceRecords" data-kind="'+item.kind+'" data-start="'+start+'" data-end="'+end+'" aria-label="'+item.aria+'">'+content+'</button>':'<div class="gl-paired-metric gl-paired-empty">'+content+'</div>';}).join('')+'</section>';
}
function reportCore(start,end,weekly=false){
 const rows=periodRows(start,end);
 return practiceSummary(start,end,weekly)+mistakesCard(rows.filter(r=>r.type==='原答'),rows.filter(r=>r.type==='订正'),start,end)+contentOverview(start,end)+teacherFeedback(rows,start,end);
}
function teacherFeedback(rows,start,end){
 const feedback=rows.filter(r=>r.type.includes('习作')&&r.comment).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
 if(!feedback.length)return '';
 return '<section class="card gl-feedback-panel"><div class="gl-panel-heading"><h2>教师反馈</h2>'+(feedback.length>2?link('全部 '+feedback.length+'条','contentRecords','data-type="教师反馈" data-start="'+start+'" data-end="'+end+'"'):'')+'</div>'+feedback.slice(0,2).map(r=>'<button type="button" class="gl-feedback-row" data-gl-action="record" data-id="'+r.id+'" aria-label="查看习作与反馈：'+esc(r.subject+' · '+r.title)+'"><span class="gl-feedback-object"><strong>'+esc(r.subject+' · '+r.title)+'</strong><span class="gl-card-arrow" aria-hidden="true">›</span></span><blockquote>“'+esc(r.comment)+'”</blockquote><span class="meta">林老师 · '+fmt(r.date)+' '+r.time+' · 习作修改反馈</span></button>').join('')+'</section>';
}

function practiceRecords(){
 const ai=state.metricKind==='ai',events=metricEvents(state.metricKind,state.start,state.end),questions=[...new Set(events.map(e=>e.question))];
 return '<div class="dateheading">'+(state.start===state.end?fmt(state.start):fmt(state.start)+'—'+fmt(state.end))+' · '+(ai?events.length+'次解题，涉及'+questions.length+'题':questions.length+'题，尝试'+events.length+'次')+'</div><p class="gl-metric-scope">'+(ai?'同题再次发起有效解题计为新一次；会话内追问不重复计次。':'包含有效原答、订正和再次作答；网络重试不重复计次。')+'</p>'+questions.map(id=>{const q=practiceQuestions[id],ee=events.filter(e=>e.question===id);return '<section class="card gl-event-group"><h2>'+esc(q.subject+' · '+q.title)+'</h2><p class="meta">'+ee.length+(ai?'次AI1对1解题':'次作答尝试')+'</p>'+ee.map(e=>'<div class="gl-event-row"><span>'+fmt(e.date)+' '+e.time+'</span><span>'+(ai?'AI1对1解题':e.kind)+'</span></div>').join('')+(!ai&&['math','english'].includes(id)?link('查看原答与订正','record','data-id="'+ee[0].record+'"'):'')+'</section>';}).join('')+(!events.length?empty('当前范围暂无记录','可返回更换日期或周期。'):'');
}

function dayPicker(){
 const today=observation().slice(0,10),label=state.date===today?'今天':Number(state.date.slice(5,7))+'月'+Number(state.date.slice(8))+'日';
 return `<label class="gl-filter-control"><span>${label}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 6 3 3 3-3"/></svg><input aria-label="回看日期" type="date" min="2026-11-27" max="${today}" value="${state.date}" id="gl-day"></label>`;
}
function weekPicker(){
 const latest=observation().slice(0,10),ends=[];
 for(let end=latest;end>='2026-12-03';end=dateAdd(end,-7))ends.push(end);
 if(!ends.includes(state.weekEnd))ends.push(state.weekEnd);
 return `<label class="gl-filter-control gl-week-filter"><span>${fmt(dateAdd(state.weekEnd,-6))}—${fmt(state.weekEnd)}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 6 3 3 3-3"/></svg><select aria-label="选择周报周期" id="gl-week">${ends.sort().reverse().map(end=>`<option value="${end}" ${end===state.weekEnd?'selected':''}>${fmt(dateAdd(end,-6))}—${fmt(end)}${end===latest?'（本周）':''}</option>`).join('')}</select></label>`;
}
function reportToolbar(){return `<div class="gl-report-toolbar"><nav class="gl-segment-tabs" role="tablist" aria-label="学习报告页签"><button data-gl-action="tab" data-tab="overview" role="tab" aria-selected="${state.tab==='overview'}">总览</button><button data-gl-action="tab" data-tab="week" role="tab" aria-selected="${state.tab==='week'}">周报</button></nav>${state.tab==='overview'?dayPicker():weekPicker()}</div>`;}
function empty(text='这一天暂无学习记录',desc='可以换一个日期继续查看。'){return `<section class="card empty"><h2>${text}</h2><p>${desc}</p></section>`;}
function row(r){return `<button type="button" class="ledger-item" data-gl-action="record" data-id="${r.id}"><span class="meta">${esc(r.subject)} · ${esc(r.type)} · ${r.time}</span><span class="gl-card-heading"><strong>${esc(r.title)}</strong><span class="gl-card-arrow" aria-hidden="true">›</span></span><span class="meta">${esc(summary(r))}</span></button>`;}
function featured(r,weekly=false){
 const title=r.comment?summary(r):r.title,intent=r.id==='R5'?'查看习作与反馈':'查看学习记录';
 const content=r.comment?`<span class="quote">“${esc(r.comment)}”</span><span class="gl-card-note">林老师 · 本次修改反馈</span>`:`<span class="details">${esc(summary(r))}</span>`;
 return `<button type="button" class="card gl-record-card" data-gl-action="record" data-id="${r.id}" aria-label="${esc(intent+'：'+r.subject+' · '+title)}"><span class="kicker">${esc(r.subject)} · ${fmt(r.date)} ${r.time}</span><span class="gl-card-heading"><strong class="gl-card-title">${esc(title)}</strong><span class="gl-card-arrow" aria-hidden="true">›</span></span>${content}</button>`;
}
function selectedRows(rows){const rank=r=>r.id==='R7'&&state.scenario!=='pending'?0:r.id==='R5'?0:r.comment||r.type==='订正'?1:2;return [...rows].sort((a,b)=>rank(a)-rank(b)||(b.date+b.time).localeCompare(a.date+a.time)).slice(0,3);}
function overallCard(end=observation().slice(0,10),weekly=false){
 const rows=periodRows(dateAdd(end,-6),end);
 if(!weekly)return overviewSubjects(rows,end);
 return `<button type="button" class="card gl-overall-card" data-gl-action="overall" aria-label="${weekly?'查看本期各科学习与作答':'查看整体学情'}"><span class="gl-card-heading"><strong class="gl-block-title">${weekly?'本期概况':'整体学情'}</strong><span class="meta">${weekly?'7天':'近7天'}</span><span class="gl-card-arrow" aria-hidden="true">›</span></span>${weekly?'':`<span class="gl-card-note">${fmt(dateAdd(end,-6))}—${fmt(end)}</span>`}<span class="statgrid"><span><strong>${new Set(rows.map(r=>r.date)).size}</strong><span>有记录天数</span></span><span><strong>${rows.length}</strong><span>学习活动</span></span><span><strong>${new Set(rows.map(r=>r.subject)).size}</strong><span>涉及学科</span></span></span></button>`;
}
function correctionStats(rows){
 const latest=new Map();
 for(const r of rows.filter(x=>x.type==='订正')){const key=r.originalAttemptId||r.chain||r.id,old=latest.get(key);if(!old||(r.date+r.time)>(old.date+old.time))latest.set(key,r);}
 const items=[...latest.values()],confirmed=items.filter(r=>!(r.id==='R7'&&state.scenario==='pending'));
 const correct=confirmed.filter(r=>r.correctionResult==='correct').length,remaining=confirmed.filter(r=>r.correctionResult==='incorrect').length;
 return {questions:items.length,pending:items.length-correct-remaining,correct,remaining};
}
function mistakesCard(originals,corrections,start=state.date,end=state.date,compact=false){
 const stats=correctionStats(corrections),originalCount=new Set(originals.map(r=>r.id)).size;
 const row=(label,count,kind)=>count?`<button type="button" class="gl-mistake-row" data-gl-action="mistakeType" data-kind="${kind}" data-start="${start}" data-end="${end}" aria-label="查看${label}${count}道题"><span>${label}</span><span><strong>${count}</strong>道<span class="gl-card-arrow" aria-hidden="true">›</span></span></button>`:`<div class="gl-mistake-row gl-mistake-empty"><span>${label}</span><span>0道</span></div>`;
 const progress=[stats.correct?'已确认改对'+stats.correct+'道':'',stats.remaining?'还需订正'+stats.remaining+'道':'',stats.pending?'待核对'+stats.pending+'道':''].filter(Boolean).join(' · ');
 if(compact)return `<div class="gl-summary-corrections">${row('订正题目',stats.questions,'corrections')}${progress?`<p class="gl-correction-progress">${progress}</p>`:''}${row('新增错题',originalCount,'originals')}</div>`;
 return `<section class="card gl-mistakes-card"><div class="gl-card-heading"><h2>错题与订正</h2><span class="meta">${start===end?fmt(start):'本期'}</span></div>${row('新增错题',originalCount,'originals')}${row('订正题目',stats.questions,'corrections')}${progress?`<p class="gl-correction-progress">${progress}</p>`:''}</section>`;
}
function subjectIcon(subject){return `<span class="gl-subject-symbol" data-subject="${subject}" aria-hidden="true">${subject.slice(0,1)}</span>`;}
function correctionProgress(rows){const stats=correctionStats(rows);return [stats.correct?'已确认改对'+stats.correct+'道':'',stats.remaining?'还需订正'+stats.remaining+'道':'',stats.pending?'待核对'+stats.pending+'道':''].filter(Boolean).join(' · ');}
function dailyLearning(rows,date){
 if(!rows.length)return empty();
 const subjects=[...new Set(rows.map(r=>r.subject))],entries=[];
 for(const subject of subjects){
  const rr=rows.filter(r=>r.subject===subject),corrections=rr.filter(r=>r.type==='订正'),originals=rr.filter(r=>r.type==='原答');
  if(corrections.length)entries.push({subject,kind:'corrections',title:'订正'+correctionStats(corrections).questions+'道题',description:correctionProgress(corrections),time:[...corrections].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0].time,rank:0,count:correctionStats(corrections).questions});
  if(originals.length)entries.push({subject,kind:'originals',title:'作答'+originals.length+'道题',description:'原答有误'+originals.length+'道',time:[...originals].sort((a,b)=>b.time.localeCompare(a.time))[0].time,rank:1,count:originals.length});
 }
 for(const r of rows.filter(r=>!r.chain))entries.push({subject:r.subject,title:r.title,description:r.type==='视频'?(r.progress===100?'视频已看完':'视频观看至'+r.progress+'%'):summary(r),time:r.time,rank:r.comment?0:2,record:r});
 entries.sort((a,b)=>a.rank-b.rank||b.time.localeCompare(a.time));
 const originals=rows.filter(r=>r.type==='原答'),isToday=date===observation().slice(0,10);
 return `<section class="card gl-daily-card"><div class="gl-panel-heading"><h2>${isToday?'今天的学习':fmt(date)+'的学习'}</h2>${link('全部 '+rows.length+'项','daily',`data-date="${date}"`)}</div><p class="gl-scope-line">${subjects.join('、')} · ${rows.length}项学习记录</p><div class="gl-daily-rows">${entries.slice(0,3).map(entry=>{const r=entry.record,action=r?'record':'mistakeType',attrs=r?`data-id="${r.id}"`:`data-kind="${entry.kind}" data-subject="${entry.subject}" data-start="${date}" data-end="${date}"`,label=r?'查看学习记录：'+r.subject+' · '+r.title:'查看'+(entry.kind==='corrections'?'订正题目':'新增错题')+entry.count+'道题';return `<button type="button" class="gl-daily-row" data-gl-action="${action}" ${attrs} aria-label="${esc(label)}">${subjectIcon(entry.subject)}<span class="gl-daily-row-content"><span class="gl-daily-row-title">${esc(entry.kind?entry.subject+' · '+entry.title:entry.title)}</span><span class="gl-daily-row-description">${esc(entry.description)}</span></span><span class="gl-row-end"><span>${entry.time}</span><span class="gl-card-arrow" aria-hidden="true">›</span></span></button>`;}).join('')}</div>${!originals.length?'<div class="gl-daily-footer"><span>新增错题 0道</span></div>':''}</section>`;
}
function subjectSummary(rows){
 const count=type=>rows.filter(r=>r.type===type).length,parts=[];
 if(count('练习'))parts.push('练习'+count('练习')+'项');
 if(count('原答'))parts.push('作答'+count('原答')+'项');
 if(count('订正'))parts.push('订正'+correctionStats(rows).questions+'道');
 if(count('视频'))parts.push('视频'+count('视频')+'项');
 if(count('阅读'))parts.push('阅读'+count('阅读')+'项');
 const writing=rows.filter(r=>r.type.includes('习作')).length;if(writing)parts.push('习作'+writing+'项');
 return parts.join(' · ');
}
function overviewSubjects(rows,end,weekly=false){
 const start=dateAdd(end,-6),subjects=['数学','语文','英语'].filter(subject=>rows.some(r=>r.subject===subject));
 return `<section class="card gl-week-distribution"><div class="gl-panel-heading"><h2>${weekly?'各科学习分布':'近7天学习'}</h2>${link('查看全部','overall',weekly?'aria-label="查看本期各科学习与作答"':'aria-label="查看整体学情"')}</div><p class="gl-scope-line">${fmt(start)}—${fmt(end)}</p>${weekly?'':`<div class="gl-period-metrics"><span><strong>${new Set(rows.map(r=>r.date)).size}</strong><span>有记录天数</span></span><span><strong>${rows.length}</strong><span>学习活动</span></span><span><strong>${subjects.length}</strong><span>涉及学科</span></span></div>`}${subjects.length?'<div class="gl-subject-distribution">'+subjects.map(subject=>{const rr=rows.filter(r=>r.subject===subject);return `<button type="button" class="gl-distribution-row" data-gl-action="overviewSubject" data-subject="${subject}" data-start="${start}" data-end="${end}" aria-label="查看${weekly?'本期':'近7天'}${subject}记录">${subjectIcon(subject)}<span class="gl-daily-row-content"><span class="gl-distribution-title">${subject}<span>${rr.length}项活动</span></span><span class="gl-daily-row-description">${subjectSummary(rr)}</span></span><span class="gl-card-arrow" aria-hidden="true">›</span></button>`;}).join('')+'</div>':'<p class="meta">当前时段暂无学习记录。</p>'}</section>`;
}
function contentOverview(start,end){
 const rows=periodRows(start,end),types=[['视频','视频学习'],['阅读','课文阅读'],['习作','习作与修改']];
 return '<section class="card gl-content-overview"><h2>学习内容</h2>'+types.map(([type,label])=>{const rr=rows.filter(r=>type==='习作'?r.type.includes('习作'):r.type===type),description=type==='视频'?([rr.filter(r=>r.progress===100).length+'项已看完',rr.filter(r=>r.progress<100).length+'项观看中'].join(' · ')):type==='阅读'?[...new Set(rr.map(r=>r.title.replace(' · 课文阅读','')))].slice(0,2).join('、'):rr.filter(r=>r.comment).length+'项有教师反馈';const body='<span class="gl-daily-row-content"><strong>'+label+'</strong><span class="gl-daily-row-description">'+(rr.length?description:'本期暂无记录')+'</span></span><span class="gl-content-count">'+rr.length+'项'+(rr.length?'<span class="gl-card-arrow" aria-hidden="true">›</span>':'')+'</span>';return rr.length?'<button class="gl-content-row" data-gl-action="contentRecords" data-type="'+type+'" data-start="'+start+'" data-end="'+end+'" aria-label="查看'+label+rr.length+'项">'+body+'</button>':'<div class="gl-content-row gl-content-empty">'+body+'</div>';}).join('')+'</section>';
}
function sampleQuestionDetail(r){
 const rows=available().filter(x=>x.sampleChain===r.sampleChain),original=rows.find(x=>x.type==='原答'),allCorrections=rows.filter(x=>x.type==='订正'),correction=allCorrections.filter(x=>x.date<=state.asOf).at(-1),pending=correction?.correctionResult==='pending';
 const prompt=r.sampleChain==='pending'?'计算：3/5＋1/4，写出计算过程。':'用play的适当形式填空：He ___ football on Sundays.';
 const status=!correction?'原答错误':pending?'已提交订正，待老师核对':'本次仍错，还需订正';
 return '<div class="gl-detail-heading"><h2>'+esc(r.title)+'</h2><p class="meta">李涵 · 截至 '+fmt(state.asOf)+'</p><span class="gl-result '+(pending?'pending':'bad')+'">'+status+'</span></div><section class="card"><h2>原题</h2><div class="details">'+prompt+'</div></section><section class="card gl-answer-chain"><div class="gl-attempt"><h3>原答</h3><p class="meta">'+fmt(original.date)+' '+original.time+'</p><div class="answer">'+esc(original.answer)+'</div></div>'+(correction?'<div class="gl-attempt"><h3>本次订正</h3><p class="meta">'+fmt(correction.date)+' '+correction.time+'</p><div class="answer">'+esc(correction.answer)+'</div>'+(pending?'<p class="meta">已提交，判定结果尚待确认。</p>':'<div class="gl-teacher-feedback"><p class="meta">陈老师 · '+fmt(correction.date)+'核对</p><blockquote class="quote">'+esc(correction.comment)+'</blockquote></div>')+'</div>':'<p class="meta">截至所选日期，暂无关联订正记录。</p>')+'</section>'+(!correction&&allCorrections.length?link('查看最新订正进展','latest','data-id="'+r.id+'"'):'');
}
function overview(){
 const rows=periodRows(state.date,state.date),today=observation().slice(0,10),last=available().filter(r=>r.date<=state.date).at(-1)?.date;
 const recent=!rows.length&&state.date===today&&last?notice('今天还没有新记录，下方回看'+fmt(last)+'的学习。')+dailyLearning(periodRows(last,last),last):'';
 return (state.date!==today?'<div class="gl-history-action"><button data-gl-action="today">回到今天</button></div>':'')+reportCore(state.date,state.date)+recent+(!rows.length&&!recent&&last?link('查看最近有记录的一天','lastday','data-date="'+last+'"'):'')+overallCard();
}

function week(){
 const start=dateAdd(state.weekEnd,-6),rows=periodRows(start,state.weekEnd);
 return reportCore(start,state.weekEnd,true)+overviewSubjects(rows,state.weekEnd,true);
}

function ledger(){
 const rows=periodRows(state.start,state.end).filter(r=>(state.subject==='全部'||r.subject===state.subject)&&(!state.contentType||(state.contentType==='教师反馈'?r.type.includes('习作')&&r.comment:state.contentType==='习作'?r.type.includes('习作'):r.type===state.contentType))).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
 const dates=[...new Set(rows.map(r=>r.date))];
 return `<div class="dateheading">${state.start===state.end?fmt(state.start):fmt(state.start)+'—'+fmt(state.end)} · ${state.contentType?state.contentType+' · ':''}${rows.length}项记录</div>${chips()}${rows.length?dates.map(date=>`<section class="card gl-day-group"><h2 class="dayhead">${fmt(date)}</h2>${rows.filter(r=>r.date===date).map(row).join('')}</section>`).join(''):empty('当前范围没有记录','试试其他学科或返回更换日期。')+(state.subject!=='全部'?link('查看全部学科','clearSubject'):'')}`;
}
function chips(){return `<div class="chips" aria-label="学科筛选">${['全部','数学','语文','英语'].map(s=>`<button data-gl-action="subject" data-subject="${s}" aria-pressed="${state.subject===s}" class="${state.subject===s?'selected':''}">${s}</button>`).join('')}</div>`;}
function overall(){const end=reportEnd(),start=dateAdd(end,-state.period+1),rows=periodRows(start,end);return `<div class="chips" aria-label="统计周期">${[7,30].map(n=>`<button data-gl-action="period" data-period="${n}" aria-pressed="${state.period===n}" class="${state.period===n?'selected':''}">近${n}天</button>`).join('')}</div><div class="dateheading">${fmt(start)}—${fmt(end)}</div>${start<'2026-11-27'?notice('可查记录从11/27开始，以下仅统计已覆盖记录。'):''}<section class="card"><h2>各科学习与作答</h2><div class="statgrid"><div><strong>${new Set(rows.map(r=>r.date)).size}</strong><span>天有记录</span></div><div><strong>${rows.length}</strong><span>项活动</span></div><div><strong>${new Set(rows.map(r=>r.subject)).size}</strong><span>科</span></div></div></section>${!rows.length?empty('当前时段暂无学习记录','可以切换统计周期，或返回查看其他日期。'):''}${['数学','语文','英语'].map(sub=>{const rr=rows.filter(r=>r.subject===sub),a=rr.filter(r=>r.type==='原答'),c=rr.filter(r=>r.type==='订正'),correct=c.filter(r=>r.correctionResult==='correct'&&!(r.id==='R7'&&state.scenario==='pending')).length,pending=c.filter(r=>!['correct','incorrect'].includes(r.correctionResult)||(r.id==='R7'&&state.scenario==='pending')).length;return rr.length?`<button type="button" class="card gl-subject-card" data-gl-action="subjectlist" data-subject="${sub}" aria-label="查看${sub}全部记录"><span class="gl-card-heading"><strong>${sub} · ${rr.length}项活动</strong><span class="gl-card-arrow" aria-hidden="true">›</span></span>${a.length?`<span class="gl-card-note">原答：答对0题次 / 共${a.length}题次</span>`:''}${c.length?`<span class="gl-card-note">${c.length-pending?'订正确认答对 '+correct+'/'+(c.length-pending)+' 次':'暂无已确认的订正结果'}${pending?' · 另1次待确认':''}</span>`:''}</button>`:''}).join('')}`;}
function mistakes(){
 const corrections=state.mistakeKind==='corrections',start=state.start||state.date,end=state.end||state.date,rows=periodRows(start,end).filter(r=>r.type===(corrections?'订正':'原答')&&(!state.mistakeSubject||r.subject===state.mistakeSubject));
 const questions=corrections?correctionStats(rows).questions:new Set(rows.map(r=>r.id)).size;
 return `<div class="dateheading">${start===end?fmt(start):fmt(start)+'—'+fmt(end)} · ${state.mistakeSubject?state.mistakeSubject+' · ':''}按发生时间</div><section class="card"><h2>${corrections?'订正题目':'新增错题'} · ${questions}道</h2>${corrections?`<p class="meta">共${rows.length}次订正提交</p>`:''}${rows.length?rows.map(row).join(''):'<p class="meta">当前范围没有相关记录</p>'}</section>`;
}
function chain(r){
 const isMath=r.chain==='math',original=records.find(x=>x.id===(isMath?'R1':'R3')),correction=records.find(x=>x.id===(isMath?'R7':'R6'));
 const has=correction.date<=state.asOf&&available().some(x=>x.id===correction.id),pending=has&&isMath&&state.scenario==='pending';
 const current=state.asOf===observation().slice(0,10),newer=correction.date>state.asOf&&available().some(x=>x.id===correction.id);
 const status=has?(pending?'待老师核对':isMath?'本次订正答对':'本次仍错，还需订正'):'原答错误';
 const tone=pending?'pending':has&&isMath?'good':'bad';
 return `<div class="gl-detail-heading"><h2>${isMath?'数学作业 · 第3题':'英语练习 · 第2题'}</h2><p class="meta">李涵 · ${current?'当前进展，截至':'历史快照，截至'} ${fmt(state.asOf)}${state.scenario==='pending'?' 18:10':''}</p><span class="gl-result ${tone}">${status}</span>${newer?link('查看最新订正进展','latest',`data-id="${r.id}"`):''}</div><section class="card"><h2>原题</h2><div class="details">${isMath?'一件衣服现价60元，是原价的3/4。原价是多少元？':'用go的适当形式填空：She ___ to school every day.'}</div></section><section class="card gl-answer-chain"><div class="gl-attempt"><div class="gl-attempt-heading"><h3>原答</h3><span class="bad">答错</span></div><p class="meta">${fmt(original.date)} ${original.time}</p><div class="answer">${esc(isMath?original.answer:'She go to school every day.')}</div></div>${has?`<div class="gl-attempt"><div class="gl-attempt-heading"><h3>本次订正</h3><span class="${tone}">${pending?'待核对':isMath?'答对':'还需订正'}</span></div><p class="meta">${fmt(correction.date)} ${correction.time} · 提交</p><div class="answer">${esc(isMath?correction.answer:'She going to school every day.')}</div>${pending?'<p class="meta">已提交，判定结果尚待确认。</p>':`<div class="gl-teacher-feedback"><p class="meta">${isMath?'王老师 · 12/10 18:20核对通过':'陈老师 · 12/9核对'}</p>${!isMath?`<blockquote class="quote">“${esc(correction.comment)}”</blockquote>`:''}</div>`}${isMath?'<p class="meta">本次曾接受小晤讲解帮助</p>':''}</div>`:'<p class="meta gl-no-correction">截至所选日期，暂无关联订正记录。</p>'}</section>${!pending?`<details class="card gl-reference"><summary>参考答案</summary><div class="details">${isMath?'60÷¾＝80（元）。答：原价是80元。':'She goes to school every day.'}</div></details>`:''}`;
}
function detail(){
 const r=available().find(r=>r.id===state.id);
 if(!r)return empty('记录暂不可用','请返回重新选择。');
 if(r.sampleChain)return sampleQuestionDetail(r);
 if(r.chain)return chain(r);
 const heading=`<div class="gl-detail-heading"><h2>${esc(r.title)}</h2><p class="meta">李涵 · ${r.subject} · ${fmt(r.date)} ${r.time}</p></div>`;
 if(r.writing)return heading+'<section class="card gl-answer-chain"><div class="gl-attempt"><h3>初稿节选</h3><div class="details">'+esc(r.writing.original)+'</div></div><div class="gl-attempt"><h3>修改稿节选</h3><div class="details">'+esc(r.writing.revised)+'</div><div class="gl-teacher-feedback"><h3>林老师 · 本次修改反馈</h3><blockquote class="quote">'+esc(r.comment)+'</blockquote></div></div></section>';
 if(r.id==='R9')return heading+'<section class="card"><h2>作答3题，尝试5次</h2><p class="meta">本次练习的有效提交记录</p>'+attemptEvents.filter(e=>e.record===r.id&&e.date+'T'+e.time<=observation()).map(e=>'<div class="gl-event-row"><span>'+esc(practiceQuestions[e.question].title)+'</span><span>'+e.time+' · '+e.kind+'</span></div>').join('')+'</section>';
 if(r.id==='R5'||r.id==='P3'){
  const updated=r.id==='R5';return heading+`<section class="card"><div class="gl-attempt-heading"><h2>初稿节选</h2><span class="meta">12/2</span></div><div class="details">比赛开始了。我接过接力棒，飞快地向前跑，同学们都在加油。</div></section>${updated?`<section class="card"><div class="gl-attempt-heading"><h2>修改稿节选</h2><span class="meta">12/8</span></div><div class="details">我侧着身子伸出右手，眼睛盯着队友手里的接力棒。棒子碰到掌心，我立刻握紧，转身向前跑去。</div><div class="gl-teacher-feedback"><h3>林老师 · 本次修改反馈</h3><blockquote class="quote">“${esc(r.comment)}”</blockquote></div></section>`:''}`;
 }
 return heading+`<section class="card"><h2>${esc(summary(r))}</h2>${r.type==='视频'?`<progress max="100" value="${r.progress}" aria-label="视频观看进度"></progress><p class="meta">本次记录进度 ${r.progress}%</p>`:'<p class="details">记录了本次课文阅读活动。</p>'}<p class="meta">本条记录没有关联逐题作答。</p></section>`;
}
function detailTitle(){const r=[...records,...fullRecords].find(x=>x.id===state.id);return r?.chain?'原答与订正':r?.type==='视频'?'视频学习':r?.type==='阅读'?'阅读记录':r?.type.includes('习作')?'习作记录':'学习详情';}

function render(index){activeIndex=index;if(index!==0)return '';
 const renderedState=state;
 requestAnimationFrame(()=>{
  if(state!==renderedState||!document.querySelector('.gl-main'))return;
  if($('view'))$('view').scrollTop=state.scroll||0;
  const panel=document.getElementById('dw-state');
  if(panel){let note=document.getElementById('gl-demo-note');if(!note){note=document.createElement('span');note.id='gl-demo-note';note.className='gl-demo-note';panel.appendChild(note);}note.textContent=(state.scenario==='full'?'全部数据演示样例':'日常演示数据')+' · 截至 '+observation().slice(0,10);for(const [id,label,scenario] of [['gl-full-sample','全部数据样例','full'],['gl-daily-sample','日常样例','current']]){let button=document.getElementById(id);if(!button){button=document.createElement('button');button.id=id;button.textContent=label;button.onclick=()=>{reset(scenario);redraw();};panel.appendChild(button);}button.setAttribute('aria-pressed',String(state.scenario===scenario));}}
 });
 const body=({home:()=>state.tab==='overview'?overview():week(),ledger,overall,mistakes,detail,practiceRecords}[state.page])();
 return `<div class="lp-page gl-main">${state.page==='home'?reportToolbar():''}<div class="content">${body}</div></div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-gl-action]');if(!b||b.disabled||!b.closest('.gl-main'))return;const a=b.dataset.glAction;
 if(a==='back')return back();
 if(a==='prevday'||a==='nextday')return setDay(dateAdd(state.date,a==='prevday'?-1:1));
 if(a==='today')return setDay(observation().slice(0,10));
 if(a==='lastday')return setDay(b.dataset.date);
 if(a==='currentweek')return change({weekEnd:observation().slice(0,10)});
 if(a==='clearSubject')return change({subject:'全部'});
 if(a==='latest')return go({page:'detail',id:b.dataset.id,asOf:observation().slice(0,10)});
 if(a==='tab')return change({tab:b.dataset.tab});if(a==='subject')return change({subject:b.dataset.subject});if(a==='period')return change({period:Number(b.dataset.period)});
 if(a==='prevweek'||a==='nextweek'){const end=dateAdd(state.weekEnd,a==='prevweek'?-7:7);if(end<'2026-12-03'||end>observation().slice(0,10))return;return change({weekEnd:end});}
 if(a==='record'){let asOf=state.page==='home'?(state.tab==='week'?state.weekEnd:state.date):state.page==='ledger'||state.page==='practiceRecords'?state.end:state.page==='mistakes'?(state.end||state.date):reportEnd();return go({page:'detail',id:b.dataset.id,asOf});}
 if(a==='daily'){const date=b.dataset.date||state.date;return go({page:'ledger',start:date,end:date,subject:'全部'});}
 if(a==='contentRecords')return go({page:'ledger',start:b.dataset.start,end:b.dataset.end,subject:'全部',contentType:b.dataset.type});
 if(a==='practiceRecords'){const kind=b.dataset.kind==='ai'?'ai':'attempts',start=b.dataset.start,end=b.dataset.end;if(!metricEvents(kind,start,end).length)return;return go({page:'practiceRecords',metricKind:kind,start,end});}
 if(a==='weekly')return go({page:'ledger',start:dateAdd(state.weekEnd,-6),end:state.weekEnd,subject:'全部'});
 if(a==='mistakeType'){
  const start=b.dataset.start||state.date,end=b.dataset.end||state.date,rows=periodRows(start,end).filter(r=>r.type===(b.dataset.kind==='corrections'?'订正':'原答')&&(!b.dataset.subject||r.subject===b.dataset.subject));
  if(!rows.length)return;
  return go({page:'mistakes',mistakeKind:b.dataset.kind,mistakeSubject:b.dataset.subject||null,start,end});
 }
 if(a==='overviewSubject')return go({page:'ledger',start:b.dataset.start,end:b.dataset.end,subject:b.dataset.subject});
 if(a==='overall')return go({page:'overall',rangeEnd:state.tab==='week'?state.weekEnd:observation().slice(0,10),period:7});if(a==='mistakes')return go({page:'mistakes'});
 if(a==='subjectlist'){const end=reportEnd();return go({page:'ledger',start:dateAdd(end,-state.period+1),end,subject:b.dataset.subject});}
});
document.addEventListener('change',e=>{
 if(!e.target.closest('.gl-main'))return;
 if(e.target.id==='gl-day')setDay(e.target.value);
 if(e.target.id==='gl-week'&&/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)&&e.target.value>='2026-12-03'&&e.target.value<=observation().slice(0,10))change({weekEnd:e.target.value});
});
document.addEventListener('scroll',e=>{if(e.target.matches?.('.parent-main')&&e.target.querySelector('.gl-main'))state.scroll=e.target.scrollTop;},true);
return {render,back,reset,home(){state=stack[0]||{...state,page:'home',scroll:0};stack=[];redraw();},getNavigation:index=>index===0?navigation():{detail:false},getContext:()=>({...state}),scenario(name){if(!['current','ordinary','pending','quiet','empty','full'].includes(name))return;reset(name);redraw();}};
})();
