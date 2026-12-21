import { createKnowledgeExceptionDemo, demoQuestionCounts, isKnowledgeExceptionDemo, isNoVideoDemo, getExceptionDemoHealth } from '../../data/knowledgeExceptionDemo';
import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronLeft, Compass, ArrowUpRight, BookOpen, Sparkles, History, Check, ChevronRight, ArrowRight, Layers } from 'lucide-react';
import { SubjectMap as ThemeLearning, type ExpeditionScreen } from './SubjectMap';
import { loadAcademicContext } from '../../services/academicContextStore';
import { getAvailableTextbookVersions, resolveTextbookVersion } from '../../services/textbookVersionStore';
import { APP_CONFIG } from '../../config/appConfig';
import './bookKnowledgeLearning.css';
import { KnowledgeTracePage } from './KnowledgeTracePage';
import { PointLearningCard } from './PointLearningCard';
import { ChapterTrainingPanel, chapterTrainingId, pointTrainingLabels, type TextTrainingDifficulty } from './ChapterTrainingPanel';
import type { PointTree } from './pointTrace';
import { buildStagePointIndex, buildStageTrace } from './stagePointTrace';
import { BookBranchGraph } from './BookBranchGraph';
import { BookChapterPicker } from './BookChapterPicker';
import type { PointKnowledgeDetails } from './pointKnowledgeDetails';
import { catalogPath, initialSection, buildBookGraph, bookLearningOrder, type Point, type Catalog } from './bookLearningGraph';
import { VideoLesson } from '../Learning/VideoLesson';
import { QuizPage } from '../Quiz/QuizPage';
import type { QuizResultItem } from '../Quiz/UniversalQuizResult';
import { DailyConquerModal } from '../MistakeVault/DailyConquerModal';
import { getMistakeVaultData } from '../../services/geminiService';
import { selectPointMistakes, recordPointCorrections, registerPointMistakes } from '../../services/knowledgePointMistakes';
import type { MistakeItem } from '../../types';
import { getBookPointResource, getBookPointPractice, getBookPointVideos, getBookTextVideos, type KnowledgeVideo } from '../../data/bookKnowledgeResources';
import { knowledgeVideoItemId, knowledgeVideoProgressId, getKnowledgeVideoEntry } from './knowledgeVideoProgress';
import { readBookPointProgress, writeBookPointProgress, applyPointPractice, applyStagePractice, recommendSectionPoint, prototypeChapterId, resetPrototypeChapter, type PointStatus } from '../../services/bookKnowledgeProgress';
import { subscribeSyncLessonProgress, getSyncLessonProgressVersion } from '../../services/syncMicroLessonProgress';
import { getPrototypePointHealth } from './prototypePointHealth';
import { KG_SCOPE_MICRO_LESSON, sectionPracticeQuizFields } from '../../utils/kgMicroLesson';
import type { Task } from '../../types';
import type { RewardGrantResult } from '../../types/reward';

export type { ExpeditionScreen };
type Book = { id: string; name: string; edition: string; grade: string; term: string; children: Catalog[] };
type Props = React.ComponentProps<typeof ThemeLearning> & {
  onKnowledgeReward?: (result: RewardGrantResult) => void;
  learningView?: 'map' | 'theme';
  onLearningViewChange?: (view: 'map' | 'theme') => void;
};
const loaders = import.meta.glob(['../../data/learning-books/*.json', '../../data/learning-books/grade7-first-term/*.json']);
const pointTreeLoaders = import.meta.glob('../../data/learning-books/point-trees/*.json');
const pointDetailLoaders = import.meta.glob('../../data/learning-books/point-details/*.json');
const codes: Record<string, string> = { 数学: 'math', 语文: 'chinese', 英语: 'english', 物理: 'physics', 化学: 'chemistry', 生物: 'bio', 地理: 'geography', 历史: 'history', 道德与法治: 'politics', 科学: 'science' };
const grades = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'];
const chapterPoints = (node: Catalog): Point[] => node.points.concat(node.children.flatMap(chapterPoints));
const hasScoredAnswer = (question: QuizResultItem) => Boolean(String(question.userAnswer ?? '').trim() || question.paperSelfGrade);

