import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Anchor, CheckCircle2, ChevronRight, Crown, Feather, Flame, Gem, LockKeyhole,
  Mountain, Orbit, Rocket, ShieldCheck, Sparkles, Star, Swords, Target, Telescope, Trophy, Zap,
} from 'lucide-react';
import { medals, streakMedals, nextTotalMedal, type EncyclopediaMedal } from '../../data/encyclopedia';

const emblems = {
  anchor: [Anchor, '#098fad'], scope: [Telescope, '#475dca'], rocket: [Rocket, '#337ae4'],
  orbit: [Orbit, '#8445d9'], gem: [Gem, '#af388a'], cup: [Trophy, '#ed700d'],
  spark: [Sparkles, '#029885'], bolt: [Zap, '#139de0'],
  swords: [Swords, '#1962bd'], wing: [Feather, '#505adf'], target: [Target, '#b24996'],
  shield: [ShieldCheck, '#b22b4d'], peak: [Mountain, '#6427b4'], crown: [Crown, '#ea520b'],
} as const;

export function MedalArt({ medal }: { medal: EncyclopediaMedal }) {
  if ('badge' in medal) {
    return <i aria-hidden="true" className="enc-medal" data-badge={medal.badge}/>;
  }
  if ('position' in medal) {
    return <i aria-hidden="true" className="enc-medal" style={{ backgroundPosition: medal.position }}/>;
  }
  const [Icon, color] = emblems[medal.icon];
  const shield = streakMedals.some(item => item === medal);
  return <i className="enc-medal enc-forged" data-shield={shield} style={{ '--enamel': color } as React.CSSProperties} aria-hidden="true">
    <i><i><Icon strokeWidth={2.5}/></i></i>
  </i>;
}

type WallProps = { total: number; bestStreak: number; start: () => void; onClear: () => void };

export function MedalWall({ total, bestStreak, start, onClear }: WallProps) {
  const [streak, setStreak] = useState(false);
  const grid = useRef<HTMLUListElement>(null);
  const series = streak ? streakMedals : medals;
  const value = streak ? bestStreak : total;
  const next = streak ? streakMedals.find(m => m.target > value) : nextTotalMedal(total);
  const complete = !nextTotalMedal(total) && streakMedals.every(m => bestStreak >= m.target);

  useLayoutEffect(() => {
    const list = grid.current;
    if (!list) return;
    const target = list.querySelector<HTMLElement>('[aria-current="step"]');
    list.scrollTop = target ? Math.max(0, target.offsetTop + target.offsetHeight - list.clientHeight + 2) : 0;
  }, [streak, next]);

  return <div className="enc-medals">
    <h2>成就奖牌</h2>
    <div role="group" aria-label="奖牌类型" className="enc-medal-switch">
      <button aria-pressed={!streak} onClick={() => setStreak(false)}>
        <Star fill="currentColor"/>累计答对 <b>{total.toLocaleString('zh-CN')} 题</b>
      </button>
      <button aria-pressed={streak} onClick={() => setStreak(true)}>
        <Flame fill="currentColor"/>最高连对 <b>{bestStreak.toLocaleString('zh-CN')} 题</b>
      </button>
    </div>
    <ul ref={grid} tabIndex={0} aria-label={streak ? '连对奖牌' : '累计答对奖牌'}>
      {series.map(medal => {
        const earned = value >= medal.target;
        const showProgress = !streak && medal === next;
        return <li key={medal.name} data-earned={earned} aria-current={medal === next ? 'step' : undefined}>
          <MedalArt medal={medal}/>
          <strong>{medal.name}</strong>
          <span>
            {earned ? <CheckCircle2 aria-hidden="true"/> : <LockKeyhole aria-hidden="true"/>}
            <span className="sr-only">{earned ? '已获得' : '未获得'}</span>
            {streak ? '连对' : '答对'} {medal.target.toLocaleString('zh-CN')} 题
          </span>
          {showProgress && <div className="enc-medal-progress">
            <progress aria-label={medal.name + '解锁进度'} value={total} max={medal.target}
              aria-valuetext={`已答对 ${total} 题，目标 ${medal.target} 题`}/>
            <span aria-hidden="true">（{total}/{medal.target}）</span>
          </div>}
        </li>;
      })}
    </ul>
    {!next && <p className="enc-series-done">{complete ? '全部奖牌已集齐！' : (streak ? '连对' : '累计答对') + '奖牌已集齐！'}</p>}
    <div className="enc-medal-actions">
      <button type="button" className="enc-demo enc-demo-clear" disabled={!total && !bestStreak}
        onClick={onClear}>清空成就（演示用）</button>
      <button className="enc-primary" onClick={start}>去答题 <ChevronRight size={18}/></button>
    </div>
  </div>;
}
