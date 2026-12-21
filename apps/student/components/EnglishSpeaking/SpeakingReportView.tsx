import React from 'react';
import { SentenceEvaluationDetails } from './SentenceEvaluationDetails';
import { Star, BookOpen, AudioLines, MessageCircle } from 'lucide-react';
import type { Session, Turn } from './speakingHistory';
import { createDemoReport, demoSpeakingReportTranslation } from '../../services/englishSpeakingDemo';

export function SpeakingReportView({ session, renderAudio, renderOriginalAudio }: {
  renderOriginalAudio: (turn: Turn) => React.ReactNode; session: Session; renderAudio: (text: string) => React.ReactNode;

}) {
  const report = session.report || createDemoReport(session);
  const sceneTitle = report.scene.name || session.sceneSnapshot?.content || '';
  const sceneTranslation = demoSpeakingReportTranslation(sceneTitle);
  const spoken = session.turns.filter(turn => !turn.textOnly);
  const [filter, setFilter] = React.useState<'all' | 'improve'>('all');

  const star = Number(report.summary.star);
  const starText = ['尚未完成任务', '完成主要任务', '完成主要任务与部分子任务', '出色完成主要任务与全部子任务'][star] || '暂无任务评价';
  const measures = [
    { name: '语法得分', value: report.summary.grammarScore, cls: 'grammar', icon: BookOpen },
    { name: '发音得分', value: spoken.length ? report.summary.voiceScore : null, cls: 'voice', icon: AudioLines },
    { name: '总表达词数', value: report.summary.wordNum, cls: 'words', icon: MessageCircle },
  ];
  return <div className="es-report-content es-report-study">
    <section className="es-report-scene-summary" aria-label="练习概览">
      <div className="es-report-scene-identity"><div className="es-report-scene-emoji" aria-hidden="true">{report.scene.emoji || session.sceneSnapshot?.emoji || '💬'}</div>
      <div className="es-report-title-copy"><h1 lang="en">{sceneTitle}</h1>{sceneTranslation && <small className="es-report-translation" lang="zh-CN">{sceneTranslation}</small>}</div></div>
      <div className="es-report-scene-stars" aria-label={star + '星'}>{[1, 2, 3].map(value => <Star key={value} size={30} fill={value <= star ? 'currentColor' : 'none'} className={value <= star ? 'filled' : ''} />)}</div>
      <p>{starText}</p>
    </section>
    <div className="es-report-score-row">
      {measures.map(item => <section className={'es-report-score-tile ' + item.cls} key={item.name}><strong>{item.value ?? '—'}</strong><span><item.icon size={19} aria-hidden="true" />{item.name}</span></section>)}
    </div>
    <section className="es-sentence-review"><div className="es-review-heading"><div><h2>逐句复盘</h2></div><div className="es-tabs">{(['all', 'improve'] as const).map(value => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === 'all' ? '全部表达' : '需要改进'}</button>)}</div></div>
      {report.history.map((evaluation, index) => {
        const turn = session.turns[index];
        if (!turn || filter === 'improve' && evaluation.needImprove !== 'true') return null;
        return <article className="es-review-item" key={evaluation.index}><div className="es-review-number">{'第' + (index + 1) + '句'}</div><div className="es-review-main"><small>{evaluation.needImprove === 'true' ? '可以再练练' : '表达不错'}</small><div className="es-spoken-line">{renderOriginalAudio(turn)}<strong lang="en">{turn.answer}</strong></div>{turn.usedHint && <div className="es-review-tags"><span>使用过提示</span></div>}<SentenceEvaluationDetails turn={turn} evaluation={evaluation} renderAudio={renderAudio} showTranslations />
        </div></article>;
      })}
      {filter === 'improve' && !report.history.some(item => item.needImprove === 'true') && <p className="es-report-empty">本次没有需要改进的句子，继续保持。</p>}
    </section>
    <p className="es-report-footnote">按有道报告字段组织的本地演示，分数与反馈均为示例。语音评分尺度以真实服务验证为准。</p>
  </div>;
}