export function SubjectMap(props: Props) {
  const chapterTrainingMode = props.activeSubject === '语文' || props.activeSubject === '英语';
  const [localView, setView] = useState<'map' | 'theme'>('map');
  const view = chapterTrainingMode ? 'map' : props.learningView ?? localView;
  const [themeVisited, setThemeVisited] = useState(false);
  const [themeHistorySignal, openThemeHistory] = useState(0);
  const [book, setBook] = useState<Book | null>(null);
  const [leaf, setLeaf] = useState<Catalog | null>(null);
  const [selectedPoint, setPoint] = useState<Point | null>(null);
  const [learningPoint, setLearningPoint] = useState<Point | null>(null);
  const [vaultItems, setVaultItems] = useState<MistakeItem[]>([]);
  const [correction, setCorrection] = useState<{ point: Point; context: string; items: MistakeItem[] } | null>(null);
  const [traceOrigin, setTraceOrigin] = useState<Point | null>(null);
  const [traceSelection, setTraceSelection] = useState<Point | null>(null);
  const [pointTree, setPointTree] = useState<{ code: string; roots: PointTree[] }>({ code: '', roots: [] });
  const [commonTypes, setCommonTypes] = useState<Record<string, string[]>>({});
  const [pointDetails, setPointDetails] = useState<{ code: string; records: Record<string, PointKnowledgeDetails> }>({ code: '', records: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [progressRevision, updateProgress] = useState(0);
  useSyncExternalStore(subscribeSyncLessonProgress, getSyncLessonProgressVersion, getSyncLessonProgressVersion);
  const [session, setSession] = useState<{ point: Point; context: string; resource: NonNullable<ReturnType<typeof getBookPointResource>>; phase: 'video' | 'quiz'; task: Task; startFullscreen?: boolean; chapterVideo?: boolean; chapterTraining?: boolean; playlistVideos?: KnowledgeVideo[]; stageDifficulty?: TextTrainingDifficulty; beforePracticeStatus?: PointStatus } | null>(null);
  const lastSignal = useRef(props.learningSessionSignal);
  const academic = loadAcademicContext();
  const traceSubjectCode = codes[props.activeSubject] + (grades.includes(academic.grade) && !(academic.grade === '六年级' && academic.schoolSystem === '五四制') ? '3' : '');
  useEffect(() => {
    let cancelled = false;
    const loader = pointTreeLoaders[`../../data/learning-books/point-trees/${traceSubjectCode}.json`];
    (loader ? loader() : Promise.resolve({ default: [] })).then(module => {
      if (!cancelled) setPointTree({ code: traceSubjectCode, roots: (module as { default: PointTree[] }).default });
    }).catch(() => { if (!cancelled) setPointTree({ code: traceSubjectCode, roots: [] }); });
    return () => { cancelled = true; };
  }, [traceSubjectCode]);
  const stageTraceIndex = useMemo(() => buildStagePointIndex(pointTree.code === traceSubjectCode ? pointTree.roots : []), [pointTree, traceSubjectCode]);
  useEffect(() => {
    let cancelled = false;
    const loader = pointDetailLoaders[`../../data/learning-books/point-details/${traceSubjectCode}.json`];
    (loader ? loader() : Promise.resolve({ default: {} })).then(module => {
      if (!cancelled) setPointDetails({ code: traceSubjectCode, records: (module as { default: Record<string, PointKnowledgeDetails> }).default });
    }).catch(() => { if (!cancelled) setPointDetails({ code: traceSubjectCode, records: {} }); });
    return () => { cancelled = true; };
  }, [traceSubjectCode]);
  const version = resolveTextbookVersion(props.activeSubject, getAvailableTextbookVersions(props.activeSubject, academic.grade, academic.term, academic.schoolSystem), academic.schoolSystem);
  const scopeKey = (bookId: string) => 'kg-last-scope-book-' + JSON.stringify([
    props.userPersona, props.activeSubject, academic.schoolSystem, bookId, version, academic.grade, academic.term,
  ]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setBook(null); setLeaf(null); setPoint(null); setTraceOrigin(null); setTraceSelection(null); setCommonTypes({}); setError('');
    const code = codes[props.activeSubject];
    const elementary = grades.includes(academic.grade) && !(academic.grade === '六年级' && academic.schoolSystem === '五四制');
    const key = `${code}${elementary ? '3' : ''}`;
    const grade7FirstTerm = academic.grade === '七年级' && academic.term === '上册';
    const loader = (grade7FirstTerm ? loaders[`../../data/learning-books/grade7-first-term/${key}.json`] : undefined)
      ?? loaders[`../../data/learning-books/${key}.json`];
    (async () => {
      if (!loader) return;
      const [bookModule, typeModule] = await Promise.all([loader(), import('../../data/learning-books/common-question-types.json')]);
      const { default: books } = bookModule as { default: Book[] };
      const allTypes = typeModule.default as Record<string, Record<string, string[]>>;
      if (cancelled) return;
      const term = academic.term.includes('下') ? '下' : '上';
      const publisher = (edition: string) => edition.replace(/[（(]\d{4}[）)]/g, '').replace(/^部编版/, '统编版');
      // These unified textbooks are labeled 人教版 in the shared settings.
      const unifiedSubject = ['语文', '历史', '道德与法治'].includes(props.activeSubject);
      const graphPublisher = unifiedSubject && version === '人教版' ? '统编版' : publisher(version);
      const candidates = books.filter(b => b.grade === academic.grade && b.term.includes(term) && (
        grade7FirstTerm ? publisher(b.edition) === graphPublisher : b.edition === version || b.edition.replace(/（.*?）|\(.*?\)/g, '') === version
      ));
      // The shared textbook setting identifies the publisher; use its 2024 edition for this graph preview.
      const match = candidates.find(b => b.edition === version && /2024/.test(version))
        ?? ((version === '北师大版' || (grade7FirstTerm && props.activeSubject === '语文'))
          ? candidates.find(b => /[（(]2024[）)]/.test(b.edition)) : undefined)
        ?? candidates[0];
      setBook(match ?? null); setCommonTypes(allTypes[key] ?? {});
      let saved: string | undefined;
      if (match && !chapterTrainingMode) {
        try { saved = localStorage.getItem(scopeKey(match.id)) ?? undefined; } catch { /* Private browsing */ }
      }
      const initial = match && initialSection(match.children, saved);
      setLeaf(initial ?? null); setPoint(null);
    })().catch(() => { if (!cancelled) setError('教材目录加载失败，请重试'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [props.activeSubject, academic.grade, academic.term, academic.schoolSystem, version, retry, props.userPersona]);

  useEffect(() => {
    if (props.learningSessionSignal !== lastSignal.current) {
      lastSignal.current = props.learningSessionSignal;
      if (chapterTrainingMode) return;
      setView('theme'); setThemeVisited(true);
      props.onLearningViewChange?.('theme');
    }
  }, [props.learningSessionSignal, chapterTrainingMode]);

  useEffect(() => {
    if (view === 'theme') setThemeVisited(true);
    else props.onExpeditionScreenChange?.('main');
  }, [view, props.onExpeditionScreenChange]);
  const onThemeScreenChange = useCallback((screen: ExpeditionScreen) => {
    if (view === 'theme') props.onExpeditionScreenChange?.(screen);
  }, [view, props.onExpeditionScreenChange]);
  const path = useMemo(() => !book || !leaf ? [] : isKnowledgeExceptionDemo(leaf.id)
    ? [leaf] : catalogPath(book.children, leaf.id), [book, leaf]);
  const groups = useMemo(() => buildBookGraph(path), [path]);
  const selectSection = (section: Catalog | undefined) => {
    if (!section || section.children.length || loading || error) return;
    if (book && !isKnowledgeExceptionDemo(section.id)) {
      try { localStorage.setItem(scopeKey(book.id), section.id); } catch { /* Selection still works in memory. */ }
    }
    setLeaf(section); setPoint(null); setSession(null); setTraceOrigin(null); setTraceSelection(null);
    setLearningPoint(isNoVideoDemo(section.id) || demoQuestionCounts(section.id) ? section.points[0] ?? null : null);
  };
  const points = groups.flatMap(g => g.points);
  const textbookContext = `${props.activeSubject}|${academic.schoolSystem}|${book?.id}|${version}|${academic.grade}|${academic.term}`;
  const activeChapter = isKnowledgeExceptionDemo(leaf?.id) ? undefined : path[0];
  const chapterProgress = activeChapter ? readBookPointProgress(textbookContext, prototypeChapterId(activeChapter.id)) : undefined;
  const prototypeRevision = chapterProgress?.prototypeRevision ?? 0;
  const chapterDemo = !chapterTrainingMode && prototypeRevision > 0;
  const chapterSimulated = chapterDemo && chapterProgress?.prototypeMode === 'simulated';
  const context = chapterDemo ? `${textbookContext}|chapter-demo:${activeChapter?.id}:${prototypeRevision}` : isKnowledgeExceptionDemo(leaf?.id) ? `${textbookContext}|exception-demo` : textbookContext;
  const setChapterDemoMode = (chapter: Catalog, mode: 'unknown' | 'simulated') => {
    resetPrototypeChapter(textbookContext, chapter.id, mode);
    if (activeChapter?.id !== chapter.id) selectSection(initialSection([chapter]));
    setPoint(null); updateProgress(value => value + 1);
  };
  const seedContext = chapterSimulated ? textbookContext : context;
  const getChapterPointHealth = (id: string) => getExceptionDemoHealth(id) ?? getPrototypePointHealth(context, id, chapterDemo && !chapterSimulated, seedContext);
  const health = Object.fromEntries(points.map(p => [p.id, getChapterPointHealth(p.id)]));
  const traceHealth = activeChapter
    ? Object.fromEntries(chapterPoints(activeChapter).map(p => [p.id, getChapterPointHealth(p.id)]))
    : health;
  const recommended = recommendSectionPoint(bookLearningOrder(groups), health);
  const point = points.find(p => p.id === selectedPoint?.id) ?? (recommended ?? null);
  useEffect(() => {
    let cancelled = false;
    getMistakeVaultData().then(data => { if (!cancelled) setVaultItems(data.groups.flatMap(group => group.items)); });
    return () => { cancelled = true; };
  }, [context, progressRevision, traceOrigin?.id]);
  const masteredCount = points.filter(p => health[p.id].status === 'mastered').length;
  const statuses = Object.fromEntries(points.map(p => [p.id, health[p.id].status]));
  const selectedHealth = point ? health[point.id] : undefined;
  const stageHealth = Object.fromEntries(Object.keys(stageTraceIndex).map(id => [
    id, health[id] ?? traceHealth[id] ?? getPrototypePointHealth(context, id, false, seedContext),
  ]));
  const canTrace = (id: string) => !!buildStageTrace(stageTraceIndex, id, pointId => stageHealth[pointId].status).length;
  const openPoint = (p: Point, mode: 'video' | 'trace' = 'video') => {
    if (mode === 'trace') {
      if (!canTrace(p.id)) return;
      setTraceOrigin(p); setTraceSelection(null); return;
    }
    if (!traceOrigin) setPoint(p);
    setLearningPoint(p);
  };
  const startPointTraining = (p: Point, selectedDifficulty: TextTrainingDifficulty) => {
    const difficulty = selectedDifficulty;
    const resource = getBookPointPractice(props.activeSubject, p, difficulty, demoQuestionCounts(p.id));
    if (!resource.questions.length) return;
    const id = `book-knowledge-${book?.id}-${p.id}`;
    setSession({ point: p, context, resource, phase: 'quiz', stageDifficulty: difficulty,
      beforePracticeStatus: stageHealth[p.id]?.status ?? getChapterPointHealth(p.id).status, task: {
      ...sectionPracticeQuizFields(), id, title: `${p.name} · ${pointTrainingLabels[difficulty]}`, subject: props.activeSubject, completed: false,
      practiceDifficulty: difficulty === '基础' ? 2 as const : difficulty === '进阶' ? 3 as const : 4 as const, practiceDifficultyLabel: difficulty,
    } });
  };
  const openChapterVideo = () => {
    if (!chapterTrainingMode || !book || !leaf) return;
    openVideoSource({ textId: leaf.id, title: leaf.name, context, videos: getBookTextVideos(props.activeSubject, leaf.id, leaf.name) });
  };
  const openTextTraining = (difficulty: TextTrainingDifficulty) => {
    if (!chapterTrainingMode || !book || !leaf) return;
    const id = chapterTrainingId(leaf.id, difficulty);
    setSession({ point: { id, name: leaf.name }, context, phase: 'quiz', chapterTraining: true,
      resource: { steps: [], questions: [], simulated: true }, task: {
        ...sectionPracticeQuizFields(),
        id: `book-knowledge-training-${book.id}-${id}`,
        title: `${leaf.name} · ${difficulty}训练（流程模拟）`, subject: props.activeSubject, completed: false,
        questionCount: 3, practiceDifficulty: difficulty === '基础' ? 2 : difficulty === '进阶' ? 3 : 4,
        practiceDifficultyLabel: difficulty,
      },
    });
  };
  const [videoDisplayTitle, setVideoDisplayTitle] = useState('');
  const playKnowledgeVideo = (video: KnowledgeVideo, source: { textId: string; title: string; context: string; videos: KnowledgeVideo[]; point?: Point }, startFullscreen = false) => {
    setVideoDisplayTitle(video.title);
    const id = `book-knowledge-video-${video.id}`;
    const p = source.point;
    const resource = p ? getBookPointResource(props.activeSubject, p) : { steps: video.steps, questions: [], simulated: video.simulated };
    setSession({ point: p ?? { id: knowledgeVideoProgressId(source.textId, video.id), name: video.title }, context: source.context, resource: { ...resource, steps: video.steps }, phase: 'video', startFullscreen, chapterVideo: !p, playlistVideos: source.videos, task: {
      id, title: video.title, subject: props.activeSubject, durationMinutes: Math.ceil(video.durationSec / 60), completed: false, aiReasoning: KG_SCOPE_MICRO_LESSON,
      sectionVideoPlaylist: { items: source.videos.map(item => ({ ...item, id: knowledgeVideoItemId(source.context, item.id) })), currentIndex: source.videos.findIndex(item => item.id === video.id), scopeLabel: source.title },
    } });
  };
  const openVideoSource = (source: { textId: string; title: string; context: string; videos: KnowledgeVideo[]; point?: Point }) => {
    const { video, videos } = getKnowledgeVideoEntry(source.context, source.textId, source.videos);
    if (video) playKnowledgeVideo(video, { ...source, videos });
  };
  const openPointVideo = (p: Point) => {
    const videos = isNoVideoDemo(p.id) ? [] : getBookPointVideos(props.activeSubject, p);
    openVideoSource({ textId: p.id, title: p.name, context, videos, point: p });
  };
  const closeSession = () => { setSession(null); setCorrection(null); props.onExpeditionScreenChange?.(traceOrigin || learningPoint ? 'textbook-video' : 'main'); };
  const returnResultToGraph = () => {
    setSession(null); setLearningPoint(null); setTraceOrigin(null); setTraceSelection(null);
    props.onExpeditionScreenChange?.('main');
  };
  useEffect(() => {
    if (session || correction || traceOrigin || learningPoint) props.onExpeditionScreenChange?.('textbook-video');
  }, [Boolean(session || correction || traceOrigin || learningPoint), props.onExpeditionScreenChange]);
  const themeFullScreen = view === 'theme' && themeVisited;
  const noKnowledge = !chapterTrainingMode && Boolean(book && leaf) && !loading && !error && points.length === 0;
  if (chapterTrainingMode) return <div className="bkl-shell">
    <main className="bkl-coming-soon" aria-label={`${props.activeSubject}知识点突破暂未开放`}>
      <section className="bkl-coming-soon-card">
        <div className="bkl-coming-soon-art" aria-hidden="true"><span /><i /><div><BookOpen size={43} strokeWidth={1.7} /></div><Sparkles size={23} /></div>
        <span className="bkl-coming-soon-subject">{props.activeSubject} · 知识点突破</span>
        <h1>暂未开放，正在筹备中</h1>
        <p>这一科还在准备，先去其他科目练练吧。</p>
      </section>
    </main>
  </div>;
  if (correction) return <DailyConquerModal items={correction.items} maxQuestions={correction.items.length} mode="batch" subjectLabel={props.activeSubject} onClose={closeSession} onComplete={() => {}} onRewardGranted={props.onKnowledgeReward} onSessionResult={result => {
    if (result.grantResult?.invalidLearning) return;
    const scored = { ...result, questions: result.questions.filter(hasScoredAnswer) };
    if (!scored.questions.length) return;
    setVaultItems(recordPointCorrections(vaultItems, scored.questions, result.sessionId));
    const previous = readBookPointProgress(correction.context, correction.point.id);
    writeBookPointProgress(correction.context, correction.point.id, applyPointPractice(previous, scored));
    updateProgress(n => n + 1);
  }} />;
  if (session?.chapterTraining) return <div className="bkl-session bkl-text-training-session">
    <header><span>{session.point.name} · {session.task.practiceDifficultyLabel}训练</span><small>演示题不计入课文健康分</small></header>
    <div className="bkl-text-training-body"><QuizPage key={session.task.id} task={session.task} onExit={closeSession} onRewardGranted={props.onKnowledgeReward} /></div>
  </div>;
  if (session && !(session.phase === 'video' && learningPoint)) return <div className="bkl-session">
    {session.phase === 'video' ? <VideoLesson key={session.task.id} task={session.task}
      knowledgePreview={{ title: session.chapterVideo ? session.task.sectionVideoPlaylist?.scopeLabel ?? session.point.name : session.point.name, steps: session.resource.steps, playlistSteps: session.playlistVideos?.map(video => video.steps) }}
      onWatched={() => { if (!session.chapterVideo) writeBookPointProgress(session.context, session.point.id, { watched: true }); updateProgress(n => n + 1); }}
      onRewardGranted={props.onKnowledgeReward}
      onExit={closeSession} onComplete={closeSession} /> :
      <QuizPage key={`${session.task.id}-quiz`} task={{ ...sectionPracticeQuizFields(), ...session.task, aiReasoning: sectionPracticeQuizFields().aiReasoning, title: `${session.task.title}${session.resource.simulated ? '（流程模拟）' : ''}`, questionCount: session.resource.questions.length }}
        overrideQuestions={session.resource.questions} onExit={closeSession} onResultExit={returnResultToGraph} onRewardGranted={props.onKnowledgeReward}
        onSessionResult={result => {
          if (result.grantResult?.invalidLearning) return;
          const scored = { ...result, questions: result.questions.filter(hasScoredAnswer) };
          if (!scored.questions.length) return;
          const previous = readBookPointProgress(session.context, session.point.id);
          const next = session.stageDifficulty && session.beforePracticeStatus
            ? applyStagePractice(previous, scored, session.stageDifficulty, session.beforePracticeStatus, session.resource.simulated)
            : applyPointPractice(previous, scored, session.resource.simulated);
          writeBookPointProgress(session.context, session.point.id, next);
          if (next !== previous) {
            const updated = registerPointMistakes(props.activeSubject, session.point,
              session.resource.questions.filter(question => !question.tags?.includes('流程模拟题')), scored.questions);
            if (updated.length) setVaultItems(items => [...new Map([...items, ...updated].map(item => [item.id, item])).values()]);
          }
          updateProgress(n => n + 1);
        }} />}
  </div>;
  if (learningPoint) return <section className="bkl-point-learning-page" aria-label="知识点学练">
    <header className="bkl-personalized-header"><button type="button" aria-label="返回知识图谱" onClick={returnResultToGraph}><ChevronLeft size={21} /></button><div className="bkl-learning-heading"><h1>{learningPoint.name}</h1></div><span aria-hidden="true" /></header>
    <main className="bkl-point-learning-body"><ChapterTrainingPanel context={context} chapterId={learningPoint.id} knowledgeTitle={learningPoint.name} subject={props.activeSubject} videos={isNoVideoDemo(learningPoint.id) ? [] : getBookPointVideos(props.activeSubject, learningPoint)}
      playingTitle={session?.phase === 'video' ? videoDisplayTitle || session.task.title : undefined}
      player={session?.phase === 'video' ? <VideoLesson embedded initialFullscreen={session.startFullscreen} onTitleChange={setVideoDisplayTitle} key={session.task.id} task={session.task} knowledgePreview={{ title: learningPoint.name, steps: session.resource.steps, playlistSteps: session.playlistVideos?.map(video => video.steps) }} onWatched={() => { writeBookPointProgress(session.context, session.point.id, { watched: true }); updateProgress(n => n + 1); }} onRewardGranted={props.onKnowledgeReward} onExit={closeSession} onComplete={closeSession} /> : undefined}
      onVideo={(video, fullscreen) => video ? playKnowledgeVideo(video, { textId: learningPoint.id, title: learningPoint.name, context, videos: getBookPointVideos(props.activeSubject, learningPoint), point: learningPoint }, fullscreen) : openPointVideo(learningPoint)}
      questionCounts={demoQuestionCounts(learningPoint.id)}
      onTraining={difficulty => startPointTraining(learningPoint, difficulty)} /></main>
  </section>;
  if (traceOrigin) return <KnowledgeTracePage origin={traceOrigin} selected={traceSelection} onSelect={setTraceSelection} context={context} subject={props.activeSubject} index={stageTraceIndex} commonTypes={commonTypes} pointDetails={pointDetails.code === traceSubjectCode ? pointDetails.records : undefined} healthOverrides={stageHealth} mistakes={vaultItems}
    onLearn={p => {
    setTraceSelection(p);
    openPoint(p);
  }} onCorrect={p => {
    const items = selectPointMistakes(vaultItems, props.activeSubject, p.name, p.id);
    if (items.length) {
      setTraceSelection(p);
      setCorrection({ point: p, context, items });
    }
  }} onBack={() => { setTraceOrigin(null); setTraceSelection(null); props.onExpeditionScreenChange?.('main'); }} />;
  return <div className={`bkl-shell${themeFullScreen ? ' bkl-personalized-subpage' : ''}`}>
    <div className={`bkl-workspace ${chapterTrainingMode ? 'bkl-chapter-workspace' : 'bkl-graph-workspace'}`} hidden={view !== 'map'}>
        <div className="bkl-breadcrumb bkl-section-toolbar">
          {loading ? <span>正在加载章节…</span> : error ? <span>教材目录加载失败</span> : book ?
            <BookChapterPicker chapters={[...book.children, createKnowledgeExceptionDemo(book.id)]} selectedId={leaf?.id} onSelect={selectSection}
              onClearChapter={chapterTrainingMode ? undefined : chapter => setChapterDemoMode(chapter, 'unknown')}
              onSimulateChapter={!chapterTrainingMode && APP_CONFIG.features.demoControls ? chapter => setChapterDemoMode(chapter, 'simulated') : undefined} /> : <span>暂无教材目录</span>}
            {!chapterTrainingMode && leaf && !loading && !error && <span className="bkl-graph-count">{noKnowledge ? '当前章节' : `共 ${points.length} 个知识点，已掌握 ${masteredCount} 个`}</span>}
        </div>
      {!chapterTrainingMode && <button type="button" className="bkl-personalized-entry" onClick={() => { setView('theme'); setThemeVisited(true); props.onLearningViewChange?.('theme'); }}>
        <span className="bkl-personalized-entry-art" aria-hidden="true"><Compass size={30} strokeWidth={1.7} /></span>
        <span className="bkl-personalized-entry-copy"><strong>个性化学习</strong><small>选择学习主题，开启专属计划</small></span>
        <ArrowUpRight className="bkl-personalized-entry-arrow" size={18} aria-hidden="true" />
      </button>}
      {!chapterTrainingMode && <aside className="bkl-sidebar">
        {noKnowledge && <section className="bkl-mastery bkl-empty-detail" aria-label="知识点详情缺省"><div className="bkl-empty-detail-art" aria-hidden="true"><Layers size={32} strokeWidth={1.5} /></div><p>暂无知识点详情</p></section>}
        {!point && points.length > 0 && masteredCount === points.length && !loading && !error && <section className="bkl-mastery bkl-all-mastered" aria-label="本节已掌握"><div className="bkl-mastered-badge" aria-hidden="true"><span><Check size={27} strokeWidth={3} /></span><Sparkles className="bkl-mastered-spark" size={15} /></div><h3>本节知识点已掌握</h3><p>继续巩固，或学习下一节</p><div className="bkl-detail-actions"><button className="bkl-selected-learn" onClick={() => setPoint(points[0])}><BookOpen size={18} aria-hidden="true" /><span>查看知识点</span><ArrowRight size={18} aria-hidden="true" /></button></div></section>}
        {point && !error && !noKnowledge && <PointLearningCard point={point} recommended={point.id === recommended?.id} health={selectedHealth!} commonTypes={commonTypes[point.id]} details={pointDetails.code === traceSubjectCode ? pointDetails.records[point.id] : undefined} onLearn={() => openPoint(point)} onTrace={canTrace(point.id) ? () => openPoint(point, 'trace') : undefined} />}
      </aside>}
      <main className={`bkl-canvas ${chapterTrainingMode ? 'bkl-chapter-canvas' : ''}`} onClick={event => {
        if (!chapterTrainingMode && !(event.target as HTMLElement).closest('button,dialog,.bkl-branch-viewport')) setPoint(null);
      }}>

        {loading ? <div className="bkl-graph-empty">{chapterTrainingMode ? '正在加载课文…' : '正在加载知识点…'}</div> : error ? <div className="bkl-graph-empty" role="alert"><h3>教材数据加载失败</h3><p>请检查本地预览服务是否运行，然后重试</p><button onClick={() => setRetry(n => n + 1)}>重新加载</button></div> : !book ? <div className="bkl-graph-empty">暂无与当前教材匹配的目录，请在「我的课本」核对教材信息</div> : chapterTrainingMode ? (leaf ? <ChapterTrainingPanel key={`${context}|${leaf.id}`} context={context} chapterId={leaf.id} knowledgeTitle={leaf.name} subject={props.activeSubject} videos={getBookTextVideos(props.activeSubject, leaf.id, leaf.name)} onVideo={openChapterVideo} onTraining={openTextTraining} /> : <div className="bkl-graph-empty">暂无可训练的课文</div>) : !points.length ? <div className="bkl-graph-empty bkl-knowledge-empty" role="status">
            <div className="bkl-knowledge-empty-art" aria-hidden="true"><svg width="40" height="36" viewBox="0 0 40 36" fill="none"><rect x="4" y="6" width="32" height="24" rx="6" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="1.4" /><path d="M10 13h12.5M10 18h8" stroke="#A5B4FC" strokeWidth="1.6" strokeLinecap="round" /><circle cx="28.5" cy="24.5" r="6.5" fill="#EEF2FF" stroke="#A5B4FC" strokeWidth="1.4" /><path d="M26.2 24.5h4.6" stroke="#818CF8" strokeWidth="1.5" strokeLinecap="round" /></svg></div>
            <h3>本节暂无知识点</h3><p>内容即将开放，可切换其他章节</p>
          </div> :
          <BookBranchGraph key={leaf?.id} groups={groups} selected={point?.id} onSelect={setPoint} onBackgroundClick={() => setPoint(null)} statuses={statuses} recommendedId={recommended?.id} />}
        {!chapterTrainingMode && !noKnowledge && <div className="bkl-canvas-footer"><span className="bkl-status-legend" aria-label="知识点状态图例">{[
          { label: '未知', color: '#a2a7b7' }, { label: '探索中', color: '#6d9ee8' }, { label: '待攻克', color: '#ed6b75' }, { label: '待复习', color: '#e4b342' }, { label: '已掌握', color: '#42b7ad' },
        ].map(item => <span key={item.label} style={{ color: item.color }}><i aria-hidden="true" />{item.label}</span>)}</span></div>}
      </main>
    </div>
    {themeVisited && !chapterTrainingMode && <section className="bkl-theme bkl-personalized-page" hidden={!themeFullScreen} aria-label="个性化学习子页面">
      <header className="bkl-personalized-header"><button type="button" aria-label="返回知识点突破" onClick={() => { setView('map'); props.onLearningViewChange?.('map'); props.onExpeditionScreenChange?.('main'); }}><ChevronLeft size={21} /></button><h1>个性化学习</h1><div className="bkl-personalized-tools"><span className="bkl-personalized-grade">{academic.grade} · {academic.term.replace('上学期', '上册').replace('下学期', '下册')}</span><button type="button" aria-label="历史记录" title="历史记录" onClick={() => openThemeHistory(value => value + 1)}><History size={20} /></button></div></header>
      <div className="bkl-personalized-content"><ThemeLearning {...props} historyOpenSignal={(props.historyOpenSignal ?? 0) + themeHistorySignal} onExpeditionScreenChange={onThemeScreenChange} /></div>
    </section>}
  </div>;
}
