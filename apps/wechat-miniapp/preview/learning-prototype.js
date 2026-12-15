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
{id:'P3',date:'2026-12-02',time:'18:30',subject:'语文',type:'作文批改',title:'运动会',summary:'作文批改 79/100分',score:79,maximum:100,compositionId:'essay-sports-1'},
{id:'P4',date:'2026-12-03',time:'19:20',subject:'数学',type:'视频',title:'分数应用题',summary:'本节视频已看完',progress:100},
{id:'R1',date:'2026-12-04',time:'18:10',subject:'数学',type:'原答',title:'分数应用题 · 第3题',summary:'原答错误',chain:'math',answer:'60×¾＝45元'},
{id:'R3',date:'2026-12-06',time:'18:30',subject:'英语',type:'原答',title:'一般现在时 · 第2题',summary:'原答错误',chain:'english'},
{id:'R4',date:'2026-12-07',time:'19:10',subject:'数学',type:'视频',title:'分数应用题',summary:'观看至60%',progress:60},
{id:'R5',date:'2026-12-08',time:'18:50',subject:'语文',type:'作文批改',title:'冬日的小事',summary:'作文批改 79/100分',score:79,maximum:100,compositionId:'essay-winter-1'},
{id:'R6',date:'2026-12-09',time:'19:20',subject:'英语',type:'订正',title:'一般现在时 · 第2题',summary:'第2题还需订正',chain:'english',correctionResult:'incorrect',comment:'第2题再检查一下：主语是she，动词应该怎样变化？'},
{id:'R7',date:'2026-12-10',time:'18:05',subject:'数学',type:'订正',title:'分数应用题 · 第3题',summary:'求原价这道题，这次订正答对了',chain:'math',correctionResult:'correct',answer:'60÷¾＝80元'},
{id:'R9',date:'2026-12-10',time:'20:25',subject:'数学',type:'练习',title:'分数应用题练习',summary:'作答3题，尝试5次'},
{id:'R8',date:'2026-12-10',time:'20:00',subject:'英语',type:'视频',title:'一般现在时',summary:'本节视频已看完',progress:100}
];
records.push({id:'C1',date:'2026-12-10',time:'19:35',subject:'语文',type:'作文批改',title:'校园一角',summary:'作文批改 82/100分',score:82,maximum:100,compositionId:'essay-campus-1'});
const fullRecords=[
{id:'F1',date:'2026-12-10',time:'16:30',subject:'数学',type:'原答',title:'分数练习 · 第4题',summary:'原答错误',chain:'full-pending',sampleChain:'pending',answer:'3/5＋1/4＝4/9'},
{id:'F2',date:'2026-12-10',time:'18:50',subject:'数学',type:'订正',title:'分数练习 · 第4题',summary:'已提交订正，待老师核对',chain:'full-pending',sampleChain:'pending',correctionResult:'pending',answer:'3/5＋1/4＝12/20＋5/20＝17/20'},
{id:'F3',date:'2026-12-09',time:'17:30',subject:'英语',type:'原答',title:'一般现在时 · 第4题',summary:'原答错误',chain:'full-english',sampleChain:'english',answer:'He play football on Sundays.'},
{id:'F4',date:'2026-12-10',time:'19:05',subject:'英语',type:'订正',title:'一般现在时 · 第4题',summary:'本次仍需订正',chain:'full-english',sampleChain:'english',correctionResult:'incorrect',answer:'He playing football on Sundays.',comment:'再想一想：主语是He，一般现在时的动词需要怎样变化？'},
{id:'F7',date:'2026-12-10',time:'20:10',subject:'数学',type:'视频',title:'分数加减法',summary:'观看至60%',progress:60}
];
// Layout-only fixtures: reuse video learning, without claiming new tablet capabilities.
const multiSubjectRecords=[
{id:'MS1',date:'2026-12-10',time:'17:05',subject:'生物',type:'视频',title:'细胞的结构',summary:'本节视频已看完',progress:100},
{id:'MS2',date:'2026-12-10',time:'17:20',subject:'历史',type:'视频',title:'秦朝的统一',summary:'本节视频已看完',progress:100},
{id:'MS3',date:'2026-12-10',time:'17:35',subject:'地理',type:'视频',title:'经纬网',summary:'观看至60%',progress:60},
{id:'MS4',date:'2026-12-10',time:'18:00',subject:'道德与法治',type:'视频',title:'友谊与成长',summary:'本节视频已看完',progress:100}
];
const fullAttempts=[{id:'FA1',date:'2026-12-10',time:'16:30',question:'full-pending',record:'F1',kind:'首次作答'},{id:'FA2',date:'2026-12-10',time:'18:50',question:'full-pending',record:'F2',kind:'订正作答'},{id:'FA3',date:'2026-12-09',time:'17:30',question:'full-english',record:'F3',kind:'首次作答'},{id:'FA4',date:'2026-12-10',time:'19:05',question:'full-english',record:'F4',kind:'订正作答'}];
const fullAiSessions=[{id:'FS1',date:'2026-12-10',time:'16:40',question:'full-pending'},{id:'FS2',date:'2026-12-10',time:'18:35',question:'full-pending'},{id:'FS3',date:'2026-12-10',time:'18:55',question:'full-english'}];
const $=id=>id==='view'?document.querySelector('.parent-main'):document.getElementById(id), fmt=d=>d.slice(5).replace('-','/'), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const weekSunday=d=>dateAdd(d,7-(new Date(d+'T12:00:00Z').getUTCDay()||7));
const dateAdd=(d,n)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const base=(scenario='current')=>({scenario,page:'home',tab:['ordinary','subjects'].includes(scenario)?'week':'overview',date:scenario==='ordinary'?'2026-12-03':scenario==='quiet'?'2026-12-11':'2026-12-10',weekEnd:scenario==='ordinary'?'2026-12-06':'2026-12-13',period:7,subject:'全部',scroll:0});
let state=base(window.location?.search?.includes('learnSample=subjects')?'subjects':window.location?.search?.includes('learnSample=full')?'full':'current');let stack=[];let activeIndex=0;
const observation=()=>state.scenario==='pending'?'2026-12-10T18:10':state.scenario==='ordinary'?'2026-12-03T23:59':state.scenario==='quiet'?'2026-12-11T20:30':'2026-12-10T20:30';
const available=()=>state.scenario==='empty'?[]:[...records,...(state.scenario==='full'?fullRecords:[]),...(state.scenario==='subjects'?multiSubjectRecords:[])].filter(r=>r.date+'T'+r.time<=observation()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const periodRows=(start,end)=>available().filter(r=>r.date>=start&&r.date<=end);
const summary=r=>r.id==='R7'&&state.scenario==='pending'?'这道题已提交订正，待老师核对':r.summary;
const link=(text,action,attrs='')=>`<button class="link" data-gl-action="${action}" ${attrs}>${text}<span aria-hidden="true">›</span></button>`;
const openLink=(r,text)=>link(text,'record',`data-id="${r.id}"`);
const notice=t=>`<div class="notice">${t}</div>`;
const navigation=()=>({detail:state.page!=='home',title:({ledger:state.contentType==='作文批改'?'作文批改记录':state.contentType==='视频'?'视频学习记录':'学习轨迹',overall:'整体学情',practiceRecords:state.metricKind==='ai'?'AI1对1解题记录':'作答记录',mistakes:state.mistakeKind==='corrections'?'订正记录':'新增错题',detail:detailTitle()}[state.page])||'学习报告'});
function redraw(){window.parentPrototype?.render();}
function go(patch){const reference=document.querySelector('.gl-main .gl-reference'),explain=document.querySelector('.gl-main .gl-stat-explain');if(reference)state.referenceOpen=reference.open;if(explain)state.statExplainOpen=explain.open;stack.push({...state,scroll:$('view')?.scrollTop||0});state={...state,...(patch.page==='ledger'?{contentType:null}:{}),...patch,...(patch.page==='detail'?{referenceOpen:false}:{}),...(patch.page==='practiceRecords'?{statExplainOpen:false}:{}),scroll:0};redraw();}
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
function weekLabel(){return state.weekEnd===weekSunday(observation().slice(0,10))?'本周':'该周';}
function rangeLabel(start,end){return start===end?fmt(start):fmt(start)+'—'+fmt(end);}
function resultLabel(record){return record.correctionResult==='pending'||state.scenario==='pending'&&(record.id==='R7'||record.attempt?.record==='R7')?'待核对':record.correctionResult==='correct'?'已改对':record.correctionResult==='incorrect'?'仍错':'';}
function practiceSummary(start,end,weekly=false){
 const attempts=metricEvents('attempts',start,end),ai=metricEvents('ai',start,end),rows=periodRows(start,end);
 const essays=rows.filter(r=>r.type==='作文批改'),videos=rows.filter(r=>r.type==='视频'),isToday=start===observation().slice(0,10);
 const items=[{kind:'attempts',label:'作答',number:new Set(attempts.map(e=>e.question)).size,unit:'题',secondary:'尝试 '+attempts.length+' 次',count:attempts.length,icon:'✎'}, {kind:'ai',label:'AI1对1解题',number:ai.length,unit:'次',secondary:'涉及 '+new Set(ai.map(e=>e.question)).size+' 道题',count:ai.length,icon:'✧'}, {type:'作文批改',label:'作文批改',number:new Set(essays.map(r=>r.compositionId||r.id)).size,unit:'篇',secondary:'查看每篇分数',count:essays.length,icon:'▤'}, {type:'视频',label:'视频学习',number:videos.length,unit:'节',secondary:videos.filter(r=>r.progress===100).length+'节已看完'+(videos.some(r=>r.progress<100)?' · '+videos.filter(r=>r.progress<100).length+'节观看中':''),count:videos.length,icon:'▷'}];
 return '<div class="gl-new-section"><h2>'+(weekly?weekLabel()+'学了什么':isToday?'今天学了什么':fmt(start)+'学了什么')+'</h2><span>'+subjectsForRange(start,end).length+'科学习'+'</span></div><section class="card gl-reading-summary">'+items.map(item=>{const attrs=item.kind?'data-gl-action="practiceRecords" data-kind="'+item.kind+'"':'data-gl-action="contentRecords" data-type="'+item.type+'"';const body='<span class="gl-metric-icon" aria-hidden="true">'+item.icon+'</span><span class="gl-paired-label">'+item.label+'</span><span class="gl-paired-values"><span><strong>'+item.number+'</strong>'+item.unit+'</span><span class="gl-paired-secondary">'+(item.count?item.secondary:'本期暂无记录')+'</span></span>'+(item.count?'<span class="gl-card-arrow" aria-hidden="true">›</span>':'');return item.count?'<button class="gl-paired-metric" '+attrs+' data-start="'+start+'" data-end="'+end+'">'+body+'</button>':'<div class="gl-paired-metric">'+body+'</div>';}).join('')+'</section>';
}

function reportCore(start,end,weekly=false){
 const rows=periodRows(start,end),attempts=metricEvents('attempts',start,end),ai=metricEvents('ai',start,end);
 if(!rows.length&&!attempts.length&&!ai.length)return empty('本期还没有学习记录','没有记录，不代表孩子没有学习。');
 return positiveFeedback(start,end,weekly)+practiceSummary(start,end,weekly)+mistakesCard(rows.filter(r=>r.type==='原答'),rows.filter(r=>r.type==='订正'),start,end)+(weekly?overviewSubjects(rows,end,true):'')+parentConversation(start,end)+link(weekly?weekLabel()+'的学习轨迹':start===observation().slice(0,10)?'今天的学习轨迹':'查看'+fmt(start)+'的学习记录',weekly?'weekly':'daily',weekly?'':'data-date="'+start+'"');
}

function positiveFeedback(start,end,weekly){
 const stats=correctionStats(periodRows(start,end)),count=new Set(metricEvents('attempts',start,end).map(e=>e.question)).size,prefix=weekly?weekLabel():start===observation().slice(0,10)?'今天':fmt(start);
 const title=stats.correct?prefix+'把 <em>'+stats.correct+'</em> 道错题改对了':count?prefix+'完成了 <em>'+count+'</em> 道题':prefix+'有了新的学习记录';
 return '<section class="gl-positive" aria-label="学习亮点"><span class="gl-positive-mark" aria-hidden="true">✦</span><h2>'+title+'</h2></section>';
}
function parentConversation(start,end){
 const stats=correctionStats(periodRows(start,end)),count=new Set(metricEvents('attempts',start,end).map(e=>e.question)).size;
 const choices=stats.correct?['我看到你把'+stats.correct+'道错题改对了，哪一道你最想讲给我听？','这些题后来做对了，你发现了什么不一样的地方？']:count?['我看到你做了'+count+'道题，哪一道让你印象最深？','今天学的内容里，有什么你想讲给我听的？']:['今天学的内容里，有什么你想讲给我听的？','有没有哪个地方，你想和我一起看看？'];
 return '<section class="gl-conversation"><div><h2>可以这样和孩子聊</h2><button data-gl-action="phrase">换一句</button></div><p id="gl-parent-phrase">“'+choices[(state.phrase||0)%choices.length]+'”</p></section>';
}

function practiceRecords(){
 const ai=state.metricKind==='ai',events=metricEvents(state.metricKind,state.start,state.end),questions=[...new Set(events.map(e=>e.question))];
 const summary=ai?events.length+'次解题 · 涉及'+questions.length+'题':questions.length+'题 · 尝试'+events.length+'次';
 return '<div class="dateheading">'+rangeLabel(state.start,state.end)+' · '+summary+'</div>'+questions.map(id=>{const q=practiceQuestions[id],items=events.filter(e=>e.question===id);return '<section class="card gl-event-group"><div class="gl-event-heading"><h2>'+esc(q.subject+' · '+q.title)+'</h2><span class="meta">'+items.length+(ai?'次':'次尝试')+'</span></div>'+items.map(e=>'<button type="button" class="gl-event-row" data-gl-action="record" data-id="'+(ai?'ai:':'attempt:')+e.id+'" aria-label="查看'+esc(fmt(e.date)+' '+e.time+' '+(ai?'解题记录':e.kind))+'"><span>'+fmt(e.date)+' '+e.time+'</span><span>'+(ai?'查看记录':e.kind)+' <span aria-hidden="true">›</span></span></button>').join('')+'</section>';}).join('')+(!events.length?empty('当前范围暂无记录','可返回更换日期或周期。'):'')+'<details class="gl-stat-explain" '+(state.statExplainOpen?'open':'')+'><summary>统计口径</summary><p>'+(ai?'同一题再次发起有效解题计为新一次，会话内追问不重复计次。':'同题原答、订正和再次尝试只计1题；有效提交分别计次，网络重试不重复累计。')+'</p></details>';
}

function dayPicker(){
 const today=observation().slice(0,10),label=state.date===today?'今天':Number(state.date.slice(5,7))+'月'+Number(state.date.slice(8))+'日';
 return `<label class="gl-filter-control"><span>${label}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 6 3 3 3-3"/></svg><input aria-label="回看日期" type="date" min="2026-11-27" max="${today}" value="${state.date}" id="gl-day"></label>`;
}
function weekEnds(){const ends=[];for(let end=weekSunday(observation().slice(0,10));end>='2026-11-29';end=dateAdd(end,-7))ends.push(end);return ends;}
function weekPicker(){
 const latest=weekSunday(observation().slice(0,10)),ends=weekEnds();
 return '<label class="gl-filter-control gl-week-filter"><span>'+fmt(dateAdd(state.weekEnd,-6))+'—'+fmt(state.weekEnd)+'</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 6 3 3 3-3"/></svg><select aria-label="选择周报周期" id="gl-week">'+ends.map(end=>'<option value="'+end+'" '+(end===state.weekEnd?'selected':'')+'>'+fmt(dateAdd(end,-6))+'—'+fmt(end)+(end===latest?'（本周）':'')+'</option>').join('')+'</select></label>';
}

function reportToolbar(){return `<div class="gl-report-toolbar"><nav class="gl-segment-tabs" role="tablist" aria-label="学习报告页签"><button data-gl-action="tab" data-tab="overview" role="tab" aria-selected="${state.tab==='overview'}">总览</button><button data-gl-action="tab" data-tab="week" role="tab" aria-selected="${state.tab==='week'}">周报</button></nav>${state.tab==='overview'?dayPicker():weekPicker()}</div>`;}
function empty(text='这一天暂无学习记录',desc='可以换一个日期继续查看。'){return `<section class="card empty"><h2>${text}</h2><p>${desc}</p></section>`;}
function row(r,timeline=false){
 const type=r.attempt&&r.type==='作答'?r.attempt.kind:r.type;
 const extra=r.type==='订正'?resultLabel(r):r.type==='原答'?'答错':r.type==='作文批改'?r.score+'/'+r.maximum+'分':r.type==='视频'?(r.progress===100?'已看完':'观看至'+r.progress+'%'):'';
 return '<button type="button" class="ledger-item" data-gl-action="record" data-id="'+r.id+'"><span class="meta">'+esc(r.subject+' · '+type)+(timeline?'':' · '+fmt(r.date)+' '+r.time)+'</span><span class="gl-card-heading"><strong>'+esc(r.title)+'</strong><span class="gl-card-arrow" aria-hidden="true">›</span></span>'+(extra?'<span class="meta">'+esc(extra)+'</span>':'')+'</button>';
}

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
function mistakesCard(originals,corrections,start=state.date,end=state.date){
 const stats=correctionStats(corrections),originalCount=new Set(originals.map(r=>r.id)).size;
 const attrs=kind=>'data-gl-action="mistakeType" data-kind="'+kind+'" data-start="'+start+'" data-end="'+end+'"';
 const originalBody='<span>新增错题</span><span><strong>'+originalCount+'</strong>道'+(originalCount?'<span class="gl-card-arrow" aria-hidden="true">›</span>':'')+'</span>';
 const originalRow=originalCount?'<button type="button" class="gl-mistake-row" '+attrs('originals')+'>'+originalBody+'</button>':'<div class="gl-mistake-row gl-mistake-empty">'+originalBody+'</div>';
 const result=stats.questions&&stats.correct===stats.questions?'全部改对':[stats.correct?'改对'+stats.correct:'',stats.remaining?'仍错'+stats.remaining:'',stats.pending?'待核对'+stats.pending:''].filter(Boolean).join('、');
 const correctionBody='<span class="gl-correction-summary">订正<strong>'+stats.questions+'</strong>道'+(result?'：'+result:'')+'</span>'+(stats.questions?'<span class="gl-card-arrow" aria-hidden="true">›</span>':'');
 const correctionRow=stats.questions?'<button type="button" class="gl-mistake-row gl-correction-line" '+attrs('corrections')+'>'+correctionBody+'</button>':'<div class="gl-mistake-row gl-correction-line gl-mistake-empty">'+correctionBody+'</div>';
 return '<section class="card gl-mistakes-card"><div class="gl-card-heading"><h2>错题与订正</h2><span class="meta">'+(start===end?fmt(start):'本期')+'</span></div>'+originalRow+correctionRow+'</section>';
}
function subjectIcon(subject){return `<span class="gl-subject-symbol" data-subject="${subject}" aria-hidden="true">${subject.slice(0,1)}</span>`;}
function correctionProgress(rows){const stats=correctionStats(rows);return [stats.correct?'已确认改对'+stats.correct+'道':'',stats.remaining?'还需订正'+stats.remaining+'道':'',stats.pending?'待核对'+stats.pending+'道':''].filter(Boolean).join(' · ');}
function subjectSummary(rows){
 const parts=[],attempts=rows.filter(r=>r.attempt),ai=rows.filter(r=>r.session),corrections=rows.filter(r=>r.type==='订正'),essays=rows.filter(r=>r.type==='作文批改'),videos=rows.filter(r=>r.type==='视频');
 if(attempts.length)parts.push('作答'+new Set(attempts.map(r=>r.attempt.question)).size+'题');
 if(ai.length)parts.push('AI解题'+ai.length+'次');
 if(corrections.length)parts.push('订正'+correctionStats(corrections).questions+'道');
 if(essays.length)parts.push('作文批改'+new Set(essays.map(r=>r.compositionId||r.id)).size+'篇');
 if(videos.length)parts.push('视频'+videos.length+'节');
 return parts.join(' · ');
}
function overviewSubjects(rows,end,weekly=false){
 const start=weekly?dateAdd(state.weekEnd,-6):dateAdd(end,-6),subjects=subjectsForRange(start,end),events=timelineRows(start,end);
 return `<section class="card gl-week-distribution"><div class="gl-panel-heading"><h2>${weekly?'各科学习分布':'近7天学习'}</h2>${weekly?'':link('查看记录','timeline','data-start="'+start+'" data-end="'+end+'"')}</div>${weekly?'':`<p class="gl-scope-line">${fmt(start)}—${fmt(end)}</p>`}${weekly?'':`<div class="gl-period-metrics"><span><strong>${new Set(rows.map(r=>r.date)).size}</strong><span>有记录天数</span></span><span><strong>${rows.length}</strong><span>学习活动</span></span><span><strong>${subjects.length}</strong><span>涉及学科</span></span></div>`}${subjects.length?'<div class="gl-subject-distribution">'+subjects.map(subject=>{const rr=events.filter(r=>r.subject===subject);return `<button type="button" class="gl-distribution-row" data-gl-action="overviewSubject" data-subject="${subject}" data-start="${start}" data-end="${end}" aria-label="查看${weekly?'本期':'近7天'}${subject}记录">${subjectIcon(subject)}<span class="gl-daily-row-content"><span class="gl-distribution-title">${subject}<span>${rr.length}条记录</span></span><span class="gl-daily-row-description">${subjectSummary(rr)}</span></span><span class="gl-card-arrow" aria-hidden="true">›</span></button>`;}).join('')+'</div>':'<p class="meta">当前时段暂无学习记录。</p>'}</section>`;
}
function sampleQuestionDetail(r){return chain(r);}

function overview(){
 const last=available().filter(r=>r.date<=state.date).at(-1)?.date;
 return (state.date!==observation().slice(0,10)?'<div class="gl-history-action"><button data-gl-action="today">回到今天</button></div>':'')+reportCore(state.date,state.date)+(!periodRows(state.date,state.date).length&&last?link('查看最近有记录的一天','lastday','data-date="'+last+'"'):'');
}

function week(){
 const start=dateAdd(state.weekEnd,-6),cutoff=state.weekEnd>observation().slice(0,10)?observation().slice(0,10):state.weekEnd;
 const coverage=start<'2026-11-27'?notice('该周记录不完整，仅统计11/27起已有记录。'):'';
 return coverage+reportCore(start,cutoff,true)+'<p class="gl-report-footnote">统计截至 '+fmt(cutoff)+'</p>';
}

function timelineRows(start,end){
 const rows=periodRows(start,end).filter(r=>!['原答','订正','练习'].includes(r.type));
 for(const e of metricEvents('attempts',start,end)){const q=practiceQuestions[e.question],source=available().find(r=>r.id===e.record);rows.push({...source,id:'attempt:'+e.id,date:e.date,time:e.time,subject:q.subject,title:q.title,type:e.kind==='订正作答'?'订正':'作答',summary:e.kind+(source?.correctionResult?' · '+(source.correctionResult==='pending'||e.record==='R7'&&state.scenario==='pending'?'待核对':source.correctionResult==='correct'?'已改对':'还需订正'):''),attempt:e});}
 for(const e of metricEvents('ai',start,end)){const q=practiceQuestions[e.question];rows.push({id:'ai:'+e.id,date:e.date,time:e.time,subject:q.subject,title:q.title,type:'AI1对1解题',summary:'进行了一次AI1对1解题',session:e});}
 return rows.sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)||a.id.localeCompare(b.id));
}
function ledger(){
 const rows=timelineRows(state.start,state.end).filter(r=>(state.subject==='全部'||r.subject===state.subject)&&(!state.contentType||r.type===state.contentType)),dates=[...new Set(rows.map(r=>r.date))];
 return '<div class="dateheading">'+(state.start===state.end?fmt(state.start):fmt(state.start)+'—'+fmt(state.end))+' · '+(state.contentType?state.contentType+' · ':'')+rows.length+'条学习记录</div>'+chips()+(rows.length?dates.map(date=>'<section class="card gl-day-group"><h2 class="dayhead">'+fmt(date)+'</h2><ol class="gl-timeline">'+rows.filter(r=>r.date===date).map(r=>'<li><time>'+r.time+'</time>'+row(r,true)+'</li>').join('')+'</ol></section>').join(''):empty('当前范围没有记录','试试其他学科或返回更换日期。'));
}

