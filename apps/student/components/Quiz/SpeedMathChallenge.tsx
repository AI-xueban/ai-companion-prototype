import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CircleHelp, PenLine, ChevronLeft, ChevronDown, GraduationCap, Play, Star, X, CheckCircle2, Flame, Timer, Trophy, Volume2, VolumeX } from 'lucide-react';
import { defaultStage, trackFor, stages, type Stage, type Track, createDeck, deadlineAfterAnswer, bonusSeconds, initialScore, milestones, phaseIndex, points, multiplier,
  initialDifficulty, nextDifficulty, scoreAnswer, seconds, type Score } from '../../data/speedMath';
import { ChallengeLeaderboard } from './ChallengeLeaderboard';
import type { BoardCache, BoardMetric } from '../../data/challengeLeaderboard';
import { getSpeedMathBoard, readStageRecord, updateRecord, type SpeedMathRecord } from '../../data/speedMathLeaderboard';
import { MathPartyScene } from './SpeedMathSky';
import { SpeedMathPad } from './SpeedMathPad';
import correctUrl from '../../assets/speed-math-correct.wav';
import incorrectUrl from '../../assets/speed-math-incorrect.wav';
import musicUrl from '../../assets/speed-math-bubble-bounce.mp3';
import './speedMathChallenge.css';

function readBest(key: string) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch { return 0; }
}

function tone(ctx: AudioContext | null, pitch: number, duration = .11, delay = 0, volume = .06) {
  if (!ctx || ctx.state !== 'running') return;
  const oscillator = ctx.createOscillator(), gain = ctx.createGain();
  const at = ctx.currentTime + delay;
  oscillator.frequency.value = pitch;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
}

// 整局共用同一条配乐时间线，直接循环解码后的采样，避免媒体标签回跳产生停顿。
function useSpeedMathAudio(sound: boolean, home: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  const volume = useRef<GainNode | null>(null);

  useEffect(() => {
    if (!window.AudioContext) return;
    const audio = new AudioContext();
    ctx.current = audio;
    const gain = audio.createGain();
    gain.connect(audio.destination);
    volume.current = gain;
    const controller = new AbortController();
    async function loadMusic() {
      try {
        const response = await fetch(musicUrl, { signal: controller.signal });
        const buffer = await audio.decodeAudioData(await response.arrayBuffer());
        if (controller.signal.aborted) return;
        const track = audio.createBufferSource();
        track.buffer = buffer;
        track.loop = true;
        track.connect(gain);
        track.start();
      } catch { /* 配乐不可用时仍能答题和播放判题提示音 */ }
    }
    void loadMusic();
    return () => {
      controller.abort();
      ctx.current = null;
      volume.current = null;
      void audio.close();
    };
  }, []);

  useEffect(() => {
    const audio = ctx.current;
    const gain = volume.current?.gain;
    if (!audio || !gain) return;
    const now = audio.currentTime;
    gain.cancelScheduledValues(now);
    if (home) gain.setValueAtTime(.5, now);
    else {
      gain.setTargetAtTime(.27, now, .13);
      gain.setValueAtTime(.27, now + .65);
    }
  }, [home]);

  useEffect(() => {
    const audio = ctx.current;
    if (!audio) return;
    const sync = () => {
      if (!sound || document.hidden) void audio.suspend();
      else if (audio.state !== 'running') void audio.resume().catch(() => {});
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('click', sync);
    document.addEventListener('keydown', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      document.removeEventListener('click', sync);
      document.removeEventListener('keydown', sync);
    };
  }, [sound]);

  return ctx;
}

// 在准备倒数时解码，判题时直接播放，避免音效延迟到下一题。
function useAnswerSound(audio: AudioContext | null) {
  const buffers = useRef<Partial<Record<'right' | 'wrong', AudioBuffer>>>({});
  const playing = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    if (!audio) return;
    let active = true;
    async function load(context: AudioContext, key: 'right' | 'wrong', url: string) {
      if (buffers.current[key]) return;
      try {
        const response = await fetch(url);
        const buffer = await context.decodeAudioData(await response.arrayBuffer());
        if (active) buffers.current[key] = buffer;
      } catch { /* 音效加载失败不影响判题 */ }
    }
    void load(audio, 'right', correctUrl);
    void load(audio, 'wrong', incorrectUrl);
    return () => {
      active = false;
      playing.current?.stop();
      playing.current = null;
    };
  }, [audio]);

  return useCallback((right: boolean) => {
    const buffer = buffers.current[right ? 'right' : 'wrong'];
    if (!buffer || audio?.state !== 'running' || document.hidden) return;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    playing.current?.stop();
    playing.current = source;
    source.start();
  }, [audio]);
}

