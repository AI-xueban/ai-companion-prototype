import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, MoveHorizontal, Map as MapIcon, ChevronRight, ChevronDown, CircleHelp, PenLine, ChevronLeft, Play, Star, X, Flame, Timer, Trophy, Volume2, VolumeX } from 'lucide-react';
import { levels, levelFor, createDeck, canAnswer, initialScore, milestones, phaseIndex,
  scoreAnswer, seconds, type Score } from '../../data/speedMath';
import { ChallengeLeaderboard } from './ChallengeLeaderboard';
import type { BoardCache } from '../../data/challengeLeaderboard';
import { getSpeedMathBoard, bestKey, mathPrefix, selectionKey, levelScope, updateRecord } from '../../data/speedMathLeaderboard';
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

function startDeck(key: string, level: number) {
  let previous: string[] = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) previous = saved.filter(item => typeof item === 'string');
  } catch { /* 无有效记录时从完整题库开始 */ }
  const deck = createDeck(level, previous);
  return { deck, first: deck.draw() };
}

type PanelProps = {
  kind: 'rules' | 'exit' | 'map';
  close: () => void;
  children: React.ReactNode;
};

function SpeedMathPanel({ kind, close, children }: PanelProps) {
  const title = { rules: '闯关规则', exit: '确定退出闯关吗？', map: '等阶地图' }[kind];
  return <div className="sm-shade" onClick={event => {
    if (event.target === event.currentTarget) close();
  }} onKeyDown={event => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
    if (event.key !== 'Tab') return;
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([inert] button)');
    const edge = event.shiftKey ? 0 : buttons.length - 1;
    if (document.activeElement === buttons[edge]) {
      event.preventDefault();
      buttons[buttons.length - 1 - edge].focus();
    }
  }}>
    <section role="dialog" aria-modal="true" aria-label={title} className="sm-board" data-panel={kind}>
      <button autoFocus aria-label="关闭" onClick={close}><X strokeWidth={3}/></button>
      <h2 aria-label={title}>{kind === 'exit' ? title : <SpeedMathTitle title={kind === 'map' ? '等阶地图' : '闯关规则'}/>}</h2>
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
      <div><Timer/><p><strong>限时 {seconds} 秒</strong>每答对一题记一题，答对不加时，答错不扣时。</p></div>
      <div><PenLine/><p><strong>手写或键盘答题</strong>手写停笔后自动识别，键盘输满位数自动提交。</p></div>
      <div><Trophy/><p><strong>按答对题数排名</strong>每阶只取你在 60 秒内答对最多的一局。</p></div>
    </div>
    <div className="sm-actions"><button className="sm-start" onClick={close}>{deadline ? '继续闯关' : '知道了'}</button></div>
  </SpeedMathPanel>;
  return { button, dialog, open };
}

type RoundProps = {
  historyKey: string; level: number;
  onFinish: (score: Score) => void; exit: () => void;
  audio: AudioContext | null; soundButton: React.ReactNode;
};

function TimedRound({ historyKey, level, onFinish, exit, audio, soundButton }: RoundProps) {
  const [{ deck, first }] = useState(() => startDeck(historyKey, level));
  const deadline = useRef(Date.now() + (seconds + 3) * 1000);
  const rules = useSpeedMathRules(deadline);
  const quit = useSpeedMathPanel(deadline);
  const paused = rules.open || quit.open;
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
    if (locked.current || paused || !canAnswer(deadline.current, Date.now())) return;
    locked.current = true;
    const right = value === question.answer;
    const next = scoreAnswer(latest.current, right);
    latest.current = next;
    setScore(next);
    setFeedback(right ? 'right' : 'wrong');
    playAnswer(right);
  }, [playAnswer, question, paused]);

  const changeTime = 280;
  useEffect(() => {
    if (!feedback || paused) return;
    const next = window.setTimeout(() => {
      if (Date.now() >= deadline.current) return;
      setQuestion(deck.draw());
      setFeedback(null);
      locked.current = false;
    }, changeTime);
    return () => window.clearTimeout(next);
  }, [feedback, deck, changeTime, paused]);

  const streak = score.streak;
  return <>
  <div className="sm-round" data-phase={phase} inert={paused}>
    <div className="sm-bar">
      <button {...quit.triggerProps} aria-label="退出闯关"><ArrowLeft strokeWidth={2.8}/></button>
      <div className="sm-clock" role="timer"><Timer size={25}/>{left >= seconds ? '01:00' : '00:' + String(left).padStart(2, '0')}
      </div>
      <b className="sm-score"><Trophy size={23} color="#eb9a19" fill="#ffcf46"/>答对 {score.correct} 题</b>
      {rules.button}
      {soundButton}
    </div>
    <div className="sm-track"><div style={{ width: Math.min(100, left / seconds * 100) + '%' }}/></div>
    {ready ? <div className="sm-ready"><b key={left}>{left - seconds}</b></div> :
    <div className="sm-arena" data-answer={feedback} style={{ '--change-time': changeTime + 'ms' } as React.CSSProperties}>
      <div className="sm-left">
        <h2 key={question.prompt} style={{ fontSize: Math.min(6.1, 72 / (question.prompt.length + question.blank.length + 3)) + 'cqw' }}>
          <Expression prompt={question.prompt}/> = <AnswerBlank blank={question.blank}/>
          {question.blank !== '?' && <small className="sm-blank-hint">只填问号处的数字</small>}
        </h2>
        <div className="sm-feedback" role="status">
          {score.total > 0 && <AnswerFeedback key={score.total} streak={streak}/>}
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
      <div>已答题数<b>{score.total} 题</b></div>
      <div>当前连对<b>{streak} 题</b></div>
      <div>累计答对<b>{score.correct} 题</b></div>
    </div>
    <p>{ready ? '退出后将返回速算首页，再次开始会重新倒数。' : '退出后保留所选等阶，本局成绩不计入榜单。'}</p>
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
    </span>}
    {['left', 'right'].map(side => <svg key={side} className="sm-burst" viewBox="0 0 40 100" fill="none" aria-hidden="true">
      <path d="M21 40l-12 -6 M23 59l-16 6" stroke="white" strokeWidth="5" strokeLinecap="round"/>
      {right && <path d="M34 1l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"
        fill="#ffdf35" stroke="white" strokeWidth="2" strokeLinejoin="round"/>}
    </svg>)}
  </div>;
}