function subjectsForRange(start,end,contentType=null){
 const order=['数学','语文','英语','物理','化学','生物','历史','地理','道德与法治'];
 return [...new Set(timelineRows(start,end).filter(r=>!contentType||r.type===contentType).map(r=>r.subject))].sort((a,b)=>{const ai=order.indexOf(a),bi=order.indexOf(b);return (ai<0?999:ai)-(bi<0?999:bi)||a.localeCompare(b,'zh-CN');});
}
function chips(){
 const subjects=subjectsForRange(state.start,state.end,state.contentType),rows=timelineRows(state.start,state.end).filter(r=>!state.contentType||r.type===state.contentType);
 return '<div class="gl-subject-filter"><button type="button" id="gl-subject-trigger" data-gl-action="subjectPicker" aria-haspopup="dialog" aria-expanded="false" aria-controls="gl-subject-dialog">'+esc(state.subject==='全部'?'全部科目':state.subject)+'<span aria-hidden="true">⌄</span></button></div><dialog id="gl-subject-dialog" class="gl-subject-dialog" aria-labelledby="gl-subject-title"><section class="gl-subject-sheet"><header><h2 id="gl-subject-title">选择科目</h2><button type="button" data-gl-action="closeSubjectPicker" aria-label="关闭科目选择">×</button></header><div class="gl-subject-options">'+['全部',...subjects].map(subject=>'<button type="button" data-gl-action="chooseSubject" data-subject="'+esc(subject)+'" aria-pressed="'+(state.subject===subject)+'"><span>'+esc(subject==='全部'?'全部科目':subject)+'</span><span class="gl-subject-option-end"><small>'+(subject==='全部'?rows.length:rows.filter(r=>r.subject===subject).length)+'条</small>'+(state.subject===subject?'<span aria-hidden="true">✓</span>':'')+'</span></button>').join('')+'</div></section></dialog>';
}
function fitSubjectPicker(){
 const dialog=document.getElementById('gl-subject-dialog'),view=$('view');if(!dialog?.open||!view)return;
 const r=view.getBoundingClientRect(),left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
 Object.assign(dialog.style,{left:left+'px',top:top+'px',width:Math.max(0,right-left)+'px',height:Math.max(0,bottom-top)+'px'});
}
function closeSubjectPicker(restoreFocus=true){
 const dialog=document.getElementById('gl-subject-dialog');if(!dialog?.open)return;dialog.close();const trigger=document.getElementById('gl-subject-trigger');trigger?.setAttribute('aria-expanded','false');if(restoreFocus)trigger?.focus({preventScroll:true});
}
function openSubjectPicker(){
 const dialog=document.getElementById('gl-subject-dialog');if(!dialog||dialog.open)return;dialog.showModal();fitSubjectPicker();document.getElementById('gl-subject-trigger')?.setAttribute('aria-expanded','true');
 dialog.oncancel=e=>{e.preventDefault();closeSubjectPicker();};
 dialog.onclick=e=>{if(e.target===dialog)closeSubjectPicker();};
 dialog.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}
