import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, RotateCcw } from 'lucide-react';
import { PracticeSetupDialog, type PracticeCoveragePoint, type PracticeSetupResult } from './PracticeSetupDialog';
import { PracticeShortageDialog, type PracticeShortageVariant } from './PracticeShortageDialog';
import { PRACTICE_DIFFICULTIES } from '../../data/juniorSyncAssessment';
import type { DegreeTotals } from '../../services/questionStock';

interface ReviewCase {
  id: string;
  name: string;
  context: string;
  chapterCount: number;
  points: PracticeCoveragePoint[];
  simulateShortage?: boolean;
  fresh?: boolean;
  exception?: PracticeShortageVariant;
}

// QuesCount snapshots verified against the supplied original book details, 2026-12-11.
const temperature: PracticeCoveragePoint = { id: '244116', title: '温度的估测', counts: [750, 289, 42, 2, 0] };
const thermometer: PracticeCoveragePoint = { id: '2441212', title: '体温计的量程', counts: [2, 4, 0, 0, 0] };
const manyMissing: PracticeCoveragePoint[] = [
  { ...temperature, chapter: '第1章 物态及其变化' },
  { ...thermometer, chapter: '第1章 物态及其变化' },
  { id: '2441213', title: '体温计的分度值', counts: [2, 3, 0, 0, 0], chapter: '第1章 物态及其变化' },
  { id: '244173', title: '蒸发与沸腾的异同', counts: [0, 0, 0, 0, 0], chapter: '第1章 物态及其变化' },
  { id: '2441734', title: '蒸发和沸腾都是汽化', counts: [7, 19, 0, 0, 0], chapter: '第1章 物态及其变化' },
  { id: '2412228', title: '天平的量程', counts: [2, 2, 0, 0, 0], chapter: '第2章 物质世界的尺度、质量和密度' },
  { id: '2421413', title: '噪声的来源', counts: [17, 6, 0, 0, 0], chapter: '第4章 声现象' },
  { id: '2421422', title: '噪声的危害', counts: [4, 14, 0, 0, 0], chapter: '第4章 声现象' },
  { id: '243152', title: '光折射的光线与角度问题', counts: [0, 0, 0, 0, 0], chapter: '第5章 光现象' },
  { id: '2431741', title: '太阳光谱', counts: [0, 1, 0, 0, 0], chapter: '第5章 光现象' },
];
const CASES: ReviewCase[] = [
  ...(['no_new', 'empty_bank', 'daily_limit', 'subject_daily_limit'] as const).map(exception => ({ id: `fresh-${exception}`, fresh: true, exception, name: { no_new: '取题后无新题', empty_bank: '题库无题', daily_limit: '今日额度已满', subject_daily_limit: '学科额度已满' }[exception], context: '八年级上册 · 物理', chapterCount: 1, points: [{ ...temperature, inventoryCounts: temperature.counts!, counts: [12, 9, 8, 1, 0] } as PracticeCoveragePoint] })),
  { id: 'fresh-shortage', fresh: true, name: '取题后不足', context: '八年级上册 · 物理', chapterCount: 1, simulateShortage: true, points: [
    { ...temperature, inventoryCounts: temperature.counts!, counts: [12, 9, 8, 1, 0] },
    { id: 'demo-thermometer-use', title: '温度计的使用', inventoryCounts: [120, 84, 36, 3, 0], counts: [8, 6, 0, 0, 0] },
  ] },
  { id: 'fresh-partial', fresh: true, name: '部分知识点已练完', context: '八年级上册 · 物理', chapterCount: 1, points: [
    { ...temperature, inventoryCounts: temperature.counts!, counts: [12, 9, 8, 1, 0] },
    { id: 'demo-thermometer-use', title: '温度计的使用', inventoryCounts: [120, 84, 36, 3, 0], counts: [8, 6, 0, 0, 0] },
  ] },
  { id: 'fresh-all', fresh: true, name: '中等题全部练过', context: '八年级上册 · 物理', chapterCount: 1, points: [
    { ...temperature, inventoryCounts: temperature.counts!, counts: [12, 9, 0, 1, 0] },
    { id: 'demo-thermometer-use', title: '温度计的使用', inventoryCounts: [120, 84, 36, 3, 0], counts: [8, 6, 0, 0, 0] },
  ] },
  { id: 'fresh-mixed', fresh: true, name: '无题与练完混合', context: '八年级上册 · 物理', chapterCount: 1, points: [
    { ...temperature, inventoryCounts: temperature.counts!, counts: [12, 9, 8, 1, 0] },
    { ...thermometer, inventoryCounts: thermometer.counts!, counts: [1, 2, 0, 0, 0] },
    { id: 'demo-thermometer-use', title: '温度计的使用', inventoryCounts: [120, 84, 36, 3, 0], counts: [8, 6, 0, 0, 0] },
  ] },
  { id: 'partial', name: '部分知识点缺题', context: '北师大版 · 八年级上册 · 物理', chapterCount: 1, points: [temperature, thermometer] },
  { id: 'many', name: '多个知识点缺题', context: '北师大版 · 八年级上册 · 物理', chapterCount: 4, points: manyMissing },
  { id: 'disjoint', name: '没有共同难度', context: '北师大版 · 八年级上册 · 物理', chapterCount: 2, points: [thermometer, { id: '241253', title: '等效替代法测密度', counts: [0, 0, 1, 0, 0] }] },
  { id: 'small', name: '只有1题可练', context: '人教版（2024） · 八年级下册 · 数学', chapterCount: 1, points: [{ id: '224lv', title: '四边形定义', counts: [16, 2, 0, 0, 0] }, { id: '224lw', title: '四边形内角和', counts: [8, 21, 1, 0, 0] }] },
  { id: 'empty', name: '全部无题', context: '上海版 · 六年级上册 · 数学', chapterCount: 1, points: [{ id: '12161', title: '探索规律', counts: [0, 0, 0, 0, 0] }] },
  { id: 'unknown', name: '题量未确认', context: '北师大版 · 八年级上册 · 物理', chapterCount: 1, points: [temperature, { ...thermometer, counts: null }] },
  { id: 'shortage', name: '取题后不足（模拟）', context: '北师大版 · 八年级上册 · 物理', chapterCount: 1, points: [temperature, thermometer], simulateShortage: true },
];

