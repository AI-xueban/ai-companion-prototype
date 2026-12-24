import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Flame, Timer, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import { demoPlayers, drawCalculation, initialScore, milestones, phaseIndex, phases, points,
  scoreAnswer, seconds, type Score } from '../../data/speedMath';
import { SpeedMathPad } from './SpeedMathPad';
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

type RoundProps = {
  grade: string; onFinish: (score: Score) => void; exit: () => void;
  audio: AudioContext | null; soundButton: React.ReactNode;
};

function TimedRound({ grade, onFinish, exit, audio, soundButton }: RoundProps) {
  const [deadline] = useState(() => Date.now() + (seconds + 3) * 1000);
  const [left, setLeft] = useState(seconds + 3);
  const [question, setQuestion] = useState(() => drawCalculation(grade, 0));
  const [keyboard, setKeyboard] = useState(false);
  const [score, setScore] = useState(initialScore);
  const [feedback, setFeedback] = useState<'right' | 'wrong' | null>(null);
  const phase = phaseIndex(left);
  const ready = left > seconds;
  const finish = useRef(onFinish);
  const latest = useRef(initialScore);
  const locked = useRef(false);
  useEffect(() => { finish.current = onFinish; }, [onFinish]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const remaining = Math.ceil((deadline - Date.now()) / 1000);
      if (remaining > 0) setLeft(remaining);
      else {
        window.clearInterval(timer);
        finish.current(latest.current);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [deadline]);

  useEffect(() => {
    if (!audio) return;
    if (ready || left <= 3) tone(audio, ready ? 560 : 880, .17);
    if (left === seconds) tone(audio, 1120, .25);
  }, [left, ready, audio]);

  useEffect(() => {
    if (!audio || ready) return;
    let i = 0;
    const pattern = [196, 294, 392, 294, 220, 330, 440, 330];
    const beat = window.setInterval(() => {
      tone(audio, pattern[i++ % pattern.length], .16, 0, .025);
      tone(audio, 98, .09, 0, .033);
    }, [550, 470, 390, 300][phase]);
    return () => window.clearInterval(beat);
  }, [phase, ready, audio]);

  const submit = useCallback((value: string) => {
    if (locked.current || Date.now() >= deadline) return;
    locked.current = true;
    const right = value === question.answer;
    const next = scoreAnswer(latest.current, right);
    latest.current = next;
    setScore(next);
    setFeedback(right ? 'right' : 'wrong');
    if (right) {
      const pitch = 520 + Math.min(next.streak, 20) * 26;
      tone(audio, pitch);
      tone(audio, pitch * 1.5, .16, .075);
      if (milestones.has(next.streak)) tone(audio, pitch * 2, .22, .15);
    } else tone(audio, 145, .25);
  }, [audio, question, deadline]);

  useEffect(() => {
    if (!feedback) return;
    const next = window.setTimeout(() => {
      setQuestion(drawCalculation(grade, score.correct, question.prompt));
      setFeedback(null);
      locked.current = false;
    }, feedback === 'wrong' ? 850 : milestones.has(score.streak) ? 600 : 280);
    return () => window.clearTimeout(next);
  }, [feedback, grade, score, question]);

  const streak = score.streak;
  return <div className="sm-round" data-phase={phase}>
    <div className="sm-bar">
      <button onClick={exit}><ArrowLeft size={22}/> 退出</button>
      {soundButton}
      <div className="sm-clock" role="timer"><Timer size={25}/>{left >= 60 ? '01:00' : '00:' + String(left).padStart(2, '0')}</div>
      <b className="sm-score" key={score.score}><Trophy size={23} color="#eb9a19" fill="#ffcf46"/>{score.score} 分</b>
    </div>
    <div className="sm-track"><div style={{ width: Math.min(100, left / seconds * 100) + '%' }}/></div>
    {ready ? <div className="sm-ready"><span>准备好了吗？</span><b key={left}>{left - seconds}</b><span>写下完整答案，停笔自动判题</span></div> :
    <div className="sm-arena" data-state={feedback}>
      <div className="sm-left">
        <div className="sm-stage"><Zap size={17} fill="currentColor"/> {phases[phase]} · 第 {score.total + Number(!feedback)} 题</div>
        <div className="sm-combo" key={streak}>
          {streak ? <><Flame size={29} fill="#ffaf22" color="#fc6620"/> {streak} 连击
            {streak >= 5 && <em>×{points(streak) / 100}</em>}</> : '连续答对 5 题开启加成'}
        </div>
        <h2 key={question.prompt} className={question.prompt.length + question.answer.length > 8 ? 'sm-long' : undefined}>{question.prompt} = <i>{feedback ? question.answer : '?'}</i></h2>
        <div className="sm-feedback" aria-live="polite">
          {feedback === 'right' ? <><CheckCircle2 size={24}/>{milestones.get(streak) || '答对了'} +{points(streak)}</>
            : feedback === 'wrong' ? '正确答案是 ' + question.answer : null}
        </div>
        <div className="sm-stats">答对 <b>{score.correct}</b> 题 <span/> 最高连击 <b>{score.longest}</b></div>
      </div>
      <SpeedMathPad deadline={deadline} key={question.prompt} size={question.answer.length} keyboard={keyboard}
        toggle={() => setKeyboard(k => !k)} locked={!!feedback} submit={submit}/>
    </div>}
  </div>;
}

function Calculator() {
  return <svg className="sm-art" viewBox="0 0 360 320" aria-hidden="true">
    <defs>
      <linearGradient id="speed-body" x2=".65" y2="1">
        <stop stopColor="#55f5c2"/><stop offset="1" stopColor="#00a992"/>
      </linearGradient>
    </defs>
    <circle cx="178" cy="161" r="136" fill="#ffffff60"/>
    <ellipse cx="180" cy="168" rx="168" ry="72" stroke="white" strokeWidth="3" fill="none" transform="rotate(-22 180 168)"/>
    <g transform="rotate(-10 178 155)">
      <rect x="83" y="43" width="184" height="235" rx="32" fill="#007c79"/>
      <rect x="83" y="32" width="184" height="235" rx="32" fill="url(#speed-body)" stroke="#e2fff8" strokeWidth="4"/>
      <rect x="101" y="53" width="148" height="58" rx="14" fill="#eafff8" stroke="#0aa88c" strokeWidth="5"/>
      <text x="175" y="94" fontSize="34" fontWeight="900" textAnchor="middle" fill="#086360">6 × 8</text>
      {['+', '−', '×', '÷', '7', '8', '9', '0', '='].map((symbol, i) =>
        <g key={symbol} transform={'translate(' + (103 + i % 3 * 51) + ' ' + (128 + Math.floor(i / 3) * 41) + ')'}>
          <rect width="41" height="34" rx="10" fill="#017f75"/>
          <rect width="41" height="30" rx="9" fill="white"/>
          <text x="20" y="23" textAnchor="middle" fontSize="21" fill="#008678">{symbol}</text>
        </g>)}
    </g>
    <path d="M277 143l-69 81h42l-19 67 82-99h-45z" fill="#ffd446" stroke="#fff9cb" strokeWidth="6" strokeLinejoin="round"/>
    <path d="M53 56v34M36 73h34M303 89l16 16m0-16-16 16" stroke="#ffb32a" strokeWidth="10" strokeLinecap="round"/>
    <circle cx="52" cy="230" r="11" fill="#53c3fc"/>
  </svg>;
}

export function SpeedMathChallenge({ player, grade = '', onClose }: { player: string; grade?: string; onClose: () => void }) {
  const key = 'ai-companion:speed-math:v2:' + player;
  const [best, setBest] = useState(() => readBest(key));
  const [screen, show] = useState<'home' | 'board' | 'play' | 'result'>('home');
  const [result, setResult] = useState(initialScore);
  const [previous, setPrevious] = useState(best);
  const [sound, setSound] = useState(true);
  const ctx = useRef<AudioContext | null>(null);
  const home = screen === 'home';
  const scores = [...demoPlayers, { name: player, score: best, me: true }].sort((a, b) => b.score - a.score);
  const nextRank = scores.filter(row => row.score > best).pop();
  useEffect(() => () => { void ctx.current?.close(); }, []);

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
      setBest(score.score);
      try { localStorage.setItem(key, String(score.score)); } catch { /* 只保留当次成绩 */ }
    }
    if (sound) [523, 659, 784, 1046].forEach((note, i) => tone(ctx.current, note, .25, i * .11));
    show('result');
  }
  const soundButton = <button aria-label={sound ? '关闭音效' : '开启音效'} onClick={() => {
    if (!sound) enableAudio();
    setSound(!sound);
  }}>{sound ? <Volume2 size={21}/> : <VolumeX size={21}/>}</button>;
  const actions = <div className="sm-actions">
    <button className="sm-start" onClick={start}>{home ? '开始闯关' : '再来一局'} <ArrowRight size={21}/></button>
    <button onClick={() => show('board')}><Trophy size={21} color="#dc8700" fill="#ffd84f"/> 查看榜单</button>
  </div>;

  return <section className="speed-math" role="dialog" aria-label="速算闯关">
    {screen === 'play' ? <TimedRound grade={grade} onFinish={finish} exit={() => show('home')}
      audio={sound ? ctx.current : null} soundButton={soundButton}/> : <>
      <div className="sm-bar">
        <button aria-label={home ? '返回首页' : '返回速算闯关'} onClick={home ? onClose : () => show('home')}><ArrowLeft /></button>
        {home ? soundButton : <strong>{screen === 'board' ? '速算榜单' : '速算闯关'}</strong>}
        <b><Trophy size={18} fill="#ffcb43" color="#d98706"/> 个人最佳 {best} 分</b>
      </div>
      {home && <div className="sm-home">
        <Calculator />
        <div><h1>速算闯关</h1><p>60 秒限时挑战 · 连击最高双倍积分</p>{actions}</div>
      </div>}
      {screen === 'result' && <div className="sm-result">
        <h2><Trophy size={30} color="#dc8700" fill="#ffd443"/>{result.score > previous ? '刷新个人纪录！' : '挑战结束'}</h2>
        <h1>{result.score} <small>分</small></h1>
        <p>{result.score > previous ? '比原纪录多 ' + (result.score - previous) + ' 分' : '个人最佳 ' + best + ' 分'}</p>
        <div className="sm-summary">
          <div><b>{result.correct} / {result.total}</b>答对题数</div>
          <div><b>{result.total ? Math.round(result.correct * 100 / result.total) : 0}%</b>正确率</div>
          <div><b>{result.longest}</b>最高连击</div>
        </div>
        <p>{nextRank ? '距榜单第 ' + (scores.findIndex(r => r.score === nextRank.score) + 1) + ' 名还差 ' + (nextRank.score - best) + ' 分' : '你已登上榜首！'}</p>
        {actions}
      </div>}
      {screen === 'board' && <div className="sm-board">
        <p>按单局最高积分排名，同分并列</p>
        <ol>{scores.map(row => {
          const me = 'me' in row;
          const rank = scores.findIndex(item => item.score === row.score) + 1;
          return <li key={me ? 'me' : row.name} className={me ? 'sm-me' : ''}>
            <b data-rank={rank}>{rank}</b>{row.name}{me && '（我）'}<span>{row.score} 分</span>
          </li>;
        })}</ol>
        <small>每题 100 分，连对 5 / 10 / 20 题起享 1.2 / 1.5 / 2 倍积分</small>
        <small>其他玩家为演示数据</small>
      </div>}
    </>}
  </section>;
}