function AnswerBlank({ blank }: { blank: string }) {
  if (blank.startsWith('?/')) {
    return <span className="sm-fraction"><span><i>?</i></span><span>{blank.slice(2)}</span></span>;
  }
  const [before, after] = blank.split('?');
  return <>{before}<i>?</i>{after}</>;
}

function Expression({ prompt }: { prompt: string }) {
  return <>{prompt.split(/(\d+\/\d+)/).map((part, index) => {
    if (part.includes('/')) {
      const [top, bottom] = part.split('/');
      return <span className="sm-fraction" key={index}><span>{top}</span><span>{bottom}</span></span>;
    }
    return part;
  })}</>;
}

function SpeedMathTitle({ title }: { title: '速算闯关' | '闯关规则' | '速算榜单' | '等阶地图' }) {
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

function stepName(number: number) {
  return '第 ' + String(number).padStart(2, '0') + ' 阶';
}

type MapProps = {
  current: number; forBoard: boolean; best: (number: number) => number;
  select: (number: number) => void; close: () => void;
};

const pageSize = 3;
const levelGroups = Array.from({ length: Math.ceil(levels.length / pageSize) }, (_, index) => {
  const first = index * pageSize + 1;
  return '第 ' + first + ' 至 ' + Math.min(first + pageSize - 1, levels.length) + ' 阶';
});

function LevelMap({ current, forBoard, best, select, close }: MapProps) {
  const initialPage = Math.floor((current - 1) / pageSize);
  const [page, setPage] = useState(initialPage);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; start: number; width: number; moving: boolean } | null>(null);

  React.useLayoutEffect(() => {
    const el = viewport.current!;
    el.scrollLeft = initialPage * el.clientWidth;
  }, [initialPage]);

  function goTo(index: number) {
    const el = viewport.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: index * el.clientWidth, behavior: reduced ? 'instant' : 'smooth' });
  }

  // 触屏和触控板由浏览器滚动吸附。鼠标拖动按平板缩放后的宽度换算。
  function moveMouse(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || event.pointerType !== 'mouse') return;
    const el = event.currentTarget;
    const dx = state.x - event.clientX;
    if (!state.moving) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - state.y)) return;
      state.moving = true;
      el.setPointerCapture(event.pointerId);
      el.dataset.dragging = 'true';
    }
    el.scrollLeft = (state.start + dx / state.width) * el.clientWidth;
  }

  function finishMouse(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    drag.current = null;
    if (!state?.moving) return;
    const el = event.currentTarget;
    const dx = (state.x - event.clientX) / state.width;
    const step = event.type === 'pointerup' && Math.abs(dx) >= .12 ? Math.sign(dx) : 0;
    delete el.dataset.dragging;
    goTo(Math.max(0, Math.min(levelGroups.length - 1, state.start + step)));
  }
  return <SpeedMathPanel kind="map" close={close}>
    <span className="sm-level-badge">{forBoard ? '查看榜单' : '共 ' + levels.length + ' 阶'}</span>
    <span className="sm-map-swipe"><MoveHorizontal/>左右滑动</span>
    <div className="sm-level-viewport" ref={viewport} role="group" aria-label="左右滑动查看等阶"
      onScroll={event => {
        const el = event.currentTarget;
        if (el.clientWidth) setPage(Math.round(el.scrollLeft / el.clientWidth));
      }}
      onPointerDown={event => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        drag.current = { x: event.clientX, y: event.clientY, start: page,
          width: event.currentTarget.getBoundingClientRect().width, moving: false };
      }}
      onPointerMove={moveMouse} onPointerUp={finishMouse} onPointerCancel={finishMouse}
      onPointerLeave={event => { if (!drag.current?.moving) drag.current = null; }}>
      {levelGroups.map((name, index) => {
        const start = index * pageSize;
        return <ol className="sm-level-list" key={name} inert={index !== page}
          start={start + 1} aria-label={name}>
          {levels.slice(start, start + pageSize).map(item => {
            const active = current === item.number;
            const high = best(item.number);
            const example = item.cardExample ?? item.example;
            const action = forBoard ? (active ? '当前榜单' : '查看榜单') : (active ? '已选择' : '选择此阶');
            return <li key={item.number} aria-current={active ? 'true' : undefined}>
              <div className="sm-level-name">
                <b>{String(item.number).padStart(2, '0')}</b>
                <div><h3>{item.name}</h3><small>{item.grade}</small></div>
              </div>
              <div className="sm-level-content">
                <p>{item.description}</p>
                <div className="sm-example" data-size={example.length > 9 ? 'small' : example.length > 6 ? 'medium' : undefined}>
                  <span>例题</span><Expression prompt={example}/> = ?
                </div>
              </div>
              <div className="sm-level-action">
                <button type="button" aria-label={stepName(item.number) + ' ' + item.name + '，' + action}
                  onClick={() => select(item.number)}>
                  {active && <Check strokeWidth={3}/>}{action}
                </button>
                {high > 0 && <small><Star fill="#ffcf28" color="#ed9200"/>最佳 {high} 题</small>}
              </div>
            </li>;
          })}
        </ol>;
      })}
    </div>
    <div className="sm-map-pages" role="group" aria-label="等阶分页">
      {levelGroups.map((name, index) => (
        <button key={name} type="button" aria-pressed={page === index}
          aria-label={name} onClick={() => goTo(index)}/>
      ))}
    </div>
  </SpeedMathPanel>;
}

