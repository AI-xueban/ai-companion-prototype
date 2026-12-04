import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { SentenceEvaluationDetails } from './SentenceEvaluationDetails';
import type { Turn } from './speakingHistory';
import type { SpeakingEvaluation } from '../../services/englishSpeakingDemo';

export function SentenceAssessment({ turn, evaluation, onClose, renderAudio, audioError, returnFocusTo }: {
  turn: Turn;
  evaluation?: SpeakingEvaluation;
  onClose: () => void;
  renderAudio: (text: string) => React.ReactNode;
  audioError?: string;
  returnFocusTo?: HTMLElement | null;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previousFocus = returnFocusTo ?? document.activeElement as HTMLElement | null;
    dialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => { window.requestAnimationFrame(() => { if (previousFocus?.isConnected && !previousFocus.closest('[inert]')) previousFocus.focus(); }); };
  }, []);
  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') onClose();
    if (event.key !== 'Tab') return;
    const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"]') ?? []);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  return <div className="es-overlay" onClick={onClose}>
    <div className="es-dialog es-sentence-assessment" role="dialog" aria-modal="true" aria-labelledby="es-sentence-title" ref={dialog} onClick={event => event.stopPropagation()} onKeyDown={handleKeyDown}>
      <header className="es-sentence-header"><div><h2 id="es-sentence-title">这句话说得怎么样</h2><small>逐句复盘 · 示例评价</small></div><button type="button" aria-label="关闭逐句测评" onClick={onClose}><X size={20} /></button></header>
      <div className="es-sentence-body" tabIndex={0}>
        <section className="es-assessed-original"><div className="es-spoken-line">{renderAudio(turn.answer)}<strong lang="en">{turn.answer}</strong></div>{turn.answerZh && <p>{turn.answerZh}</p>}</section>
        {audioError && <p className="es-audio-error" role="status">{audioError}</p>}
        <SentenceEvaluationDetails turn={turn} evaluation={evaluation} renderAudio={renderAudio} />
        <small className="es-assessment-disclaimer">本地示例反馈 · 不调用真实识别、测评或翻译接口。播放为示范朗读。</small>
      </div>
    </div>
  </div>;
}
