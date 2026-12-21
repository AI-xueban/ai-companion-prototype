/* Browser prototype only. Login accounts below are samples, never internal student IDs.
 * Production must read loginAccount from the account service and authorize every request.
 * Reset receipts contain no password; the success credential lives only in this page state.
 */
window.studentAccounts = (() => {
  const roster = window.schoolDemoRoster;
  const accounts = new Map(roster.DEMO_STUDENTS.map((student, index) => [student.id, `2026${String(index + 1).padStart(5, '0')}`]));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let classId = '', query = '', selectedId = '', mode = 'list', notice = '', busy = false, request = 0, scroll = 0;
  let demoState = 'normal', grade = '';
  const receiptKey = 'ai_companion_student_reset_demo_v1';
  function allowedClasses() {
    if (teacherAvailability === 'deleted' || teacherAvailability === 'noClasses' || demoState === 'forbidden') return [];
    const grants = workbenchPrototype.getGrantedViews();
    const ids = new Set(grants.includes('subject') ? teacherTeachingAssignments().flatMap(row => row.classIds) : []);
    if (grants.includes('homeroom')) ids.add('c1');
    return roster.DEMO_CLASSES.filter(row => ids.has(row.id));
  }
  const students = () => teacherAvailability === 'noStudents' || demoState === 'empty' ? [] : roster.DEMO_STUDENTS.filter(row => allowedClasses().some(c => c.id === row.classId));
  const selected = () => students().find(row => row.id === selectedId && row.classId === classId);
  const account = student => accounts.get(student.id) || '';
  function lastReset(student) {
    try {
      const at = JSON.parse(localStorage.getItem(receiptKey) || '{}')[student.id]?.at;
      const date = new Date(at);
      return at && Number.isFinite(date.getTime()) ? date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) : '';
    } catch { return ''; }
  }
  function shell(body, title = '学生账号') {
    app.innerHTML = `<main class="screen teacher-screen sa-screen">${header(title, true, false, 'studentAccounts.back()')}<section class="teacher-main teacher-teaching-detail sa-page"><p id="sa-feedback" class="sa-feedback" role="status"></p>${body}</section></main>`;
    syncReview();
  }
  function fields(student, password = false) {
    return `<section class="teacher-mine-list sa-card"><h2>${esc(student.name)}</h2><p>${esc(student.className)}</p><dl><div><dt>登录账号</dt><dd>${esc(account(student))}</dd></div>${password ? `<div><dt>重置后密码</dt><dd>${esc(account(student))}</dd></div>` : ''}</dl></section>`;
  }
  function render() {
    if (teacherAvailability === 'deleted') { clear(); showTeacherAccountUnavailable(); return; }
    const classes = allowedClasses();
    if (!classes.some(row => row.id === classId)) { classId = classes[0]?.id || ''; selectedId = ''; mode = 'list'; busy = false; request++; }
    grade = String(classes.find(row => row.id === classId)?.grade ?? '');
    if (!classes.length) {
      shell('<section class="teacher-mine-list sa-card"><h2>暂无可管理的班级</h2><p>当前账号没有有效的班主任或任教班级。</p></section>'); return;
    }
    if (demoState === 'loading') { shell('<p class="sa-empty" role="status" aria-busy="true">正在加载学生账号…</p>'); return; }
    if (demoState === 'loadError') {
      shell('<section class="teacher-mine-list sa-card" role="alert"><h2>学生账号加载失败</h2><button class="sa-secondary" onclick="studentAccounts.retry()">重新加载</button></section>'); return;
    }
    const student = selected();
    if (mode !== 'list' && !student) { mode = 'list'; selectedId = ''; notice = '该学生已不在当前可管理范围，请重新选择。'; busy = false; request++; }
    let overlay = '';
    if (mode === 'confirm' || mode === 'success') {
      const success = mode === 'success';
      overlay = `<div class="sa-dialog-mask"><section class="sa-dialog" role="dialog" aria-modal="true" aria-labelledby="sa-dialog-title"><div class="sa-dialog-head"><h2 id="sa-dialog-title">重置密码</h2>${success ? '<button class="sa-dialog-close" aria-label="关闭" onclick="studentAccounts.back()">×</button>' : ''}</div>${success ? '<p class="sa-success" role="status">密码已重置</p>' : ''}${fields(student, success)}
        <p class="sa-impact">${success ? '重置后新密码与登录账号相同，可以重新设置密码，请告知学生。' : '密码将重置为该学生的登录账号，原密码将失效。'}</p>
        ${notice ? `<p class="sa-error" role="alert">${esc(notice)}</p>` : ''}
        <p class="sa-feedback" id="sa-dialog-feedback" role="status"></p><div class="sa-actions">${success ? `<button class="teacher-primary" onclick="studentAccounts.copy(true)">复制账号与新密码</button>` : `<button class="teacher-primary" ${busy ? 'disabled aria-busy="true"' : ''} onclick="studentAccounts.confirm()">${busy ? '重置中…' : '确认重置'}</button><button class="sa-secondary" ${busy ? 'disabled' : ''} onclick="studentAccounts.back()">取消</button>`}</div></section></div>`;
    }
    const rows = students().filter(row => row.classId === classId && (row.name.includes(query.trim()) || account(row).includes(query.trim())));
    const scopePicker = classes.length <= 3
      ? `<div class="sa-class-options" role="group" aria-label="班级">${classes.map(row => `<button type="button" aria-pressed="${row.id === classId}" onclick="studentAccounts.changeClass('${esc(row.id)}')">${esc(row.name)}</button>`).join('')}</div>`
      : `<div class="sa-scope-filters"><label>年级<select aria-label="年级" onchange="studentAccounts.changeGrade(this.value)">${[...new Set(classes.map(row => String(row.grade)))].map(value => `<option value="${esc(value)}" ${value === grade ? 'selected' : ''}>${esc(value)}年级</option>`).join('')}</select></label><label>班级<select aria-label="班级" onchange="studentAccounts.changeClass(this.value)">${classes.filter(row => String(row.grade) === grade).map(row => `<option value="${esc(row.id)}" ${row.id === classId ? 'selected' : ''}>${esc(row.name)}</option>`).join('')}</select></label></div>`;
    shell(`<div class="sa-filters">${scopePicker}
      <div class="sa-search-row"><input id="sa-search" type="search" aria-label="查找学生" placeholder="姓名或登录账号" value="${esc(query)}" oninput="studentAccounts.search(this.value)"><button class="sa-search-button" type="button" aria-label="搜索学生" onclick="studentAccounts.search(document.getElementById('sa-search').value)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg></button></div></div>
      <div id="sa-results">${list(rows)}</div>${notice && !overlay ? `<p class="sa-error" role="status">${esc(notice)}</p>` : ''}${overlay}`);
    if (overlay) {
      const dialog = document.querySelector('.sa-dialog');
      for (const child of document.querySelector('.sa-page').children) if (!child.classList.contains('sa-dialog-mask')) child.inert = true;
      document.querySelector('.sa-screen > header')?.setAttribute('inert', '');
      dialog.querySelector('button')?.focus();
      dialog.onkeydown = event => {
        if (event.key === 'Escape') { event.preventDefault(); back(); }
        if (event.key !== 'Tab') return;
        const buttons = [...dialog.querySelectorAll('button:not(:disabled)')];
        const first = buttons[0], last = buttons.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      };
    }
  }
  function list(rows) {
    return `<p class="sa-count">${rows.length} 名学生</p><div class="teacher-mine-list">${rows.map(student => `<article class="sa-student"><div class="sa-student-info"><h2>${esc(student.name)}</h2><p>登录账号 <strong>${esc(account(student))}</strong></p><p class="sa-reset-time">上次修改密码：${lastReset(student) ? `<time>${esc(lastReset(student))}</time>` : '暂无记录'}</p></div><div class="sa-row-actions"><button type="button" aria-label="重置${esc(student.name)}的密码" onclick="studentAccounts.open('${student.id}')">重置密码</button></div></article>`).join('') || `<p class="sa-empty">${query.trim() ? '未找到匹配的学生' : '本班暂无学生'}</p>`}</div>`;
  }
  function clear() { request++; selectedId = ''; mode = 'list'; notice = ''; busy = false; }
  function back() {
    if (busy) return;
    if (mode !== 'list') { const id = selectedId; clear(); render(); document.querySelector('.sa-page')?.scrollTo(0, scroll); document.querySelector(`[onclick="studentAccounts.open('${id}')"]`)?.focus({ preventScroll: true }); return; }
    clear(); returnToTeacherMineHome();
  }
  return {
    render, allowedClasses, back, clear,
    start() { clear(); classId = ''; grade = ''; query = ''; scroll = 0; go('teacherStudents'); },
    changeGrade(value) {
      const classes = allowedClasses();
      if (classes.length <= 3) return;
      const first = classes.find(row => String(row.grade) === value);
      if (!first) return;
      clear(); grade = value; classId = first.id; query = ''; scroll = 0; render();
    },
    changeClass(id) { if (!allowedClasses().some(row => row.id === id)) return; clear(); classId = id; query = ''; scroll = 0; render(); },
    search(value) {
      query = value;
      if (!allowedClasses().some(row => row.id === classId)) { render(); return; }
      const rows = students().filter(row => row.classId === classId && (row.name.includes(query.trim()) || account(row).includes(query.trim())));
      document.getElementById('sa-results').innerHTML = list(rows);
    },
    open(id) {
      if (stage !== 'teacherStudents') return;
      selectedId = id;
      if (!selected() || !account(selected())) { clear(); notice = '无法读取该学生的登录账号。'; render(); return; }
      scroll = document.querySelector('.sa-page')?.scrollTop || 0;
      mode = 'confirm'; notice = ''; render();
    },
    async confirm() {
      if (busy || mode !== 'confirm' || stage !== 'teacherStudents') return;
      const student = selected();
      if (!student || !account(student)) { clear(); render(); return; }
      busy = true; notice = ''; const token = ++request; render();
      // Simulated response; no production password is changed by this prototype.
      await new Promise(resolve => setTimeout(resolve, 350));
      if (token !== request || stage !== 'teacherStudents') return;
      if (!selected() || selected().id !== student.id) { clear(); render(); return; }
      try {
        if (demoState === 'resetError') throw new Error('reset');
        const receipts = JSON.parse(localStorage.getItem(receiptKey) || '{}');
        receipts[student.id] = { at: new Date().toISOString() };
        localStorage.setItem(receiptKey, JSON.stringify(receipts));
        mode = 'success';
      } catch { notice = '重置未完成，请重试。'; }
      busy = false; render();
    },
    async copy(withPassword, id) {
      const student = withPassword ? selected() : students().find(row => row.id === id && row.classId === classId);
      if (stage !== 'teacherStudents' || !student || (withPassword && mode !== 'success')) return;
      const text = withPassword ? `${student.name}\n登录账号：${account(student)}\n重置后密码：${account(student)}` : account(student);
      const feedback = document.getElementById('sa-dialog-feedback') || document.getElementById('sa-feedback');
      try { await navigator.clipboard.writeText(text); if (feedback?.isConnected) feedback.textContent = withPassword ? '账号与新密码已复制' : '账号已复制'; }
      catch { if (feedback?.isConnected) feedback.textContent = '复制失败，请长按账号文字复制'; }
    },
    retry() { demoState = 'normal'; render(); },
    // Used by the review harness, outside the phone UI.
    setDemoState(value) { demoState = value; render(); },
  };
})();
