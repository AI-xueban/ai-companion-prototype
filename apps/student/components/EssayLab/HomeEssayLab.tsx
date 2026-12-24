import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Pencil, Sparkle } from 'lucide-react';
import { ChineseEssayFlow } from '../Dashboard/ChineseEssay/ChineseEssayFlow';
import { EnglishEssayFlow } from '../Dashboard/EnglishEssay/EnglishEssayFlow';
import type { Language } from '../Dashboard/EssayShared/compositionModel';
import '../../styles/composition-host.css';

const choices = [
  { language: 'chinese', mark: '文', title: '中文作文批改', hint: '找出错别字，理清段落结构', background: 'linear-gradient(135deg, #fff7ed, #ffdbcf)', theme: 'text-[#913f2b] border-orange-100 hover:border-orange-300', ink: 'text-[#ef7549]' },
  { language: 'english', mark: 'Aa', title: '英文作文批改', hint: '检查拼写和语法，让表达更自然', background: 'linear-gradient(135deg, #f0f9ff, #d8dcff)', theme: 'text-[#354696] border-indigo-100 hover:border-indigo-300', ink: 'text-[#6475ed]' },
] as const;

export function HomeEssayLab({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  const [language, setLanguage] = useState<Language | null>(null);
  const page = useRef<HTMLElement>(null);
  const viewport = document.getElementById('app-viewport') ?? document.body;

  useEffect(() => {
    if (!language) page.current?.focus();
  }, [language]);

  if (language) {
    const Flow = language === 'chinese' ? ChineseEssayFlow : EnglishEssayFlow;
    return createPortal(
      <div className="composition-host" role="dialog" aria-modal="true"
        aria-label={language === 'chinese' ? '中文作文批改' : '英文作文批改'}>
        <Flow studentId={studentId} onBack={() => setLanguage(null)}
          onScenarioChange={scenario => scenario === 'homework' ? onClose() : setLanguage(scenario)} />
      </div>,
      viewport
    );
  }
  return createPortal(
    <main ref={page} tabIndex={-1} aria-labelledby="essay-language-title"
      className="absolute inset-0 z-[100] flex flex-col bg-[#f5f7ff] text-[#202e50] outline-none pointer-events-auto"
      onKeyDown={event => { if (event.key === 'Escape') onClose(); }}>
      <header className="flex items-center gap-3 px-6 py-5">
        <button type="button" onClick={onClose} aria-label="返回首页"
          className="grid h-11 w-11 place-items-center rounded-full bg-white text-brand hover:bg-indigo-50">
          <ArrowLeft size={22} />
        </button>
        <h1 id="essay-language-title" className="text-xl font-extrabold">作文批改</h1>
      </header>
      <section className="flex flex-1 items-center justify-center pb-10">
        <div className="grid w-[88%] grid-cols-2 gap-6">
          {choices.map(({ language, mark, title, hint, background, theme, ink }) => (
            <button key={language} type="button" aria-label={title} aria-describedby={`essay-hint-${language}`} onClick={() => setLanguage(language)} style={{ background }}
              className={`group flex h-[304px] flex-col items-center justify-between rounded-3xl border px-7 pb-8 pt-16 transition hover:shadow-md active:scale-95 focus-visible:outline-brand ${theme}`}>
              <span aria-hidden="true" className={`relative grid h-20 w-24 scale-[1.85] place-items-center ${ink}`}>
                <span className="absolute h-20 w-20 rounded-full bg-white/35" />
                <svg viewBox="0 0 160 90" className="absolute w-40" fill="none">
                  <ellipse cx="80" cy="45" rx="72" ry="23" transform="rotate(-16 80 45)" stroke="white" strokeOpacity=".85" />
                  <circle cx="19" cy="70" r="2.5" fill="currentColor" opacity=".55" />
                  <circle cx="143" cy="21" r="2" fill="currentColor" opacity=".55" />
                </svg>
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
              <span className="flex w-full items-center justify-between text-left">
                <span className="grid gap-2">
                  <span className="text-xl font-extrabold">{title}</span>
                  <span id={`essay-hint-${language}`} className="text-[13px] font-medium opacity-85">{hint}</span>
                </span>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/80"><ArrowRight size={20} aria-hidden="true" /></span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>,
    viewport
  );
}
