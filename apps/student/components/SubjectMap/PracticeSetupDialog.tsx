import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronDown, ChevronLeft, Minus, Plus, X } from 'lucide-react';
import {
  DEFAULT_PRACTICE_SCENARIO,
  PRACTICE_DIFFICULTIES,
  PRACTICE_QUESTION_MAX,
  PRACTICE_QUESTION_MIN,
  PRACTICE_QUESTION_PRESETS,
  PRACTICE_SCENARIOS,
  type PracticeDifficulty,
  type PracticeScenarioCode,
} from '../../data/juniorSyncAssessment';
import { DEFAULT_PRINT_REGION, getPrintCities, getPrintQuestionTypeAvailability, PRINT_PROVINCES } from '../../data/jyeooPrintQuestionTypeMock';
import { PRINT_DAILY_PAPER_REMAINING } from '../../data/practiceShortageDemo';
import { questionLimits } from '../../services/questionStock';
import type { QuestionStockState } from '../../hooks/useQuestionStock';
import type { PracticeCoveragePoint, DegreeTotals } from '../../services/questionStock';
export type { PracticeCoveragePoint } from '../../services/questionStock';

export interface PracticeSetupResult {
  questionCount: number;
  difficulty: PracticeDifficulty;
  difficultyLevel: 1 | 2 | 3 | 4 | 5;
  scenario: PracticeScenarioCode;
  scenarioLabel: string;
  questionTypeCounts?: QuestionTypeCount[];
  paperTitle?: string;
  paperKind?: string;
  includeAnswerAnalysis?: boolean;
}

export interface QuestionTypeCount { name: string; count: number; availableCount?: number; }
const EMPTY_SCOPE_LABELS: string[] = [];
const PAPER_TITLE_MAX_LENGTH = 40;

export interface PaperTitleContext {
  version?: string;
  grade?: string;
  term?: string;
}

const cleanTitlePart = (value?: string) => value?.trim().replace(/\s+/g, ' ') ?? '';
const limitTitle = (value: string, max = PAPER_TITLE_MAX_LENGTH) =>
  value.length <= max ? value : `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`;

/** 默认命名：学科 · 年级上下册 · 出版社 · 试卷类型 · 年月日。 */
export const generatePaperTitle = ({
  subject,
  paperKind = '单元测试卷',
  context,
}: {
  subject?: string;
  scopeLabels?: string[];
  paperKind?: string;
  context?: PaperTitleContext;
}) => {
  const kind = paperKind === '不限类型' ? '自定义练习卷' : cleanTitlePart(paperKind) || '自定义练习卷';
  const now = new Date();
  const date = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
  const title = [
    cleanTitlePart(subject),
    `${cleanTitlePart(context?.grade)}${cleanTitlePart(context?.term)}`,
    cleanTitlePart(context?.version),
    kind,
    date,
  ].filter(Boolean).join('·');
  return limitTitle(title, PAPER_TITLE_MAX_LENGTH);
};

export const getDefaultPrintQuestionTypes = (subject?: string, selectedScopeLabels: string[] = [], region = DEFAULT_PRINT_REGION): QuestionTypeCount[] =>
  getPrintQuestionTypeAvailability(subject, selectedScopeLabels, region).map((item) => ({
    ...item,
    count: Math.min(3, item.availableCount),
  }));

