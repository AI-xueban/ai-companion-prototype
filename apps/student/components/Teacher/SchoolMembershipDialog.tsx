import React, { useEffect, useRef, useState } from 'react';
import type { ManagedClass, Person } from './SchoolAdminManagement';
import { academicYear, applyMembership, isActiveClass, isEnrolled, MembershipAction, MembershipRequest } from './schoolMembership';

type Props = { action: MembershipAction; classes: ManagedClass[]; students: Person[]; teachers: Person[]; onClose: () => void; onApply: (request: MembershipRequest) => void };
export function SchoolMembershipDialog({ action, classes, students, teachers, onClose, onApply }: Props) {
  const eligible = classes.filter(item => isActiveClass(item) && (action !== '升班' || (item.grade < 9 && (item.academicYear ?? academicYear()) === academicYear())));
  const [ids, setIds] = useState<string[]>(() => action === '升班' ? eligible.map(item => item.id) : []);
  const [graduationGrade, setGraduationGrade] = useState('');
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');
  const [targetClassId, setTarget] = useState('');
  const targetYear = academicYear() + 1;
  const [reason, setReason] = useState('');

  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    panel.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
      if (event.key !== 'Tab') return;
      const nodes = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,textarea');
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('keydown', key, true); previous?.focus(); };
  }, [onClose]);
  const classMode = action === '升班' || action === '毕业';
  const options = classMode ? eligible.filter(item => action !== '毕业' || String(item.grade) === graduationGrade).map(item => ({ id: item.id, name: item.name, extra: `${item.classCode} · ${item.academicYear ?? academicYear()} 学年`, source: item.name })) : students.filter(isEnrolled).map(person => ({ id: person.account, name: person.name, extra: `${person.account} · ${person.className}`, source: person.className }));
  const visible = options.filter(item => (!source || item.source === source) && `${item.name} ${item.extra}`.includes(search.trim()));
  const request = { action, ids, targetClassId, targetYear, reason: reason.trim() || action };
  let result: ReturnType<typeof applyMembership> | undefined;
  { try { result = applyMembership(classes, students, teachers, request, 'school-admin', '', ''); } catch { /* Submit validates the current roster again. */ } }
  const inputStyle = 'rounded-lg border border-slate-200 px-3 py-2 text-sm';
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4"><div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={action} className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl bg-white shadow-xl outline-none">
    <header className="flex items-center justify-between border-b p-5"><h2 className="text-lg font-bold">{classMode ? '一键' : ''}{action}</h2><button aria-label="关闭变更窗口" onClick={onClose} className="px-3 py-1">关闭</button></header>
    <div className="space-y-4 overflow-y-auto p-5">
      <p className="text-sm text-slate-500">{action === '升班' ? '原班整体升入下一年级，班级编码、学生和教师关系保留。' : action === '毕业' ? '学生转入毕业生档案库，保留毕业班级与历史记录，解除当前任教和班主任关系。' : action === '转班' ? '调整本校当前班级，保留账号与历史记录。' : '停用学生在当前学校的账号，保留历史记录。转入请使用新增学生或批量导入。'}</p>
      <>
        <div className="flex flex-wrap gap-3">{action === '毕业' && <label className="text-sm">毕业年级 <select aria-label="毕业年级" className={inputStyle} value={graduationGrade} onChange={event => { const value = event.target.value; setGraduationGrade(value); setIds(eligible.filter(item => String(item.grade) === value).map(item => item.id)); setSearch(''); setError(''); }}><option value="">请选择毕业年级</option>{[...new Set(eligible.map(item => item.grade))].sort((a,b) => a-b).map(grade => <option key={grade} value={grade}>{grade}年级</option>)}</select></label>}<input aria-label="搜索变更对象" placeholder={classMode ? '搜索班级或编码' : '搜索姓名、学号或班级'} className={inputStyle} value={search} onChange={event => setSearch(event.target.value)}/>{!classMode && <select aria-label="原班级" className={inputStyle} value={source} onChange={event => setSource(event.target.value)}><option value="">全部原班级</option>{classes.filter(isActiveClass).map(item => <option key={item.id}>{item.name}</option>)}</select>}</div>
        <div className="rounded-lg border"><label className="flex items-center gap-2 border-b bg-slate-50 p-3 text-sm"><input type="checkbox" checked={visible.length > 0 && visible.every(item => ids.includes(item.id))} onChange={event => setIds(event.target.checked ? [...new Set([...ids, ...visible.map(item => item.id)])] : ids.filter(id => !visible.some(item => item.id === id)))}/>全选当前结果 <span className="ml-auto">已选 {ids.length} 项</span></label><div className="max-h-60 overflow-auto">{visible.map(item => <label key={item.id} className="flex items-center gap-3 border-b p-3 text-sm last:border-0"><input type="checkbox" checked={ids.includes(item.id)} onChange={event => setIds(event.target.checked ? [...ids, item.id] : ids.filter(id => id !== item.id))}/><span>{item.name}{classMode && <span className="ml-2 text-blue-600">→ {action === '毕业' ? '毕业生档案库' : `${['','一','二','三','四','五','六','七','八','九'][(classes.find(c => c.id === item.id)?.grade ?? 0) + 1]}年级${item.name.replace(/^[一二三四五六七八九1-9]年级/, '')}`}</span>}</span><span className="ml-auto text-slate-500">{item.extra}</span></label>)}{!visible.length && <p className="p-6 text-center text-sm text-slate-500">暂无可选对象</p>}</div></div>
        <p className="text-sm text-slate-500">{action === '升班' ? `目标学年：${targetYear}—${targetYear + 1}，已自动选择可升班班级；可取消例外班级。` : ''}</p>
        {action === '转班' && <label className="flex items-center gap-3 text-sm">目标班级<select aria-label="目标班级" className={inputStyle} value={targetClassId} onChange={event => setTarget(event.target.value)}><option value="">请选择</option>{classes.filter(isActiveClass).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        <label className="block text-sm">备注（选填）<textarea aria-label="变更原因" maxLength={200} className={`${inputStyle} mt-2 w-full`} value={reason} onChange={event => setReason(event.target.value)}/></label>
      </>
      {result && <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">本次变更 {ids.length} 项，涉及 {result.students.filter((person, index) => person !== students[index]).length} 位学生。{action === '毕业' ? '完成后可在毕业生档案库查看。' : '账号与历史记录保留。'}</div>}      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div><footer className="flex justify-end gap-3 border-t p-4"><button className={inputStyle} onClick={onClose}>取消</button><button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40" disabled={!ids.length} onClick={() => { try { applyMembership(classes, students, teachers, request, 'school-admin', '', ''); onApply(request); setError(''); } catch (cause) { setError((cause as Error).message); } }}>{'确认' + action}</button></footer>
  </div></div>;
}
