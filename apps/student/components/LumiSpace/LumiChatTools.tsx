import React, { useEffect, useId, useRef, useState } from 'react';
import { FileText, Languages, Lightbulb, Plus } from 'lucide-react';

/** Shared homepage/conversation tool entry; availability follows the existing prototype. */
export const LumiChatTools: React.FC<{ disabled?: boolean }> = ({ disabled = false }) => {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  return <div ref={root} className="relative shrink-0">
    <button ref={trigger} type="button" aria-label="更多工具" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} disabled={disabled} onClick={() => setOpen(value => !value)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500"><Plus size={20} className={open ? 'rotate-45' : ''} /></button>
    {open && <div id={menuId} role="menu" aria-label="聊天工具" className="absolute bottom-[calc(100%+0.75rem)] right-0 z-50 w-40 rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-700 shadow-lg">
      {[{ label: '生成试题', Icon: FileText }, { label: '翻译', Icon: Languages }, { label: '1对1解题', Icon: Lightbulb }].map(({ label, Icon }) => <button key={label} type="button" role="menuitem" disabled className="inline-flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold text-slate-500"><Icon size={15} aria-hidden="true" />{label}</button>)}
    </div>}
  </div>;
};
