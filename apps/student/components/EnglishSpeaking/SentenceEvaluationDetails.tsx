import React from 'react';
import type { Turn } from './speakingHistory';
import { demoSpeakingReportTranslation, type SpeakingEvaluation } from '../../services/englishSpeakingDemo';

const hasScore = (value: string | undefined) => value != null && value.trim() !== '' && Number.isFinite(Number(value));

export function SentenceEvaluationDetails({ turn, evaluation, renderAudio, showTranslations = false }: {
  turn: Turn; evaluation?: SpeakingEvaluation; renderAudio: (text: string) => React.ReactNode; showTranslations?: boolean;
}) {
  const grammar = evaluation?.suggest.grammar;
  const voice = turn.textOnly ? null : evaluation?.suggest.voice;
  const showGrammar = !!grammar && (hasScore(grammar.score) || !!grammar.advice?.trim());
  const voiceWords = voice?.words?.filter(word => word.word?.trim() && word.text?.trim()) ?? [];
  const showVoice = !!voice && (hasScore(voice.overall) || voiceWords.length > 0);
  const rewrites = evaluation?.paraphrase?.filter(sentence => {
    const revised = sentence.diffs?.filter(diff => diff.operation !== 'DELETE').map(diff => diff.text).join('');
    return !!revised?.trim() && revised.trim() !== sentence.rawSent.trim();
  }) ?? [];
  if (!showGrammar && !showVoice && !rewrites.length) return null;
  return <div className="es-evaluation-details">
    {(showGrammar || showVoice) && <div className="es-evaluation-pair">
      {showGrammar && <section className="es-feedback-section"><h3>语法表达 {hasScore(grammar?.score) && <strong>{grammar?.score}<small> 分</small></strong>}</h3>{grammar?.advice?.trim() && <p>{grammar.advice}</p>}</section>}
      {showVoice && <section className="es-feedback-section"><h3>发音表现 {hasScore(voice?.overall) && <strong>{voice?.overall}<small> 分</small></strong>}</h3>{voiceWords.length > 0 && <p>可以重点练习下面的词。</p>}
        {voiceWords.map(word => <div className="es-pronunciation-word" key={word.word}>{renderAudio(word.word)}<strong lang="en">{word.word}</strong><p>{word.text}</p></div>)}
      </section>}
    </div>}
    {rewrites.length > 0 && <section className="es-feedback-section"><h3>表达润色</h3>{rewrites.map((sentence, index) => { const revised = sentence.diffs!.filter(diff => diff.operation !== 'DELETE').map(diff => diff.text).join(''); const translation = showTranslations ? demoSpeakingReportTranslation(revised) : ''; return <div className="es-rewrite" key={index}><div className="es-spoken-line es-rewrite-comparison">{renderAudio(sentence.diffs!.filter(diff => diff.operation !== 'DELETE').map(diff => diff.text).join(''))}<p className="es-diff" lang="en">{sentence.diffs!.map((diff, i) => <React.Fragment key={i}>{diff.operation === 'DELETE' ? <del>{diff.text}</del> : diff.operation === 'INSERT' ? <ins>{diff.text}</ins> : <span>{diff.text}</span>}</React.Fragment>)}</p></div>{translation && <p className="es-report-translation es-rewrite-translation" lang="zh-CN">{translation}</p>}</div>; })}</section>}
  </div>;
}
