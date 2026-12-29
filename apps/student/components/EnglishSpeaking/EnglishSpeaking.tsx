import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, AudioLines, Award, CheckCircle2, MessageCircle, Sparkles, CalendarDays, ChevronDown, Coffee, GraduationCap, Headphones, Lightbulb, Mic, Music2, Settings, User, Languages, RefreshCw, X, History, ChevronLeft, Home, Users, Plane, Utensils, Leaf, Compass } from 'lucide-react';
import './englishSpeaking.css';
import { TopicVoiceInput } from './TopicVoiceInput';
import { SPEAKING_DAILY_LIMIT, SPEAKING_DAILY_QUOTA_KEY, remainingSpeakingPractices, consumeSpeakingPractice, resetSpeakingPractices } from '../../services/speakingDailyQuota';
import { LocalSpeakingAudioCapture } from '../../services/localSpeakingAudioCapture';
import sceneArtwork from '../../assets/speaking-scene-artwork-v1.png';
import { loadAcademicContext } from '../../services/academicContextStore';
import { speakingScenes, type SpeakingScene } from './speakingScenes';
import { generateCustomSpeakingSceneDemo, RESTRICTED_TOPIC_DEMO, translateCustomTopicDemo } from '../../services/customSpeakingDemo';
import { SPEAKING_ROUND_LIMIT } from './speakingFollowUps';
import { SentenceAssessment } from './SentenceAssessment';
import { SpeakingReportView } from './SpeakingReportView';
import { SceneTaskChecklist } from './SceneTaskChecklist';
import { createDemoReport, demoWait, demoSpeakingHints, demoTranslateChinese, demoSpeakingSceneTranslations, demoSpeakingReportTranslation, selectSpeakingDemoVoice } from '../../services/englishSpeakingDemo';
import { createSpeakingSession, loadSpeakingHistory, saveSpeakingHistory, type Turn, type Session } from './speakingHistory';
import companionAvatar from '../../assets/ChangE-Avatar.jpg';
import learnerAvatar from '../../assets/girl_v0.1-head.png';

const topics = [
 { title: '初级', en: 'Beginner', icon: GraduationCap, color: '#dceaff' },
 { title: '中级', en: 'Intermediate', icon: MessageCircle, color: '#ffeecf' },
 { title: '高级', en: 'Advanced', icon: Compass, color: '#e5dcff' },
];
// Deferred for this release; retain implementation for a future phase.
const CHINESE_TRANSLATION_ENABLED = false;

const studentStages = ['小学 1–3 年级', '小学 4–6 年级', '初中'];
function recommendedLevel() {
 const grade = loadAcademicContext().grade;
 if (/高中|高[一二三]|10|11|12/.test(grade)) return 2;
 if (/初中|初[一二三]|[七八九789]/.test(grade)) return 2;
 if (/[四五六456]/.test(grade)) return 1;
 return 0;
}
const sceneArtCategories = [/介绍|问候|关怀|交友/, /食物|美食|烹饪|餐厅|吃|食品/, /自由|对话|交流|沟通/, /爱好|兴趣|音乐|电影|电视|运动/, /点餐/, /购物|衣服|购买|商店/, /问路|交通|方向|旅行|目的地/, /天气|自然|环境|动物|健康/, /家庭|家人|朋友|童年|节日/];
function SceneArtwork({ title }: { title: string }) {
  const exact: Record<string, number> = { '互相介绍': 0, '讨论食物': 1, '自由对话': 2, '爱好和兴趣': 3, '在餐厅点餐': 4, '购物买衣服': 5, '问路': 6, '谈论天气': 7, '家庭和朋友': 8 };
  const matched = sceneArtCategories.findIndex(pattern => pattern.test(title));
  const index = exact[title] ?? (matched < 0 ? 2 : matched);
  const x = [20, 244, 462][index % 3];
  const y = [125, 239, 354][Math.floor(index / 3)];
  return <span className="es-scene-artwork" aria-hidden="true" style={{ backgroundImage: `url(${sceneArtwork})`, backgroundPosition: `-${x}px -${y}px` }} />;
}
const RECORDING_LIMIT_SECONDS = 60;
const CUSTOM_TOPIC_MAX_CHARACTERS = 499;
const CUSTOM_TOPIC_MAX_WORDS = 99;
const ENGLISH_SPEAKING_NOTICE = '请试试用英文和小晤聊吧～';

