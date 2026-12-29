import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Atom, BookOpen, ChevronLeft, Earth, Flag, Flame, Music, Orbit, Star, Telescope } from 'lucide-react';
import { MedalArt } from './EncyclopediaMedals';
import { newMedals, streakMedals, type EncyclopediaMedal, prepareQuestion, routeDistance, streakStep, type BoardCache } from '../../data/encyclopedia';
import { applyAnswer, clearDemoMedals, emptyRound, finishRound, markKnowledgeRead, readProgress, recordRoundAnswer, saveProgress } from '../../services/encyclopediaProgress';
import { SelectionCard } from './components/SelectionCard';
import { KnowledgeBook } from './EncyclopediaBook';
import { EncyclopediaTakeoff, takeoffMs } from './EncyclopediaTakeoff';
import { EncyclopediaSummary } from './EncyclopediaSummary';
import { EncyclopediaExplore } from './EncyclopediaExplore';
import { useEncyclopediaMusic } from './useEncyclopediaMusic';
import './encyclopediaChallenge.css';

const awardHoldMs = 2000;
const awardCollectMs = 420;

function AwardCelebration({ awards, paused }: { awards: EncyclopediaMedal[]; paused: boolean }) {
  return <div className="enc-award-layer" role="status" aria-atomic="true" aria-hidden={paused} style={{
    '--hold': awardHoldMs + 'ms', '--collect': awardCollectMs + 'ms',
  } as React.CSSProperties}>
    <div className="enc-win-medals">
      {awards.map(medal => {
        const isStreak = streakMedals.some(m => m === medal);
        return <div key={medal.name} className="enc-win-medal">
          <div className="enc-award-art" aria-hidden="true">
            <MedalArt medal={medal}/>
            <i className="enc-award-glint"/><i className="enc-award-glint"/>
          </div>
          <strong>{medal.name}</strong>
          <small>{isStreak ? '连续答对' : '累计答对'} {medal.target} 题</small>
        </div>;
      })}
    </div>
  </div>;
}

function StreakCelebration({ streak }: { streak: number }) {
  return <div className="enc-celebration" role="status">
    <strong>
      <Flame aria-hidden="true" fill="#ff8026"/>{streak} 连对！
    </strong>
    {['left', 'right'].map(side => <div key={side} className={'enc-sparks enc-sparks-' + side} aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => <i key={i} style={{
        '--spread': (i * 7 % 9) + 'cqw', '--rise': -(16 + i * 13 % 43) + 'cqh',
        animationDelay: (i % 6) * 48 + 'ms',
      } as React.CSSProperties}/>)}
    </div>)}
  </div>;
}

// 按实际题卡和得分星的位置计算飞行路线，兼容舞台整体缩放。
function StarFlight({ destination }: { destination: React.RefObject<SVGSVGElement | null> }) {
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = layer.current;
    const option = el?.parentElement?.querySelector('.enc-correct')?.getBoundingClientRect();
    const star = destination.current?.getBoundingClientRect();
    if (!el || !option || !star || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frame = el.getBoundingClientRect();
    const x = option.left + option.width * .89;
    const y = option.top + option.height / 2;
    el.style.setProperty('--start-x', (x - frame.left) / frame.width * 100 + '%');
    el.style.setProperty('--start-y', (y - frame.top) / frame.height * 100 + '%');
    el.style.setProperty('--flight-x', (star.left + star.width / 2 - x) / frame.width * 100 + 'cqw');
    el.style.setProperty('--flight-y', (star.top + star.height / 2 - y) / frame.height * 100 + 'cqh');
  }, [destination]);

  return <div className="enc-flight" ref={layer} aria-hidden="true">
    <div className="enc-launch-point">
      {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ rotate: i * 30 + 'deg' }}/>)}
      {[4, 3, 2, 1, 0].map(n => <div className="enc-comet" key={n}
        style={{ '--lag': n * 22 + 'ms', '--size': 1 - n * .18 } as React.CSSProperties}>
        <div>{n === 0 ? <Star fill="#ffdb26" stroke="#fff" strokeWidth={1.8}/> : <i/>}</div>
      </div>)}
    </div>
  </div>;
}