function startDeck(stage: Stage, track: Track, key: string) {
  let previous: string[] = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) previous = saved;
  } catch { /* 无有效记录时从完整题库开始 */ }
  const deck = createDeck(stage, previous, track);
  return { deck, first: deck.draw(initialDifficulty.level) };
}

type PanelProps = {
  kind: 'stage' | 'rules' | 'exit';
  close: () => void;
  children: React.ReactNode;
};

function SpeedMathPanel({ kind, close, children }: PanelProps) {
  const title = { rules: '闯关规则', stage: '选择学段', exit: '确定退出闯关吗？' }[kind];
  return <div className="sm-shade" onClick={event => {
    if (event.target === event.currentTarget) close();
  }} onKeyDown={event => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
    if (event.key !== 'Tab') return;
    const buttons = event.currentTarget.querySelectorAll('button');
    const edge = event.shiftKey ? 0 : buttons.length - 1;
    if (document.activeElement === buttons[edge]) {
      event.preventDefault();
      buttons[buttons.length - 1 - edge].focus();
    }
  }}>
    <section role="dialog" aria-modal="true" aria-label={title} className="sm-board" data-panel={kind}>
      <button autoFocus aria-label="关闭" onClick={close}><X strokeWidth={3}/></button>
      <h2 aria-label={title}>{kind === 'rules' ? <SpeedMathTitle title="闯关规则"/> : title}</h2>
      {children}
    </section>
  </div>;
}

function useSpeedMathPanel(deadline?: React.RefObject<number>) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const open = openedAt !== null;
  function close() {
    // 按毫秒补回弹窗停留时间，避免反复打开时因显示秒数取整而多加时间。
    if (deadline && openedAt !== null) deadline.current += Date.now() - openedAt;
    setOpenedAt(null);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }
  function show() {
    const now = Date.now();
    if (!deadline || now < deadline.current) setOpenedAt(now);
  }
  return { open, close, triggerProps: { ref: trigger, 'aria-haspopup': 'dialog' as const, 'aria-expanded': open, onClick: show } };
}

function useSpeedMathRules(deadline?: React.RefObject<number>) {
  const { open, close, triggerProps } = useSpeedMathPanel(deadline);
  const button = <button {...triggerProps} className="sm-help" aria-label="闯关规则" title="闯关规则">
    <CircleHelp strokeWidth={2.7}/>
  </button>;
  const dialog = open && <SpeedMathPanel kind="rules" close={close}>
    <div className="sm-rule-list">
      <div><Timer/><p><strong>限时 {seconds} 秒</strong>答对加 {bonusSeconds} 秒，最多 {seconds} 秒。答错不加时、不扣时。</p></div>
      <div><PenLine/><p><strong>手写或键盘答题</strong>手写停笔后自动识别，键盘输满位数自动提交。</p></div>
      <div><Flame/><p>
        <strong>每题 {points(1)} 分，连对有加成</strong>
        连对 5 题起 <b>{points(5)} 分</b>，10 题起 <b>{points(10)} 分</b>，20 题起 <b>{points(20)} 分</b>。
      </p></div>
    </div>
    <div className="sm-actions"><button className="sm-start" onClick={close}>{deadline ? '继续闯关' : '知道了'}</button></div>
  </SpeedMathPanel>;
  return { button, dialog, open };
}

type RoundProps = {
  historyKey: string;
  stage: Stage; track: Track; onFinish: (score: Score) => void; exit: () => void;
  audio: AudioContext | null; soundButton: React.ReactNode;
};