window.addEventListener('resize',fitSubjectPicker);
document.addEventListener('scroll',()=>{if(document.getElementById('gl-subject-dialog')?.open)fitSubjectPicker();},true);
function overall(){const end=reportEnd(),start=dateAdd(end,-state.period+1),rows=periodRows(start,end);return `<div class="chips" aria-label="统计周期">${[7,30].map(n=>`<button data-gl-action="period" data-period="${n}" aria-pressed="${state.period===n}" class="${state.period===n?'selected':''}">近${n}天</button>`).join('')}</div><div class="dateheading">${fmt(start)}—${fmt(end)}</div>${start<'2026-11-27'?notice('可查记录从11/27开始，以下仅统计已覆盖记录。'):''}<section class="card"><h2>各科学习与作答</h2><div class="statgrid"><div><strong>${new Set(rows.map(r=>r.date)).size}</strong><span>天有记录</span></div><div><strong>${rows.length}</strong><span>项活动</span></div><div><strong>${new Set(rows.map(r=>r.subject)).size}</strong><span>科</span></div></div></section>${!rows.length?empty('当前时段暂无学习记录','可以切换统计周期，或返回查看其他日期。'):''}${['数学','语文','英语'].map(sub=>{const rr=rows.filter(r=>r.subject===sub),a=rr.filter(r=>r.type==='原答'),c=rr.filter(r=>r.type==='订正'),correct=c.filter(r=>r.correctionResult==='correct'&&!(r.id==='R7'&&state.scenario==='pending')).length,pending=c.filter(r=>!['correct','incorrect'].includes(r.correctionResult)||(r.id==='R7'&&state.scenario==='pending')).length;return rr.length?`<button type="button" class="card gl-subject-card" data-gl-action="subjectlist" data-subject="${sub}" aria-label="查看${sub}全部记录"><span class="gl-card-heading"><strong>${sub} · ${rr.length}项活动</strong><span class="gl-card-arrow" aria-hidden="true">›</span></span>${a.length?`<span class="gl-card-note">原答：答对0题次 / 共${a.length}题次</span>`:''}${c.length?`<span class="gl-card-note">${c.length-pending?'订正确认答对 '+correct+'/'+(c.length-pending)+' 次':'暂无已确认的订正结果'}${pending?' · 另1次待确认':''}</span>`:''}</button>`:''}).join('')}`;}
function mistakes(){
 const corrections=state.mistakeKind==='corrections',start=state.start||state.date,end=state.end||state.date;
 const rows=periodRows(start,end).filter(r=>r.type===(corrections?'订正':'原答')&&(!state.mistakeSubject||r.subject===state.mistakeSubject)&&(!state.onlyConfirmed||resultLabel(r)==='已改对')).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
 const questions=corrections?correctionStats(rows).questions:new Set(rows.map(r=>r.id)).size,dates=[...new Set(rows.map(r=>r.date))];
 return '<div class="dateheading">'+rangeLabel(start,end)+' · '+(state.mistakeSubject?state.mistakeSubject+' · ':'')+questions+'道'+(corrections&&rows.length!==questions?' · '+rows.length+'次提交':'')+'</div>'+(rows.length?dates.map(date=>'<section class="card gl-day-group"><h2 class="dayhead">'+fmt(date)+'</h2><ol class="gl-timeline">'+rows.filter(r=>r.date===date).map(r=>'<li><time>'+r.time+'</time>'+row(r,true)+'</li>').join('')+'</ol></section>').join(''):empty('当前范围没有相关记录','可返回更换日期。'));
}

