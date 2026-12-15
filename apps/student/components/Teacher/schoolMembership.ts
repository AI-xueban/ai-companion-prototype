import type { ManagedClass, Person } from './SchoolAdminManagement';

export type MembershipAction = '升班' | '毕业' | '转班' | '转出停用';
export type MembershipRequest = { action: MembershipAction; ids: string[]; targetClassId: string; targetYear: number; reason: string };
export type MembershipRecord = { id: string; action: string; operator: string; time: string; reason: string; changes: { name: string; before: string; after: string }[] };
export const isEnrolled = (person: Person) => !person.status || person.status === '正常';
export const isActiveClass = (item: ManagedClass) => item.status !== 'graduated';
export const academicYear = () => { const now = new Date(); return now.getFullYear() - (now.getMonth() < 7 ? 1 : 0); };
const grades = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** Pure transition: validate the complete batch before changing any roster. */
export function applyMembership(classes: ManagedClass[], students: Person[], teachers: Person[], request: MembershipRequest, role: string, operator: string, time: string) {
  if (role !== 'school-admin') throw new Error('只有学校管理员可以操作');
  const { action, ids, targetYear, reason } = request;
  if (!ids.length) throw new Error('请至少选择一项');

  const selected = new Set(ids);
  const changes: MembershipRecord['changes'] = [];
  const recordPerson = (person: Person, patch: Partial<Person>): Person => {
    const after = { ...person, ...patch };
    const fields = (['className', 'status', 'homeroomClassName'] as const).filter(key => person[key] !== after[key]);
    return { ...after, operator, operatedAt: time, history: [{ action, operator, time, changes: fields.map(key => ({ field: key === 'className' ? '班级' : key === 'status' ? '状态' : '班主任班级', before: person[key] || '正常', after: after[key] || '未分配' })) }, ...(person.history || [])] };
  };
  let nextClasses = classes;
  let nextStudents = students;
  let nextTeachers = teachers;
  if (action === '升班' || action === '毕业') {
    const targets = classes.filter(item => selected.has(item.id));
    if (targets.length !== selected.size || targets.some(item => !isActiveClass(item))) throw new Error('所选班级状态已变化，请重新选择');
    if (action === '升班' && (!Number.isInteger(targetYear) || targets.some(item => targetYear !== (item.academicYear ?? academicYear()) + 1))) throw new Error('只能升入下一学年，已升班的班级不能重复执行');
    if (action === '升班' && targets.some(item => item.grade >= 9)) throw new Error('九年级请办理毕业');
    const names = new Map(targets.map(item => [item.name, action === '升班' ? `${grades[item.grade + 1]}年级${item.name.replace(/^[一二三四五六七八九1-9]年级/, '')}` : item.name]));
    nextClasses = classes.map(item => selected.has(item.id) ? { ...item, name: names.get(item.name)!, grade: action === '升班' ? item.grade + 1 : item.grade, academicYear: action === '升班' ? targetYear : item.academicYear, status: action === '毕业' ? 'graduated' as const : 'active' as const, operator, operatedAt: time } : item);
    const activeNames = nextClasses.filter(isActiveClass).map(item => item.name);
    if (new Set(activeNames).size !== activeNames.length) throw new Error('升班后的班名与现有班级冲突，请一并选择需升班的班级');
    targets.forEach(item => changes.push({ name: item.classCode, before: item.name, after: action === '毕业' ? `${item.name}（已毕业）` : names.get(item.name)! }));
    nextStudents = students.map(person => isEnrolled(person) && names.has(person.className) ? recordPerson(person, action === '毕业' ? { status: '已毕业', graduationArchive: { classId: targets.find(item => item.name === person.className)!.id, className: person.className, time, operator, reason: reason.trim() } } : { className: names.get(person.className)! }) : person);
    const remap = (value = '') => value.split('、').flatMap(name => names.has(name) ? action === '毕业' ? [] : [names.get(name)!] : [name]).filter(Boolean).join('、') || '未分配';
    nextTeachers = teachers.map(person => {
      const touched = [person.className, person.homeroomClassName || ''].some(value => value.split('、').some(name => names.has(name)));
      if (!touched) return person;
      const assignments = Object.fromEntries(classes.map(item => [item.id, person.teachingAssignments?.[item.id] ?? (person.className.split('、').includes(item.name) ? (person.subject || '').split('、').filter(Boolean) : [])]));
      if (action === '毕业') targets.forEach(item => { delete assignments[item.id]; });
      return recordPerson(person, { className: remap(person.className), ...(person.homeroomClassName ? { homeroomClassName: remap(person.homeroomClassName) } : {}), teachingAssignments: assignments, subject: [...new Set(Object.values(assignments).flat())].join('、') });
    });
  } else {
    const targets = students.filter(person => selected.has(person.account));
    if (targets.length !== selected.size || targets.some(person => !isEnrolled(person))) throw new Error('仅能操作在校正常学生，请重新选择');
    const targetClass = classes.find(item => item.id === request.targetClassId && isActiveClass(item));
    if (action === '转班' && (!targetClass || targets.some(person => person.className === targetClass.name))) throw new Error('请选择与原班级不同的在读班级');
    nextStudents = students.map(person => {
      if (!selected.has(person.account)) return person;
      const patch = action === '转班' ? { className: targetClass!.name } : { status: '已停用（转出）' };
      changes.push({ name: `${person.name}（${person.account}）`, before: `${person.className} · 正常`, after: action === '转班' ? targetClass!.name : `${person.className} · 已停用（转出）` });
      return recordPerson(person, patch);
    });
  }
  return { classes: nextClasses, students: nextStudents, teachers: nextTeachers, record: { id: `change-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, action, operator, time, reason: reason.trim(), changes } as MembershipRecord };
}
