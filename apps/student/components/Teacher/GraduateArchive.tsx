import React, { useState } from 'react';
import type { Person } from './SchoolAdminManagement';

export type GraduationArchive = { classId: string; className: string; time: string; operator: string; reason: string };
export const isGraduate = (student: Person) => student.status === '已毕业';
export const graduationDetails = (student: Person) => {
  const record = student.history?.find(item => item.action === '毕业');
  return student.graduationArchive ?? { classId: '', className: student.className, time: record?.time ?? '', operator: record?.operator ?? '', reason: '' };
};

export function GraduateArchive({ students, schoolName, onHistory }: { students: Person[]; schoolName: string; onHistory: (student: Person) => void }) {
  const [keyword, setKeyword] = useState('');
  const [year, setYear] = useState('');
  const [className, setClassName] = useState('');
  const graduates = students.filter(isGraduate);
  const rows = graduates.map(student => ({ student, archive: graduationDetails(student) }));
  const years = [...new Set(rows.map(row => row.archive.time.slice(0, 4)).filter(Boolean))].sort().reverse();
  const classes = [...new Set(rows.map(row => row.archive.className))].sort();
  const filtered = rows.filter(({ student, archive }) => (!year || archive.time.startsWith(year)) && (!className || archive.className === className) && `${student.name} ${student.account} ${archive.className}`.toLowerCase().includes(keyword.trim().toLowerCase()));
  const control = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm';
  return <section aria-label="毕业生档案库" className="rounded-xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
      <input aria-label="搜索毕业生" className={control} placeholder="姓名、学号或毕业班级" value={keyword} onChange={event => setKeyword(event.target.value)}/>
      <label className="text-sm text-slate-500">毕业年份 <select aria-label="毕业年份" className={control} value={year} onChange={event => setYear(event.target.value)}><option value="">全部年份</option>{years.map(value => <option key={value}>{value}</option>)}</select></label>
      <label className="text-sm text-slate-500">毕业班级 <select aria-label="毕业班级" className={control} value={className} onChange={event => setClassName(event.target.value)}><option value="">全部班级</option>{classes.map(value => <option key={value}>{value}</option>)}</select></label>
      <button className={control} onClick={() => { setKeyword(''); setYear(''); setClassName(''); }}>重置</button>
      <span className="text-sm text-slate-500">共 {filtered.length} 位毕业生</span><span className="ml-auto text-xs text-slate-400">学校：{schoolName}</span>
    </div>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{['学生姓名','学号','毕业班级','毕业时间','办理人','归档原因','操作'].map(title => <th key={title} className="whitespace-nowrap px-5 py-3">{title}</th>)}</tr></thead><tbody>{filtered.map(({ student, archive }) => <tr key={student.account} className="border-t border-slate-100"><td className="px-5 py-4 font-medium">{student.name}</td><td className="px-5 py-4">{student.account}</td><td className="whitespace-nowrap px-5 py-4">{archive.className}</td><td className="whitespace-nowrap px-5 py-4">{archive.time || '未记录'}</td><td className="px-5 py-4">{archive.operator || '未记录'}</td><td className="max-w-64 break-words px-5 py-4">{archive.reason || '未记录'}</td><td className="whitespace-nowrap px-5 py-4"><button className="text-blue-600" onClick={() => onHistory(student)}>查看历史记录</button></td></tr>)}</tbody></table></div>
    {!filtered.length && <p className="p-12 text-center text-sm text-slate-400">{graduates.length ? '暂无匹配的毕业生档案' : '暂无毕业生档案'}</p>}
  </section>;
}
