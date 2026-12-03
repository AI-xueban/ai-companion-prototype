import React from 'react';
import { MessageCircle, Mic, BookOpen, Star, ChevronRight, CheckCircle2 } from 'lucide-react';
import type { Session, Turn } from './speakingHistory';
import { createDemoReport } from '../../services/englishSpeakingDemo';

export function SpeakingReportView({ session, renderAudio, openAssessment }: {
  session: Session; renderAudio: (text: string) => React.ReactNode;
  openAssessment: (turn: Turn, trigger: HTMLButtonElement) => void;
}) {
  const report = session.report || createDemoReport(session);
  const spoken = session.turns.filter(turn => !turn.textOnly);
  const [filter, setFilter] = React.useState<'all' | 'improve'>('all');
  const [expanded, setExpanded] = React.useState<number | null>(null);
  const star = Number(report.summary.star);
  const starText = ['尚未完成任务', '完成主要任务', '完成主要任务与部分子任务', '完成主要任务与全部子任务'][star] || '暂无任务评价';
  const measures = [
    { name: '语法表达', value: report.summary.grammarScore, caption: '语法得分', cls: 'grammar' },
    { name: '发音表现', value: spoken.length ? report.summary.voiceScore : null, caption: spoken.length ? '有评价的语音回答' : '本次没有英文录音', cls: 'voice' },
  ];
  return <div className="es-report-content">
    <div className="es-report-heading"><div><span className="es-eyebrow">PRACTICE REVIEW</span><h1>{spoken.length ? '每一次开口，都有进步' : '把想说的话，表达出来了'}</h1><p>{report.scene.name} · 本地示例报告</p></div><span className="es-report-stamp"><CheckCircle2 size={19} />练习已完成</span></div>
    <div className="es-summary-strip">
      {[{ icon: MessageCircle, value: session.turns.length, unit: '轮', label: '完成对话' }, { icon: Mic, value: spoken.length, unit: '次', label: '英文开口' }, { icon: BookOpen, value: report.summary.wordNum, unit: '词', label: '表达词数（含文字）' }].map(item => <div key={item.label}><item.icon size={21} /><strong>{item.value}<small>{item.unit}</small></strong><span>{item.label}</span></div>)}
    </div>
    <div className="es-report-overview">
      {measures.map(item => <section className={'es-report-metric ' + item.cls} key={item.name}><span>{item.name}</span><div className="es-score-orbit" style={{ '--score': Number(item.value ?? 0) * 3.6 + 'deg' } as React.CSSProperties}><strong>{item.value ?? '—'}<small>{item.value !== null && '示例分'}</small></strong></div><p>{item.caption}</p></section>)}
      <section className="es-task-card"><span>场景任务完成情况</span><div className="es-task-stars" aria-label={star + '星'}>{[1, 2, 3].map(value => <Star key={value} size={29} fill={value <= star ? 'currentColor' : 'none'} className={value <= star ? 'filled' : ''} />)}</div><strong>{starText}</strong><p>{session.sceneSnapshot?.mainTask || report.scene.name}</p><ul>{session.sceneSnapshot?.subTasks.map(task => <li key={task}>{task}</li>)}</ul><small>星级表示整体任务完成情况</small></section>
    </div>
    <section className="es-sentence-review"><div className="es-review-heading"><div><h2>逐句复盘</h2><p>听示范、看反馈，把每一句练得更好</p></div><div className="es-tabs">{(['all', 'improve'] as const).map(value => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === 'all' ? '全部表达' : '需要改进'}</button>)}</div></div>
      {report.history.map((evaluation, index) => {
        const turn = session.turns[index];
        if (!turn || filter === 'improve' && evaluation.needImprove !== 'true') return null;
        return <article className="es-review-item" key={evaluation.index}><div className="es-review-number">{String(index + 1).padStart(2, '0')}</div><div className="es-review-main"><small>{turn.textOnly ? '文字回答' : turn.source === 'reading' ? '英文跟读' : '英文回答'} · {evaluation.needImprove === 'true' ? '可以再练练' : '表达不错'}</small><div className="es-spoken-line">{renderAudio(turn.answer)}<strong lang="en">{turn.answer}</strong></div><div className="es-review-tags"><span>语法 {evaluation.suggest.grammar?.score ?? '暂无评价'}</span><span>发音 {turn.textOnly ? '无录音' : evaluation.suggest.voice?.overall ?? '暂无评价'}</span>{turn.usedHint && <span>使用过提示</span>}</div>
          {expanded === index && <div className="es-inline-evaluation"><p>{evaluation.suggest.grammar?.advice || '本句未返回语法建议。'}</p>{evaluation.suggest.voice?.words.map(word => <p key={word.word}><b>{word.word}</b> · {word.text}</p>)}{!evaluation.suggest.voice && <p>{turn.textOnly ? '文字回答不评价发音。' : '本句暂无语音评价。'}</p>}</div>}
          <div className="es-review-links"><button type="button" aria-expanded={expanded === index} onClick={() => setExpanded(expanded === index ? null : index)}>{expanded === index ? '收起反馈' : '展开反馈'}</button><button type="button" aria-label={'查看第' + (index + 1) + '句详细测评'} onClick={event => openAssessment(turn, event.currentTarget)}>详细测评<ChevronRight size={15} /></button></div>
        </div></article>;
      })}
      {filter === 'improve' && !report.history.some(item => item.needImprove === 'true') && <p className="es-report-empty">本次没有需要改进的句子，继续保持。</p>}
    </section>
    <p className="es-report-footnote">按有道报告字段组织的本地演示，分数与反馈均为示例。语音评分尺度以真实服务验证为准。</p>
  </div>;
}