interface PracticePlan { setup: PracticeSetupResult; included: PracticeCoveragePoint[]; omitted: PracticeCoveragePoint[]; }

function ReviewFlow({ sample, unit = false }: { sample: ReviewCase; unit?: boolean }) {
  const [selected, setSelected] = useState(() => sample.points.map(point => point.id));
  const [setupOpen, setSetupOpen] = useState(!sample.exception);
  const [exceptionOpen, setExceptionOpen] = useState(Boolean(sample.exception));
  const [draft, setDraft] = useState<Pick<PracticeSetupResult, 'questionCount' | 'difficulty' | 'scenario' | 'questionTypeCounts'> | null>(null);
  const [unknownResolved, setUnknownResolved] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [pending, setPending] = useState<PracticeSetupResult | null>(null);
  const [shortage, setShortage] = useState<PracticeSetupResult | null>(null);
  const [plan, setPlan] = useState<PracticePlan | null>(null);
  const [dialogEpoch, setDialogEpoch] = useState(0);
  useEffect(() => {
    if (!retrying) return;
    const timer = window.setTimeout(() => { setUnknownResolved(true); setRetrying(false); }, 450);
    return () => window.clearTimeout(timer);
  }, [retrying]);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      if (sample.simulateShortage && pending.questionCount > 3) setShortage(pending);
      else finish(pending);
      setPending(null);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [pending]);

  const points = useMemo(() => sample.points.map(point => unknownResolved && !point.counts ? thermometer : point), [sample, unknownResolved]);
  const selectedPoints = useMemo(() => points.filter(point => selected.includes(point.id)), [points, selected]);
  const labels = useMemo(() => selectedPoints.map(point => point.title), [selectedPoints]);
  const counts = useMemo(() => selectedPoints.reduce<DegreeTotals>((total, point) => total.map((count, index) => count + (point.counts?.[index] ?? 0)) as DegreeTotals, [0, 0, 0, 0, 0]), [selectedPoints]);
  const inventory = useMemo(() => sample.fresh ? selectedPoints.reduce<DegreeTotals>((total, point) => total.map((count, index) => count + (point.inventoryCounts?.[index] ?? 0)) as DegreeTotals, [0, 0, 0, 0, 0]) : undefined, [sample, selectedPoints]);
  const unknown = selectedPoints.some(point => !point.counts);
  const stock = { status: retrying ? 'loading' as const : unknown ? 'error' as const : 'ready' as const, counts: unknown ? null : counts, retry: () => setRetrying(true) };
  function finish(setup: PracticeSetupResult) {
    setPlan({ setup, included: selectedPoints.filter(point => (point.counts?.[setup.difficultyLevel - 1] ?? 0) > 0), omitted: selectedPoints.filter(point => !point.counts?.[setup.difficultyLevel - 1]) });
    setSetupOpen(false);
    setShortage(null);
  }
  function adjacent(direction: -1 | 1) {
    if (!shortage) return null;
    const item = PRACTICE_DIFFICULTIES[shortage.difficultyLevel - 1 + direction];
    return item && counts[item.level - 1] > 0 ? item : null;
  }
  function shift(direction: -1 | 1) {
    const next = adjacent(direction);
    if (!shortage || !next) return;
    setDraft({ ...shortage, difficulty: next.label });
    setDialogEpoch(value => value + 1);
    setShortage(null);
  }

  if (plan) return <div className="absolute inset-0 flex flex-col bg-slate-50">
    <header className="flex h-20 items-center gap-3 border-b border-slate-200 bg-white px-7"><button type="button" aria-label="返回知识点" onClick={() => setPlan(null)} className="rounded-xl p-2 text-slate-500"><ArrowLeft size={22} /></button><div><h1 className="text-[21px] font-semibold text-slate-900">本次出题范围</h1><p className="mt-1 text-[12px] text-slate-500">{plan.setup.difficulty} · {plan.setup.questionCount}题</p></div></header>
    <main className="min-h-0 flex-1 overflow-y-auto px-10 py-6">
      <h2 className="text-[15px] font-semibold text-slate-800">{plan.omitted.length ? `原来选了${selected.length}个知识点，本次${unit ? '只测' : '只练'}其中${plan.included.length}个。` : `本次练习你选的${selected.length}个知识点。`}</h2>
      <div className="mt-3 space-y-2">{plan.included.map(point => <div key={point.id} className="flex items-center gap-3 rounded-xl border border-violet-100 bg-white px-4 py-3 text-[14px] text-slate-800"><Check className="text-violet-600" size={18} />{point.title}</div>)}</div>
      {plan.omitted.length > 0 ? <div className="mt-5 rounded-xl bg-amber-50 px-4 py-3"><h2 className="text-[13px] font-semibold text-amber-900">{unit ? '本次未测' : '本次未练'}</h2>{plan.omitted.map(point => <p key={point.id} className="mt-2 text-[13px] text-amber-800">{point.title} · {sample.fresh && (point.inventoryCounts?.[plan.setup.difficultyLevel - 1] ?? 0) > 0 ? '该难度题都练过了' : '该难度暂无题目'}</p>)}</div> : null}
    </main>
    <footer className="flex justify-end gap-3 border-t border-slate-200 bg-white px-8 py-4"><button type="button" onClick={() => setPlan(null)} className="h-10 rounded-xl border border-slate-200 px-5 text-[13px] font-semibold text-slate-600">返回修改知识点</button><button type="button" onClick={() => { setPlan(null); setSetupOpen(true); }} className="h-10 rounded-xl bg-violet-600 px-6 text-[13px] font-semibold text-white">返回继续调整</button></footer>
  </div>;

  return <div className="absolute inset-0 flex flex-col bg-slate-50">
    <div inert={setupOpen || exceptionOpen} aria-hidden={setupOpen || exceptionOpen || undefined} className="flex min-h-0 flex-1 flex-col">
    <header className="flex h-20 items-center gap-3 border-b border-slate-200 bg-white px-7"><ChevronLeft size={24} className="text-slate-500" /><div><h1 className="text-[21px] font-semibold text-slate-900">{unit ? '单元测试' : '精准练习'}</h1><p className="mt-1 text-[12px] text-slate-500">{sample.context}</p></div></header>
    <main className="min-h-0 flex-1 overflow-y-auto px-8 py-6"><h2 className="mb-3 text-[13px] font-semibold text-slate-500">选择知识点</h2><div className="space-y-3">{points.map(point => <label key={point.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-5 py-5 text-[15px] font-medium ${selected.includes(point.id) ? 'border-violet-200 bg-violet-50/50 text-slate-800' : 'border-slate-200 bg-white text-slate-700'}`}><input type="checkbox" checked={selected.includes(point.id)} onChange={() => setSelected(values => values.includes(point.id) ? values.filter(id => id !== point.id) : [...values, point.id])} className="h-4 w-4 accent-violet-600" />{point.title}</label>)}</div></main>
    <footer className="flex items-center justify-between border-t border-slate-200 bg-white px-8 py-4"><p className="text-[14px] font-semibold text-slate-700">已选 {selected.length} 个知识点</p><button type="button" disabled={!selected.length} onClick={() => sample.exception ? setExceptionOpen(true) : setSetupOpen(true)} className="h-10 rounded-xl bg-violet-600 px-6 text-[13px] font-semibold text-white disabled:bg-slate-200 disabled:text-slate-400">{unit ? '开始测试' : '开始练习'}</button></footer>
    </div>
    <div inert={Boolean(shortage)} aria-hidden={shortage ? true : undefined}><PracticeSetupDialog key={dialogEpoch} open={setupOpen} title={unit ? '单元测试' : '精准练习'} coverageAction={unit ? '测试' : '练习'} selectedCount={selected.length} selectionSummary={`已选 ${selected.length} 个知识点`} chapterCount={sample.chapterCount} leafNoun="个知识点" selectedScopeLabels={labels} recommendedCount={5} initialQuestionCount={draft?.questionCount} initialDifficulty={draft?.difficulty ?? '中等'} stock={stock} freshInventory={inventory} coveragePoints={selectedPoints} startLabel={unit ? '开始测试' : '开始练习'} cancelLabel="返回修改" assembling={!!pending} onDraftChange={setDraft} onBackToScope={() => setSetupOpen(false)} onClose={() => setSetupOpen(false)} onConfirm={setPending} /></div>
    {sample.exception && exceptionOpen ? <PracticeShortageDialog open variant={sample.exception} scopeLabel="所选范围" difficulty="中等" scenarioLabel="" canLower={false} canRaise={false} cancelLabel={sample.exception === 'no_new' ? '返回修改' : '知道了'} onLower={() => {}} onRaise={() => {}} onCancel={() => setExceptionOpen(false)} /> : null}
    {shortage ? <div className="absolute inset-0 z-40"><PracticeShortageDialog open variant="below_count" scopeLabel="所选范围" description={selectedPoints.some(point => !point.counts?.[shortage.difficultyLevel - 1]) ? `跳过${selectedPoints.filter(point => !point.counts?.[shortage.difficultyLevel - 1]).length}个知识点。` : undefined} difficulty={shortage.difficulty} scenarioLabel="" availableCount={3} requestedCount={shortage.questionCount} canLower={!!adjacent(-1)} canRaise={!!adjacent(1)} cancelLabel="返回修改" onLower={() => shift(-1)} onRaise={() => shift(1)} onUseAvailable={() => finish({ ...shortage, questionCount: 3 })} onCancel={() => setShortage(null)} /></div> : null}
  </div>;
}

export function CoveragePracticeReview() {
  const [unit, setUnit] = useState(() => new URLSearchParams(window.location.search).get('kind') === 'unit');
  const freshReview = new URLSearchParams(window.location.search).get('fresh') === '1';
  const reviewCases = CASES.filter(item => Boolean(item.fresh) === freshReview);
  const [caseId, setCaseId] = useState(() => new URLSearchParams(window.location.search).get('case') || (freshReview ? 'fresh-partial' : 'partial'));
  const [run, setRun] = useState(0);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const resize = () => setScale(Math.max(0.35, Math.min((window.innerWidth - 32) / 768, (window.innerHeight - 160) / 512, 1.6)));
    resize(); window.addEventListener('resize', resize); return () => window.removeEventListener('resize', resize);
  }, []);
  const sample = reviewCases.find(item => item.id === caseId) || reviewCases[0];
  return <div className="flex min-h-screen flex-col items-center bg-slate-900 px-4 pb-4 pt-4 font-sans">
    <div className="mb-3 flex w-full max-w-[1229px] flex-wrap items-center justify-between gap-2 text-white"><div><h1 className="text-[16px] font-semibold">多知识点出题 · 边界场景</h1><p className="mt-1 text-[12px] text-slate-400">{freshReview ? '去重后无新题 · 交互评审；已做记录和新题数为模拟数据。' : '库存使用原教材快照；取题结果与故障为交互演示。'}</p></div><button type="button" onClick={() => setRun(value => value + 1)} className="flex items-center gap-1.5 rounded-lg border border-slate-600 px-3 py-2 text-[12px] text-slate-200"><RotateCcw size={14} />重新体验</button></div>
    <div className="mb-2 flex gap-2">{[false, true].map(value => <button key={String(value)} type="button" aria-pressed={unit === value} onClick={() => setUnit(value)} className="rounded-lg border border-slate-500 px-3 py-1 text-[12px] text-white">{value ? '单元测试' : '精准练习'}</button>)}</div><nav aria-label="评审场景" className="mb-4 flex w-full max-w-[1229px] flex-wrap gap-2">{reviewCases.map(item => <button type="button" key={item.id} aria-pressed={item.id === sample.id} onClick={() => setCaseId(item.id)} className={`rounded-lg border px-3 py-2 text-[12px] font-medium ${item.id === sample.id ? 'border-violet-300 bg-violet-100 text-violet-900' : 'border-slate-600 text-slate-300 hover:bg-slate-800'}`}>{item.name}</button>)}</nav>
    <div className="relative shrink-0 overflow-hidden rounded-xl bg-white shadow-2xl" style={{ width: 768 * scale, height: 512 * scale }}><div id="app-viewport" className="app-design-surface ai-v2-clean absolute left-0 top-0 overflow-hidden" style={{ width: 768, height: 512, transform: `scale(${scale})`, transformOrigin: 'top left' }}><ReviewFlow unit={unit} key={`${sample.id}:${run}`} sample={sample} /></div></div>
  </div>;
}