function TimedRound({ stage, track, historyKey, onFinish, exit, audio, soundButton }: RoundProps) {
  const [{ deck, first }] = useState(() => startDeck(stage, track, historyKey));
  const deadline = useRef(Date.now() + (seconds + 3) * 1000);
  const rules = useSpeedMathRules(deadline);
  const quit = useSpeedMathPanel(deadline);
  const paused = rules.open || quit.open;
  const [bonus, setBonus] = useState('');
  const [left, setLeft] = useState(seconds + 3);
  const [question, setQuestion] = useState(first);
  const [keyboard, setKeyboard] = useState(false);
  const [score, setScore] = useState(initialScore);
  const [feedback, setFeedback] = useState<'right' | 'wrong' | null>(null);
  const phase = phaseIndex(left);
  const ready = left > seconds;
  const wasReady = useRef(true);
  useEffect(() => {
    if (ready) return;
    return () => {
      try { localStorage.setItem(historyKey, JSON.stringify(deck.history())); } catch { /* 存储不可用时仍随机出题 */ }
    };
  }, [deck, historyKey, ready]);
  const finish = useRef(onFinish);
  const latest = useRef(initialScore);
  const difficulty = useRef(initialDifficulty);
  const locked = useRef(false);
  useEffect(() => { finish.current = onFinish; }, [onFinish]);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      const remaining = Math.ceil((deadline.current - Date.now()) / 1000);
      if (remaining > 0) setLeft(remaining);
      else {
        window.clearInterval(timer);
        finish.current(latest.current);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    const starting = wasReady.current && !ready;
    wasReady.current = ready;
    if (!audio) return;
    if (ready || left <= 3) tone(audio, ready ? 560 : 880, .17);
    if (starting) tone(audio, 1120, .25);
  }, [left, ready, audio]);

  const playAnswer = useAnswerSound(audio);
  const submit = useCallback((value: string) => {
    if (locked.current) return;
    const right = value === question.answer;
    const now = Date.now();
    const end = deadlineAfterAnswer(deadline.current, now, right);
    if (end === null) return;
    locked.current = true;
    deadline.current = end;
    setLeft(Math.ceil((end - now) / 1000));
    setBonus(right ? (end - now === seconds * 1000 ? '已回满' : '+' + bonusSeconds + ' 秒') : '');
    const next = scoreAnswer(latest.current, right);
    difficulty.current = nextDifficulty(difficulty.current, right);
    latest.current = next;
    setScore(next);
    setFeedback(right ? 'right' : 'wrong');
    playAnswer(right);
  }, [playAnswer, question]);

  const changeTime = milestones.has(score.streak) ? 600 : 280;
  useEffect(() => {
    if (!feedback || paused) return;
    const next = window.setTimeout(() => {
      if (Date.now() >= deadline.current) return;
      setQuestion(deck.draw(difficulty.current.level));
      setFeedback(null);
      locked.current = false;
    }, changeTime);
    return () => window.clearTimeout(next);
  }, [feedback, deck, changeTime, paused]);

  useEffect(() => {
    if (!bonus) return;
    const timer = window.setTimeout(() => setBonus(''), 1100);
    return () => window.clearTimeout(timer);
  }, [bonus, score.total]);

  const streak = score.streak;
  return <>
  <div className="sm-round" data-phase={phase} inert={paused}>
    <div className="sm-bar">
      <button {...quit.triggerProps} aria-label="退出闯关"><ArrowLeft strokeWidth={2.8}/></button>
      <div className="sm-clock" role="timer"><Timer size={25}/>{left >= seconds ? '01:00' : '00:' + String(left).padStart(2, '0')}
        {bonus && <span key={score.total} className="sm-bonus" role="status">{bonus}</span>}
      </div>
      <b className="sm-score"><Trophy size={23} color="#eb9a19" fill="#ffcf46"/>{score.score} 分</b>
      {rules.button}
      {soundButton}
    </div>
    <div className="sm-track" data-restoring={feedback === 'right'}><div style={{ width: Math.min(100, left / seconds * 100) + '%' }}/></div>
    {ready ? <div className="sm-ready"><b key={left}>{left - seconds}</b></div> :
    <div className="sm-arena" data-answer={feedback} style={{ '--change-time': changeTime + 'ms' } as React.CSSProperties}>
      <div className="sm-left">
        <h2 key={question.prompt} style={{ fontSize: Math.min(6.1, 72 / (question.prompt.length + 4)) + 'cqw' }}>
          <Expression prompt={question.prompt}/> = <i>?</i>
        </h2>
        <div className="sm-feedback" role="status">
          {score.total > 0 && <AnswerFeedback key={score.total} streak={streak}/>}
        </div>
        <div className="sm-stats">
          <span>连对 <b>{streak}</b> 题</span>
          <span>累计答题 <b>{score.total}</b> 题</span>
        </div>
      </div>
      <SpeedMathPad deadline={deadline.current} key={question.prompt} size={question.answer.length} keyboard={keyboard}
        toggle={() => setKeyboard(k => !k)} locked={paused || !!feedback} submit={submit}
        onDemoCorrect={() => submit(question.answer)}/>
    </div>}
  </div>
  {rules.dialog}
  {quit.open && <SpeedMathPanel kind="exit" close={quit.close}>
    <div className="sm-summary">
      <div>当前积分<b>{score.score} 分</b></div>
      <div>当前连对<b>{streak} 题</b></div>
      <div>累计答对<b>{score.correct} 题</b></div>
    </div>
    <p>{ready ? '退出后将返回速算首页，再次开始会重新倒数。' : '现在退出，本局进度和成绩都不会保存。'}</p>
    <div className="sm-actions">
      <button onClick={exit}>确认退出</button>
      <button className="sm-start" onClick={quit.close}>继续闯关</button>
    </div>
  </SpeedMathPanel>}
  </>;
}