export function EncyclopediaChallenge({ player, onClose }: { player: string; onClose: () => void }) {
  const [progress, setProgress] = useState(() => readProgress(player));
  const { total, streak, bestStreak } = progress;
  const [page, setPage] = useState<'cover' | 'playing' | 'summary' | 'book'>('cover');
  const playing = page === 'playing';
  const [launching, setLaunching] = useState<'cover' | 'reveal' | false>(false);
  useEffect(() => {
    if (!launching) return;
    const timer = window.setTimeout(() => setLaunching(launching === 'cover' ? 'reveal' : false), takeoffMs / 2);
    return () => window.clearTimeout(timer);
  }, [launching]);
  const [round, setRound] = useState(emptyRound);
  const saved = useRef(progress);
  useLayoutEffect(() => {
    if (saved.current === progress) return;
    saveProgress(player, progress);
    saved.current = progress;
  }, [player, progress]);
  const onRead = useCallback((ids: string[]) => {
    setProgress(current => markKnowledgeRead(current, ids));
  }, []);
  const music = useEncyclopediaMusic(playing, player);
  const musicLabel = music.enabled ? '关闭音乐和音效' : '开启音乐和音效';
  const musicButton = <button className="enc-music" aria-label={musicLabel} title={musicLabel}
    aria-pressed={music.enabled} onClick={music.toggle}>
    <Music aria-hidden="true" strokeWidth={2.6}/>
  </button>;
  const [question, setQuestion] = useState<ReturnType<typeof prepareQuestion> | null>(null);
  const [result, setResult] = useState<{ choice: string; extended: boolean; awards: EncyclopediaMedal[] } | null>(null);
  const choice = result?.choice ?? null;
  const [celebratingStreak, setCelebratingStreak] = useState(0);
  const scoreStar = useRef<SVGSVGElement>(null);
  const answered = choice !== null;
  const isCorrect = answered && choice === question?.answer;
  const earned = !!result?.awards.length;
  const milestone = result?.extended && streak % streakStep === 0;
  const distance = routeDistance(streak);
  const boardCache = useRef<BoardCache>({});
  const [disconnected, setDisconnected] = useState(false);
  const [confirmingExit, setConfirmingExit] = useState(false);
  const backButton = useRef<HTMLButtonElement>(null);
  const paused = disconnected || confirmingExit || !!launching;
  const remainingMs = useRef(0);

  useEffect(() => {
    const pause = () => {
      if (!playing) return;
      setLaunching(false);
      setDisconnected(true);
    };
    window.addEventListener('offline', pause);
    if (!navigator.onLine) pause();
    return () => window.removeEventListener('offline', pause);
  }, [playing]);

  function online() {
    if (navigator.onLine) return true;
    setDisconnected(true);
    return false;
  }

  function resume() {
    setConfirmingExit(false);
    if (!disconnected) requestAnimationFrame(() => backButton.current?.focus());
  }

  function finish() {
    setConfirmingExit(false);
    setDisconnected(false);
    setProgress(finishRound(progress, answered));
    setPage('summary');
    setCelebratingStreak(0);
    setResult(null);
  }

  const advance = useCallback(() => {
    setQuestion(prepareQuestion(progress.pending[0]));
    setResult(null);
  }, [progress.pending]);

  useEffect(() => {
    if (!playing || !isCorrect || paused) return;
    // 断网或确认退出时，切题倒计时与颁奖动画一起暂停。
    const started = performance.now();
    const timer = window.setTimeout(advance, remainingMs.current);
    return () => {
      window.clearTimeout(timer);
      remainingMs.current = Math.max(0, remainingMs.current - (performance.now() - started));
    };
  }, [playing, isCorrect, advance, paused]);

  useEffect(() => {
    if (!celebratingStreak || paused) return;
    const timer = window.setTimeout(() => setCelebratingStreak(0), 1200);
    return () => window.clearTimeout(timer);
  }, [celebratingStreak, paused]);

  function clearMedals() {
    const next = clearDemoMedals(progress);
    boardCache.current = {};
    setProgress(next);
  }

  function start() {
    if (launching || !online()) return;
    setLaunching(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : 'cover');
    music.syncPlayback();
    setRound(emptyRound);
    advance();
    setPage('playing');
  }

  function answer(option: string) {
    if (answered || !question || paused || !online()) return;
    const correct = option === question.answer;
    const next = applyAnswer(progress, correct);
    const extended = next.streak > streak;
    const awards = newMedals(progress, next);
    remainingMs.current = awards.length ? awardHoldMs + awardCollectMs : 650;
    // 一次作答只播一个提示，同题解锁多枚奖牌也只庆祝一次。
    music.playEffect(awards.length ? 'medal' : correct ? 'correct' : 'wrong');
    setResult({ choice: option, extended, awards });
    setRound(recordRoundAnswer(round, correct, next.streak, next.answered.length > progress.answered.length));
    setProgress(next);
    const milestoneStreak = extended && next.streak % streakStep === 0 ? next.streak : 0;
    setCelebratingStreak(awards.length ? 0 : milestoneStreak);
  }

  return <section className="enc-game" role="dialog" aria-label="百问百科">
    {launching && !disconnected && <EncyclopediaTakeoff/>}
    {earned && <AwardCelebration awards={result.awards} paused={paused}/>}
    <div inert={paused || earned} className="enc-stage">
    {page === 'book' ? <KnowledgeBook answered={progress.answered} unread={progress.unread} onRead={onRead}
      close={() => setPage('summary')} returnLabel="返回闯关成绩" musicButton={musicButton}/> :
      page === 'summary' ? <EncyclopediaSummary round={round} total={total} bestStreak={bestStreak}
        back={() => setPage('cover')} openBook={() => setPage('book')} musicButton={musicButton}/> :
      !playing || !question || launching === 'cover' ? <EncyclopediaExplore boardCache={boardCache} intro={!question} total={total} bestStreak={bestStreak}
      unread={progress.unread} onRead={onRead}
      answered={progress.answered} clearMedals={clearMedals} musicButton={musicButton} close={onClose} start={start} player={player} /> : <>
      <div className="enc-sky" aria-hidden="true">
        <Orbit/><Atom/><BookOpen/><Telescope/>
      </div>
      <header className="enc-header" data-boost={isCorrect} data-extended={result?.extended}>
        <button ref={backButton} aria-label="结束闯关" onClick={() => setConfirmingExit(true)}><ChevronLeft strokeWidth={3.5}/></button>
        <span><Flame fill="#ff9b31" color="#f67817" aria-hidden="true"/>当前连对 <b>{streak}</b> 题</span>
        <div className="enc-route" role="progressbar" aria-label="连对庆祝进度"
          aria-valuenow={distance} aria-valuemax={streakStep}>
          <i key={Math.floor((streak - distance) / streakStep)} style={{ left: distance * 100 / streakStep + '%' }} />
          <Flag fill="#ff5043" strokeWidth={2.5} aria-hidden="true"/>
        </div>
        <span className="enc-score">
          <Star ref={scoreStar} fill="#ffce28" color="#efa51e"/> 本次答对 <b key={round.correct}>{round.correct}</b> 题
          {isCorrect && <i aria-hidden="true">+1</i>}
        </span>
        {musicButton}
      </header>
      <button type="button" className="enc-demo enc-demo-correct" disabled={answered || paused}
        onClick={() => answer(question.answer)}>直接答对（演示用）</button>
      {isCorrect && <StarFlight destination={scoreStar}/>}
      {!!celebratingStreak && <StreakCelebration streak={celebratingStreak}/>}
      <div className="enc-quiz" data-success={isCorrect && !earned}>
        <div className="enc-topic"><Earth aria-hidden="true"/>{question.topic}</div>
        <h2 aria-live="polite" data-long={question.prompt.length > 40}><span key={question.id}>{question.prompt}</span></h2>
        <div key={question.id} className="enc-options" inert={answered}>
          {question.options.map((option, i) => {
            const state = !answered ? 'default' : option === question.answer ? 'correct' : choice === option ? 'wrong' : 'default';
            return <SelectionCard key={option} id={String(i)} label={'ABCD'[i]} content={option}
              isSelected={choice === option} disabled={answered} onSelect={() => answer(option)}
              state={state} className={'enc-' + state}
              contentClassName={option.length > 10 ? "enc-option-text enc-long-option" : "enc-option-text"} labelClassName="enc-letter" />;
          })}
        </div>
        {isCorrect && !earned && !milestone && <div role="status" className="sr-only">答对了！</div>}
        {result?.extended && !earned && !milestone && streak > 1 && <div className="enc-streak" aria-hidden="true">
          <strong>{streak}</strong> 连对！
        </div>}
        {answered && !isCorrect && <footer>
          <div role="status">
            <b>正确答案是「{question.answer}」</b>
            <p>{question.fact}</p>
          </div>
          <button className="enc-primary" onClick={advance}>
            下一题 <ArrowRight size={19}/>
          </button>
        </footer>}
      </div>
    </>}
    </div>
    {confirmingExit ? <div className="enc-shade enc-exit-layer" onClick={e => {
      if (e.target === e.currentTarget) resume();
    }} onKeyDown={e => {
      if (e.key === 'Escape') { e.stopPropagation(); resume(); }
    }}>
      <section className="enc-pop enc-exit" role="dialog" aria-modal="true"
        aria-labelledby="enc-exit-title" aria-describedby="enc-exit-description">
        <h2 id="enc-exit-title">是否确认结束闯关？</h2>
        <p id="enc-exit-description">{streak > 0
          ? <>当前已连对 <b>{streak}</b> 题，结束后连对将中断。</>
          : '结束后可查看本次成绩。'}</p>
        <div>
          <button onClick={finish}>确认结束</button>
          <button className="enc-primary" autoFocus onClick={resume}>继续闯关</button>
        </div>
      </section>
    </div> : disconnected && <div className="enc-shade">
      <section className="enc-pop enc-offline" role="alertdialog" aria-label="网络已断开">
        <h2>网络已断开，请联网后重试</h2>
        <div>
          <button onClick={() => playing ? setConfirmingExit(true) : setDisconnected(false)}>返回</button>
          <button className="enc-primary" autoFocus onClick={() => {
            if (!online()) return;
            setDisconnected(false);
            if (!playing) start();
          }}>重试</button>
        </div>
      </section>
    </div>}
  </section>;
}