function countCustomTopicWords(text: string) {
  return text.match(/[a-z0-9]+(?:['’-][a-z0-9]+)*/gi)?.length ?? 0;
}

export function EnglishSpeaking({ onClose }: { onClose: () => void }) {
  const originalCapture = useRef(new LocalSpeakingAudioCapture());
  const originalPlayer = useRef<HTMLAudioElement | null>(null);
  const originalUrls = useRef<string[]>([]);
  useEffect(() => () => { originalCapture.current.cancel(); originalPlayer.current?.pause(); originalUrls.current.forEach(url => URL.revokeObjectURL(url)); }, []);
  const [remainingPractices, setRemainingPractices] = useState(() => { try { return remainingSpeakingPractices(); } catch { return SPEAKING_DAILY_LIMIT; } });
  const [quotaError, setQuotaError] = useState('');
  const [quotaToast, setQuotaToast] = useState(0);
  useEffect(() => {
    if (!quotaToast) return;
    const timer = window.setTimeout(() => setQuotaToast(0), 2500);
    return () => window.clearTimeout(timer);
  }, [quotaToast]);
  useEffect(() => {
    const refresh = () => { try { setRemainingPractices(remainingSpeakingPractices()); } catch { setQuotaError('无法读取练习次数，请检查浏览器存储设置'); } };
    const stored = (event: StorageEvent) => { if (event.key === SPEAKING_DAILY_QUOTA_KEY || event.key === null) refresh(); };
    window.addEventListener('storage', stored);
    window.addEventListener('focus', refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => { window.removeEventListener('storage', stored); window.removeEventListener('focus', refresh); window.clearInterval(timer); };
  }, []);
  const [screen, setScreen] = useState<'topics' | 'chat' | 'report' | 'history'>('topics');
  const [session, setSession] = useState<Session>(createSpeakingSession);
  const [recommended] = useState(recommendedLevel);
  const [studentStage, setStudentStage] = useState(recommendedLevel);
  const [selectedTopic, setSelectedTopic] = useState(0);
  const [customOpen, setCustomOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const topicInput = useRef<HTMLTextAreaElement>(null);
  const [listening, setListening] = useState(false);
  const customTopicText = customDraft.trim();
  const [customGenerating, setCustomGenerating] = useState(false);
  const [customError, setCustomError] = useState('');
  const [customToast, setCustomToast] = useState<{ message: string } | null>(null);
  const customVersion = useRef(0);
  useEffect(() => () => { customVersion.current += 1; }, []);
  useEffect(() => {
    if (!customToast) return;
    const timer = window.setTimeout(() => setCustomToast(null), 2500);
    return () => window.clearTimeout(timer);
  }, [customToast]);
  const sceneList = useRef<HTMLDivElement>(null);
  const [history, setHistory] = useState<Session[]>(loadSpeakingHistory);
  const [historyError, setHistoryError] = useState('');
  const [recordedAt, setRecordedAt] = useState<number | null>(null);
  const speechActive = useRef(false);
  const speechOwner = useRef<number | 'keyboard' | null>(null);
  const chineseOwner = useRef<number | 'keyboard' | null>(null);
  const chineseActive = useRef(false);
  const readingActive = useRef(false);
  const readingOwner = useRef<number | 'keyboard' | null>(null);
  const holdGesture = useRef<{ kind: 'speech' | 'reading'; pointer: number; startY: number; cancel: boolean } | null>(null);
  const [cancelHoldKind, setCancelHoldKind] = useState<'speech' | 'reading' | null>(null);
  const [rate, setRate] = useState(1);
  const [questionRate, setQuestionRate] = useState(1);
  const [usedHint, setUsedHint] = useState(false);
  const [expandedExpressions, setExpandedExpressions] = useState<string[]>([]);
  const [assessmentTurn, setAssessmentTurn] = useState<Turn | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [moreHintsOpen, setMoreHintsOpen] = useState(false);
  const moreHintsId = React.useId();
  const [hearing, setHearing] = useState(false);
  const [translated, setTranslated] = useState<string[]>([]);
  const [audioError, setAudioError] = useState('');
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [replyPhase, setReplyPhase] = useState<'thinking' | 'typing' | 'ready'>('ready');
  const [visibleWords, setVisibleWords] = useState(0);
  const [replyAudioDone, setReplyAudioDone] = useState(true);
  const [hintGenerated, setHintGenerated] = useState(false);
  const playbackVersion = useRef(0);
  const playbackStartTimer = useRef<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sceneIntroOpen, setSceneIntroOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [translateStage, setTranslateStage] = useState<'closed' | 'ready' | 'recording' | 'recognizingChinese' | 'translating' | 'result' | 'reading'>('closed');
  const [chineseDraft, setChineseDraft] = useState('');
  const [translationResult, setTranslationResult] = useState<{ zh: string; en: string } | null>(null);
  const [translationRecordedAt, setTranslationRecordedAt] = useState<number | null>(null);
  const [ended, setEnded] = useState(false);
  const [pipeline, setPipeline] = useState<'idle' | 'scene' | 'recognizing' | 'reporting'>('idle');
  const [inputError, setInputError] = useState('');
  const [speechNotice, setSpeechNotice] = useState('');
  useEffect(() => {
    if (!speechNotice) return;
    const timer = window.setTimeout(() => setSpeechNotice(''), 2500);
    return () => window.clearTimeout(timer);
  }, [speechNotice]);
  const [readingError, setReadingError] = useState('');
  useEffect(() => {
    if (!readingError) return;
    const timer = window.setTimeout(() => setReadingError(''), 2500);
    return () => window.clearTimeout(timer);
  }, [readingError]);
  const operationVersion = useRef(0);
  const pipelineBusy = pipeline === 'scene' || pipeline === 'recognizing' || pipeline === 'reporting';
  const [previousSessions, setPreviousSessions] = useState<Session[]>([]);
  const chatViewport = useRef<HTMLDivElement>(null);
  const followChat = useRef(true);
  const lastScrollHeight = useRef(0);
  const reportBody = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const modalTrigger = useRef<HTMLButtonElement | null>(null);
  const assessmentTrigger = useRef<HTMLButtonElement | null>(null);
  const sceneIntroTranslation = demoSpeakingSceneTranslations(session.sceneSnapshot, session.customScene);
  const modalOpen = customOpen || sceneIntroOpen || settingsOpen || exitOpen || translateStage !== 'closed' || assessmentTurn !== null;
  const recording = recordedAt !== null || translationRecordedAt !== null;
  const topic = topics[session.topic] ?? { title: '历史场景' };
  const activeScene = session.customScene ?? speakingScenes[session.topic][session.scene ?? 0];
  const turns = session.turns;
  const reportReady = turns.length >= SPEAKING_ROUND_LIMIT;
  const promptIndex = ended ? 0 : Math.min(turns.length, SPEAKING_ROUND_LIMIT - 1);
  const [baseQuestion, baseTranslation, answer, answerTranslation] = activeScene.prompts[promptIndex];
  const hints = demoSpeakingHints(answer, answerTranslation);
  const firstHint = hints[0];
  const question = baseQuestion;
  const translation = baseTranslation;
  const replyWords = question.split(/\s+/);
  const replyBusy = (replyPhase !== 'ready' && !ended) || pipelineBusy;
  const translationCurrent = translationResult !== null && translationResult.zh === chineseDraft.trim() && translateStage !== 'translating';
  const translationLocked = readingActive.current || pipelineBusy || translateStage === 'translating';
  const hintReady = replyPhase === 'ready' && hintGenerated && pipeline === 'idle';
  const spokenTurns = turns.filter(turn => !turn.textOnly);
  const currentReport = session.report;
  const sentenceEvaluations = currentReport?.history || createDemoReport(session).history;

  useEffect(() => {
    setHistoryError(saveSpeakingHistory(history) ? '' : '练习记录暂时无法保存，退出页面后可能丢失');
  }, [history]);
  useEffect(() => {
    if (screen === 'chat' && !sceneIntroOpen && replyPhase === 'ready' && (!hearing || replyAudioDone)) setHintGenerated(true);
  }, [screen, sceneIntroOpen, replyPhase, hearing, replyAudioDone]);
  useEffect(() => {
    if (screen !== 'chat' || modalOpen) cancelSpeech();
  }, [screen, modalOpen]);
  useEffect(() => {
    const cancel = () => { cancelSpeech(); cancelChinese(); cancelReadingHold(); };
    const onVisibility = () => { if (document.hidden) cancel(); };
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      speechActive.current = false;
      speechOwner.current = null;
      readingActive.current = false;
      readingOwner.current = null;
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  useEffect(() => {
    if (screen !== 'chat') return;
    const startedAt = recordedAt ?? translationRecordedAt;
    if (startedAt === null) return;
    const timer = window.setTimeout(() => {
      if (recordedAt !== null) {
        if (speechActive.current && !holdGesture.current?.cancel) setSpeechNotice('已达80词上限，即将发送');
        finishHold('speech');
      }
      else if (translateStage === 'recording') void recognizeChinese();
      else if (translateStage === 'reading') finishHold('reading');
    // Prototype only: eight seconds simulates the production streaming-ASR 80-word limit.
    }, Math.max(0, (recordedAt !== null ? 8000 : RECORDING_LIMIT_SECONDS * 1000) - (Date.now() - startedAt)));
    return () => window.clearTimeout(timer);
  }, [screen, recordedAt, translationRecordedAt, translateStage]);
  useEffect(() => {
    if (screen !== 'chat' || sceneIntroOpen || ended || replyPhase !== 'thinking' || pipelineBusy) return;
    const timer = window.setTimeout(() => setReplyPhase('typing'), 1100);
    return () => window.clearTimeout(timer);
  }, [screen, sceneIntroOpen, ended, replyPhase, pipelineBusy]);
  useEffect(() => {
    if (screen !== 'chat' || ended || replyPhase !== 'typing') return;
    if (visibleWords >= replyWords.length) {
      setReplyPhase('ready');
      return;
    }
    const previousWord = replyWords[visibleWords - 1] ?? '';
    const delay = /[.!?]$/.test(previousWord) ? 300 : /[,;:]$/.test(previousWord) ? 210 : 130;
    const timer = window.setTimeout(() => setVisibleWords(count => count + 1), delay / questionRate);
    return () => window.clearTimeout(timer);
  }, [screen, ended, replyPhase, visibleWords, question, questionRate]);
  useEffect(() => () => { operationVersion.current += 1; playbackVersion.current += 1; if (playbackStartTimer.current !== null) window.clearTimeout(playbackStartTimer.current); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => {
    if (screen === 'chat' && hearing && !ended && replyPhase === 'ready') play(question, questionRate, 'audio-current');
  }, [screen, hearing, turns.length, ended, replyPhase]);
  useEffect(() => {
    if (screen !== 'chat' || !followChat.current) return;
    const frame = window.requestAnimationFrame(() => {
      const viewport = chatViewport.current;
      if (viewport && viewport.scrollHeight !== lastScrollHeight.current) {
        lastScrollHeight.current = viewport.scrollHeight;
        viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [screen, turns.length, ended, showHint, hearing, hintReady, visibleWords, moreHintsOpen, translated.join('|')]);
  useEffect(() => {
    if (screen === 'chat' && showHint && hintReady && !ended) setUsedHint(true);
  }, [screen, showHint, hintReady, ended, turns.length]);
  useEffect(() => { reportBody.current?.scrollTo(0, 0); }, [screen, pipeline === 'reporting']);
  useEffect(() => {
    if (!modalOpen || assessmentTurn) return;
    const previousFocus = modalTrigger.current;
    const dialog = root.current?.querySelector<HTMLElement>('[role="dialog"]');
    (dialog?.querySelector<HTMLElement>(customOpen ? 'textarea' : exitOpen ? '.es-secondary' : 'button:not(:disabled)'))?.focus();
    return () => { window.requestAnimationFrame(() => { if (previousFocus?.isConnected && !previousFocus.closest('[inert]')) previousFocus.focus(); }); };
  }, [modalOpen, assessmentTurn, customOpen, sceneIntroOpen]);

  function archiveSession(candidate = session) {
    if (candidate.turns.length) setHistory(items => [candidate, ...items.filter(item => item.id !== candidate.id)]);
  }
  function openAssessment(turn: Turn, trigger: HTMLButtonElement) {
    assessmentTrigger.current = trigger;
    stopPlayback();
    setAssessmentTurn(turn);
  }
  function closeTranslation() {
    if (readingActive.current) return;
    readingOwner.current = null;
    setPipeline('idle');
    setReadingError('');
    readingActive.current = false;
    cancelChinese();
    operationVersion.current += 1;
    stopPlayback();
    setTranslateStage('closed');
    setTranslationRecordedAt(null);
  }
  function modalKeys(event: React.KeyboardEvent) {
    if (!modalOpen || assessmentTurn) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (readingActive.current) return;
      if (customOpen) closeCustomTopic();
      else if (sceneIntroOpen) cancelSceneIntro();
      else if (translateStage !== 'closed') closeTranslation();
      else { stopPlayback(); setSettingsOpen(false); setExitOpen(false); }
    }
    if (event.key !== 'Tab') return;
    const controls = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="dialog"] button:not(:disabled), [role="dialog"] select:not(:disabled), [role="dialog"] input:not(:disabled), [role="dialog"] textarea:not(:disabled)') ?? []);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }

  function stopPlayback() {
    originalPlayer.current?.pause();
    originalPlayer.current = null;
    setAudioError('');
    if (playbackStartTimer.current !== null) window.clearTimeout(playbackStartTimer.current);
    playbackStartTimer.current = null;
    playbackVersion.current += 1;
    window.speechSynthesis?.cancel();
    setPlayingKey(null);
    setReplyAudioDone(true);
  }
  function play(value: string, speed = 1, key = value) {
    setAudioError('');
    const wasPlaying = playingKey === key;
    stopPlayback();
    if (wasPlaying) return;
    if (!window.speechSynthesis) {
      setAudioError('当前浏览器暂不支持语音播放');
      return;
    }
    if (key === 'audio-current') setReplyAudioDone(false);
    setPlayingKey(key);
    const version = playbackVersion.current;
    const utterance = new SpeechSynthesisUtterance(value);
    const gender = session.sceneSnapshot?.botGender;
    // Prototype playback may use any available English voice; formal gender mapping is documented separately.
    const voices = window.speechSynthesis.getVoices();
    const voice = selectSpeakingDemoVoice(voices, gender) ?? voices.find(item => /^en(?:-|_)/i.test(item.lang));
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || 'en-US';
    utterance.rate = speed;
    utterance.onstart = () => {
      if (playbackVersion.current !== version) return;
      if (playbackStartTimer.current !== null) window.clearTimeout(playbackStartTimer.current);
      playbackStartTimer.current = null;
      if (playbackVersion.current === version) setPlayingKey(key);
    };
    const complete = () => {
      if (playbackVersion.current !== version) return;
      if (playbackStartTimer.current !== null) window.clearTimeout(playbackStartTimer.current);
      playbackStartTimer.current = null;
      if (playbackVersion.current === version) setPlayingKey(null);
      if (key === 'audio-current') setReplyAudioDone(true);
    };
    utterance.onend = complete;
    utterance.onerror = () => {
      if (playbackVersion.current !== version) return;
      complete();
      setAudioError('语音暂时无法播放，请重试');
    };
    playbackStartTimer.current = window.setTimeout(() => {
      if (playbackVersion.current !== version) return;
      stopPlayback();
      setAudioError('语音暂时无法播放，请重试');
    }, 5000);
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      stopPlayback();
      setAudioError('语音暂时无法播放，请重试');
    }
  }
  function practiceAvailable() {
    try {
      const remaining = remainingSpeakingPractices();
      setRemainingPractices(remaining);
      if (remaining === 0) {
        setQuotaError('');
        setQuotaToast(value => value + 1);
        return false;
      }
    } catch { setQuotaError('无法读取练习次数，请检查浏览器存储设置'); return false; }
    return true;
  }
  function closeCustomTopic() {
    setListening(false);
    customVersion.current += 1;
    setCustomOpen(false);
    setCustomGenerating(false);
    setCustomToast(null);
  }
  function updateCustomDraft(value: string) {
    setCustomDraft(value);
    setCustomError('');
    setCustomToast(null);
  }
  function openCustomTopic(trigger: HTMLButtonElement) {
    if (!practiceAvailable()) return;
    modalTrigger.current = trigger;
    updateCustomDraft('');
    setCustomOpen(true);
  }
  async function generateCustomTopic(topicText: string) {
    if (customGenerating || listening || !topicText) return;
    if (!practiceAvailable()) { closeCustomTopic(); return; }
    setCustomError('');
    setCustomToast(null);
    setCustomGenerating(true);
    const version = ++customVersion.current;
    const hasChinese = /\p{Script=Han}/u.test(topicText);
    let english = topicText;
    let chinese = '';
    if (hasChinese) {
      await demoWait(650);
      if (version !== customVersion.current) return;
      const topicDemo = translateCustomTopicDemo(topicText);
      english = topicDemo.en;
      chinese = topicDemo.zh;
    }
    if (countCustomTopicWords(english) > CUSTOM_TOPIC_MAX_WORDS || Array.from(english).length > CUSTOM_TOPIC_MAX_CHARACTERS) {
      setCustomError('话题太长，请缩短后再生成。');
      setCustomGenerating(false);
      return;
    }
    if (!/[a-z]/i.test(english) || Array.from(english).some(char => /\p{Letter}/u.test(char) && !/\p{Script=Latin}/u.test(char))) {
      setCustomError('请输入中文或英文话题。');
      setCustomGenerating(false);
      return;
    }
    await demoWait(650);
    if (version !== customVersion.current) return;
    const result = generateCustomSpeakingSceneDemo(english, chinese);
    if (result.code !== '0') {
      setCustomToast({ message: '小晤聊不了这个话题哦~请重新输入' });
      setCustomGenerating(false);
      return;
    }
    closeCustomTopic();
    selectTopic(selectedTopic, 0, result.scene);
  }
  function selectTopic(index: number, scene = 0, customScene?: SpeakingScene) {
    if (!practiceAvailable()) return;
    setQuotaError('');
    setQuotaToast(0);
    setShowHint(false);
    setSceneIntroOpen(true);
    followChat.current = true;
    lastScrollHeight.current = 0;
    stopPlayback();
    operationVersion.current += 1;
    setPipeline('scene');
    setInputError('');
    setVisibleWords(0);
    setReplyPhase('thinking');
    const version = operationVersion.current;
    void demoWait(750).then(() => { if (operationVersion.current === version) setPipeline('idle'); });
    setReplyAudioDone(false);
    setHintGenerated(false);
    setMoreHintsOpen(false);
    setSelectedTopic(index);
    setSession({ ...createSpeakingSession(index, scene, customScene), userLevel: String(studentStage) });
    setEnded(false); setPreviousSessions([]);
    setRecordedAt(null);
    setTranslationRecordedAt(null);
    setQuestionRate(rate);
    setUsedHint(false);
    setAssessmentTurn(null);
    setHearing(false);
    setTranslated([]);
    setAudioError('');
    setSettingsOpen(false);
    setExitOpen(false);
    setTranslateStage('closed');
    setScreen('chat');
  }
  function startScenePractice() {
    if (!sceneIntroOpen || pipeline === 'scene') return;
    try {
      const result = consumeSpeakingPractice(session.id);
      setRemainingPractices(result.remaining);
      if (!result.allowed) { cancelSceneIntro(); setQuotaToast(value => value + 1); return; }
      setQuotaError('');
      setSceneIntroOpen(false);
    } catch { setQuotaError('无法保存练习次数，本次未开始，请检查浏览器存储设置'); }
  }
  function resetDailyPractices() {
    try { setRemainingPractices(resetSpeakingPractices()); setQuotaError(''); setQuotaToast(0); }
    catch { setQuotaError('次数重置失败，请检查浏览器存储设置'); }
  }
  function cancelSceneIntro() {
    operationVersion.current += 1;
    stopPlayback();
    setSceneIntroOpen(false);
    setPipeline('idle');
    setReplyPhase('ready');
    setScreen('topics');
  }
  async function finish(next: 'report' | 'topics', candidate = session) {
    if (next === 'report' && candidate.turns.length === 0) return;
    operationVersion.current += 1;
    const version = operationVersion.current;
    setExitOpen(false);
    stopPlayback();
    setRecordedAt(null);
    setTranslationRecordedAt(null);
    setTranslateStage('closed');
    setEnded(true);
    setReplyPhase('ready');
    setScreen(next);
    if (next === 'report' && candidate.turns.length) {
      setSession(candidate);
      setPipeline('reporting');
      await demoWait(1000);
      if (version !== operationVersion.current) return;
      const completed = { ...candidate, report: candidate.report || createDemoReport(candidate) };
      setSession(completed);
      archiveSession(completed);
    } else archiveSession(candidate);
    if (version === operationVersion.current) setPipeline('idle');
  }
  function resetHold(kind: 'speech' | 'reading') {
    if (holdGesture.current?.kind === kind) holdGesture.current = null;
    setCancelHoldKind(previous => previous === kind ? null : previous);
  }
  function startHold(kind: 'speech' | 'reading', pointer: number, y: number) {
    holdGesture.current = { kind, pointer, startY: y, cancel: false };
    setCancelHoldKind(null);
  }
  function moveHold(kind: 'speech' | 'reading', pointer: number, y: number) {
    const gesture = holdGesture.current;
    if (!gesture || gesture.kind !== kind || gesture.pointer !== pointer) return;
    gesture.cancel = gesture.startY - y >= 60;
    setCancelHoldKind(gesture.cancel ? kind : null);
  }
  function finishHold(kind: 'speech' | 'reading') {
    if (holdGesture.current?.kind === kind && holdGesture.current.cancel) {
      if (kind === 'speech') cancelSpeech(); else cancelReadingHold();
      return;
    }
    void recognize(kind);
  }
  async function recognize(kind: 'speech' | 'reading') {
    resetHold(kind);
    if (kind === 'reading') {
      if (!readingActive.current) return;
      readingActive.current = false;
      readingOwner.current = null;
    }
    if (kind === 'speech') {
      if (!speechActive.current) return;
      speechActive.current = false;
      speechOwner.current = null;
    }
    stopPlayback();
    setRecordedAt(null);
    setTranslationRecordedAt(null);
    if (kind !== 'reading') setTranslateStage('closed');
    setInputError('');
    setPipeline('recognizing');
    const version = ++operationVersion.current;
    const captured = await originalCapture.current.stop();
    await demoWait(850);
    if (operationVersion.current !== version) return;
    // Simulate an English-only recognition result and send it automatically; no ASR request.
    const originalAudioUrl = captured ? URL.createObjectURL(captured) : undefined;
    if (originalAudioUrl) originalUrls.current.push(originalAudioUrl);
    send(false, kind === 'reading' ? (translationResult?.en || answer).replace('classmates', 'friends') : answer, kind, originalAudioUrl);
  }
  async function recognizeChinese() {
    if (!chineseActive.current) return;
    chineseActive.current = false;
    chineseOwner.current = null;
    stopPlayback();
    setTranslationRecordedAt(null);
    setTranslateStage('recognizingChinese');
    const version = ++operationVersion.current;
    await demoWait(650);
    if (operationVersion.current !== version) return;
    setChineseDraft(answerTranslation.slice(0, 80));
    setTranslateStage('ready');
  }
  async function translateChinese() {
    const content = chineseDraft.trim();
    if (!content || !['ready', 'result'].includes(translateStage) || readingActive.current || replyBusy) return;
    stopPlayback();
    setTranslateStage('translating');
    const version = ++operationVersion.current;
    await demoWait(700);
    if (operationVersion.current !== version) return;
    setTranslationResult({ zh: content, en: demoTranslateChinese(content, answer) });
    setTranslateStage('result');
  }
  function record() {
    if (replyBusy || pipeline !== 'idle' || modalOpen || speechActive.current) return false;
    speechActive.current = true;
    stopPlayback();
    const start = Date.now();
    void originalCapture.current.start().catch(() => setAudioError('未取得麦克风录音，当前回答没有可回放原音'));
    setRecordedAt(start);
    return true;
  }
  function cancelSpeech() {
    if (speechActive.current) originalCapture.current.cancel();
    resetHold('speech');
    speechActive.current = false;
    speechOwner.current = null;
    setRecordedAt(null);
  }
  function cancelChinese() {
    chineseOwner.current = null;
    if (!chineseActive.current) return;
    chineseActive.current = false;
    setTranslationRecordedAt(null);
    setTranslateStage('ready');
  }
  function beginChinese(owner: number | 'keyboard') {
    if (chineseActive.current || translateStage !== 'ready') return false;
    chineseActive.current = true;
    chineseOwner.current = owner;
    recordTranslation('recording');
    return true;
  }
  function beginReading(owner: number | 'keyboard') {
    if (replyBusy || !translationCurrent || !['ready', 'result', 'reading'].includes(translateStage) || readingActive.current) return false;
    readingOwner.current = owner;
    recordTranslation('reading');
    return true;
  }
  function cancelReadingHold() {
    if (readingActive.current) originalCapture.current.cancel();
    resetHold('reading');
    if (readingActive.current) setTranslateStage('result');
    readingOwner.current = null;
    readingActive.current = false;
    setTranslationRecordedAt(null);
  }
  function demoChineseReading() {
    if (replyBusy || !translationCurrent || readingActive.current) return;
    cancelReadingHold();
    operationVersion.current += 1;
    stopPlayback();
    setTranslationRecordedAt(null);
    send(false, '我会鼓励队友，继续练习。', 'reading');
  }
  function recordTranslation(stage: 'recording' | 'reading') {
    setReadingError('');
    readingActive.current = stage === 'reading';
    if (stage === 'reading') void originalCapture.current.start().catch(() => setAudioError('未取得麦克风录音，当前回答没有可回放原音'));
    stopPlayback();
    const start = Date.now();
    setTranslationRecordedAt(start);
    setTranslateStage(stage);
  }
  function send(textOnly = false, recognizedAnswer?: string, source: 'speech' | 'reading' = 'speech', originalAudioUrl?: string) {
    if (replyBusy || (textOnly && !translationCurrent)) return;
    setPipeline('idle');
    const actualAnswer = (textOnly ? translationResult?.en || answer : recognizedAnswer || '').trim();
    if (!actualAnswer) { setInputError('没有识别到有效内容，请重新录制。'); return; }
    if (/\p{Script=Han}/u.test(actualAnswer)) {
      if (source === 'reading') {
        readingActive.current = false;
        setTranslationRecordedAt(null);
        setTranslateStage('result');
        setReadingError('请用英文跟读，再试一次吧～');
      } else { setInputError(''); setSpeechNotice(ENGLISH_SPEAKING_NOTICE); }
      return;
    }
    if (actualAnswer.split(/\s+/).length > 80) { setInputError('每次回答请控制在80个英文单词以内。'); return; }
    if (!/[a-z]/i.test(actualAnswer)) { setInputError('暂未得到有效英文识别结果，请重新录制。'); return; }
    setPipeline('idle');
    setInputError('');
    const activeTurns = ended ? [] : session.turns;
    if (activeTurns.length >= SPEAKING_ROUND_LIMIT) return;
    followChat.current = true;
    lastScrollHeight.current = 0;
    stopPlayback();
    setVisibleWords(0);
    setReplyPhase('thinking');
    setReplyAudioDone(false);
    setHintGenerated(false);
    setMoreHintsOpen(false);
    const nextSession = ended ? { ...createSpeakingSession(session.topic, session.scene, session.customScene), userLevel: String(studentStage) } : session;
    setShowHint(false);
    if (ended) setPreviousSessions(items => [...items, session]);
    const completedSession: Session = { ...nextSession, turns: [...activeTurns, { originalAudioUrl, question, translation, answer: actualAnswer, usedHint, answerZh: textOnly || source === 'reading' ? translationResult?.zh : actualAnswer === answer ? answerTranslation : undefined, textOnly, source: textOnly ? 'translation' : source, hintAnswer: usedHint ? answer : undefined, hintTranslation: usedHint ? answerTranslation : undefined }] };
    setSession(completedSession);
    setEnded(false);
    setRecordedAt(null);
    setTranslationRecordedAt(null);
    setTranslateStage('closed');
    setTranslated(previous => [
      ...previous.filter(key => key !== 'current' && !key.startsWith('hint-current')),
      ...(previous.includes('current') ? ['ai-' + nextSession.id + '-' + activeTurns.length] : []),
    ]);
    setUsedHint(false);
    setQuestionRate(rate);
    if (completedSession.turns.length === SPEAKING_ROUND_LIMIT) { setReplyPhase('ready'); setShowHint(false); }
  }

  function originalAudio(turn: Turn) {
    if (turn.textOnly) return null;
    const key = 'original-' + turn.originalAudioUrl;
    const playing = !!turn.originalAudioUrl && playingKey === key;
    return <button type="button" className={'es-icon es-audio-button' + (playing ? ' is-playing' : '')} disabled={!turn.originalAudioUrl || recording} title={turn.originalAudioUrl ? '播放用户原音' : '暂无用户原音'} aria-label={turn.originalAudioUrl ? (playing ? '停止用户原音' : '播放用户原音') : '暂无用户原音'} aria-pressed={playing} onClick={() => {
      stopPlayback();
      if (playing || !turn.originalAudioUrl) return;
      const audio = new Audio(turn.originalAudioUrl);
      originalPlayer.current = audio;
      setPlayingKey(key);
      audio.onended = () => { if (originalPlayer.current === audio) { originalPlayer.current = null; setPlayingKey(null); } };
      audio.onerror = () => { if (originalPlayer.current === audio) { stopPlayback(); setAudioError('原音暂时无法播放，请重试'); } };
      void audio.play().catch(() => { if (originalPlayer.current === audio) { stopPlayback(); setAudioError('原音暂时无法播放，请重试'); } });
    }}><span className="es-audio-glyph" aria-hidden="true"><i /><i /><i /><i /><i /></span></button>;
  }
  function listen(value: string, speed = 1, key = value, blocked = false, label?: string) {
    const playing = playingKey === key;
    return <button type="button" className={'es-icon es-audio-button' + (playing ? ' is-playing' : '')} aria-label={label ? (playing ? '停止播放AI语音' : label) : (playing ? '停止播放 ' : '朗读 ') + value} aria-pressed={playing} onClick={() => play(value, speed, key)} disabled={blocked || recording || (key === 'audio-current' && replyBusy)}>
      <span className="es-audio-glyph" aria-hidden="true"><i /><i /><i /><i /><i /></span>
    </button>;
  }
  function toggleTranslation(key: string) {
    setTranslated(items => items.includes(key) ? items.filter(item => item !== key) : [...items, key]);
  }
  function translationButton(key: string, label: string) {
    const enabled = translated.includes(key);
    const action = enabled ? '关闭翻译' : '开启翻译';
    return <button type="button" className="es-translation-toggle" aria-label={action + label} title={action} aria-pressed={enabled} onClick={() => toggleTranslation(key)}>
      <Languages size={16} />

    </button>;
  }
  function actions(key: string, label: string, zh: string | undefined, text: string, speed = 1) {
    return <div className="es-message-support">{translated.includes(key) && zh && <small className="es-translation">{zh}</small>}<div className="es-message-actions es-message-footer">{listen(text, speed, 'audio-' + key)}{translationButton(key, label)}</div></div>;
  }
  function assistant(text: string, zh: string, current = false, key = 'current') {
    const masked = hearing;
    const streaming = current && replyPhase === 'typing' && !ended;
    const displayedText = streaming ? replyWords.slice(0, visibleWords).join(' ') : text;
    return <div className="es-ai"><img className="es-avatar" src={companionAvatar} alt="小晤" /><div className="es-ai-content"><div className="es-bubble">
      <div className="es-spoken-line" aria-label={masked ? '听力模式，文本已隐藏' : undefined}><strong lang="en" aria-hidden={masked || undefined} aria-busy={streaming} className={masked ? 'es-listening-mosaic' : undefined}><span className="es-listening-sentence">{displayedText.split(' ').map((token, index) => <React.Fragment key={index}>{index > 0 && ' '}<span className={streaming ? 'es-generated-word' : undefined}>{token}</span></React.Fragment>)}</span></strong></div>
      {masked ? <div className="es-message-actions es-message-footer">{listen(text, current ? questionRate : 1, 'audio-' + key, false, '播放AI语音')}</div> : !streaming && actions(key, '小晤消息', zh, text, current ? questionRate : 1)}
    </div></div></div>;
  }  function renderTurns(items: Turn[], prefix: string) {
    return <>{items.map((turn, index) => <React.Fragment key={prefix + index}>
            {assistant(turn.question, turn.translation, false, 'ai-' + prefix + index)}
            <div className="es-user"><div className="es-user-content"><div className="es-bubble">
              <div className="es-spoken-line"><strong lang="en">{turn.answer}</strong></div>
              <div className="es-user-expression-tools">{originalAudio(turn)}<button type="button" className="es-expression-toggle" disabled={recording} aria-expanded={expandedExpressions.includes(prefix + index)} onClick={() => setExpandedExpressions(current => current.includes(prefix + index) ? current.filter(key => key !== prefix + index) : [...current, prefix + index])}>表达润色<ChevronDown size={12} /></button></div>
              {expandedExpressions.includes(prefix + index) && <section className="es-expressions" aria-label="表达润色建议">{(turn.expressions ?? demoSpeakingHints(turn.answer, turn.answerZh ?? '').map(item => item.text)).slice(0, 3).map((text, suggestionIndex) => {
                const key = 'expression-' + prefix + index + '-' + suggestionIndex;
                const chinese = demoSpeakingHints(turn.answer, turn.answerZh ?? '').find(item => item.text === text)?.translation || demoSpeakingReportTranslation(text);
                return <div className="es-expression-row" key={suggestionIndex}><span lang="en">{text}</span>{translated.includes(key) && chinese && <small className="es-expression-translation" lang="zh-CN">{chinese}</small>}<div className="es-expression-actions">{listen(text, 1, key)}{translationButton(key, '表达润色建议' + (suggestionIndex + 1))}</div></div>;
              })}</section>}
            </div>
            </div><img className="es-avatar" src={learnerAvatar} alt="我" /></div>
          </React.Fragment>)}</>;
  }
  return <section ref={root} onKeyDown={modalKeys} className={screen === 'chat' ? 'es-shell es-conversation' : screen === 'topics' ? 'es-shell es-scene-selection' : 'es-shell'} aria-label="口语对练">
    <header className={screen === 'report' || screen === 'history' ? 'es-header es-report-header' : 'es-header'} inert={modalOpen}>
      <button type="button" className="es-link" aria-label={screen === 'report' ? '返回场景选择' : undefined} disabled={pipeline === 'reporting'} onClick={event => { stopPlayback(); if (screen === 'topics') onClose(); else if (screen === 'chat') { modalTrigger.current = event.currentTarget; setExitOpen(true); } else setScreen('topics'); }}><ChevronLeft size={19} />{screen !== 'report' && '返回'}</button>
      {screen !== 'report' && screen !== 'history' && <div className="es-brand">口语对练</div>}
      <div className="es-title">{screen === 'chat' ? <><span className="es-chat-scene-title">{activeScene.title}</span><SceneTaskChecklist key={session.id} scene={session.sceneSnapshot} translations={sceneIntroTranslation} /></> : screen === 'report' ? '本次练习报告' : screen === 'history' ? '练习记录' : ''}</div>
      {screen === 'topics' && <button type="button" className="es-link es-records-button" aria-label="练习记录" title="练习记录" onClick={() => setScreen('history')}><History size={21} /><span>练习记录</span></button>}

      {screen === 'chat' && <button type="button" className="es-link es-header-settings" disabled={recording} aria-label="设置" title="设置" onClick={event => { modalTrigger.current = event.currentTarget; stopPlayback(); setSettingsOpen(true); }}><Settings size={21} /></button>}
    </header>
    {quotaToast > 0 && <p className="es-quota-toast" role="status" aria-live="polite">今日次数已用完，明天再来练习吧。</p>}
    {customToast && <p className="es-quota-toast" role="status">{customToast.message}</p>}
    {customOpen && <div className="es-overlay es-custom-overlay"><div className="es-dialog es-custom-dialog" role="dialog" aria-modal="true" aria-labelledby="es-custom-title" aria-busy={customGenerating}>
      <div className="es-line"><h2 id="es-custom-title">自定义话题</h2><button type="button" aria-label="关闭自定义话题" onClick={closeCustomTopic}><X size={21} /></button></div>
      <div className="es-custom-field">
        <textarea ref={topicInput} id="es-custom-input" aria-label="话题内容" aria-invalid={Boolean(customError)} rows={3}
          value={customDraft} disabled={customGenerating} readOnly={listening} placeholder="输入或说出想练习的情景"
          onChange={event => updateCustomDraft(event.target.value)} />
        <TopicVoiceInput disabled={customGenerating} onRecordingChange={setListening}
          onResult={text => {
            updateCustomDraft(customDraft + text);
            requestAnimationFrame(() => {
              const input = topicInput.current;
              if (input) input.scrollTop = input.scrollHeight;
            });
          }} />
      </div>
      {customError && <p className="es-custom-error" role="alert">{customError}</p>}
      <div className="es-custom-actions">
        <button type="button" className="es-custom-demo" disabled={customGenerating || listening} onClick={() => {
          setCustomDraft(RESTRICTED_TOPIC_DEMO);
          void generateCustomTopic(RESTRICTED_TOPIC_DEMO);
        }}>违禁词演示</button>
        <button type="button" className="es-primary" disabled={customGenerating || listening || !customTopicText} onClick={() => void generateCustomTopic(customTopicText)}>
          {customGenerating ? '正在生成…' : '生成话题'}
        </button>
      </div>
    </div></div>}
    {screen === 'topics' && <div className="es-topic-browser" inert={customOpen}>
      <div className="es-scene-toolbar">
        <div className="es-scene-level-picker">
          <select aria-label="场景等级" value={selectedTopic} onChange={event => { setSelectedTopic(Number(event.target.value)); sceneList.current?.scrollTo(0, 0); }}>
            {topics.map((item, index) => <option key={item.en} value={index}>{item.title}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </div>
        <div className="es-scene-guidance es-quota-guidance"><span className="es-scene-guide-text">选一个场景，开始练习</span><span className="es-quota-remaining" role="status" aria-live="polite">今日剩余（{remainingPractices}/{SPEAKING_DAILY_LIMIT}次）</span><button type="button" className="es-quota-reset" onClick={resetDailyPractices}>重置次数（演示用）</button></div>
      </div>
      {quotaError && <p className="es-quota-error" role="status">{quotaError}</p>}
      <div className="es-scene-list" ref={sceneList} id="es-scene-list" role="region" aria-label={topics[selectedTopic].title + '场景'}>
        <div className="es-scene-grid">{speakingScenes[selectedTopic].map((item, index) => <button type="button" className="es-scene-card" key={item.en} onClick={() => selectTopic(selectedTopic, index)}>
          <SceneArtwork title={item.title} />
          <span className="es-scene-card-copy"><strong>{item.title}</strong><span className="es-scene-en">{item.en}</span></span><ArrowRight className="es-scene-enter" size={18} aria-hidden="true" />
        </button>)}<button type="button" className="es-scene-card es-custom-card" onClick={event => openCustomTopic(event.currentTarget)}><span className="es-custom-plus" aria-hidden="true">＋</span><span className="es-scene-card-copy"><strong>自定义话题</strong><span className="es-scene-en">描述你想练习的情景</span></span><ArrowRight className="es-scene-enter" size={18} aria-hidden="true" /></button></div>
        <p className="es-note">本地原型演示 · 场景、录音识别、翻译和评价均使用示例，不调用真实接口</p>
      </div>
    </div>}    {screen === 'history' && <div className="es-report-body">{historyError && <p role="status">{historyError}</p>}{history.length ? history.map(item => <button type="button" className="es-history-row" key={item.id} onClick={() => { void finish('report', item); }}>{topics[item.topic]?.title ?? '历史场景'} · {item.customScene?.title ?? speakingScenes[item.topic][item.scene ?? 0].title}<span>{item.turns.length} 轮 · 查看报告 <ArrowRight size={16} /></span></button>) : <p>还没有练习记录，选个主题开始吧。</p>}</div>}
    {screen === 'chat' && <>
      <div className="es-chat-layout" inert={modalOpen}>

        <div className="es-chat" aria-label="对话记录" tabIndex={0} ref={chatViewport}
          onWheel={event => { if (event.deltaY < 0) followChat.current = false; }}
          onTouchMove={() => { followChat.current = false; }}
          onPointerDown={() => { followChat.current = false; }}
          onKeyDown={event => { if (['ArrowUp', 'PageUp', 'Home'].includes(event.key)) followChat.current = false; }}
          onScroll={event => { const viewport = event.currentTarget; if (viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 24) followChat.current = true; }}>
          {previousSessions.map(item => <React.Fragment key={item.id}>{renderTurns(item.turns, item.id + '-')}<div className="es-session-divider">上一段对话已结束 · 以下为新对话</div></React.Fragment>)}
          {renderTurns(turns, session.id + '-')}
          {!reportReady && (replyPhase === 'thinking' && !ended ? <div className="es-ai es-thinking" role="status"><img className="es-avatar" src={companionAvatar} alt="小晤" /><div className="es-bubble"><span>{pipeline === 'scene' ? '正在准备场景' : '小晤正在思考'}</span><span className="es-thinking-dots" aria-hidden="true"><i /><i /><i /></span></div></div> : assistant(question, translation, true))}
          {showHint && hintReady && firstHint && !ended && !reportReady && <div className="es-inline-hint" role="note" aria-label="回答提示">
            <small className="es-hint-label"><span className="es-hint-icon" aria-hidden="true"><Lightbulb size={17} strokeWidth={1.8} /></span><span>你可以这样说</span></small>
            <div className="es-spoken-line"><strong lang="en">{firstHint.text}</strong></div>
            <div className="es-message-support">{translated.includes('hint-current') && <small className="es-translation">{firstHint.translation}</small>}<div className="es-message-actions es-message-footer">{listen(firstHint.text, 1, 'audio-hint-current')}{translationButton('hint-current', '回答提示')}{hints.length > 1 && <button type="button" className="es-more-hints" aria-expanded={moreHintsOpen} aria-controls={moreHintsId} disabled={recording} onClick={() => { if (moreHintsOpen) stopPlayback(); else { followChat.current = true; lastScrollHeight.current = 0; } setMoreHintsOpen(value => !value); }}>{moreHintsOpen ? '收起提示' : '展开更多'}<ChevronDown size={14} className={moreHintsOpen ? 'is-open' : undefined} /></button>}</div></div>
            <div id={moreHintsId} hidden={!moreHintsOpen} className="es-more-hint-list">{moreHintsOpen && hints.slice(1).map((hint, index) => <div className="es-extra-hint" key={index}><div className="es-spoken-line"><strong lang="en">{hint.text}</strong></div>{actions('hint-current-' + (index + 1), '回答提示' + (index + 2), hint.translation, hint.text)}</div>)}</div>
          </div>}



        </div>
      </div>
      <footer className="es-chat-dock" inert={modalOpen}>
        {audioError && <div className="es-audio-error" role="status">{audioError}</div>}
        {pipeline === 'recognizing' && <div className="es-recognition-status" role="status"><AudioLines size={18} />正在识别英文回答…</div>}
        {inputError && <p className="es-audio-error" role="alert">{inputError}</p>}
        {speechNotice && <p className="es-student-toast es-speech-notice" role="alert">{speechNotice}</p>}

        <div className={'es-control-console es-split-console' + (recordedAt !== null ? ' is-recording' : '')}>
          <div className="es-console-left"><button type="button" aria-pressed={hearing} disabled={recordedAt !== null} onClick={() => { const next = !hearing; setHearing(next); setReplyAudioDone(false); if (!next) stopPlayback();  }}><Headphones size={21} />听力<span className="es-tool-state" aria-label={hearing ? '已开启' : '已关闭'}>{hearing ? '开' : '关'}</span></button></div>
          <div className="es-main-speech">
<>{reportReady ? <button type="button" className="es-mic es-report-cta" disabled={pipelineBusy} onClick={() => finish('report')}><Award size={22} />查看练习报告</button> : <>
        <button type="button" className={'es-mic es-hold-mic' + (cancelHoldKind === 'speech' ? ' is-cancelling' : '')} disabled={replyBusy}
          aria-label={recordedAt !== null ? (cancelHoldKind === 'speech' ? '松开手指，取消发送' : '松开发送，上滑取消') : pipeline === 'recognizing' ? '正在识别' : replyBusy ? '小晤正在回应' : '长按说话，松手发送'}
          onPointerDown={event => {
            if (event.button !== 0 || speechOwner.current !== null) return;
            event.preventDefault();
            event.currentTarget.focus();
            if (record()) {
              speechOwner.current = event.pointerId;
              startHold('speech', event.pointerId, event.clientY);
              event.currentTarget.setPointerCapture(event.pointerId);
            }
          }}
          onPointerMove={event => moveHold('speech', event.pointerId, event.clientY)}
          onPointerUp={event => {
            if (speechOwner.current !== event.pointerId) return;
            moveHold('speech', event.pointerId, event.clientY);
            finishHold('speech');
          }}
          onPointerCancel={event => { if (speechOwner.current === event.pointerId) cancelSpeech(); }}
          onLostPointerCapture={event => { if (speechOwner.current === event.pointerId) cancelSpeech(); }}
          onKeyDown={event => {
            if (event.key === 'Escape' && speechOwner.current === 'keyboard') { event.preventDefault(); cancelSpeech(); return; }
            if (event.key !== ' ' && event.key !== 'Enter') return;
            event.preventDefault();
            if (!event.repeat && speechOwner.current === null && record()) speechOwner.current = 'keyboard';
          }}
          onKeyUp={event => {
            if (event.key !== ' ' && event.key !== 'Enter') return;
            event.preventDefault();
            if (speechOwner.current === 'keyboard') finishHold('speech');
          }}
          onBlur={cancelSpeech}
          onContextMenu={event => event.preventDefault()}>
          <Mic size={24} />{recordedAt === null ? (pipeline === 'recognizing' ? '正在识别…' : replyBusy ? '小晤正在回应' : '长按说话') : (cancelHoldKind === 'speech' ? '松开手指，取消发送' : '松开发送，上滑取消')}
        </button>
        <button type="button" className="es-chinese-demo" disabled={recording || replyBusy || modalOpen} title="本地模拟中文识别结果，不录音" onClick={() => send(false, '我喜欢篮球。')}>说中文演示</button>
          </>}</>
</div><div className="es-console-right">{CHINESE_TRANSLATION_ENABLED && <button type="button" aria-pressed={translateStage !== 'closed'} disabled={reportReady || recordedAt !== null || replyBusy || pipeline !== 'idle'} onClick={event => { modalTrigger.current = event.currentTarget; stopPlayback(); setChineseDraft(''); setTranslationResult(null); setTranslateStage('ready'); }}><Languages size={21} />中译英<span className="es-tool-state" aria-label={translateStage !== 'closed' ? '已开启' : '已关闭'}>{translateStage !== 'closed' ? '开' : '关'}</span></button>}<button type="button" aria-pressed={showHint} disabled={recordedAt !== null} onClick={() => { if (!showHint) { followChat.current = true; lastScrollHeight.current = 0; } setShowHint(!showHint); }}><Lightbulb size={21} />提示<span className="es-tool-state" aria-label={showHint ? '已开启' : '已关闭'}>{showHint ? '开' : '关'}</span></button></div>
        </div>
      </footer>
      {exitOpen && <div className="es-overlay" onClick={() => setExitOpen(false)}>
        <div className="es-dialog es-exit-dialog" role="dialog" aria-modal="true" aria-labelledby="es-exit-title" onClick={event => event.stopPropagation()} onKeyDown={event => { if (event.key === 'Escape') setExitOpen(false); }}>
          <h2 id="es-exit-title">要结束这次对话吗？</h2>
          <div className="es-exit-actions">
            {turns.length > 0 && <button type="button" className="es-primary" autoFocus={reportReady} onClick={() => finish('report')}>查看报告</button>}

            {!reportReady && <button type="button" className="es-secondary" autoFocus onClick={() => setExitOpen(false)}>继续对话</button>}
<button type="button" className="es-exit-direct" onClick={() => finish('topics')}>直接结束</button>
          </div>
        </div>
      </div>}
      {sceneIntroOpen && <div className="es-overlay es-intro-overlay"><div className="es-dialog es-scene-intro" role="dialog" aria-modal="true" aria-labelledby="es-scene-intro-title">
        <div className="es-line es-intro-header"><span className="es-intro-scene-icon" aria-hidden="true">{session.sceneSnapshot?.emoji || '💬'}</span><div className="es-intro-title-copy"><h2 id="es-scene-intro-title" lang="en">{session.sceneSnapshot?.content}</h2>{sceneIntroTranslation.content && <small className="es-intro-translation" lang="zh-CN">{sceneIntroTranslation.content}</small>}</div><button type="button" aria-label="返回场景选择" onClick={cancelSceneIntro}><X size={21} /></button></div>
        <div className="es-intro-roles"><div><img src={companionAvatar} alt="" /><span>小晤<strong lang="en">{session.sceneSnapshot?.botRole}</strong>{sceneIntroTranslation.botRole && <small className="es-intro-translation" lang="zh-CN">{sceneIntroTranslation.botRole}</small>}</span></div><div><img src={learnerAvatar} alt="" /><span>你<strong lang="en">{session.sceneSnapshot?.userRole}</strong>{sceneIntroTranslation.userRole && <small className="es-intro-translation" lang="zh-CN">{sceneIntroTranslation.userRole}</small>}</span></div></div>
        <section className="es-intro-stage" aria-labelledby="es-student-stage-title"><h3 id="es-student-stage-title">练习学段</h3><div className="es-student-stages" role="group" aria-label="练习学段">{studentStages.map((label, index) => <button type="button" key={label} aria-pressed={studentStage === index} onClick={() => { setStudentStage(index); setSession(current => ({ ...current, userLevel: String(index) })); }}><span>{label}</span>{index === recommended && <small>推荐</small>}</button>)}</div></section>
        <section className="es-intro-tasks"><h3>场景任务</h3>
          {session.sceneSnapshot?.mainTask?.trim() && <div className="es-intro-main-task"><span className="es-task-group-label">主任务</span><div className="es-intro-task-copy"><strong lang="en">{session.sceneSnapshot.mainTask}</strong>{sceneIntroTranslation.mainTask && <small className="es-intro-translation" lang="zh-CN">{sceneIntroTranslation.mainTask}</small>}</div></div>}
          {!!session.sceneSnapshot?.subTasks.some(task => task.trim()) && <div className="es-intro-sub-task-group"><h4 className="es-task-group-label">子任务</h4><ol className="es-intro-numbered-tasks">{session.sceneSnapshot.subTasks.map((task, index) => task.trim() && <li key={index}><span className="es-task-number" aria-hidden="true">{index + 1}</span><div className="es-intro-task-copy"><span lang="en">{task}</span>{sceneIntroTranslation.subTasks[index] && <small className="es-intro-translation" lang="zh-CN">{sceneIntroTranslation.subTasks[index]}</small>}</div></li>)}</ol></div>}
        </section>
        {(quotaError || remainingPractices === 0) && <p className="es-quota-error" role="status">{quotaError || '今日练习次数已用完，请明天再来'}</p>}
        <div className="es-intro-footer"><div className="es-intro-reward"><span aria-hidden="true">★★★</span><p>完成全部任务，获3星评价</p></div><button type="button" className="es-primary es-intro-start" disabled={pipeline === 'scene' || remainingPractices === 0} onClick={startScenePractice}>{pipeline === 'scene' ? '正在准备场景…' : remainingPractices === 0 ? '今日次数已用完' : '开始练习'}</button></div>
      </div></div>}
      {settingsOpen && <div className="es-overlay" onClick={() => setSettingsOpen(false)}><div className="es-dialog es-settings es-speed-settings" role="dialog" aria-modal="true" aria-labelledby="es-speed-title" onClick={event => event.stopPropagation()}>
        <div className="es-line"><h2 id="es-speed-title">对话设置</h2><button type="button" aria-label="关闭设置" onClick={() => setSettingsOpen(false)}><X size={21} /></button></div>
<h3 className="es-setting-heading">语速 <span>{rate.toFixed(1)}×</span></h3>
        <div className="es-speed-control">
          <input type="range" aria-label="AI语速" aria-valuetext={rate.toFixed(1) + '倍速'} min={0.8} max={1.2} step={0.1} value={rate} onChange={event => setRate(Number(event.target.value))} style={{ '--speed-fill': ((rate - 0.8) / 0.4 * 100) + '%' } as React.CSSProperties} />
          <div className="es-speed-ticks" aria-hidden="true"><span>0.8×<small>慢</small></span><span>1.0×</span><span>1.2×<small>快</small></span></div>
        </div>
        <small className="es-speed-note">从小晤的下一句话生效</small>
      </div></div>}
      {CHINESE_TRANSLATION_ENABLED && translateStage !== 'closed' && <div className="es-overlay"><div className={'es-dialog es-translate-dialog es-inline-translation' + (translationResult ? ' has-translation' : '')} role="dialog" aria-modal="true" aria-label="中译英"><div className="es-line"><h2 className="es-translate-title"><span className="es-translate-title-icon" aria-hidden="true"><Languages size={23} /></span>中译英</h2><button type="button" aria-label="关闭中译英" disabled={readingActive.current} onClick={closeTranslation}><X /></button></div>
        <div className="es-chinese-editor"><div className="es-chinese-input-box"><label className="es-translation-card-label" htmlFor="es-chinese-draft">中文内容</label><textarea id="es-chinese-draft" value={chineseDraft} maxLength={80} aria-describedby="es-chinese-count" onChange={event => { stopPlayback(); setChineseDraft(event.target.value.slice(0, 80)); setReadingError(''); setTranslateStage('ready'); }} disabled={translationLocked} placeholder="输入你想说的中文" /><div className="es-chinese-input-tools"><span id="es-chinese-count" className="es-chinese-count">{chineseDraft.length}/80</span><button type="button" className="es-chinese-translate-circle" aria-label="翻译" title="翻译" disabled={translationLocked || !chineseDraft.trim()} onClick={() => { void translateChinese(); }}>译</button></div></div></div>
        {translateStage === 'translating' && <p className="es-inline-translation-status" role="status">正在翻译…</p>}
        {translationResult && <>
          <div className={'es-translation-learning-card' + (!translationCurrent ? ' is-outdated' : '')}><div className="es-translation-card-label">英文表达</div><div className="es-translation-result es-translation-spoken-line"><div className="es-translation-audio-tools">{listen(translationResult?.en || answer, rate, 'translation-example', !translationCurrent)}</div><strong lang="en">{translationResult?.en || answer}</strong></div><div className="es-translation-send-row"><button type="button" className="es-secondary es-translate-text-send" disabled={replyBusy || !translationCurrent || recording} onClick={() => send(true)}>直接发送译文</button></div></div>
          <div className="es-dialog-actions es-translation-result-actions"><div className="es-reading-hold-group"><button type="button" className={'es-primary es-start-reading es-hold-mic' + (translationRecordedAt !== null ? ' is-recording' : '') + (cancelHoldKind === 'reading' ? ' is-cancelling' : '')} disabled={replyBusy || !translationCurrent}
            onPointerDown={event => { if (event.button !== 0 || !beginReading(event.pointerId)) return; event.preventDefault(); startHold('reading', event.pointerId, event.clientY); event.currentTarget.setPointerCapture(event.pointerId); }}
            onPointerMove={event => moveHold('reading', event.pointerId, event.clientY)}
            onPointerUp={event => { if (readingOwner.current !== event.pointerId) return; moveHold('reading', event.pointerId, event.clientY); finishHold('reading'); }}
            onPointerCancel={cancelReadingHold}
            onLostPointerCapture={event => { if (readingOwner.current === event.pointerId) cancelReadingHold(); }}
            onKeyDown={event => { if (event.key === 'Escape' && readingOwner.current === 'keyboard') { event.preventDefault(); event.stopPropagation(); cancelReadingHold(); return; } if (![' ', 'Enter'].includes(event.key)) return; event.preventDefault(); if (!event.repeat && readingOwner.current === null) beginReading('keyboard'); }}
            onKeyUp={event => { if (![' ', 'Enter'].includes(event.key)) return; event.preventDefault(); if (readingOwner.current === 'keyboard') finishHold('reading'); }}
            onBlur={cancelReadingHold} onContextMenu={event => event.preventDefault()}><Mic size={20} />{pipeline === 'recognizing' ? '正在识别…' : translationRecordedAt !== null ? (cancelHoldKind === 'reading' ? '松开手指，取消发送' : '松开发送，上滑取消') : '长按跟读'}</button><button type="button" className="es-link es-reading-chinese-demo" disabled={replyBusy || !translationCurrent || translationRecordedAt !== null} onClick={demoChineseReading}>说中文演示</button></div></div>
        </>}
        {translationResult && !translationCurrent && translateStage !== 'translating' && <p className="es-inline-translation-status" role="status">中文已修改，请重新翻译</p>}
        {readingError && <p className="es-student-toast es-reading-notice" role="alert">{readingError}</p>}
        {audioError && <p className="es-audio-error" role="status">{audioError}</p>}
      </div></div>}
    </>}    {screen === 'report' && <>
      <div className="es-report-body es-new-report" ref={reportBody} inert={modalOpen}>
        {pipeline === 'reporting' ? <div className="es-local-loading" role="status"><Sparkles size={35} /><h2>正在整理本次练习</h2><p>汇总语法、发音反馈与任务完成情况…</p></div> : !turns.length ? <div className="es-local-loading"><MessageCircle size={35} /><h2>这次还没有完成回答</h2><p>先完成一次表达，再来查看练习报告。</p></div> : <SpeakingReportView key={session.id} session={session} renderAudio={text => listen(text)} renderOriginalAudio={originalAudio} />}
        {historyError && <p className="es-audio-error" role="status">{historyError}</p>}
      </div>
      <footer className="es-footer" inert={modalOpen}><button type="button" className="es-secondary" disabled={pipeline === 'reporting'} onClick={() => { stopPlayback(); setScreen('topics'); }}>换个主题</button><button type="button" className="es-primary" disabled={pipeline === 'reporting'} onClick={() => selectTopic(session.topic, session.scene ?? 0, session.customScene)}>再聊一次</button></footer>
    </>}
    {assessmentTurn && <SentenceAssessment turn={assessmentTurn} evaluation={sentenceEvaluations[turns.indexOf(assessmentTurn)]} returnFocusTo={assessmentTrigger.current} audioError={audioError} onClose={() => { stopPlayback(); setAssessmentTurn(null); }} renderAudio={text => listen(text, 1, 'assessment-audio')} />}
  </section>;
}