function chain(r){
 const related=available().filter(x=>x.chain===r.chain),original=related.find(x=>x.type==='原答'),allCorrections=related.filter(x=>x.type==='订正'),corrections=allCorrections.filter(x=>x.date<=state.asOf),latest=corrections.at(-1);
 if(!original)return empty('原作答暂缺','请返回查看其他记录。');
 const math=r.chain==='math',english=r.chain==='english',fraction=r.sampleChain==='pending';
 const prompt=math?'一件衣服现价60元，是原价的3/4。原价是多少元？':english?'用go的适当形式填空：She ___ to school every day.':fraction?'计算：3/5＋1/4，写出计算过程。':'用play的适当形式填空：He ___ football on Sundays.';
 const reference=math?'60÷¾＝80（元）。答：原价是80元。':english?'She goes to school every day.':fraction?'3/5＋1/4＝12/20＋5/20＝17/20':'He plays football on Sundays.';
 const status=latest?resultLabel(latest):'暂无订正',tone=status==='已改对'?'good':status==='待核对'?'pending':'bad',newer=allCorrections.some(x=>x.date>state.asOf);
 const blocks=[original,...corrections].map((item,i)=>{const isOriginal=i===0,answer=item.answer||(english?(isOriginal?'She go to school every day.':'She going to school every day.'):'作答内容暂缺');const older=!isOriginal&&item.id!==latest?.id;
 return '<div class="gl-attempt"><div class="gl-attempt-heading"><h3>'+(isOriginal?'原答':corrections.length>1?'订正'+i:'订正')+'</h3>'+(isOriginal?'<span class="bad">答错</span>':older?'<span class="meta">'+resultLabel(item)+'</span>':'')+'</div><p class="meta">'+fmt(item.date)+' '+item.time+'</p><div class="answer">'+esc(answer)+'</div>'+(item.comment?'<div class="gl-correction-hint"><p class="meta">订正提示</p><blockquote class="quote">'+esc(item.comment)+'</blockquote></div>':'')+(item.id==='R7'?'<p class="gl-help-condition">曾使用AI1对1解题</p>':'')+'</div>';}).join('');
 return '<div class="gl-detail-heading"><h2>'+esc(r.title)+'</h2><p class="meta">李涵 · '+esc(r.subject)+' · 截至 '+fmt(state.asOf)+(state.scenario==='pending'?' 18:10':'')+'</p><span class="gl-result '+tone+'">'+status+'</span>'+(newer?link('查看最新订正进展','latest','data-id="'+original.id+'"'):'')+'</div><section class="card"><h2>原题</h2><div class="details">'+prompt+'</div></section><section class="card gl-answer-chain">'+blocks+(!latest?'<p class="meta gl-no-correction">所选日期前没有关联订正记录。</p>':'')+'</section>'+(status!=='待核对'?'<details class="card gl-reference" '+(state.referenceOpen?'open':'')+'><summary>参考答案</summary><div class="details">'+reference+'</div></details>':'');
}