type PickerProps = {
  number: number; forBoard?: boolean;
  change: (number: number) => void; open: () => void;
};

function LevelPicker({ number, forBoard, change, open }: PickerProps) {
  const count = levels.length;
  return <div className="sm-picker" role="group" aria-label={forBoard ? '切换等阶榜单' : '切换练习等阶'}>
    <button type="button" aria-label="上一阶" onClick={() => change(number === 1 ? count : number - 1)}><ChevronLeft/></button>
    <button type="button" aria-haspopup="dialog" onClick={open}>
      <b>{stepName(number)}</b><span>{levelFor(number).name}</span><ChevronDown/>
    </button>
    <button type="button" aria-label="下一阶" onClick={() => change(number === count ? 1 : number + 1)}><ChevronRight/></button>
  </div>;
}

type Props = { player: string; onClose: () => void };

export function SpeedMathChallenge({ player, onClose }: Props) {
  const key = selectionKey(player);
  const [level, setLevel] = useState(() => levelFor(readBest(key)).number);
  const [boardLevel, setBoardLevel] = useState(level);
  const [panel, setPanel] = useState<'board' | 'map' | 'board-map' | null>(null);
  const boardOpen = panel === 'board';
  const scope = levelScope(level, player);
  const historyKey = mathPrefix + 'questions:' + scope;
  const [records, setRecords] = useState(() => Object.fromEntries(levels.map(item => {
    const id = levelScope(item.number, player);
    return [id, readBest(bestKey(id))];
  })));
  const recordFor = (number: number): number => records[levelScope(number, player)];
  const best = recordFor(level);
  const boardCaches = useRef<Record<string, BoardCache>>({});
  const boardScope = levelScope(boardLevel, player);
  const cache = boardCaches.current[boardScope] ??= {};
  const boardRecord = recordFor(boardLevel);
  const loadBoard = useCallback(() =>
    getSpeedMathBoard(boardLevel, player, boardRecord), [boardLevel, player, boardRecord]);
  const [screen, show] = useState<'home' | 'play' | 'result'>('home');
  const trigger = useRef<HTMLButtonElement | null>(null);
  function selectLevel(number: number) {
    setLevel(number);
    try { localStorage.setItem(key, String(number)); } catch { /* 本次打开期间仍可选阶 */ }
  }
  function openMap() {
    if (document.activeElement instanceof HTMLButtonElement) trigger.current = document.activeElement;
    setPanel('map');
  }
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
  const boardTitle = '速算榜单';

  function start() {
    show('play');
  }
  function finish(score: Score) {
    delete boardCaches.current[scope];
    setPrevious(best);
    setResult(score);
    const next = updateRecord(best, score);
    setRecords(prev => ({ ...prev, [scope]: next }));
    try {
      if (next > best) localStorage.setItem(bestKey(scope), String(next));
    } catch { /* 存储不可用时本次仍显示新纪录 */ }
    if (sound) [523, 659, 784, 1046].forEach((note, i) => tone(ctx.current, note, .25, i * .11));
    show('result');
  }
  const soundButton = <button aria-label={sound ? '关闭声音' : '开启声音'} title="背景音乐和提示音" onClick={() => {
    setSound(!sound);
  }}>{sound ? <Volume2 size={21}/> : <VolumeX size={21}/>}</button>;
  const actions = <div className="sm-actions">
    <button className="sm-start" onClick={start}>{home ? '开始闯关' : '再来一局'}{home && <Play size={25} fill="currentColor"/>}</button>
    <button className="sm-ranking" aria-haspopup="dialog" aria-expanded={boardOpen} onClick={event => {
      trigger.current = event.currentTarget;
      setBoardLevel(level);
      setPanel('board');
    }}>{home && <Trophy size={24} strokeWidth={2.5} color="#e68b00" fill="#ffd533"/>}{boardTitle}</button>
  </div>;

  return <section className="speed-math" data-screen={screen} role="dialog" aria-label="速算闯关">
    {screen === 'play' ? <TimedRound key={scope} historyKey={historyKey} level={level} onFinish={finish} exit={() => show('home')}
      audio={sound ? ctx.current : null} soundButton={soundButton}/> : <>
      <div className="sm-lobby" data-cover={home} inert={panel !== null || rules.open}>
        {home && <MathPartyScene/>}
        <div className="sm-bar">
          <button aria-label={home ? '返回更多应用' : '返回速算闯关'} onClick={home ? onClose : () => show('home')}>
            <ChevronLeft strokeWidth={3.5}/>
          </button>
          {home && <button className="sm-map-link" aria-haspopup="dialog" onClick={openMap}><MapIcon/>等阶地图</button>}
          {home && <b><Star size={21} fill="#ffcf28" color="#f19800"/> 本阶最佳 <strong>{best}</strong> 题</b>}
          {home && rules.button}
          {soundButton}
        </div>
        {home ? <div className="sm-launch">
          <h1 aria-label="速算闯关"><SpeedMathTitle title="速算闯关"/></h1>
          <LevelPicker number={level} change={selectLevel} open={openMap}/>
          {actions}
        </div> : <div className="sm-result" role="dialog" aria-labelledby="sm-result-title">
          <span className="sm-level-badge">{stepName(level)}</span>
          <h2 id="sm-result-title"><Trophy size={30} color="#dc8700" fill="#ffd443"/>{result.correct > previous ? '本阶新纪录' : '挑战完成'}</h2>
          <h1><small>答对</small> {result.correct} <small>题</small></h1>
          <p>{result.correct > previous ? '比原纪录多 ' + (result.correct - previous) + ' 题' : '本阶最佳 ' + best + ' 题'}</p>
          <div className="sm-summary">
            <div><b>{result.total}</b>答题总数</div>
            <div><b>{result.total ? Math.round(result.correct * 100 / result.total) : 0}%</b>正确率</div>
            <div><b>{result.longest}</b>最高连击</div>
          </div>
          {actions}
        </div>}
      </div>
      <ChallengeLeaderboard player={player} open={boardOpen} close={closePanel}
        cache={cache} load={loadBoard} firstMetric="score" singleMetric pinMine title={boardTitle}
        titleArt={<SpeedMathTitle title={boardTitle}/>} scoreLabel={stepName(boardLevel) + '速算榜'} scoreUnit="题"
        scoreColumnLabel="60 秒最多答对"
        badge={<><span className="sm-platform">全平台</span>
          <LevelPicker forBoard number={boardLevel} change={setBoardLevel} open={() => setPanel('board-map')}/>
        </>}/>
      {(panel === 'map' || panel === 'board-map') && <LevelMap
        current={panel === 'map' ? level : boardLevel} forBoard={panel === 'board-map'}
        best={recordFor}
        close={panel === 'map' ? closePanel : () => setPanel('board')}
        select={n => {
          if (panel === 'map') { selectLevel(n); closePanel(); }
          else { setBoardLevel(n); setPanel('board'); }
        }}/>}
      {rules.dialog}
    </>}
  </section>;
}
