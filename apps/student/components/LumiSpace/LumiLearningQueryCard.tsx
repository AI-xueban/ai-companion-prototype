import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, FileText, Play, RefreshCw, ShieldAlert } from 'lucide-react';
import type { UniversalQuizQuestion } from '../Quiz/UniversalQuizView';
import { formatLearningTime, type LearningQueryResult, type LearningVideo, type LearningVideoVisit } from '../../services/lumiLearningQueryDemo';

const action = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500';
interface Props {
  result: LearningQueryResult;
  busy?: boolean;
  compact?: boolean;
  showSuggestions?: boolean;
  onQuery: (text: string, retry?: boolean) => void;
  onPractice: (questions: UniversalQuizQuestion[]) => void;
  onVideo: (video: LearningVideo, resume: boolean) => void;
}

export const LumiLearningQueryCard: React.FC<Props> = ({ result, busy, compact = false, showSuggestions = true, onQuery, onPractice, onVideo }) => {
  const [preview, setPreview] = useState(false);
  const evidence = result.evidence.length > 0 && <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
      {result.evidence.map(record => <details key={record.id} className="group py-2.5">
        <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500">
          <span className="min-w-0"><span className="block text-sm font-semibold text-slate-800">{record.title}</span><span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{record.summary}</span><span className="mt-1 block text-xs text-slate-400">{record.source} · {record.time}</span></span>
          <span className="flex shrink-0 items-center gap-1 pt-0.5 text-xs text-violet-600">依据<ChevronDown size={13} className="transition-transform group-open:rotate-180" /></span>
        </summary>
        <dl className="mt-2 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
          {record.facts.map(([label, value]) => <div className="flex gap-3" key={label}><dt className="w-20 shrink-0 text-slate-500">{label}</dt><dd className="leading-relaxed text-slate-700">{value}</dd></div>)}
        </dl>
      </details>)}
    </div>;
  return <section aria-label="学习查询结果" className={compact ? 'lumi-query-compact' : 'w-full max-w-lg rounded-2xl rounded-tl-sm border border-violet-100 bg-white p-4 text-slate-700 shadow-sm'} data-testid="learning-query-result">
    {!compact && <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
      <span>{result.kind === 'questions' ? '题库检索' : result.kind === 'videos' ? '视频检索' : '我的学习记录'}</span>
      <span className="rounded-md bg-slate-100 px-2 py-0.5">示例数据</span>
    </div>}
    <p className="lumi-query-answer whitespace-pre-line text-sm leading-relaxed" role={result.state === 'error' ? 'status' : undefined}>{result.answer}</p>
    {compact ? <details className="lumi-query-sources">
      <summary>{result.evidence.length ? `查看依据 · ${result.evidence.length}条记录` : '查看查询范围'}</summary>
      <p className="mt-2 text-xs text-slate-400">{result.scope}</p>{evidence}
    </details> : <><p className="mt-2 text-xs text-slate-400">{result.scope}</p>{evidence}</>}

    {result.questions.length > 0 && <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
      <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">移项基础练习 · {result.questions.length}题</span><span className="text-xs text-slate-400">题库样例</span></div>
      <p className="text-sm leading-relaxed">{result.questions[0].content.stem}</p>
      {preview && <ol className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed">{result.questions.map((question, index) => <li key={question.id}><span className="font-semibold">{index + 1}. </span>{question.content.stem}</li>)}</ol>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={action} onClick={() => setPreview(!preview)} aria-expanded={preview}><FileText size={14} />{preview ? '收起题目' : '预览题目'}</button>
        <button type="button" className={`${action} !border-violet-600 !bg-violet-600 !text-white`} onClick={() => onPractice(result.questions)}><BookOpen size={14} />开始练习</button>
      </div>
    </div>}

    {result.videos.map(video => <article key={video.id} className="mt-3 rounded-xl border border-slate-200 p-3">
      <div className="flex items-start gap-3"><div aria-hidden="true" className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600"><Play size={21} /></div><div><h3 className="text-sm font-semibold">{video.title}</h3><p className="mt-1 text-xs text-slate-500">{video.source} · {Math.floor(video.seconds / 60)}分钟</p><p className="mt-1 text-xs text-slate-500">{video.topic}</p></div></div>
      <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={`${action} !border-violet-600 !bg-violet-600 !text-white`} onClick={() => onVideo(video, false)}><Play size={14} />从头观看</button><button type="button" className={action} onClick={() => onVideo(video, true)}>继续观看</button></div>
    </article>)}

    {result.state === 'error' && <button type="button" disabled={busy} className={`${action} mt-3 disabled:opacity-50`} onClick={() => onQuery(result.query, true)}><RefreshCw size={14} />重试查询</button>}
    {result.state === 'no-access' && <div className="mt-3 flex items-center gap-2 text-xs text-slate-500"><ShieldAlert size={14} />可以继续查询自己的学习情况。</div>}
    {showSuggestions && result.suggestions.length > 0 && <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">{result.suggestions.map(text => <button type="button" key={text} disabled={busy} onClick={() => onQuery(text)} className={`${action} disabled:opacity-50`}>{text}<ArrowRight size={13} /></button>)}</div>}
  </section>;
};

export interface LumiDemoPracticeOutcome {
  id: string;
  questions: UniversalQuizQuestion[];
  answers: Record<string, unknown>;
  correct: number;
  attempted: number;
  total: number;
}

export const LumiDemoPracticeResult: React.FC<{ outcome: LumiDemoPracticeOutcome; onReview: () => void; onQuery: (text: string) => void; active?: boolean }> = ({ outcome, onReview, onQuery, active = true }) => <section aria-label="本次练习结果" className="w-full max-w-lg rounded-2xl border border-violet-100 bg-white p-4 text-sm text-slate-700 shadow-sm">
  <div className="flex items-center gap-2 font-semibold"><CheckCircle2 size={17} className="text-violet-600" />本次练习已提交<span className="ml-auto text-xs font-normal text-slate-400">示例练习</span></div>
  <p className="mt-2 leading-relaxed">{outcome.total}题中已作答{outcome.attempted}题，答对{outcome.correct}题。{outcome.correct === outcome.total ? '这次都做对了，可以继续当前课节；一次练习还不能代表稳定掌握。' : '可以先回看本次作答，再选择需要的讲解。'}</p>
  <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={action} onClick={onReview}>查看本次作答</button>{active && <><button type="button" className={action} onClick={() => onQuery('找优学派的移项讲解视频')}>找视频看看<ArrowRight size={13} /></button><button type="button" className={action} onClick={() => onQuery('结合刚才的练习，我接下来怎么学？')}>接下来怎么学？</button></>}</div>
</section>;

export const LumiDemoVideoResult: React.FC<{ visit: LearningVideoVisit; onContinue: () => void; onQuery: (text: string) => void; active?: boolean; askFeedbackFirst?: boolean }> = ({ visit, onContinue, onQuery, active = true, askFeedbackFirst = false }) => <section aria-label="本次观看记录" className="w-full max-w-lg rounded-2xl border border-violet-100 bg-white p-4 text-sm text-slate-700">
  <div className="flex items-center gap-2 font-semibold"><Play size={16} className="text-violet-600" />{visit.video.title}</div>
  <p className="mt-2 leading-relaxed">{visit.advanced ? '刚才' : '这次'}播放停在{formatLearningTime(visit.positionSeconds)}，{askFeedbackFirst ? '位置已经保留。哪一步更清楚了，还是想换个讲法？' : visit.positionSeconds >= visit.video.seconds ? '已经播到结尾。想试一道移项题，看看自己的理解吗？' : '位置已经保留。想接着看，还是试一道移项题？'}</p>
  <div className="mt-3 flex flex-wrap gap-2">{visit.positionSeconds < visit.video.seconds && <button type="button" className={action} onClick={onContinue}>继续观看</button>}{active && !askFeedbackFirst && <><button type="button" className={action} onClick={() => onQuery('找一道移项的基础题')}>试一道题<ArrowRight size={13} /></button><button type="button" className={action} onClick={() => onQuery('结合刚才的观看和练习，我接下来怎么学？')}>接下来怎么学？</button></>}</div>
</section>;
