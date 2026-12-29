import React, { useEffect, useState } from 'react';
import {
  ChevronLeft, ChevronRight, Flame, Star, Play, X,
} from 'lucide-react';
import { getLeaderboard, discoveries, type BoardMetric, type BoardCache } from '../../data/encyclopedia';

import { ChallengeLeaderboard } from './ChallengeLeaderboard';
import { MedalWall } from './EncyclopediaMedals';
import { EncyclopediaScene } from './EncyclopediaScene';

type ExploreProps = {
  boardCache: React.RefObject<BoardCache>;
  intro: boolean;
  canResume: boolean;
  bestStreak: number;
  musicButton: React.ReactNode;
  clearMedals: () => void;
  start: () => void;
  player: string;
  close: () => void;
  total: number;
};

export function EncyclopediaExplore({ boardCache, intro, canResume, bestStreak, start, player, close, total, musicButton, clearMedals }: ExploreProps) {
  const loadBoard = React.useCallback((metric: BoardMetric) =>
    getLeaderboard(player, total, bestStreak, metric), [player, total, bestStreak]);
  const medalsButton = React.useRef<HTMLButtonElement>(null);
  const boardButton = React.useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<string | null>(null);
  const discovery = discoveries.find(item => item.id === panel);
  useEffect(() => {
    if (panel === 'medals') return () => medalsButton.current?.focus({ preventScroll: true });
    if (panel === 'board') {
      return () => boardButton.current?.focus({ preventScroll: true });
    }
  }, [panel]);

  function back() {
    setPanel(null);
  }

  useEffect(() => {
    if (panel === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') back();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel]);

  const boardTitle = '答题榜单';
  const board = <button ref={boardButton} aria-haspopup="dialog"
    aria-expanded={panel === 'board'} onClick={() => setPanel('board')}>
    <i className="enc-cup" aria-hidden="true"/>{boardTitle}
  </button>;
  const medalWall = <button ref={medalsButton} aria-haspopup="dialog"
    aria-expanded={panel === 'medals'} onClick={() => setPanel('medals')}>
    <i className="enc-medal" aria-hidden="true"/>成就奖牌
  </button>;

  return <>
    <div inert={panel !== null}>
      <header className="enc-header">
        <button onClick={close} aria-label="返回更多应用">
          <ChevronLeft strokeWidth={3.5}/>
        </button>
        <span className="enc-best"><Flame fill="#ff9b31" color="#f67817" aria-hidden="true"/>最高连对 <b>{bestStreak}</b> 题</span>
        <span><Star fill="#ffce28" color="#efa51e" aria-hidden="true"/>累计答对 <b>{total}</b> 题</span>
        {musicButton}
      </header>
      <div className={intro ? 'enc-world enc-intro' : 'enc-world'}>
        <EncyclopediaScene intro={intro} paused={panel !== null}/>
        <h1 className="sr-only">百问百科</h1>
        {discoveries.map(item => <button key={item.id} className={'enc-spot enc-' + item.id}
          aria-label={item.id === 'guide' ? item.title : item.name + '彩蛋'} onClick={() => setPanel(item.id)}/>)}
        <div className="enc-launch">
          <button className="enc-start" onClick={start}>
            {canResume ? '继续答题' : '开始答题'} <Play fill="currentColor" aria-hidden="true"/>
          </button>
          <div className="enc-links">{board}{medalWall}</div>
        </div>
      </div>
    </div>
    <ChallengeLeaderboard player={player} open={panel === 'board'} close={back}
      cache={boardCache.current} load={loadBoard} firstMetric="score" title={boardTitle}
      icon={<i className="enc-art enc-cup" aria-hidden="true"/>} scoreLabel="累计答对榜" scoreUnit="题"/>
    {(panel === 'medals' || discovery) && <div className="enc-shade" onClick={event => { if (event.target === event.currentTarget) back(); }}>
      <section className="enc-pop" role="dialog" aria-modal="true" aria-label={panel === 'medals' ? '成就奖牌' : discovery?.name}>
        <button className="enc-dismiss" aria-label="关闭" autoFocus onClick={back}><X/></button>
        {panel === 'medals' ? <MedalWall total={total} bestStreak={bestStreak} start={start} onClear={clearMedals}/> : discovery &&
          <div className="enc-fact">
            <div className={'enc-detail enc-detail-' + discovery.id}/>
            <small>探索彩蛋 · {discovery.name}</small>
            <h2>{discovery.title}</h2>
            <p>{discovery.text}</p>
            <button className="enc-primary" onClick={back}>知道啦</button>
          </div>}
      </section>
    </div>}
  </>;
}