interface PracticeSetupDialogProps {
  open: boolean;
  selectedCount: number;
  selectionSummary?: string;
  includesCatalog?: boolean;
  chapterCount: number;
  leafNoun: string;
  subject?: string;
  /** 已勾选章节/知识点名称，用于筛选本次可用题型。 */
  selectedScopeLabels?: string[];
  /** 教材、年级与学期用于生成可读的默认试卷名称。 */
  paperTitleContext?: PaperTitleContext;
  recommendedCount: number;
  stock?: QuestionStockState;
  /** Per-point inventory in the currently selected textbook. */
  coveragePoints?: PracticeCoveragePoint[];
  /** If provided, stock.counts must be verified unseen counts; omit for inventory-only snapshots. */
  freshInventory?: DegreeTotals;
  coverageAction?: '练习' | '测试';
  /** Restore a returned group-paper draft instead of resetting the count. */
  initialQuestionCount?: number;
  /** 单元测试等短练习可传入更严格的上限。 */
  questionMax?: number;
  startLabel: string;
  /** 与 startLabel 对仗的次要按钮，如「暂不练习」「暂不测试」 */
  cancelLabel?: string;
  /** 弹窗主标题，按入口区分（精准练习 / 单元测试） */
  title?: string;
  /** 引导学生完成题量、难度选择 */
  guideText?: string;
  /** 打印试卷可选择纸质题型，并使用更大的题量范围。 */
  mode?: 'online' | 'print';
  questionPresets?: number[];
  assembling?: boolean;
  /** 打印助手当日组卷次数已满时，在设置页直接拦截。 */
  dailyQuotaReached?: boolean;
  initialDifficulty?: PracticeDifficulty;
  /** Persists edits while the user returns to modify the selected scope. */
  onDraftChange?: (draft: Pick<PracticeSetupResult, 'questionCount' | 'difficulty' | 'scenario' | 'questionTypeCounts'>) => void;
  /** Returns to the selection page without submitting a paper request. */
  onBackToScope?: () => void;
  onClose: () => void;
  onConfirm: (result: PracticeSetupResult) => void;
}