function detail(){
 const r=[...available(),...timelineRows('2026-11-27',observation().slice(0,10))].find(r=>r.id===state.id);
 if(!r)return empty('记录暂不可用','请返回重新选择。');
 if(r.chain)return chain(r);
 const heading='<div class="gl-detail-heading"><h2>'+esc(r.title)+'</h2><p class="meta">李涵 · '+esc(r.subject)+' · '+fmt(r.date)+' '+r.time+'</p></div>';
 if(r.type==='作文批改')return heading+'<section class="card gl-composition-result"><h2>批改分数</h2><p class="gl-score"><strong>'+r.score+'</strong> / '+r.maximum+'分</p></section>';
 if(r.session)return heading+'<section class="card gl-fact-card"><span>AI1对1解题</span><strong>1次</strong></section>';
 if(r.attempt)return heading+'<section class="card gl-fact-card"><span>作答类型</span><strong>'+esc(r.attempt.kind)+'</strong></section>';
 if(r.id==='R9')return heading+'<section class="card"><h2>作答3题 · 尝试5次</h2>'+attemptEvents.filter(e=>e.record===r.id&&e.date+'T'+e.time<=observation()).map(e=>'<div class="gl-event-row"><span>'+esc(practiceQuestions[e.question].title)+'</span><span>'+e.time+' · '+e.kind+'</span></div>').join('')+'</section>';
 if(r.type==='视频')return heading+'<section class="card gl-video-result"><h2>观看进度</h2><p>'+(r.progress===100?'已看完':'观看至'+r.progress+'%')+'</p><progress max="100" value="'+r.progress+'" aria-label="视频观看进度"></progress></section>';
 return heading+empty('暂无详细内容','这条记录的详细内容暂缺。');
}