// 判题标记独立于算式换题，动画收尾时下一题已经可以作答。
function AnswerFeedback({ streak }: { streak: number }) {
  const right = streak > 0;
  const combo = streak > 1;
  const mark = right ? 'M16 49 L38 70 L85 21' : 'M24 22 L76 74 M76 22 L24 74';
  const label = !right ? '答错了' : combo ? `答对了，${streak} 连击` : '答对了';
  return <div className={right ? 'sm-verdict sm-correct' : 'sm-verdict sm-miss'}
    data-milestone={milestones.has(streak)} role="img" aria-label={label}>
    <svg className="sm-mark" viewBox="0 0 100 100" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={mark} stroke="#fff" strokeWidth="29"/>
      <path d={mark} stroke="currentColor" strokeWidth="20"/>
      <path d={mark} transform="translate(0 -2)" stroke={right ? '#14df9c' : '#ff6374'} strokeWidth="14"/>
      <path d={right ? 'M19 44 L27 52 M61 40 L79 21' : 'M26 18 L37 29 M73 19 L63 29'}
        stroke="#fff" strokeWidth="4" opacity=".68"/>
    </svg>
    {combo && <span className="sm-combo">
      <Flame fill="#ff8b19" stroke="white" strokeWidth={2.1}/>
      <b>{streak}</b>连击
      {streak >= 5 && <em>×{multiplier(streak)}</em>}
    </span>}
    {['left', 'right'].map(side => <svg key={side} className="sm-burst" viewBox="0 0 40 100" fill="none" aria-hidden="true">
      <path d="M21 40l-12 -6 M23 59l-16 6" stroke="white" strokeWidth="5" strokeLinecap="round"/>
      {right && <path d="M34 1l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"
        fill="#ffdf35" stroke="white" strokeWidth="2" strokeLinejoin="round"/>}
    </svg>)}
  </div>;
}

function Expression({ prompt }: { prompt: string }) {
  return <>{prompt.split(/(\d+\/\d+|√\d+)/).map((part, index) => {
    if (part.includes('/')) {
      const [top, bottom] = part.split('/');
      return <span className="sm-fraction" key={index}><span>{top}</span><span>{bottom}</span></span>;
    }
    if (part.startsWith('√')) return <React.Fragment key={index}>√<span className="sm-root">{part.slice(1)}</span></React.Fragment>;
    return part;
  })}</>;
}

