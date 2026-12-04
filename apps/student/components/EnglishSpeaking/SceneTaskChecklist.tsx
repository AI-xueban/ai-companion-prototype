import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, ClipboardList, Star, X } from 'lucide-react';
import { getDemoSceneTasks } from '../../services/englishSpeakingDemo';

export function SceneTaskChecklist({ title, turns, scene }: { title: string; turns: number; scene?: { mainTask: string; subTasks: string[] } }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const demoTasks = getDemoSceneTasks(title, turns);
  const tasks = scene ? [scene.mainTask, ...scene.subTasks].map((text, index) => ({ id: String(index), title: text, main: index === 0, completed: demoTasks[index]?.completed ?? false })) : demoTasks;
  const completed = tasks.filter(task => task.completed).length;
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
    <button type="button" className="es-task-trigger" ref={trigger} aria-expanded={open} aria-controls={panelId} aria-label={`场景任务：${tasks[0].title}，已完成${completed}/4`} onClick={() => setOpen(value => !value)}>
      <span className="es-task-icon" aria-hidden="true"><ClipboardList size={21} /><Star size={10} fill="currentColor" /></span>
      <span className="es-task-trigger-title">{tasks[0].title}</span><span className="es-task-count">{completed}/4</span><ChevronDown className={open ? 'is-open' : ''} size={15} />
    </button>
    {open && <section id={panelId} className="es-task-popover" aria-label="场景任务清单">
      <div className="es-task-popover-heading"><h2>场景任务<span className="es-task-heading-count">（已完成{completed}/{tasks.length}）</span></h2><button type="button" aria-label="关闭任务清单" onClick={() => { setOpen(false); trigger.current?.focus(); }}><X size={18} /></button></div>
      <ul className="es-task-checklist">{tasks.map(task => <li key={task.id} className={(task.main ? 'is-main ' : '') + (task.completed ? 'is-completed' : '')} aria-label={`${task.main ? '主任务：' : ''}${task.title}，${task.completed ? '已完成' : '未完成'}`}>
        <span className="es-task-check" aria-hidden="true">{task.completed && <Check size={14} strokeWidth={3} />}</span>
        {task.main && <span className="es-main-task-label">主任务</span>}<span className="es-task-row-title">{task.title}</span>
      </li>)}</ul>
    </section>}
  </div>;
}
