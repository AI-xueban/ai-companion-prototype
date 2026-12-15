/* Company administrator query pages. School changes remain school-admin operations. */
const schoolPersonnelQuery = { school: '', keyword: '', status: '', page: 1 };
function renderSchoolPersonnelPage(route) {
  const titles = { school: '学校信息管理', 'teacher-accounts': '教师账号', 'student-accounts': '学生账号', 'personnel-records': '人员变更记录' };
  return `<section class="page-card"><div class="toolbar"><h2 class="page-card-title" style="margin-bottom:0">${titles[route]}</h2><span class="text-muted">公司管理员 · 只读查询</span></div><div class="filter-form" style="margin-top:20px"><label>学校 <select class="select" id="personnel-school"><option value="">全部学校</option>${FACE_SCHOOLS.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('')}</select></label><label>关键词 <input class="input" id="personnel-keyword" placeholder="搜索姓名、账号或班级"></label><label>状态 <select class="select" id="personnel-status"><option value="">全部状态</option><option>正常</option><option>已停用（转出）</option><option>已毕业</option></select></label><button class="btn btn-primary" id="personnel-search">查询</button><button class="btn" id="personnel-reset">重置</button></div><div id="personnel-results"></div><p class="text-muted" style="margin-top:16px">当前为原型演示数据，未接入学校端实时人员接口。</p></section>`;
}

function initSchoolPersonnelPage(route) {
  const schoolSelect = document.getElementById('personnel-school');
  if (!schoolSelect) return;
  const keywordInput = document.getElementById('personnel-keyword');
  const statusSelect = document.getElementById('personnel-status');
  schoolSelect.value = schoolPersonnelQuery.school;
  keywordInput.value = schoolPersonnelQuery.keyword;
  statusSelect.value = schoolPersonnelQuery.status;
  statusSelect.closest('label').hidden = route === 'personnel-records';
  // Reuse the existing school/student fixtures; supplemental teacher rows are query examples.
  const students = FACE_STUDENTS.map(item => ({ ...item, account: item.id, status: '正常' }));
  const teachers = [
    { schoolId: 'school-001', name: '李老师', account: '13800138001', className: '一年级1班', subject: '语文', homeroom: '一年级1班', status: '正常' },
    { schoolId: 'school-002', name: '张老师', account: '13700137003', className: '未分配', subject: '数学', homeroom: '未分配', status: '正常' },
  ];
  const records = [{ schoolId: 'school-001', id: 'DEMO-001', name: '李老师', action: '任教调整', before: '未分配', after: '一年级1班 · 语文', operator: '学校管理员', time: '2026-12-01 09:00', reason: '任教安排（演示）' }];
  const schoolName = id => FACE_SCHOOLS.find(item => item.id === id)?.name || id;
  const rowsForRoute = () => route === 'school' ? FACE_SCHOOLS.map(item => ({ ...item, schoolId: item.id, status: '正常', classes: new Set(students.filter(person => person.schoolId === item.id).map(person => person.className)).size, students: students.filter(person => person.schoolId === item.id).length, teachers: teachers.filter(person => person.schoolId === item.id).length })) : route === 'teacher-accounts' ? teachers : route === 'student-accounts' ? students : records;
  const render = () => {
    const q = schoolPersonnelQuery;
    const filtered = rowsForRoute().filter(item => (!q.school || item.schoolId === q.school) && (route === 'personnel-records' || !q.status || item.status === q.status) && (!q.keyword || Object.values(item).join(' ').includes(q.keyword)));
    const pages = Math.max(1, Math.ceil(filtered.length / 15));
    q.page = Math.min(q.page, pages);
    const columns = route === 'school' ? ['学校', '学校编码', '班级数', '学生数', '教师数', '状态'] : route === 'teacher-accounts' ? ['教师', '登录账号', '学校', '任教班级', '学科', '班主任班级', '状态'] : route === 'student-accounts' ? ['学生', '学号', '学校', '当前班级', '状态'] : ['学校', '变更类型', '对象', '变更前', '变更后', '操作人', '时间', '原因'];
    const cells = item => route === 'school' ? [item.name, item.id, item.classes, item.students, item.teachers, item.status] : route === 'teacher-accounts' ? [item.name, item.account, schoolName(item.schoolId), item.className, item.subject, item.homeroom, item.status] : route === 'student-accounts' ? [item.name, item.account, schoolName(item.schoolId), item.className, item.status] : [schoolName(item.schoolId), item.action, item.name, item.before, item.after, item.operator, item.time, item.reason];
    document.getElementById('personnel-results').innerHTML = `<div style="overflow:auto"><table class="data-table"><thead><tr>${columns.map(text => `<th>${text}</th>`).join('')}</tr></thead><tbody>${filtered.slice((q.page - 1) * 15, q.page * 15).map(item => `<tr>${cells(item).map(value => `<td>${esc(String(value))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${columns.length}" style="text-align:center;padding:40px">暂无匹配记录</td></tr>`}</tbody></table></div><div style="display:flex;gap:12px;align-items:center;justify-content:flex-end;margin-top:16px"><span>共 ${filtered.length} 条 · ${q.page} / ${pages} 页</span><button class="btn" id="personnel-prev" ${q.page === 1 ? 'disabled' : ''}>上一页</button><button class="btn" id="personnel-next" ${q.page === pages ? 'disabled' : ''}>下一页</button></div>`;
    document.getElementById('personnel-prev').onclick = () => { q.page--; render(); };
    document.getElementById('personnel-next').onclick = () => { q.page++; render(); };
  };
  const query = () => { Object.assign(schoolPersonnelQuery, { school: schoolSelect.value, keyword: keywordInput.value.trim(), status: statusSelect.value, page: 1 }); render(); };
  document.getElementById('personnel-search').onclick = query;
  keywordInput.onkeydown = event => { if (event.key === 'Enter') query(); };
  document.getElementById('personnel-reset').onclick = () => { schoolSelect.value = ''; keywordInput.value = ''; statusSelect.value = ''; query(); };
  schoolSelect.onchange = query;
  statusSelect.onchange = query;
  render();
}
