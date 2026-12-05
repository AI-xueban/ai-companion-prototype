import React, { useEffect, useId, useRef, useState } from 'react';
import { ClipboardList, X } from 'lucide-react';


export function SceneTaskChecklist({ scene }: { scene?: { mainTask: string; subTasks: string[] } }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const tasks = [
    ...(scene?.mainTask?.trim() ? [{ id: 'main', title: scene.mainTask, main: true }] : []),
    ...(scene?.subTasks ?? []).filter(text => text.trim()).map((text, index) => ({ id: String(index), title: text, main: false })),
  ];
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return <div className="es-task-menu" ref={root}>
    <button type="button" className="es-task-trigger" ref={trigger} aria-expanded={open} aria-controls={panelId} aria-label="查看场景任务" title="场景任务" disabled={!tasks.length} onClick={() => setOpen(value => !value)}>
      <ClipboardList size={20} aria-hidden="true" />
    </button>
    {open && <section id={panelId} className="es-task-popover" aria-label="场景任务清单">
      <div className="es-task-popover-heading"><h2>场景任务</h2><button type="button" aria-label="关闭任务清单" onClick={() => { setOpen(false); trigger.current?.focus(); }}><X size={18} /></button></div>
      <div className="es-task-checklist">
        {tasks.filter(task => task.main).map(task => <div className="es-popover-main-task" key={task.id}><span className="es-task-group-label">主任务</span><strong className="es-task-row-title" lang="en">{task.title}</strong></div>)}
        {tasks.some(task => !task.main) && <div className="es-popover-sub-task-group"><h3 className="es-task-group-label">子任务</h3><ol>{tasks.filter(task => !task.main).map((task, index) => <li key={task.id}><span className="es-task-number" aria-hidden="true">{index + 1}</span><span className="es-task-row-title" lang="en">{task.title}</span></li>)}</ol></div>}
      </div>
    </section>}
  </div>;
}
