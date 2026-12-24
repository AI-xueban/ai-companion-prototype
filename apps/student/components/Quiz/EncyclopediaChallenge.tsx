import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Atom, BookOpen, ChevronLeft, Earth, Flag, Flame, Music, Orbit, Star, Telescope } from 'lucide-react';
import { medals, prepareQuestion, streakStep } from '../../data/encyclopedia';
import { applyAnswer, readProgress, saveProgress } from '../../services/encyclopediaProgress';
import { SelectionCard } from './components/SelectionCard';
import { EncyclopediaExplore } from './EncyclopediaExplore';
import { useEncyclopediaMusic } from './useEncyclopediaMusic';
import './encyclopediaChallenge.css';

function StreakCelebration({ streak, medal }: { streak: number; medal?: string }) {
  return <div className="enc-celebration" role="status">
    <strong><Flame aria-hidden="true" fill="#ff8026"/>{streak} 连对！{medal && ' · 获得「' + medal + '」奖牌'}</strong>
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
  const [playing, setPlaying] = useState(false);
  const music = useEncyclopediaMusic(playing, player);
  const musicLabel = music.enabled ? '关闭背景音乐' : '开启背景音乐';
  const musicButton = <button className="enc-music" aria-label={musicLabel} title={musicLabel}
    aria-pressed={music.enabled} onClick={music.toggle}>
    <Music aria-hidden="true" strokeWidth={2.6}/>
  </button>;
  const [question, setQuestion] = useState<ReturnType<typeof prepareQuestion> | null>(null);
  const [result, setResult] = useState<{ choice: string; scored: boolean; extended: boolean } | null>(null);
  const choice = result?.choice ?? null;
  const [celebration, setCelebration] = useState(0);
  const scoreStar = useRef<SVGSVGElement>(null);
  const answered = choice !== null;
  const isCorrect = answered && choice === question?.answer;
  const earned = result?.scored ? medals.find(medal => medal.target === total) : undefined;
  const milestone = result?.extended && streak % streakStep === 0;
  const distance = milestone ? streakStep : streak % streakStep;

  const advance = useCallback(() => {
    setQuestion(prepareQuestion(progress.pending[0]));
    setResult(null);
  }, [progress.pending]);

  useEffect(() => {
    if (!playing || !isCorrect) return;
    const timer = window.setTimeout(advance, 650);
    return () => window.clearTimeout(timer);
  }, [playing, isCorrect, advance]);

  // 庆祝独立于自动切题，下一题出现时仍可操作。
  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setCelebration(0), 1200);
    return () => window.clearTimeout(timer);
  }, [celebration]);

  function start() {
    music.syncPlayback();
    saveProgress(player, progress);
    advance();
    setPlaying(true);
  }

  function answer(option: string) {
    if (answered || !question) return;
    const next = applyAnswer(progress, option === question.answer);
    const extended = next.streak > streak;
    setResult({ choice: option, scored: next.total > total, extended });
    setProgress(next);
    saveProgress(player, next);
    setCelebration(extended && next.streak % streakStep === 0 ? next.streak : 0);
  }

  return <section className="enc-game" role="dialog" aria-label="百问百科">
    {!playing || !question ? <EncyclopediaExplore intro={!question} total={total} bestStreak={bestStreak}
      musicButton={musicButton} close={onClose} start={start} player={player} /> : <>
      <div className="enc-sky" aria-hidden="true">
        <Orbit/><Atom/><BookOpen/><Telescope/>
      </div>
      <header className="enc-header" data-boost={result?.scored} data-extended={result?.extended}>
        <button aria-label="返回百问百科" onClick={() => { setPlaying(false); setCelebration(0); }}><ChevronLeft strokeWidth={3.5}/></button>
        <span><Flame fill="#ff9b31" color="#f67817" aria-hidden="true"/>当前连对 <b>{streak}</b> 题</span>
        <div className="enc-route" role="progressbar" aria-label="连对庆祝进度"
          aria-valuenow={distance} aria-valuemax={streakStep}>
          <i key={Math.floor((streak - distance) / streakStep)} style={{ left: distance * 100 / streakStep + '%' }} />
          <Flag fill="#ff5043" strokeWidth={2.5} aria-hidden="true"/>
        </div>
        <span className="enc-score">
          <Star ref={scoreStar} fill="#ffce28" color="#efa51e"/> 累计答对 <b key={total}>{total}</b> 题
          {result?.scored && <i aria-hidden="true">+1</i>}
        </span>
        {musicButton}
      </header>
      {result?.scored && <StarFlight destination={scoreStar}/>}
      {celebration > 0 && <StreakCelebration streak={celebration} medal={medals.find(m => m.target === total)?.name}/>}
      <div className="enc-quiz" data-success={isCorrect}>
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
        {isCorrect && !milestone && <div role="status" className={earned ? 'enc-earned' : 'sr-only'}>
          {earned && <i className="enc-medal" style={{ backgroundPosition: earned.position }} aria-hidden="true"/>}
          {earned ? '获得「' + earned.name + '」奖牌' : '答对了！'}
        </div>}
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
  </section>;
}
