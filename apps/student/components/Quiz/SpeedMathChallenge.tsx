import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronDown, GraduationCap, Play, Star, X, CheckCircle2, Flame, Timer, Trophy, Volume2, VolumeX } from 'lucide-react';
import { defaultStage, trackFor, stages, type Stage, type Track, demoPlayers, createDeck, deadlineAfterAnswer, bonusSeconds, initialScore, milestones, phaseIndex, points,
  initialDifficulty, nextDifficulty, scoreAnswer, seconds, type Score } from '../../data/speedMath';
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

type RoundProps = {
  historyKey: string;
  stage: Stage; track: Track; onFinish: (score: Score) => void; exit: () => void;
  audio: AudioContext | null; soundButton: React.ReactNode;
};

function TimedRound({ stage, track, historyKey, onFinish, exit, audio, soundButton }: RoundProps) {
  const [{ deck, first }] = useState(() => startDeck(stage, track, historyKey));
  const deadline = useRef(Date.now() + (seconds + 3) * 1000);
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
    const timer = window.setInterval(() => {
      const remaining = Math.ceil((deadline.current - Date.now()) / 1000);
      if (remaining > 0) setLeft(remaining);
      else {
        window.clearInterval(timer);
        finish.current(latest.current);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, []);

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
    if (!feedback) return;
    const next = window.setTimeout(() => {
      if (Date.now() >= deadline.current) return;
      setQuestion(deck.draw(difficulty.current.level));
      setFeedback(null);
      locked.current = false;
    }, changeTime);
    return () => window.clearTimeout(next);
  }, [feedback, deck, changeTime]);

  useEffect(() => {
    if (!bonus) return;
    const timer = window.setTimeout(() => setBonus(''), 1100);
    return () => window.clearTimeout(timer);
  }, [bonus, score.total]);

  const streak = score.streak;
  return <div className="sm-round" data-phase={phase}>
    <div className="sm-bar">
      <button onClick={exit} aria-label="退出闯关"><ArrowLeft strokeWidth={2.8}/></button>
      <div className="sm-clock" role="timer"><Timer size={25}/>{left >= seconds ? '01:00' : '00:' + String(left).padStart(2, '0')}
        {bonus && <span key={score.total} className="sm-bonus" role="status">{bonus}</span>}
      </div>
      <b className="sm-score"><Trophy size={23} color="#eb9a19" fill="#ffcf46"/>{score.score} 分</b>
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
        toggle={() => setKeyboard(k => !k)} locked={!!feedback} submit={submit}
        onDemoCorrect={() => submit(question.answer)}/>
    </div>}
  </div>;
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
      {streak >= 5 && <em>×{points(streak) / 100}</em>}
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

function SpeedMathTitle() {
  return (
    <h1 className="sm-logo" aria-label="速算闯关">
      <svg viewBox="0 0 480 138" aria-hidden="true">
        <defs>
          <linearGradient id="sm-gold" x2="0" y2="1">
            <stop stopColor="#fffcc0"/><stop offset=".48" stopColor="#ffdf2c"/><stop offset="1" stopColor="#ff9400"/>
          </linearGradient>
          <linearGradient id="sm-ice" x2="0" y2="1">
            <stop stopColor="white"/><stop offset=".5" stopColor="white"/><stop offset="1" stopColor="#66eeff"/>
          </linearGradient>
        </defs>
        <g transform="translate(4 7) skewX(-4) rotate(-3 240 65)" strokeLinejoin="round" textAnchor="middle">
          <path fill="#fff688" d="M32 10L38 26L54 32L38 37L32 55L26 37L10 32L26 26Z"/>
          <text x="240" y="105" stroke="#412099" strokeWidth="25">速算闯关</text>
          <text x="240" y="99" stroke="#fff" strokeWidth="24">速算闯关</text>
          <text x="240" y="99" stroke="#5430bf" strokeWidth="16">速算闯关</text>
          <text x="240" y="96" strokeWidth="3">
            <tspan fill="url(#sm-ice)" stroke="#d7ffff">速算</tspan><tspan fill="url(#sm-gold)" stroke="#fff498">闯关</tspan>
          </text>
          <path fill="#fff9be" d="M445 -4L450 11L466 16L450 21L445 37L440 21L424 16L440 11Z"/>
        </g>
      </svg>
    </h1>
  );
}

type Props = { player: string; grade?: string; term?: string; junior?: boolean; onClose: () => void };