function SpeedMathTitle({ title }: { title: '速算闯关' | '闯关规则' | '积分榜单' }) {
  const id = React.useId();
  return (
    <span className="sm-logo" aria-hidden="true">
      <svg viewBox="0 0 480 138" aria-hidden="true">
        <defs>
          <linearGradient id={id + "-gold"} x2="0" y2="1">
            <stop stopColor="#fffcc0"/><stop offset=".48" stopColor="#ffdf2c"/><stop offset="1" stopColor="#ff9400"/>
          </linearGradient>
          <linearGradient id={id + "-ice"} x2="0" y2="1">
            <stop stopColor="white"/><stop offset=".5" stopColor="white"/><stop offset="1" stopColor="#66eeff"/>
          </linearGradient>
        </defs>
        <g transform="translate(4 7) skewX(-4) rotate(-3 240 65)" strokeLinejoin="round" textAnchor="middle">
          <path fill="#fff688" d="M32 10L38 26L54 32L38 37L32 55L26 37L10 32L26 26Z"/>
          <text x="240" y="105" stroke="#412099" strokeWidth="25">{title}</text>
          <text x="240" y="99" stroke="#fff" strokeWidth="24">{title}</text>
          <text x="240" y="99" stroke="#5430bf" strokeWidth="16">{title}</text>
          <text x="240" y="96" strokeWidth="3">
            <tspan fill={"url(#" + id + "-ice)"} stroke="#d7ffff">{title.slice(0, 2)}</tspan><tspan fill={"url(#" + id + "-gold)"} stroke="#fff498">{title.slice(2)}</tspan>
          </text>
          <path fill="#fff9be" d="M445 -4L450 11L466 16L450 21L445 37L440 21L424 16L440 11Z"/>
        </g>
      </svg>
    </span>
  );
}

type Props = { player: string; grade?: string; term?: string; schoolSystem?: string; onClose: () => void };

