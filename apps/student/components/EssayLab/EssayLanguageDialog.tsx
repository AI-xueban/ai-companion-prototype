import React, { useEffect, useRef } from 'react';
import { ArrowRight, Pencil, Sparkle, X } from 'lucide-react';
import type { Language } from '../Dashboard/EssayShared/compositionModel';

const choices = [
  { language: 'chinese', mark: '文', title: '中文作文批改', background: 'linear-gradient(135deg, #fff7ed, #ffdbcf)', theme: 'text-[#913f2b] border-orange-100 hover:border-orange-300', ink: 'text-[#ef7549]' },
  { language: 'english', mark: 'Aa', title: '英文作文批改', background: 'linear-gradient(135deg, #f0f9ff, #d8dcff)', theme: 'text-[#354696] border-indigo-100 hover:border-indigo-300', ink: 'text-[#6475ed]' },
] as const;

export function EssayLanguageDialog({ onSelect, onClose }: { onSelect: (language: Language) => void; onClose: () => void }) {
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => { dialog.current?.focus(); }, []);

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-slate-950/40 backdrop-blur-sm pointer-events-auto"
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={event => { if (event.key === 'Escape') onClose(); }}>
      <section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="essay-language-title"
        className="relative w-[448px] max-w-[92%] rounded-3xl bg-white p-6 shadow-2xl outline-none">
        <h2 id="essay-language-title" className="mb-5 text-center text-xl font-extrabold text-[#202e50]">选择作文语言</h2>
        <button type="button" onClick={onClose} aria-label="关闭语言选择"
          className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200">
          <X size={19} />
        </button>
        <div className="grid grid-cols-2 gap-4">
          {choices.map(({ language, mark, title, background, theme, ink }) => (
            <button key={language} type="button" onClick={() => onSelect(language)} style={{ background }}
              className={`group flex flex-col items-center gap-3 rounded-2xl border p-4 transition hover:shadow-md active:scale-95 focus-visible:outline-brand ${theme}`}>
              <span aria-hidden="true" className={`relative grid h-20 w-24 place-items-center ${ink}`}>
                <span className="absolute h-16 w-12 -rotate-12 rounded-lg bg-current opacity-40" />
                <span className="relative flex h-16 w-12 rotate-6 flex-col items-center justify-center gap-1 rounded-lg bg-white text-2xl font-extrabold shadow-md transition-transform group-hover:rotate-0">
                  {mark}
                  <span className="h-1 w-8 rounded-full bg-current opacity-30" />
                  <span className="h-1 w-5 self-start ml-2 rounded-full bg-current opacity-30" />
                </span>
                <Pencil className="absolute right-1 bottom-2 -rotate-12 fill-current stroke-white drop-shadow-sm" size={36} strokeWidth={1.4} />
                <Sparkle className="absolute top-1 right-1 fill-white text-white" size={16} />
                <Sparkle className="absolute bottom-4 left-0 fill-white text-white" size={12} />
              </span>
              <span className="flex w-full items-center justify-between text-base font-bold">
                {title}<span className="grid h-7 w-7 place-items-center rounded-full bg-white/80"><ArrowRight size={16} aria-hidden="true" /></span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
