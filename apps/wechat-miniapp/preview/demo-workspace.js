/* The existing controllers own business behavior. This shell only routes review tools. */
window.demoWorkspace = (() => {
  // Login restoration can replace the address before this script runs. Keep the original review request.
  const query = new URLSearchParams(typeof params!=='undefined'?params.toString():location.search);
  let enabled = query.get('review') === '1';
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const entry = (id,label,kind,value,extra={}) => ({id,label,kind,value,...extra});
  const parentLogin = [entry('p-first','首次登录与绑定','parent','first'),entry('p-wechat-scan','微信扫一扫进入','parent','wechatScan'),entry('p-returning','再次登录','parent','returning'),entry('p-device','换设备登录','parent','otherDevice'),entry('p-second','第二位家长申请','parent','second'),entry('p-invite','双家长邀请全流程','parent','invitationJourney'),entry('p-full','绑定人数已满','parent','seventh'),entry('p-wechat','找回：原微信丢失','parent','lostWechat'),entry('p-phone','找回：手机号丢失','parent','lostPhone'),entry('p-both','找回：两者都丢失','parent','bothLost'),entry('hw-parent-transfer','转交家长管理员','parent','managerTransfer'),entry('hw-parent-requests','多人申请绑定通知','parent','multipleRequests')];
  const teacherLogin = [entry('t-first','教师首次登录','teacher','first'),entry('t-returning','再次登录','teacher','returning'),entry('t-device','换设备登录','teacher','otherDevice'),entry('t-expired','会话过期恢复','teacher','expired'),entry('t-replace','更换绑定微信','teacher','replace')];
  const catalog = [
    {id:'login',label:'登录与绑定',roles:[{id:'parent',label:'家长',items:parentLogin},{id:'teacher',label:'教师',items:teacherLogin}]},
    {id:'learning',label:'学情',items:[entry('learn-parent','孩子学情','parentTab','learning'),entry('learn-subject','任教学情','learning','subject'),entry('learn-class','班主任学情','learning','homeroom'),entry('learn-school','学校学情','learning','school'),entry('learn-students','学生学情','learning','students')]},
    {id:'homework',label:'作业与打卡',roles:[
      {id:'teacher',label:'教师',items:[entry('hw-notice-teacher','订阅提醒 · 教师发布成功','noticeDemo','teacher'),entry('hw-grading-review','后台待复核','gradingReviewJourney','backend'),entry('hw-parent-feedback','家长反馈','gradingReviewJourney','feedback'),entry('hw-teacher-correction-classroom','订正检查 · 多学生','correctionJourney','classroom',{role:'teacher'}),entry('hw-teacher-correction-first','订正检查 · 首次','correctionJourney','first',{role:'teacher'}),entry('hw-teacher-correction-repeat','订正检查 · 多次','correctionJourney','repeat',{role:'teacher'}),entry('hw-guide','标准讲解｜发布到订正反馈','guided','homework'),entry('hw-list','作业列表','homework','teacher'),entry('hw-publish-uniform','整份布置作业（主流程）','uniformPublish','publish'),entry('hw-publish','发布作业／打卡','homework','publish'),entry('hw-publish-items','逐项拆分示例（可选）','itemPublish','publish'),entry('detail-full-grading-single','单项作业批改｜完整流程','homeworkDetail','detail-full-grading-single'),entry('detail-full-grading-multi','多项作业批改｜完整流程','homeworkDetail','detail-full-grading-multi'),entry('detail-full-single','整份作业详情｜单一方式','homeworkDetail','detail-full-single'),entry('detail-full-multi','整份作业详情｜多种方式','homeworkDetail','detail-full-multi'),entry('detail-full-items','逐项作业详情｜完整状态','homeworkDetail','detail-full-items'),entry('detail-full-failed','作业详情｜批改异常','homeworkDetail','detail-full-failed'),entry('hw-review','批改复核｜待复核作答','homeworkState','review'),entry('hw-release','发布与同步结果','homeworkState','unreleased'),entry('hw-flow','完整流程（从发布开始）','flow','homework')]},
      {id:'parent',label:'家长',items:[entry('hw-notice-first','订阅提醒 · 绑定后首次提醒','noticeDemo','first'),entry('hw-notice-group','订阅提醒 · 群卡片订阅','noticeDemo','group'),entry('hw-notice-done','订阅提醒 · 订阅成功','noticeDemo','done'),entry('hw-parent-review-corrections','复核与多次订正','gradingReviewJourney','backend-corrections',{role:'parent'}),entry('hw-parent-review-result','查看复核结果','gradingReviewJourney','backend-result',{role:'parent'}),entry('hw-parent-correction-first','首次订正','correctionJourney','first',{role:'parent'}),entry('hw-parent-correction-repeat','多次订正','correctionJourney','repeat',{role:'parent'}),entry('hw-parent','作业待办与提交','homework','parent'),entry('parent-whole-submit','整份作业提交｜完整流程','homeworkDetail','parent-whole-submit'),entry('hw-parent-result','查看批改结果','homeworkState','released',{role:'parent'}),entry('hw-parent-whole-correction','整份作业｜待订正','homeworkDetail','parent-whole-correction'),entry('hw-parent-correction','逐项作业｜待订正','homeworkDetail','parent-correction-todo'),entry('hw-parent-ai-demo','AI 解题','tutorWalkthrough','tutor')]}
    ]},
    {id:'control',label:'管控',items:[entry('ctl-teacher','教师管控','control','teacher'),entry('ctl-admin','学校管理员管控','control','admin'),...Object.entries({borrowing:'柜机借用管控',duration:'使用时长管控',homework:'智阅作业权限',world:'万象视界',lock:'锁屏'}).map(([key,label])=>entry('ctl-'+key,label,'controlModule',key))]},
    {id:'mine',label:'我的',roles:[{id:'parent',label:'家长',items:[entry('mine-parent','我的首页','parentTab','mine'),entry('mine-children','孩子与绑定关系','parentChildren','mine'),entry('mine-unbind','解绑孩子','parent','wrong'),entry('mine-two','两个孩子','parent','twoChildren'),entry('mine-family','家长管理','parent','familyManage'),entry('mine-ordinary','普通家长权限','parent','ordinary'),entry('mine-security','账号与安全','parentSecurity','mine')]},{id:'teacher',label:'教师',items:[entry('mine-teacher','我的首页','teacherTab','mine'),entry('mine-teacher-security','账号与安全','teacherSecurity','mine')]}]}
  ];
  const catalogOrder = ['login', 'homework', 'control', 'learning', 'mine'];
  catalog.sort((a,b)=>catalogOrder.indexOf(a.id)-catalogOrder.indexOf(b.id));
  const entries = catalog.flatMap(g=>g.roles?g.roles.flatMap(r=>r.items):g.items);
  let selected='', activeFlow='',flowRole='',stateInfo=null;
  const uiKey='twj-review-ui-mode';
  let uiMode=(()=>{try{return sessionStorage.getItem(uiKey)==='legacy'?'legacy':'new';}catch{return 'new';}})();
  const isControl = () => location.pathname.endsWith('control-prototype.html');
  const get = id => document.getElementById(id);
  const button = item => `<button data-dw-entry="${item.id}" class="${item.kind==='flow'?'dw-full-flow':''}" type="button">${esc(item.label)}</button>`;
  function revealEntry(id){const target=document.querySelector(`[data-dw-entry="${id}"]`);for(let node=target?.parentElement;node&&node.id!=='demo-workspace';node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;}
  function mainRoute(id) { const url=new URL('index.html',location.href);url.search='';url.searchParams.set('review','1');url.searchParams.set('demo',id);location.assign(url.href); }
  function parentReady() { if(!parentPrototype.hasGuardianAccess())parentPrototype.scenario('twoChildren');go('parent'); }
  function teacherReady(){if(teacherAvailability!=='normal')setTeacherAvailability('normal');teacherBranch='normal';go('teacherDesk');}
  function select(id){
    if(id==='hw-parent-tutor')id='hw-parent-ai-demo';
    const item=entries.find(e=>e.id===id);if(!item)return;
    if(['noticeDemo','homeworkDetail','correctionJourney','gradingReviewJourney'].includes(item.kind)&&query.get('documentation')!=='1'){const url=new URL(location.href);if(isControl())url.pathname=url.pathname.replace('control-prototype.html','index.html');url.search='?review=1&documentation=1&page=teacherDesk&demo='+id;location.assign(url.href);return;}
    if(isControl()&&!['control','controlModule'].includes(item.kind)){mainRoute(id);return;}
    if(window.homeworkTutorWalkthrough?.active())window.homeworkTutorWalkthrough.stop(false);
    if(selected?.startsWith('hw-notice-')&&item.kind!=='noticeDemo'){
      window.homeworkPrototype.closeNoticeDemo();
      window.parentPrototype.closeNoticeDemo();
    }
    window.pageDemoTools?.restore();selected=id;activeFlow='';flowRole='';document.body.classList.remove('dw-flow-open');
    if(item.kind==='parent'){activeFlow='parent';flowRole='parent';parentPrototype.scenario(item.value);if(item.id==='mine-two')parentPrototype.tab('mine');if(innerWidth>1000)document.body.classList.add('dw-flow-open');}
    else if(item.kind==='teacher'){activeFlow='teacher';flowRole='teacher';startTeacherFlow(item.value);if(innerWidth>1000)document.body.classList.add('dw-flow-open');}
    else if(item.kind==='parentTab'||item.kind==='parentSecurity'){parentReady();parentPrototype.tab(item.value);if(item.kind==='parentSecurity')document.querySelector('#app .parent-main .parent-card:last-of-type')?.scrollIntoView({block:'center'});}
    else if(item.kind==='parentChildren'){parentReady();parentPrototype.tab('mine');parentPrototype.openChildDetail(parentPrototype.getDemoContext().childIndex);}
    else if(item.kind==='teacherTab'){teacherReady();switchTeacherTab(item.value);}
    else if(item.kind==='teacherSecurity'){teacherReady();teacherTab='mine';go('teacherSecurity');}
    else if(item.kind==='learning'){teacherReady();workbenchPrototype.demoIdentity('all');workbenchPrototype.view(item.value==='students'?'subject':item.value);teacherTab='learning';go('teacherDesk');if(item.value==='students')workbenchPrototype.tab('students');}
    else if(item.kind==='gradingReviewJourney'){activeFlow='gradingReview';flowRole=item.role||'teacher';window.homeworkPrototype.openGradingReviewJourney(flowRole,false,item.value);document.body.classList.add('dw-flow-open');const url=new URL(location.href);url.searchParams.set('demo',id);history.replaceState(null,'',url);}
    else if(item.kind==='correctionJourney'){activeFlow='correction';flowRole=item.role;window.homeworkPrototype.openCorrectionJourney(item.value,item.role);document.body.classList.add('dw-flow-open');const url=new URL(location.href);url.searchParams.set('demo',id);history.replaceState(null,'',url);}
    else if(item.kind==='noticeDemo'){
      window.homeworkPrototype.openNoticeDemo(item.value);
      const url=new URL(location.href);
      url.search='?review=1&documentation=1&page=teacherDesk&demo='+id;
      history.replaceState(null,'',url);
    }
    else if(item.kind==='homeworkDetail'){window.homeworkPrototype.prepareDocumentationScene(item.value);const url=new URL(location.href);url.searchParams.set('demo',id);history.replaceState(null,'',url);}
    else if(item.kind==='uniformPublish'){startHomeworkPublishDemo();homeworkPrototype.startUniformPublishDemo();}
    else if(item.kind==='itemPublish'){startHomeworkPublishDemo();homeworkPrototype.newTeacherDraft();homeworkPrototype.fillDemoPaste();}
    else if(item.kind==='homework'){if(item.value==='parent'){parentReady();homeworkPrototype.resetParentView();parentPrototype.tab('homework');}else if(item.value==='publish')startHomeworkPublishDemo();else showHomeworkTeacherDemo();}
    else if(item.kind==='homeworkCurrent'){activeFlow='homework';homeworkDemoConsole.role(item.value,true,item.value==='parent');}
    else if(item.kind==='homeworkExperience'){activeFlow='homework';homeworkDemoConsole.role('teacher',false);homeworkPrototype.prepareWorkflowExperience();}
    else if(item.kind==='homeworkState'){activeFlow='homework';homeworkDemoConsole.role(item.role||'teacher',false);homeworkDemoConsole.start(item.value);if(item.role==='parent')homeworkDemoConsole.role('parent',true,true);}
    else if(item.kind==='homeworkCorrection'){activeFlow='homework';homeworkDemoConsole.role('parent',false);homeworkDemoConsole.start('released');homeworkDemoConsole.role('parent',true,true);homeworkPrototype.openCorrectionDemo();}
    else if(item.kind==='tutorWalkthrough'){activeFlow='tutor';parentReady();parentPrototype.tab('homework');window.homeworkTutorWalkthrough.start();document.body.classList.add('dw-flow-open');}
    else if(item.kind==='guided'){activeFlow='homework';flowRole='teacher';homeworkDemoConsole.guidedPublish();document.body.classList.add('dw-flow-open');}
    else if(item.kind==='flow'){activeFlow='homework';flowRole='teacher';homeworkDemoConsole.publish();if(innerWidth>1000)document.body.classList.add('dw-flow-open');}
    else if(item.kind==='reference'){location.assign(new URL(item.value,location.href));return;}
    else if(item.kind==='control'||item.kind==='controlModule'){
      if(!isControl()){const url=new URL('control-prototype.html',location.href);url.search='?review=1&page=teacherDesk&tab=control&identity=all';url.searchParams.set('demo',id);location.assign(url.href);return;}
      if(item.kind==='control')switchControlDemoRole(item.value);else{teacherTab='control';stage='teacherDesk';openControlModule(item.value);}
    }
    if(id==='hw-parent-tutor')homeworkPrototype.openHomeworkTutor();
    const capture=get('documentation-capture-controls');if(capture)capture.hidden=['noticeDemo','correctionJourney','gradingReviewJourney'].includes(item.kind);
    revealEntry(id);sync();
  }
  function syncFlow(){
    if(!enabled||!get('dw-flow-body'))return;
    const parent=typeof stage!=='undefined'&&stage==='parent';
    const hw=window.homeworkDemoConsole?.isActive();
    let title='当前流程',html='';
    if(activeFlow==='tutor'&&window.homeworkTutorWalkthrough?.active()){title='AI 解题 · 演示流程';html=window.homeworkTutorWalkthrough.panelHtml();}
    else if(activeFlow==='gradingReview'){const item=entries.find(e=>e.id===selected),feedback=item?.value==='feedback',combined=item?.value==='backend-corrections',completed=item?.value==='backend-result'||combined;title=feedback?'家长反馈':combined?'复核与订正':completed?'复核结果':'后台待复核';html=`<p>${feedback?'反馈 → 回复 → 查看结果':combined?esc(homeworkPrototype.gradingReviewJourneyStatus(item.value)):completed?'教师已完成复核':'后台标记 → 教师复核 → 查看结果'}</p><button aria-label="${feedback?'切换教师处理反馈':completed?'切换教师查看复核结果':'切换教师待复核'}" onclick="demoWorkspace.gradingReviewRole('teacher')">教师端</button><button aria-label="${feedback?'切换家长查看回复':'切换家长查看结果'}" onclick="demoWorkspace.gradingReviewRole('parent')">家长端</button><small>切换保留记录，刷新恢复预设。</small><button onclick="demoWorkspace.gradingReviewRole('${item?.role||'teacher'}',true)">重置演示</button>`;}
    else if(activeFlow==='correction'){title='订正检查';const item=entries.find(e=>e.id===selected);html=(item?.value==='classroom'?'<p>4名学生 · 1–3次订正<br>家长端：李涵</p>':'')+`<p>${esc(homeworkPrototype.correctionJourneyStatus())}</p><p>提交 → 检查 → 再次订正 → 通过</p><button aria-label="切换家长操作" onclick="demoWorkspace.correctionRole('parent')">家长端</button><button aria-label="切换教师查看" onclick="demoWorkspace.correctionRole('teacher')">教师端</button><small>切换保留记录，刷新恢复预设。</small><button onclick="demoWorkspace.correctionRole('${item?.role||'parent'}',true)">重置演示</button>`;}
    else if(activeFlow==='homework'&&hw){title='作业完整流程';const pane=get('homework-demo-pane');if(pane){const copy=pane.cloneNode(true);copy.querySelectorAll('[data-workspace-duplicate]').forEach(e=>e.remove());html=copy.innerHTML;}html+=(window.homeworkDemoConsole.isGuided()?'':'<p>以下预设会重建专用样例，不影响其他作业；连续讲解请使用标准讲解。</p>');if(!window.homeworkDemoConsole.isGuided())html+='<details><summary>跳转流程节点</summary>'+[['published','未提交'],['partial','部分提交'],['queued','等待批改'],['processing','正在批改'],['partialGrade','部分完成'],['failed','批改失败'],['review','待复核'],['unreleased','结果已同步'],['partialRelease','部分结果可见'],['released','全部批改完成'],['resubmit','重新提交'],['changed','人工纠正已同步'],['late','逾期可补交'],['closed','补交已结束']].map(([id,label])=>`<button data-homework-state="${id}" onclick="homeworkDemoConsole.start('${id}')">${label}</button>`).join('')+'</details>';}
    else if(parent&&activeFlow==='parent'){title='家长流程';html=['parent-review-context','parent-review-steps','parent-review-actions'].map(id=>{const node=get(id);return node?`<${node.tagName.toLowerCase()}>${node.innerHTML}</${node.tagName.toLowerCase()}>`:''}).join('');html+=`<details><summary>演示数据</summary>${get('parent-review-detail')?.innerHTML||''}</details>`;}
    else if(!parent&&activeFlow==='teacher'){title='教师登录流程';html=`<ol>${get('teacher-review-steps')?.innerHTML||''}</ol><div id="dw-flow-actions">${get('teacher-review-action')?.innerHTML||''}</div><p>${get('teacher-review-detail')?.innerHTML||''}</p><details><summary>演示账号</summary><p>手机号：13800138000<br>验证码：123456<br>密码：123456</p></details>`;}
    else{html='<p>从左侧选择登录场景，或进入“作业与打卡”体验完整流程。</p>';}
    get('dw-flow-title').textContent=title;
    const extra=activeFlow&&!['homework','tutor','correction','gradingReview'].includes(activeFlow)?'<button type="button" onclick="demoWorkspace.restart()">重启本流程</button><details><summary>清除登录与绑定缓存</summary><p>沿用原控制台的缓存清理范围，不清除作业与管控数据。</p><button onclick="clearDemoCacheAndRestart()">清除缓存重新演示</button></details>':'';
    const target=get('dw-flow-body');if(target.innerHTML!==html+extra)target.innerHTML=html+extra;
  }
  function sync(){
    if(!enabled||!get('dw-context'))return;
    const parent=typeof stage!=='undefined'&&stage==='parent';if(window.homeworkTutorWalkthrough?.active()&&(!parent||!parentPrototype.getDemoContext().homework))window.homeworkTutorWalkthrough.stop(false);const launcher=get('dw-tutor-launch');if(launcher)launcher.hidden=!parent||Boolean(window.homeworkTutorWalkthrough?.active());const title=document.querySelector('#app .wx-title')?.textContent||'身份选择';
    get('dw-context').textContent=(parent?'家长':typeof stage!=='undefined'&&stage.startsWith('teacher')?'教师':'小程序')+' · '+title;
    document.querySelectorAll('[data-dw-entry],[data-dw-shortcut]').forEach(b=>{const active=(b.dataset.dwEntry||b.dataset.dwShortcut)===selected;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    const accountStates=get('dw-account-states');if(accountStates)accountStates.hidden=parent||stage==='home';
    let data=get('dw-homework-data');if(!data){data=document.createElement('section');data.id='dw-homework-data';get('dw-flow-body').before(data);}const hw=window.homeworkDemoConsole?.isActive();data.hidden=!hw||['correction','gradingReview'].includes(activeFlow);if(hw&&!['correction','gradingReview'].includes(activeFlow))data.innerHTML=homeworkDemoConsole.dataMarkup();
    syncUi();
    syncFlow();
  }
  function syncUi(){
    const selector=get('dw-ui-mode');if(!selector)return;
    document.body.classList.toggle('dw-ui-new',uiMode==='new');
    selector.querySelectorAll('[data-dw-ui-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.dwUiMode===uiMode)));
  }
  function setUiMode(mode){
    if(!['new','legacy'].includes(mode))return;
    uiMode=mode;
    try{sessionStorage.setItem(uiKey,mode);}catch{}
    syncUi();
  }
  function setState(context){stateInfo=context;const dock=get('dw-state');if(!dock)return;dock.hidden=!context?.choices?.length;get('dw-state-title').textContent='当前页：'+(context?.title||'');get('dw-state-active').textContent=context?.active?'正在演示：'+(context.label||context.active):'正常';get('dw-state-restore').hidden=!context?.active;}
  function restart(){if(selected?.startsWith('hw-notice-'))return select(selected);window.pageDemoTools?.restore();if(activeFlow==='tutor')window.homeworkTutorWalkthrough?.goto(0);else if(activeFlow==='homework')homeworkDemoConsole.start('published');else if(flowRole==='parent')parentPrototype.restart();else if(flowRole==='teacher')restartTeacherScenario();sync();}
  async function copyLink(){const url=new URL(location.href);url.searchParams.set('review','1');if(selected)url.searchParams.set('demo',selected);url.searchParams.delete('demoState');if(window.homeworkTutorWalkthrough?.active())url.searchParams.set('tutorSample',window.homeworkTutorWalkthrough.sampleId());else url.searchParams.delete('tutorSample');try{await navigator.clipboard.writeText(url.href);get('dw-copy').textContent='已复制';setTimeout(()=>get('dw-copy').textContent='复制场景入口',1500);}catch{prompt('复制场景入口',url.href);}}
  function open(){
    enabled=true;
    if(typeof params!=='undefined')params.set('review','1');
    document.body.classList.add('review-mode');
    init();
  }
  function init(){
    if(!enabled||get('demo-workspace'))return;document.body.classList.add('demo-workspace');
    const root=document.createElement('div');root.id='demo-workspace';root.innerHTML=`<header class="dw-header"><div><button type="button" onclick="document.body.classList.toggle('dw-nav-open')" aria-label="展开功能目录">☰</button><strong>小程序演示台</strong><small>方案预览</small></div><div><button onclick="demoWorkspace.focus()" id="dw-focus">专注预览</button><button onclick="demoWorkspace.copyLink()" id="dw-copy">复制场景入口</button></div></header><nav class="dw-sidebar" aria-label="演示功能目录"><input class="dw-search" id="dw-search" type="search" placeholder="搜索功能或流程" aria-label="搜索功能或流程"><section class="dw-quick-demos" aria-label="作业演示"><strong>作业演示</strong><div><button type="button" data-dw-shortcut="hw-grading-review">后台待复核</button><button type="button" data-dw-shortcut="hw-parent-correction-repeat">订正检查</button><button type="button" data-dw-shortcut="hw-parent-review-result">家长查看复核结果</button><button type="button" data-dw-shortcut="hw-parent-review-corrections">复核与多次订正</button></div></section>${catalog.map(g=>`<details data-dw-group="${g.id}" ${g.id==='login'?'open':''}><summary>${g.label}</summary>${g.roles?g.roles.map(r=>`<details class="dw-role" ${r.id==='parent'?'open':''}><summary>${r.label}</summary><div class="dw-items">${r.items.map(button).join('')}</div></details>`).join(''):`<div class="dw-items">${g.items.map(button).join('')}</div>`}</details>`).join('')}</nav><section class="dw-center"><div class="dw-context" id="dw-context"></div><div class="dw-ui-mode" id="dw-ui-mode" aria-label="全局界面视觉版本"><span>全局界面</span><div class="dw-ui-mode-options"><button type="button" data-dw-ui-mode="new" onclick="demoWorkspace.setUiMode('new')">新版</button><button type="button" data-dw-ui-mode="legacy" onclick="demoWorkspace.setUiMode('legacy')">原版</button></div></div><div id="dw-canvas"></div><section class="dw-state" id="dw-state" hidden aria-label="当前页状态演示"><div class="dw-state-heading"><span id="dw-state-title"></span><span id="dw-state-active"></span><button id="dw-state-restore" onclick="pageDemoTools.restore()" hidden>恢复</button><button onclick="pageDemoTools.toggle()" id="dw-state-toggle" aria-expanded="false">状态与异常 ▾</button></div><div id="dw-state-body"></div></section></section><button class="dw-flow-toggle" onclick="demoWorkspace.toggleFlow()" aria-controls="dw-flow" aria-expanded="false">‹ 流程</button><aside class="dw-flow" id="dw-flow" aria-label="当前流程辅助"><div class="dw-flow-head"><span id="dw-flow-title">当前流程</span><button onclick="demoWorkspace.toggleFlow()" aria-label="收起流程">›</button></div><div id="dw-flow-body"></div><details id="dw-account-states"><summary>账号与数据演示</summary><p>这些状态沿用原控制台，会改变教师演示账号和数据范围。</p>${Object.entries({noClasses:'当前教师无班级',noStudents:'当前班级无学生',deleted:'离职后账号已删除',normal:'恢复正常账号与数据'}).map(([id,label])=>`<button data-availability="${id}" onclick="demoWorkspace.availability('${id}')">${label}</button>`).join('')}</details></aside>`;
    document.body.append(root);get('dw-canvas').append(document.querySelector('.device'));
    root.querySelectorAll('[data-dw-entry],[data-dw-shortcut]').forEach(b=>b.addEventListener('click',()=>{select(b.dataset.dwEntry||b.dataset.dwShortcut);if(innerWidth<=650)document.body.classList.remove('dw-nav-open');}));
    let searchOpen=null;
    get('dw-search').addEventListener('input',event=>{const text=event.target.value.trim().toLowerCase();if(text&&!searchOpen)searchOpen=new Map([...root.querySelectorAll('.dw-sidebar details')].map(d=>[d,d.open]));root.querySelectorAll('[data-dw-entry]').forEach(b=>b.hidden=Boolean(text)&&!b.textContent.toLowerCase().includes(text));root.querySelectorAll('.dw-sidebar details').forEach(d=>{d.hidden=Boolean(text)&&![...d.querySelectorAll('[data-dw-entry]')].some(b=>!b.hidden);if(text)d.open=true;else if(searchOpen)d.open=searchOpen.get(d);});root.querySelectorAll('[data-dw-shortcut]').forEach(b=>b.hidden=Boolean(text)&&!b.textContent.toLowerCase().includes(text));root.querySelector('.dw-quick-demos').hidden=Boolean(text)&&![...root.querySelectorAll('[data-dw-shortcut]')].some(b=>!b.hidden);if(!text)searchOpen=null;});
    const legacy=get('demo-console-panel');if(legacy){legacy.hidden=true;new MutationObserver(()=>syncFlow()).observe(legacy,{subtree:true,childList:true,characterData:true});}
    new MutationObserver(()=>{window.pageDemoTools?.sync();sync();}).observe(get('app'),{childList:true});
    // Remove the first render's in-canvas review chrome before installing the external provider.
    document.querySelectorAll('#app .parent-demo-toolbar,#app .parent-exception-mask,#app #page-demo-tools-host').forEach(e=>e.remove());
    const requested=query.get('demo')==='hw-parent-tutor'?'hw-parent-ai-demo':query.get('demo');if(entries.some(e=>e.id===requested)){root.querySelectorAll('.dw-sidebar details').forEach(d=>d.open=false);select(requested);}else if(typeof teacherScenario!=='undefined'&&teacherScenario){activeFlow='teacher';flowRole='teacher';}else if(typeof stage!=='undefined'&&stage==='parent'){activeFlow='parent';flowRole='parent';}
    window.pageDemoTools?.sync();sync();if(query.get('demoState'))window.pageDemoTools?.select(query.get('demoState'));
  }
  function rememberJourneyRoute(){const url=new URL(location.href);url.searchParams.set('review','1');url.searchParams.set('documentation','1');url.searchParams.set('demo',selected);history.replaceState(null,'',url);}
  function correctionRole(role,restart=false){const item=entries.find(e=>e.id===selected);if(item?.kind!=='correctionJourney')return;flowRole=role;homeworkPrototype.openCorrectionJourney(item.value,role,restart);rememberJourneyRoute();sync();}
  function gradingReviewRole(role,restart=false){if(entries.find(e=>e.id===selected)?.kind!=='gradingReviewJourney')return;flowRole=role;homeworkPrototype.openGradingReviewJourney(role,restart,entries.find(e=>e.id===selected).value);rememberJourneyRoute();sync();}
  const api={gradingReviewRole,correctionRole,get enabled(){return enabled;},open,catalog,entries,select,sync,syncFlow,setState,setUiMode,restart,copyLink,init,toggleFlow(){if(!['tutor','correction','gradingReview'].includes(activeFlow)&&window.homeworkDemoConsole?.isActive())activeFlow='homework';document.body.classList.toggle('dw-flow-open');document.querySelector('.dw-flow-toggle')?.setAttribute('aria-expanded',String(document.body.classList.contains('dw-flow-open')));syncFlow();},focus(){const on=document.body.classList.toggle('dw-focus');get('dw-focus').textContent=on?'退出专注':'专注预览';},availability(value){if(isControl()){const url=new URL('index.html',location.href);url.search='?review=1&availability='+value;location.assign(url.href);return;}window.pageDemoTools?.restore();setTeacherAvailability(value);sync();}};
  return api;
})();
window.demoWorkspace.init();
