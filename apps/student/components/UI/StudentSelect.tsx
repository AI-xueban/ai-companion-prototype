import React, { Children, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import { Check, ChevronDown, Search } from 'lucide-react';
import { StudentSurface } from './StudentSurface';
import { StudentCloseButton } from './StudentCloseButton';
import './StudentSelect.css';

type Props = Pick<React.SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className' | 'style' | 'title' | 'disabled' | 'required' | 'name' | 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'autoFocus'> & {
  value: string | number;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  label?: string;
};
type Choice = { value: string; text: string; group: string; disabled: boolean };
function plainText(node: React.ReactNode): string {
  return Children.toArray(node).map(child => isValidElement<{ children?: React.ReactNode }>(child) ? plainText(child.props.children) : String(child ?? '')).join('');
}
function choicesFrom(children: React.ReactNode, group = '', disabled = false): Choice[] {
  const result: Choice[] = [];
  Children.forEach(children, child => {
    if (!isValidElement<{ children?: React.ReactNode; value?: string | number; label?: string; disabled?: boolean }>(child)) return;
    if (child.type === 'option') {
      const text = child.props.label || plainText(child.props.children);
      result.push({ value: String(child.props.value ?? text), text, group, disabled: disabled || !!child.props.disabled });
    } else result.push(...choicesFrom(child.props.children, child.type === 'optgroup' ? child.props.label || '' : group, disabled || !!child.props.disabled));
  });
  return result;
}

/** Student picker; shared screens retain their native select outside the student canvas. */
export function StudentSelect({ value, onValueChange, children, label, className = '', disabled, name, required, ...props }: Props) {
  const host = useRef<HTMLSpanElement>(null), trigger = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<HTMLElement | null>(null), [open, setOpen] = useState(false), [query, setQuery] = useState(''), [field, setField] = useState('选项');
  const id = useId(), titleId = `${id}-title`, listId = `${id}-list`;
  const choices = useMemo(() => choicesFrom(children), [children]);
  const selected = choices.find(choice => choice.value === String(value));
  const searchable = choices.filter(choice => !choice.disabled).length > 8;
  const filtered = choices.filter(choice => !query.trim() || `${choice.group} ${choice.text}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  useLayoutEffect(() => {
    const canvas = host.current?.closest('.composition-host') as HTMLElement | null;
    setViewport(canvas);
    const parentLabel = host.current?.closest('label');
    const labelText = parentLabel ? Array.from(parentLabel.childNodes).filter(node => node !== host.current).map(node => node.textContent || '').join('').trim() : '';
    const named = props['aria-labelledby']?.split(/\s+/).map(key => document.getElementById(key)?.textContent || '').join(' ');
    setField(label || props['aria-label'] || named || labelText || '选项');
  }, [label, props['aria-label'], props['aria-labelledby']]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  useLayoutEffect(() => {
    if (!open) return;
    const surface = panel.current;
    const option = surface?.querySelector<HTMLElement>('[aria-selected="true"]');
    (surface?.querySelector<HTMLInputElement>('input[type="search"]') || option || surface?.querySelector<HTMLElement>('[role="option"]:not(:disabled)') || surface)?.focus();
    option?.scrollIntoView({ block: 'nearest' });
  }, [open]);
  function show() { setQuery(''); setOpen(true); }
  function choose(choice: Choice) { if (choice.disabled) return; onValueChange(choice.value); setOpen(false); }
  function keyboard(event: React.KeyboardEvent) {
    // Keep Escape inside the picker, rather than closing its parent page/dialog.
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); return; }
    const surface = panel.current;
    if (!surface) return;
    if (event.key === 'Tab') {
      const items = Array.from(surface.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)'));
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus(); }
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && (!(event.target instanceof HTMLInputElement) || event.key === 'ArrowDown')) {
      event.preventDefault();
      const options = Array.from(surface.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)'));
      const index = options.indexOf(document.activeElement as HTMLButtonElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : event.key === 'ArrowDown' ? (index + 1) % options.length : (index <= 0 ? options.length : index) - 1;
      options[next]?.focus();
    }
  }
  return <span ref={host} className="student-select-host">
    {viewport ? <><button {...props} ref={trigger} type="button" disabled={disabled} aria-required={required || undefined}
      className={`student-select ${className}`} aria-label={`${field}：${selected?.text || '请选择'}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? `${id}-dialog` : undefined}
      onClick={show} onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); show(); } }}>
      <span>{selected?.text || '请选择'}</span><ChevronDown size={16} strokeWidth={1.7} aria-hidden="true"/>
    </button>{name && <input type="hidden" name={name} value={value} disabled={disabled}/>}</>
      : <select {...props} className={className} disabled={disabled} required={required} name={name} value={value} onChange={event => onValueChange(event.target.value)}>{children}</select>}
    {viewport && createPortal(<AnimatePresence onExitComplete={() => { if (!open && trigger.current?.isConnected) trigger.current.focus({ preventScroll: true }); }}>{open && <StudentSurface key={id} presentation="backdrop" className="student-select-backdrop" onPointerDown={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <StudentSurface ref={panel as React.Ref<HTMLElement>} id={`${id}-dialog`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="student-select-panel" onKeyDownCapture={keyboard}>
        <header><h2 id={titleId}>{field.startsWith('选择') ? field : `选择${field}`}</h2><StudentCloseButton aria-label="关闭选择面板" onClick={() => setOpen(false)}/></header>
        {searchable && <div className="student-select-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label={`搜索${field}`} placeholder="搜索名称或分组" value={query} onChange={event => setQuery(event.target.value)}/></div>}
        <div id={listId} role="listbox" aria-labelledby={titleId} className="student-select-list">
          {filtered.map((choice, index) => <React.Fragment key={`${choice.group}:${choice.value}:${index}`}>
            {choice.group && choice.group !== filtered[index - 1]?.group && <div className="student-select-group" role="presentation">{choice.group}</div>}
            <button type="button" role="option" aria-label={choice.group ? `${choice.text} · ${choice.group}` : choice.text} aria-selected={choice.value === String(value)} disabled={choice.disabled} onClick={() => choose(choice)}>
              <span>{choice.text}</span>{choice.value === String(value) && <Check size={18} strokeWidth={1.7} aria-hidden="true"/>}
            </button>
          </React.Fragment>)}
          {!filtered.length && <p className="student-select-empty" role="status">没有匹配的选项</p>}
        </div>
      </StudentSurface>
    </StudentSurface>}</AnimatePresence>, viewport)}
  </span>;
}