export const PracticeSetupDialog: React.FC<PracticeSetupDialogProps> = ({
  open,
  selectedCount,
  selectionSummary,
  includesCatalog = false,
  chapterCount,
  leafNoun,
  subject,
  selectedScopeLabels = EMPTY_SCOPE_LABELS,
  paperTitleContext,
  recommendedCount,
  stock,
  coveragePoints,
  freshInventory,
  coverageAction = '练习',
  initialQuestionCount,
  questionMax = PRACTICE_QUESTION_MAX,
  startLabel,
  cancelLabel = '暂不开始',
  title = '请选择题量和难度',
  guideText,
  mode = 'online',
  questionPresets = PRACTICE_QUESTION_PRESETS,
  assembling = false,
  dailyQuotaReached = false,
  initialDifficulty = '中等',
  onDraftChange,
  onBackToScope,
  onClose,
  onConfirm,
}) => {
  const isStockMode = mode === 'online' && Boolean(stock);
  const [difficultyChosen, setDifficultyChosen] = useState(false);
  const clampCount = (value: number) =>
    Math.min(questionMax, Math.max(PRACTICE_QUESTION_MIN, value));
  const [questionCount, setQuestionCount] = useState(() => clampCount(initialQuestionCount ?? recommendedCount));
  const [difficulty, setDifficulty] = useState<PracticeDifficulty>('中等');
  // Keep the existing request contract without restoring a removed scene filter from a draft.
  const scenario = DEFAULT_PRACTICE_SCENARIO;
  const [questionTypeCounts, setQuestionTypeCounts] = useState<QuestionTypeCount[]>(() => getDefaultPrintQuestionTypes(subject, selectedScopeLabels));
  const [printProvince, setPrintProvince] = useState(DEFAULT_PRINT_REGION.province);
  const [printCity, setPrintCity] = useState(DEFAULT_PRINT_REGION.city);
  const [paperTitle, setPaperTitle] = useState(() => generatePaperTitle({ subject, scopeLabels: selectedScopeLabels, context: paperTitleContext }));
  const [isPaperTitleEdited, setIsPaperTitleEdited] = useState(false);
  const [paperKind, setPaperKind] = useState('单元测试卷');
  const [includeAnswerAnalysis, setIncludeAnswerAnalysis] = useState(false);
  const isPrintMode = mode === 'print';
  const difficultyItem = PRACTICE_DIFFICULTIES.find(item => item.label === difficulty)!;
  const available = isStockMode && stock?.status === 'ready' ? stock.counts?.[difficultyItem.level - 1] ?? null : null;
  const limits = isStockMode ? questionLimits(available, questionMax) : { min: PRACTICE_QUESTION_MIN, max: questionMax };
  const validDifficulty = !isStockMode || (difficultyChosen && stock?.status === 'ready' && (available ?? 0) > 0);
  const visibleDifficulties = PRACTICE_DIFFICULTIES.filter(item =>
    !isStockMode || stock?.status !== 'ready' || ((freshInventory ?? stock.counts)?.[item.level - 1] ?? 0) > 0);
  const boundedCount = (n: number) => limits.max ? Math.min(limits.max, Math.max(limits.min, Math.trunc(n))) : 0;
  const effectiveRecommended = boundedCount(recommendedCount);
  const unknownCoverage = coveragePoints?.filter(point => !point.counts) ?? [];
  const missingCoverage = coveragePoints?.filter(point => point.counts && point.counts[difficultyItem.level - 1] === 0) ?? [];
  const missingGroups = [...missingCoverage.reduce((groups, point) => {
    const key = point.chapter ?? '';
    groups.set(key, [...(groups.get(key) ?? []), point]);
    return groups;
  }, new Map<string, PracticeCoveragePoint[]>())];
  const coveredCount = (coveragePoints?.length ?? 0) - missingCoverage.length - unknownCoverage.length;
  const showCoverage = validDifficulty || Boolean(freshInventory && stock?.status === 'ready' && freshInventory[difficultyItem.level - 1] > 0);
  const isExhausted = (point: PracticeCoveragePoint) =>
    Boolean(freshInventory && (point.inventoryCounts?.[difficultyItem.level - 1] ?? 0) > 0);
  const exhaustedCount = missingCoverage.filter(isExhausted).length;
  const reason = !exhaustedCount ? '无题' : exhaustedCount === missingCoverage.length ? '已练完' : '无新题';
  const skipSummary = coveredCount > 0
    ? `${missingCoverage.length} 个知识点在此难度下${reason}，本次跳过`
    : `${difficulty}题${reason === '已练完' ? '已练完' : '暂无新题'}`;
  const canStart = !assembling && !dailyQuotaReached && validDifficulty && unknownCoverage.length === 0 && (!coveragePoints || coveredCount > 0) && questionCount >= limits.min && questionCount <= limits.max && questionCount > 0;
  let resolvedStartLabel = startLabel;
  if (!isPrintMode && validDifficulty && missingCoverage.length && coveredCount > 0 && !unknownCoverage.length) {
    const verb = coverageAction === '测试' ? '测' : '练';
    resolvedStartLabel = includesCatalog ? `跳过并开始${coverageAction}`
      : coveredCount > questionCount ? `从${coveredCount}个知识点出题` : `只${verb}${coveredCount}个知识点`;
  }
  const dailyQuotaRemaining = dailyQuotaReached ? 0 : PRINT_DAILY_PAPER_REMAINING;
  const printQuestionLimit = Math.min(questionMax, 20);
  const selectedScopeKey = selectedScopeLabels.slice().sort().join('|');
  const resetKey = `${mode}|${subject ?? ''}|${selectedScopeKey}`;
  const lastResetKeyRef = useRef('');
  const onDraftChangeRef = useRef(onDraftChange);
  const lastDraftSignatureRef = useRef('');

  useEffect(() => {
    onDraftChangeRef.current = onDraftChange;
  }, [onDraftChange]);

  useEffect(() => {
    if (!open) {
      lastResetKeyRef.current = '';
      lastDraftSignatureRef.current = '';
      return;
    }
    if (lastResetKeyRef.current === resetKey) return;
    lastResetKeyRef.current = resetKey;
    setDifficulty(initialDifficulty);
    setDifficultyChosen(false);
    setQuestionCount(clampCount(initialQuestionCount ?? recommendedCount));
    setQuestionTypeCounts(getDefaultPrintQuestionTypes(subject, selectedScopeLabels));
    setPrintProvince(DEFAULT_PRINT_REGION.province);
    setPrintCity(DEFAULT_PRINT_REGION.city);
    setPaperTitle(generatePaperTitle({ subject, scopeLabels: selectedScopeLabels, context: paperTitleContext }));
    setIsPaperTitleEdited(false);
    setPaperKind('单元测试卷');
    setIncludeAnswerAnalysis(false);
  }, [open, resetKey, initialQuestionCount, recommendedCount, initialDifficulty, questionMax, subject, selectedScopeLabels, paperTitleContext]);

  // Resolve against each new range once. A missing middle band never silently selects another difficulty.
  const stockResetRef = useRef('');
  const stockKey = `${resetKey}|${stock?.status}|${stock?.counts?.join(',')}`;
  useEffect(() => {
    if (!open) { stockResetRef.current = ''; return; }
    if (!isStockMode || stock?.status !== 'ready' || stockResetRef.current === stockKey) return;
    stockResetRef.current = stockKey;
    const item = PRACTICE_DIFFICULTIES.find(d => d.label === initialDifficulty)!;
    const count = stock.counts?.[item.level - 1] ?? 0;
    const nextLimits = questionLimits(count, questionMax);
    setDifficulty(initialDifficulty);
    setDifficultyChosen(count > 0);
    setQuestionCount(nextLimits.max ? Math.min(nextLimits.max, Math.max(nextLimits.min, initialQuestionCount ?? recommendedCount)) : 0);
  }, [open, isStockMode, stockKey, stock, initialDifficulty, initialQuestionCount, recommendedCount, questionMax]);

  const chooseDifficulty = (label: PracticeDifficulty) => {
    if (!isStockMode) { setDifficulty(label); return; }
    const item = PRACTICE_DIFFICULTIES.find(d => d.label === label)!;
    const nextLimits = questionLimits(stock?.counts?.[item.level - 1] ?? null, questionMax);
    if (!nextLimits.max || stock?.status !== 'ready') return;
    setDifficulty(label);
    setDifficultyChosen(true);
    setQuestionCount(n => Math.min(nextLimits.max, Math.max(nextLimits.min, n || recommendedCount)));
  };

  const printQuestionCount = questionTypeCounts.reduce((total, item) => total + item.count, 0);

  useEffect(() => {
    if (!open || (isStockMode && !validDifficulty)) return;
    const draft = { questionCount: isPrintMode ? printQuestionCount : questionCount, difficulty, scenario, questionTypeCounts: isPrintMode ? questionTypeCounts : undefined };
    const signature = JSON.stringify(draft);
    if (lastDraftSignatureRef.current === signature) return;
    lastDraftSignatureRef.current = signature;
    onDraftChangeRef.current?.(draft);
  }, [open, questionCount, difficulty, scenario, isPrintMode, printQuestionCount, questionTypeCounts, isStockMode, validDifficulty]);

  const questionPresetsAsc = useMemo(() => {
    const set = new Set<number>([...questionPresets, isStockMode ? effectiveRecommended : recommendedCount]);
    if (isStockMode && limits.max) {
      set.add(limits.max);
      if (limits.max < 5) for (let n = 1; n <= limits.max; n++) set.add(n);
    }
    return [...set]
      .filter((n) => n >= 1 && n <= questionMax && (isStockMode || n >= PRACTICE_QUESTION_MIN))
      .sort((a, b) => a - b);
  }, [recommendedCount, questionMax, questionPresets, isStockMode, limits.max, effectiveRecommended]);

  const confirm = () => {
    if (!isPrintMode && !canStart) return;
    const item = PRACTICE_DIFFICULTIES.find((d) => d.label === difficulty) ?? PRACTICE_DIFFICULTIES[2];
    const scene = PRACTICE_SCENARIOS.find((d) => d.code === scenario) ?? PRACTICE_SCENARIOS[0];
    onConfirm({
      questionCount: isPrintMode ? Math.min(printQuestionCount, printQuestionLimit) : boundedCount(questionCount),
      difficulty: item.label,
      difficultyLevel: item.level,
      scenario: scene.code,
      scenarioLabel: isPrintMode ? scene.label : '',
      questionTypeCounts: isPrintMode ? questionTypeCounts.filter((item) => item.count > 0) : undefined,
      paperTitle: isPrintMode ? paperTitle.trim() : undefined,
      paperKind: isPrintMode ? paperKind : undefined,
      includeAnswerAnalysis: isPrintMode ? includeAnswerAnalysis : undefined,
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className={`absolute inset-0 z-20 flex ${isPrintMode ? 'bg-slate-50' : 'items-center justify-center px-4'}`}>
          {!isPrintMode ? (
            <motion.button
              type="button"
              aria-label="关闭设置"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={assembling ? undefined : onClose}
              className="absolute inset-0 bg-slate-950/35 backdrop-blur-[2px]"
            />
          ) : null}
          <motion.div
            role="dialog"
            aria-modal={isPrintMode ? undefined : 'true'}
            aria-labelledby="practice-setup-title"
            initial={isPrintMode ? { opacity: 0, x: 16 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={isPrintMode ? { opacity: 1, x: 0 } : { opacity: 1, y: 0, scale: 1 }}
            exit={isPrintMode ? { opacity: 0, x: 16 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', damping: 26, stiffness: 280 }}
            className={isPrintMode
              ? 'relative z-10 flex h-full w-full flex-col overflow-hidden bg-slate-50'
              : 'relative z-10 flex max-h-[calc(100%-2rem)] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_24px_64px_rgba(15,23,42,0.18)]'}
          >
            <div className={isPrintMode ? 'flex h-14 items-center border-b border-slate-200 bg-white px-6' : 'flex items-start justify-between px-5 pb-1.5 pt-3'}>
              {onBackToScope ? (
                <button type="button" onClick={onBackToScope} disabled={assembling} aria-label="修改组卷范围" className="mr-2 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40">
                  <ChevronLeft size={20} />
                </button>
              ) : null}
              {isPrintMode ? <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">组卷设置</h1> : null}
              {isPrintMode ? (
                <button
                  type="button"
                  onClick={confirm}
                  disabled={assembling || dailyQuotaReached || printQuestionCount === 0}
                  className="ml-auto h-9 rounded-xl bg-violet-600 px-5 text-[13px] font-semibold text-white transition hover:bg-violet-700 disabled:cursor-wait disabled:opacity-80"
                >
                  {assembling ? '正在组卷' : dailyQuotaReached ? '今日已达上限' : '生成组卷'}
                </button>
              ) : null}
              {!isPrintMode ? (
                <div className="min-w-0">
                  <h2 id="practice-setup-title" className="text-[16px] font-semibold text-slate-900">
                    {title}
                  </h2>
                  <>
                    {guideText && !isPrintMode ? (
                      <p className="mt-1 text-[12px] leading-5 text-slate-500">{guideText}</p>
                    ) : null}
                    <p title={selectedScopeLabels.join('、')} className={`truncate text-[12px] text-slate-400 ${guideText ? 'mt-0.5' : 'mt-1'}`}>
                      {selectionSummary ?? (selectedScopeLabels.length === 1 ? selectedScopeLabels[0] : `已选 ${chapterCount} 章 · ${selectedCount} ${leafNoun}`)}
                    </p>
                  </>
                </div>
              ) : null}
              {!isPrintMode ? (
                <button
                  type="button"
                  onClick={onClose}
                  disabled={assembling}
                  aria-label="关闭"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>

            {isPrintMode ? (
              <div className="border-b border-slate-100 bg-white px-6 pb-4">
                <div className="mx-auto flex w-full max-w-[900px] items-center justify-between rounded-xl border border-slate-100 bg-white px-3 py-2 text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-50 text-violet-500"><BookOpen size={14} /></span>
                    <p className="text-[13px] font-medium">已选 {chapterCount} 章 · {selectedCount} {leafNoun}</p>
                    <span className="h-3 w-px bg-slate-200" aria-hidden="true" />
                    <p className="text-[11px] text-slate-400">今日还可组卷 {dailyQuotaRemaining} 次</p>
                  </div>
                  {onBackToScope ? <button type="button" disabled={assembling} onClick={onBackToScope} className="text-[11px] font-medium text-violet-600 hover:text-violet-700 disabled:opacity-40">修改范围</button> : null}
                </div>
              </div>
            ) : null}

            <div className={isPrintMode ? 'mx-auto flex min-h-0 w-full max-w-[900px] flex-1 flex-col gap-3 overflow-hidden px-6 py-4' : 'flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-1'}>
              {isStockMode && stock?.status === 'loading' ? <p role="status" className="py-2 text-[12px] text-slate-500">正在加载题量…</p> : null}
              {isStockMode && stock?.status === 'error' ? <div role="alert" className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 p-2 text-[12px] text-amber-800"><span>当前范围题量暂不可用</span><button type="button" onClick={stock.retry} className="shrink-0 font-semibold underline">重新加载</button></div> : null}
              {isStockMode && stock?.status === 'ready' && stock.counts?.every(n => n === 0) ? <p role="status" className="rounded-xl bg-slate-50 p-2 text-[12px] text-slate-500">{freshInventory ? '所选知识点已无新题，请修改范围。' : '当前范围暂无题目，请修改范围。'}</p> : null}
              {!isPrintMode ? (
              <section aria-label="题量">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="减少题量"
                    disabled={assembling || !validDifficulty || questionCount <= limits.min}
                    onClick={() => setQuestionCount((n) => boundedCount(n - 1))}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Minus size={14} />
                  </button>
                  <div className="grid min-w-0 flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${questionPresetsAsc.length}, minmax(0, 1fr))` }}>
                    {questionPresetsAsc.map((preset) => {
                      const active = questionCount === preset;
                      const recommended = validDifficulty && preset === (isStockMode ? effectiveRecommended : recommendedCount);
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={active && validDifficulty}
                          disabled={assembling || !validDifficulty || preset < limits.min || preset > limits.max}
                          onClick={() => setQuestionCount(preset)}
                          className={`relative h-8 min-w-0 whitespace-nowrap rounded-xl border text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            active
                              ? 'border-violet-300 bg-violet-50 text-violet-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50/50'
                          }`}
                        >
                          {preset}题
                          {recommended ? <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-violet-100 px-1 text-[8px] leading-3 text-violet-600">荐</span> : null}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    aria-label="增加题量"
                    disabled={assembling || !validDifficulty || questionCount >= limits.max}
                    onClick={() => setQuestionCount((n) => boundedCount(n + 1))}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </section>
              ) : null}

              {!isPrintMode && visibleDifficulties.length > 0 ? <section>
                <div className="flex items-center gap-2">
                  <p className="shrink-0 text-[12px] font-semibold text-slate-700">难度{isStockMode ? <span className="block text-[10px] font-normal text-slate-400">{freshInventory ? '新题' : '参考'}</span> : null}</p>
                  <div className="grid flex-1 gap-1.5" style={{ gridTemplateColumns: `repeat(${visibleDifficulties.length}, minmax(0, 1fr))` }}>
                  {visibleDifficulties.map((item) => {
                    const active = validDifficulty && difficulty === item.label;
                    const count = stock?.status === 'ready' ? stock.counts?.[item.level - 1] : undefined;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${item.label}${isStockMode ? count === undefined ? '，题量未加载' : count === 0 ? freshInventory ? '，已练完' : '，暂无题目' : `，${freshInventory ? '新题' : '参考'}${count}题` : ''}`}
                        disabled={assembling || (isStockMode && (stock?.status !== 'ready' || !count))}
                        onClick={() => chooseDifficulty(item.label)}
                        className={`rounded-xl border px-1 py-1.5 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          active
                            ? 'border-violet-300 bg-violet-50 text-violet-700'
                            : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        {item.label}
                        {isStockMode ? <span className="mt-0.5 block whitespace-nowrap text-[10px] font-normal" title={count === undefined ? '' : `${count}题`}>{count === undefined ? '—' : count === 0 ? freshInventory ? '已练完' : '暂无题目' : count >= 10000 ? `约${(count / 10000).toFixed(1).replace(/\.0$/, '')}万题` : `${count}题`}</span> : null}
                      </button>
                    );
                  })}
                  </div>
                </div>
              </section> : null}

              {!isPrintMode && coveragePoints && showCoverage && unknownCoverage.length === 0 && missingCoverage.length > 0 ? (
                <details key={`${resetKey}|${difficulty}|${open}`} className="group shrink-0 rounded-xl bg-amber-50 text-amber-900">
                  <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12px] font-medium leading-5 outline-violet-400 [&::-webkit-details-marker]:hidden">
                    <span aria-live="polite">{skipSummary}</span>
                    <span className="flex shrink-0 items-center gap-0.5 font-semibold">
                      <span className="group-open:hidden">展开</span>
                      <span className="hidden group-open:inline">收起</span>
                      <ChevronDown aria-hidden="true" size={14} className="group-open:rotate-180" />
                    </span>
                  </summary>
                  <div role="region" aria-label="缺题知识点名单" tabIndex={0} className="mx-3 max-h-32 space-y-2 overflow-y-auto overscroll-contain border-t border-amber-200 py-2 pr-1 outline-violet-400" style={{ scrollbarGutter: 'stable' }}>
                    {missingGroups.map(([chapter, points]) => <div key={chapter} className="space-y-1.5">
                      {chapter && missingGroups.length > 1 ? <h3 className="py-0.5 text-[11px] font-semibold text-amber-700">{chapter} · {points.length}个</h3> : null}
                      {points.map(point => {
                        return <div key={point.id} className="flex items-start justify-between gap-4 text-[12px] leading-5"><p className="min-w-0 font-medium">{point.title}</p><p className="shrink-0 text-amber-800">{isExhausted(point) ? '本难度已练完' : '本难度无题'}</p></div>;
                      })}
                    </div>)}
                  </div>
                </details>
              ) : null}
              {!isPrintMode && unknownCoverage.length > 0 ? <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[12px] leading-5 text-amber-800"><p className="max-h-24 min-w-0 flex-1 overflow-y-auto">{unknownCoverage.map(point => point.title).join('、')}：题量尚未确认</p>{stock?.status === 'ready' ? <button type="button" onClick={stock.retry} className="shrink-0 font-semibold underline">重新加载</button> : null}</div> : null}

              {isPrintMode ? (
                <>
                  <section className="max-w-[720px] space-y-3">
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-3"><label className="flex min-w-0 flex-1 items-center gap-3" htmlFor="paper-title"><span className="w-14 shrink-0 text-[13px] font-semibold text-slate-700">试卷名称</span><input id="paper-title" value={paperTitle} maxLength={PAPER_TITLE_MAX_LENGTH} disabled={assembling} onChange={(event) => { setPaperTitle(event.target.value); setIsPaperTitleEdited(true); }} className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100" /></label><span className="mt-2 shrink-0 text-[10px] text-slate-400">{paperTitle.length}/{PAPER_TITLE_MAX_LENGTH}</span></div>
                      <div className="flex items-center gap-3"><p className="w-14 shrink-0 text-[13px] font-semibold text-slate-700">难度</p><div className="flex flex-wrap gap-1.5">{PRACTICE_DIFFICULTIES.map((item) => { const active = difficulty === item.label; return <button key={item.label} type="button" disabled={assembling} onClick={() => setDifficulty(item.label)} className={`h-8 w-16 rounded-lg border text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${active ? 'border-violet-300 bg-violet-50 text-violet-700' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}>{item.label}</button>; })}</div></div>
                      <div className="flex items-center gap-3"><h3 className="w-14 shrink-0 text-[13px] font-semibold text-slate-700">试卷类型</h3><div className="flex gap-2">{['单元测试卷', '期中测评卷', '真题卷', '不限类型'].map((item) => <button key={item} type="button" disabled={assembling} onClick={() => { setPaperKind(item); if (!isPaperTitleEdited) setPaperTitle(generatePaperTitle({ subject, scopeLabels: selectedScopeLabels, paperKind: item, context: paperTitleContext })); }} className={`h-9 w-[100px] rounded-lg border px-1 text-[11px] font-semibold ${paperKind === item ? 'border-violet-300 bg-violet-50 text-violet-700' : 'border-slate-200 bg-white text-slate-500 hover:border-violet-200'}`}>{item}</button>)}</div></div>
                      <div className="flex items-center gap-3"><h3 className="w-14 shrink-0 text-[13px] font-semibold text-slate-700">打印内容</h3><div className="flex gap-2"><button type="button" onClick={() => setIncludeAnswerAnalysis(true)} className={`h-9 w-[128px] rounded-lg border text-[11px] font-semibold ${includeAnswerAnalysis ? 'border-violet-300 bg-violet-50 text-violet-700' : 'border-slate-200 bg-white text-slate-500'}`}>试卷＋答案解析</button><button type="button" onClick={() => setIncludeAnswerAnalysis(false)} className={`h-9 w-[96px] rounded-lg border text-[11px] font-semibold ${!includeAnswerAnalysis ? 'border-violet-300 bg-violet-50 text-violet-700' : 'border-slate-200 bg-white text-slate-500'}`}>仅试卷</button></div></div>
                    </div>
                  </section>
                  <section className="max-w-[640px] space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-[14px] font-semibold text-slate-800">题型与题量</h3>
                      <p className="text-[12px] font-medium text-slate-500">共 <span className="text-violet-600">{printQuestionCount}</span> / {printQuestionLimit} 题</p>
                      <div className="ml-auto flex items-center gap-1.5">
                        <span className="text-[10px] font-medium text-slate-400">地区</span>
                        <select value={printProvince} disabled={assembling} onChange={(event) => { const province = event.target.value; const city = getPrintCities(province)[0]?.Name ?? ''; setPrintProvince(province); setPrintCity(city); setQuestionTypeCounts(getDefaultPrintQuestionTypes(subject, selectedScopeLabels, { province, city })); }} className="h-8 max-w-[104px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 outline-none focus:border-violet-300">{PRINT_PROVINCES.map((item) => <option key={item.ID} value={item.Name}>{item.Name}</option>)}</select>
                        <select value={printCity} disabled={assembling} onChange={(event) => { const city = event.target.value; setPrintCity(city); setQuestionTypeCounts(getDefaultPrintQuestionTypes(subject, selectedScopeLabels, { province: printProvince, city })); }} className="h-8 max-w-[104px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 outline-none focus:border-violet-300">{getPrintCities(printProvince).map((city) => <option key={city.ID} value={city.Name}>{city.Name}</option>)}</select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {questionTypeCounts.map((item, index) => (
                        <div key={item.name} className="flex h-9 items-center rounded-lg border border-slate-100 bg-white px-2.5">
                          <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-slate-700">{item.name}<span className="ml-1 text-[10px] font-normal text-slate-400">可用 {item.availableCount ?? '—'} 题</span></span>
                          <button type="button" aria-label={`减少${item.name}数量`} disabled={assembling || item.count === 0} onClick={() => setQuestionTypeCounts((current) => current.map((type, position) => position === index ? { ...type, count: Math.max(0, type.count - 1) } : type))} className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-35"><Minus size={12} /></button>
                          <span className="w-6 text-center text-[12px] font-semibold text-slate-800">{item.count}</span>
                          <button type="button" aria-label={`增加${item.name}数量`} disabled={assembling || printQuestionCount >= printQuestionLimit || (item.availableCount != null && item.count >= item.availableCount)} onClick={() => setQuestionTypeCounts((current) => current.map((type, position) => position === index ? { ...type, count: type.count + 1 } : type))} className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-35"><Plus size={12} /></button>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              ) : null}

            </div>

            {!isPrintMode ? <div className="flex items-center gap-2 px-5 pb-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={assembling}
                className="h-9 flex-1 rounded-2xl bg-slate-100 text-[13px] font-semibold text-slate-600 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={confirm}
                disabled={!canStart}
                className="h-9 flex-[1.4] rounded-2xl bg-violet-600 text-[13px] font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {assembling ? '正在出题…' : resolvedStartLabel}
              </button>
            </div> : null}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