export function SpeedMathChallenge({ player, grade = '', term, junior = false, onClose }: Props) {
  const prefix = 'ai-companion:speed-math:v3:';
  const recommendedStage = defaultStage(grade, junior);
  const [stage, setStage] = useState(recommendedStage);
  const track = trackFor(stage, grade, term, junior);
  const historyKey = prefix + 'questions:' + stage.id + ':' + player;
  const [records, setRecords] = useState(() => Object.fromEntries(
    stages.map(item => [item.id, readBest(prefix + item.id + ':' + player)])));
  const best = records[stage.id];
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
  const music = useRef<HTMLAudioElement>(null);
  const musicEnabled = sound && screen !== 'result';
  const ctx = useRef<AudioContext | null>(null);
  const home = screen === 'home';
  const scores = [...demoPlayers, { name: player, score: best, me: true }].sort((a, b) => b.score - a.score);
  const stageBadge = <span className="sm-stage-badge">{stage.name}</span>;
  useEffect(() => () => { void ctx.current?.close(); }, []);

  useEffect(() => {
    const track = music.current;
    if (!track) return;
    const roundVolume = .27;
    if (screen !== 'play') {
      track.volume = .5;
      return;
    }
    const start = performance.now();
    const from = track.volume;
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start;
      if (elapsed >= 650) {
        track.volume = roundVolume;
        window.clearInterval(timer);
      } else {
        track.volume = roundVolume + (from - roundVolume) * Math.exp(-elapsed / 130);
      }
    }, 25);
    return () => window.clearInterval(timer);
  }, [screen]);

  // 封面与答题共用播放进度，浏览器拦截自动播放时随下一次操作恢复。
  useEffect(() => {
    const track = music.current;
    if (!track || !musicEnabled) return;
    const syncMusic = () => {
      if (document.hidden) track.pause();
      else if (track.paused) void track.play().catch(() => {});
    };
    syncMusic();
    document.addEventListener('visibilitychange', syncMusic);
    document.addEventListener('click', syncMusic);
    document.addEventListener('keydown', syncMusic);
    return () => {
      track.pause();
      document.removeEventListener('visibilitychange', syncMusic);
      document.removeEventListener('click', syncMusic);
      document.removeEventListener('keydown', syncMusic);
    };
  }, [musicEnabled]);

  function choose(item: Stage) {
    setStage(item);
    closePanel();
  }
  function enableAudio() {
    if (!window.AudioContext) return;
    ctx.current ??= new AudioContext();
    void ctx.current.resume();
  }
  function start() {
    if (sound) enableAudio();
    show('play');
  }
  function finish(score: Score) {
    setPrevious(best);
    setResult(score);
    if (score.score > best) {
      setRecords(prev => ({ ...prev, [stage.id]: score.score }));
      try { localStorage.setItem(prefix + stage.id + ':' + player, String(score.score)); } catch { /* 只保留当次成绩 */ }
    }
    if (sound) [523, 659, 784, 1046].forEach((note, i) => tone(ctx.current, note, .25, i * .11));
    show('result');
  }
  const soundButton = <button aria-label={sound ? '关闭声音' : '开启声音'} title="背景音乐和提示音" onClick={() => {
    if (!sound) enableAudio();
    setSound(!sound);
  }}>{sound ? <Volume2 size={21}/> : <VolumeX size={21}/>}</button>;
  const actions = <div className="sm-actions">
    <button className="sm-start" onClick={start}>{home ? '开始闯关' : '再来一局'}{home && <Play size={25} fill="currentColor"/>}</button>
    <button className="sm-ranking" aria-haspopup="dialog" onClick={event => {
      trigger.current = event.currentTarget;
      setPanel('board');
    }}>{home && <Trophy size={24} strokeWidth={2.5} color="#e68b00" fill="#ffd533"/>}闯关榜单</button>
  </div>;

  return <section className="speed-math" role="dialog" aria-label="速算闯关">
    <audio ref={music} src={musicUrl} loop preload="auto" />
    {screen === 'play' ? <TimedRound stage={stage} track={track} historyKey={historyKey} onFinish={finish} exit={() => show('home')}
      audio={sound ? ctx.current : null} soundButton={soundButton}/> : <>
      <div className="sm-lobby" data-cover={home} inert={panel !== null}>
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
          {soundButton}
        </div>
        {home ? <div className="sm-launch">
          <SpeedMathTitle/>
          {actions}
        </div> : <div className="sm-result" role="dialog" aria-labelledby="sm-result-title">
          {stageBadge}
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
      {panel && <div className="sm-shade" onClick={event => {
        if (event.target === event.currentTarget) closePanel();
      }} onKeyDown={event => {
        if (event.key === 'Escape') closePanel();
        if (event.key !== 'Tab') return;
        const buttons = event.currentTarget.querySelectorAll('button');
        const edge = event.shiftKey ? 0 : buttons.length - 1;
        if (document.activeElement === buttons[edge]) {
          event.preventDefault();
          buttons[buttons.length - 1 - edge].focus();
        }
      }}>
        <section role="dialog" aria-modal="true" aria-labelledby="sm-panel-title" className="sm-board" data-panel={panel}>
          <button autoFocus aria-label="关闭" onClick={closePanel}><X strokeWidth={3}/></button>
          {panel === 'board' && stageBadge}
          <h2 id="sm-panel-title">{panel === 'stage' ? '选择学段' : '闯关榜单'}</h2>
          {panel === 'stage' ? (
            <div className="sm-bands">
              {stages.map(item => <button key={item.id} aria-pressed={stage.id === item.id} onClick={() => choose(item)}>
                <span>{item.name}</span>
                {item.id === recommendedStage.id && <small><Star aria-hidden="true" size={14} fill="currentColor"/>推荐</small>}
                {stage.id === item.id && <CheckCircle2 aria-hidden="true" size={24} color="#1276dc" fill="white"/>}
              </button>)}
            </div>
          ) : (
            <ol>{scores.map(row => {
              const me = 'me' in row;
              const rank = scores.findIndex(item => item.score === row.score) + 1;
              return <li key={me ? 'me' : row.name} className={me ? 'sm-me' : ''}>
                <b data-rank={rank}>{rank}</b>{row.name}{me && '（我）'}<span>{row.score} 分</span>
              </li>;
            })}</ol>
          )}
        </section>
      </div>}
    </>}
  </section>;
}