function detailTitle(){const r=[...available(),...timelineRows('2026-11-27',observation().slice(0,10))].find(x=>x.id===state.id);return r?.chain?'原答与订正':r?.type==='视频'?'视频学习':r?.type==='作文批改'?'作文批改':r?.session?'AI1对1解题':'学习详情';}

function render(index){activeIndex=index;if(index!==0)return '';
 const renderedState=state;
 requestAnimationFrame(()=>{
  if(state!==renderedState||!document.querySelector('.gl-main'))return;
  if($('view'))$('view').scrollTop=state.scroll||0;
  const panel=document.getElementById('dw-state');
  if(panel){let note=document.getElementById('gl-demo-note');if(!note){note=document.createElement('span');note.id='gl-demo-note';note.className='gl-demo-note';panel.appendChild(note);}note.textContent=(state.scenario==='subjects'?'7科演示样例':state.scenario==='full'?'全部数据演示样例':'日常演示数据')+' · 截至 '+observation().slice(0,10);for(const [id,label,scenario] of [['gl-full-sample','全部数据样例','full'],['gl-daily-sample','日常样例','current'],['gl-subjects-sample','多科目样例','subjects']]){let button=document.getElementById(id);if(!button){button=document.createElement('button');button.id=id;button.textContent=label;button.onclick=()=>{reset(scenario);redraw();};panel.appendChild(button);}button.setAttribute('aria-pressed',String(state.scenario===scenario));}}
 });
 const body=({home:()=>state.tab==='overview'?overview():week(),ledger,overall,mistakes,detail,practiceRecords}[state.page])();
 return `<div class="lp-page gl-main">${state.page==='home'?reportToolbar():''}<div class="content">${body}</div></div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-gl-action]');if(!b||b.disabled||!b.closest('.gl-main'))return;const a=b.dataset.glAction;
 if(a==='subjectPicker')return openSubjectPicker();
 if(a==='closeSubjectPicker')return closeSubjectPicker();
 if(a==='chooseSubject'){const subject=b.dataset.subject;if(subject!=='全部'&&!subjectsForRange(state.start,state.end,state.contentType).includes(subject))return;closeSubjectPicker(false);if(subject===state.subject){document.getElementById('gl-subject-trigger')?.focus({preventScroll:true});return;}change({subject});requestAnimationFrame(()=>document.getElementById('gl-subject-trigger')?.focus({preventScroll:true}));return;}
 if(a==='phrase'){state.phrase=(state.phrase||0)+1;const start=state.tab==='week'?dateAdd(state.weekEnd,-6):state.date,end=state.tab==='week'?(state.weekEnd>observation().slice(0,10)?observation().slice(0,10):state.weekEnd):state.date;const holder=document.createElement('div');holder.innerHTML=parentConversation(start,end);b.closest('.gl-conversation').querySelector('p').textContent=holder.querySelector('p').textContent;return;}
 if(a==='timeline')return go({page:'ledger',start:b.dataset.start,end:b.dataset.end,subject:'全部'});
 if(a==='confirmedRecords')return go({page:'mistakes',mistakeKind:'corrections',onlyConfirmed:true,start:b.dataset.start,end:b.dataset.end});
 if(a==='back')return back();
 if(a==='prevday'||a==='nextday')return setDay(dateAdd(state.date,a==='prevday'?-1:1));
 if(a==='today')return setDay(observation().slice(0,10));
 if(a==='lastday')return setDay(b.dataset.date);
 if(a==='currentweek')return change({weekEnd:weekSunday(observation().slice(0,10))});
 if(a==='clearSubject')return change({subject:'全部'});
 if(a==='latest')return go({page:'detail',id:b.dataset.id,asOf:observation().slice(0,10)});
 if(a==='tab')return change({tab:b.dataset.tab});if(a==='subject')return change({subject:b.dataset.subject});if(a==='period')return change({period:Number(b.dataset.period)});
 if(a==='prevweek'||a==='nextweek'){const end=dateAdd(state.weekEnd,a==='prevweek'?-7:7);if(!weekEnds().includes(end))return;return change({weekEnd:end});}
 if(a==='record'){let asOf=state.page==='home'?(state.tab==='week'?state.weekEnd:state.date):state.page==='ledger'||state.page==='practiceRecords'?state.end:state.page==='mistakes'?(state.end||state.date):reportEnd();return go({page:'detail',id:b.dataset.id,asOf});}
 if(a==='daily'){const date=b.dataset.date||state.date;return go({page:'ledger',start:date,end:date,subject:'全部'});}
 if(a==='contentRecords')return go({page:'ledger',start:b.dataset.start,end:b.dataset.end,subject:'全部',contentType:b.dataset.type});
 if(a==='practiceRecords'){const kind=b.dataset.kind==='ai'?'ai':'attempts',start=b.dataset.start,end=b.dataset.end;if(!metricEvents(kind,start,end).length)return;return go({page:'practiceRecords',metricKind:kind,start,end});}
 if(a==='weekly')return go({page:'ledger',start:dateAdd(state.weekEnd,-6),end:state.weekEnd>observation().slice(0,10)?observation().slice(0,10):state.weekEnd,subject:'全部'});
 if(a==='mistakeType'){
  const start=b.dataset.start||state.date,end=b.dataset.end||state.date,rows=periodRows(start,end).filter(r=>r.type===(b.dataset.kind==='corrections'?'订正':'原答')&&(!b.dataset.subject||r.subject===b.dataset.subject));
  if(!rows.length)return;
  return go({page:'mistakes',mistakeKind:b.dataset.kind,mistakeSubject:b.dataset.subject||null,onlyConfirmed:false,start,end});
 }
 if(a==='overviewSubject')return go({page:'ledger',start:b.dataset.start,end:b.dataset.end,subject:b.dataset.subject});
 if(a==='overall')return go({page:'overall',rangeEnd:state.tab==='week'?state.weekEnd:observation().slice(0,10),period:7});if(a==='mistakes')return go({page:'mistakes'});
 if(a==='subjectlist'){const end=reportEnd();return go({page:'ledger',start:dateAdd(end,-state.period+1),end,subject:b.dataset.subject});}
});
document.addEventListener('change',e=>{
 if(!e.target.closest('.gl-main'))return;
 if(e.target.id==='gl-day')setDay(e.target.value);
 if(e.target.id==='gl-week'){if(weekEnds().includes(e.target.value))change({weekEnd:e.target.value});else e.target.value=state.weekEnd;}
});
document.addEventListener('toggle',e=>{if(!e.target.isConnected||!e.target.closest?.('.gl-main'))return;if(e.target.matches('.gl-reference'))state.referenceOpen=e.target.open;if(e.target.matches('.gl-stat-explain'))state.statExplainOpen=e.target.open;},true);
document.addEventListener('scroll',e=>{if(e.target.matches?.('.parent-main')&&e.target.querySelector('.gl-main'))state.scroll=e.target.scrollTop;},true);
return {render,back,reset,takeGrowthOrigin(){
 const origin=state.growthOrigin;delete state.growthOrigin;return origin;
},openTimeline(origin){
 if(window.parentPrototype?.getDemoContext().childIndex!==0||state.page!=='home')return;
 state.growthOrigin=origin;
 go({page:'ledger',start:'2026-11-27',end:observation().slice(0,10),subject:'全部',contentType:null});
},home(){state=stack[0]||{...state,page:'home',scroll:0};stack=[];redraw();},getNavigation:index=>index===0?navigation():{detail:false},getContext:()=>({...state}),scenario(name){if(!['current','ordinary','pending','quiet','empty','full','subjects'].includes(name))return;reset(name);redraw();}};
})();