export function SpeedMathChallenge({ player, grade = '', term, schoolSystem, onClose }: Props) {
  const prefix = 'ai-companion:speed-math:v3:';
  const recommendedStage = defaultStage(grade, schoolSystem);
  const [stage, setStage] = useState(recommendedStage);
  const track = trackFor(stage, grade, term, schoolSystem);
  const scorePrefix = prefix + 'points:';
  const historyKey = prefix + 'questions:' + stage.id + ':' + player;
  const [records, setRecords] = useState(() => Object.fromEntries(
    stages.map(item => [item.id, readStageRecord(item, player, key => readBest(prefix + key))] as const)));
  const record: SpeedMathRecord = records[stage.id];
  const best = record.score;
  // 榜单仅用于查看，独立于当前闯关的出题学段。
  const [boardStage, setBoardStage] = useState(stage);
  const boardRecord = records[boardStage.id];
  const boardCaches = useRef<Record<string, BoardCache>>({});
  const cache = boardCaches.current[boardStage.id] ??= {};
  const loadBoard = useCallback((metric: BoardMetric) =>
    getSpeedMathBoard(boardStage, player, boardRecord, metric), [boardStage, player, boardRecord]);
  const [screen, show] = useState<'home' | 'play' | 'result'>('home');
  const [panel, setPanel] = useState<'board' | 'stage' | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  function closePanel() {
    setPanel(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  const [result, setResult] = useState(initialScore);
  const [previous, setPrevious] = useState(best);
  const [sound, setSound] = useState(true);
  const rules = useSpeedMathRules();
  const home = screen === 'home';
  const ctx = useSpeedMathAudio(sound, home);
  const boardTitle = '积分榜单';

  function choose(item: Stage) {
    setStage(item);
    closePanel();
  }
  function start() {
    show('play');
  }
  function finish(score: Score) {
    setPrevious(best);
    setResult(score);
    const next = updateRecord(record, score);
    const key = stage.id + ':' + player;
    setRecords(prev => ({ ...prev, [stage.id]: next }));
    try {
      if (next.score > best) localStorage.setItem(scorePrefix + key, String(next.score));
      if (next.bestStreak > record.bestStreak) localStorage.setItem(prefix + 'streak:' + key, String(next.bestStreak));
    } catch { /* 存储不可用时本次仍显示新纪录 */ }
    if (sound) [523, 659, 784, 1046].forEach((note, i) => tone(ctx.current, note, .25, i * .11));
    show('result');
  }
  const soundButton = <button aria-label={sound ? '关闭声音' : '开启声音'} title="背景音乐和提示音" onClick={() => {
    setSound(!sound);
  }}>{sound ? <Volume2 size={21}/> : <VolumeX size={21}/>}</button>;
  const actions = <div className="sm-actions">
    <button className="sm-start" onClick={start}>{home ? '开始闯关' : '再来一局'}{home && <Play size={25} fill="currentColor"/>}</button>
    <button className="sm-ranking" aria-haspopup="dialog" aria-expanded={panel === 'board'} onClick={event => {
      trigger.current = event.currentTarget;
      setBoardStage(stage);
      setPanel('board');
    }}>{home && <Trophy size={24} strokeWidth={2.5} color="#e68b00" fill="#ffd533"/>}{boardTitle}</button>
  </div>;

  return <section className="speed-math" data-screen={screen} role="dialog" aria-label="速算闯关">
    {screen === 'play' ? <TimedRound stage={stage} track={track} historyKey={historyKey} onFinish={finish} exit={() => show('home')}
      audio={sound ? ctx.current : null} soundButton={soundButton}/> : <>
      <div className="sm-lobby" data-cover={home} inert={panel !== null || rules.open}>
        {home && <MathPartyScene/>}
        <div className="sm-bar">
          <button aria-label={home ? '返回首页' : '返回速算闯关'} onClick={home ? onClose : () => show('home')}>
            <ChevronLeft strokeWidth={3.5}/>
          </button>
          {home && <b><Star size={21} fill="#ffcf28" color="#f19800"/> 个人最佳 <strong>{best}</strong> 分</b>}
          {home && <button className="sm-choose" aria-label={`切换学段，当前${stage.name}`} aria-haspopup="dialog" onClick={event => {
            trigger.current = event.currentTarget;
            setPanel('stage');
          }}>
            <GraduationCap size={23} strokeWidth={2.6}/><b>{stage.name}</b><ChevronDown size={21} strokeWidth={3}/>
          </button>}
          {home && rules.button}
          {soundButton}
        </div>
        {home ? <div className="sm-launch">
          <h1 aria-label="速算闯关"><SpeedMathTitle title="速算闯关"/></h1>
          {actions}
        </div> : <div className="sm-result" role="dialog" aria-labelledby="sm-result-title">
          <span className="sm-stage-badge">{stage.name}</span>
          <h2 id="sm-result-title"><Trophy size={30} color="#dc8700" fill="#ffd443"/>{result.score > previous ? '刷新个人纪录！' : '挑战完成'}</h2>
          <h1>{result.score} <small>分</small></h1>
          <p>{result.score > previous ? '比原纪录多 ' + (result.score - previous) + ' 分' : '历史最高 ' + best + ' 分'}</p>
          <div className="sm-summary">
            <div><b>{result.correct} / {result.total}</b>答对题数</div>
            <div><b>{result.total ? Math.round(result.correct * 100 / result.total) : 0}%</b>正确率</div>
            <div><b>{result.longest}</b>最高连击</div>
          </div>
          {actions}
        </div>}
      </div>
      <ChallengeLeaderboard player={player} open={panel === 'board'} close={closePanel}
        cache={cache} load={loadBoard} firstMetric="score" singleMetric pinMine title={boardTitle}
        titleArt={<SpeedMathTitle title={boardTitle}/>} scoreLabel={boardStage.name + '积分榜'} scoreUnit="分"
        scoreColumnLabel="单局最高分"
        badge={<div className="sm-board-stages" role="group" aria-label="榜单学段">
          {stages.map(item => <button key={item.id} aria-pressed={item.id === boardStage.id}
            onClick={() => setBoardStage(item)}>{item.name}</button>)}
        </div>}/>
      {rules.dialog}
      {panel === 'stage' && <SpeedMathPanel kind="stage" close={closePanel}>
        <div className="sm-bands">
          {stages.map(item => <button key={item.id} aria-pressed={stage.id === item.id} onClick={() => choose(item)}>
            <span>{item.name}</span>
            {item.id === recommendedStage.id && <small><Star aria-hidden="true" size={14} fill="currentColor"/>推荐</small>}
            {stage.id === item.id && <CheckCircle2 aria-hidden="true" size={24} color="#1276dc" fill="white"/>}
          </button>)}
        </div>
      </SpeedMathPanel>}
    </>}
  </section>;
}
