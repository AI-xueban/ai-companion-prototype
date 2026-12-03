import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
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
        <div className="es-sentence-scores es-two-scores">
          <div><span>语法表达</span><strong>{evaluation?.suggest.grammar?.score ?? '—'}<small>示例分</small></strong></div>
          <div><span>发音表现</span><strong>{turn.textOnly ? '—' : evaluation?.suggest.voice?.overall ?? '—'}<small>{!turn.textOnly && evaluation?.suggest.voice && '示例分'}</small></strong></div>
        </div>
        <section className="es-feedback-section"><h3>语法建议</h3><p>{evaluation?.suggest.grammar?.advice || '本句暂无语法评价。'}</p></section>
        <section className="es-feedback-section"><h3>发音反馈</h3><p>{turn.textOnly ? '直接发送的译文没有英文录音，不评价发音。' : !evaluation?.suggest.voice ? '本句暂无语音评价。' : !evaluation.suggest.voice.words.length ? '本句没有需要特别练习的发音词。' : '可以重点练习下面的词。'}</p>
          {evaluation?.suggest.voice?.words.map(word => <div className="es-pronunciation-word" key={word.word}><div className="es-spoken-line">{renderAudio(word.word)}<strong>{word.word}</strong></div><p>{word.text}</p></div>)}
        </section>
        <section className="es-feedback-section"><h3>表达润色</h3>{evaluation?.paraphrase?.length ? evaluation.paraphrase.map((sentence, index) => <div className="es-rewrite" key={index}><small>原句</small><p lang="en">{sentence.rawSent}</p>{sentence.diffs ? <><small>修改对照</small><p className="es-diff" lang="en">{sentence.diffs.map((diff, i) => <React.Fragment key={i}>{diff.operation === 'DELETE' ? <del>{diff.text}</del> : diff.operation === 'INSERT' ? <ins>{diff.text}</ins> : <span>{diff.text}</span>}</React.Fragment>)}</p><div className="es-spoken-line">{renderAudio(sentence.diffs.filter(diff => diff.operation !== 'DELETE').map(diff => diff.text).join(''))}<span lang="en">{sentence.diffs.filter(diff => diff.operation !== 'DELETE').map(diff => diff.text).join('')}</span></div></> : <p>这句话没有润色修改。</p>}</div>) : <p>本句未提供润色建议，较短表达也可能没有润色结果。</p>}</section>
        <small className="es-assessment-disclaimer">本地示例反馈 · 不调用真实识别、测评或翻译接口。播放为示范朗读。</small>
      </div>
    </div>
  </div>;
}
