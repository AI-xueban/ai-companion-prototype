import React, { useEffect, useState } from 'react';
import {
  ChevronLeft, Flame, Star, Play, X,
} from 'lucide-react';
import { getLeaderboard, discoveries, type BoardMetric, type BoardCache } from '../../data/encyclopedia';

import { ChallengeLeaderboard } from './ChallengeLeaderboard';
import { MedalWall } from './EncyclopediaMedals';
import { KnowledgeBook, BookIcon } from './EncyclopediaBook';
import { EncyclopediaScene } from './EncyclopediaScene';

type ExploreProps = {
  answered: string[];
  boardCache: React.RefObject<BoardCache>;
  intro: boolean;
  unread: string[];
  onRead: (ids: string[]) => void;
  bestStreak: number;
  musicButton: React.ReactNode;
  clearMedals: () => void;
  start: () => void;
  player: string;
  close: () => void;
  total: number;
};

export function EncyclopediaExplore({ boardCache, intro, unread, onRead, bestStreak, start, player, close, total, musicButton, clearMedals, answered }: ExploreProps) {
  const loadBoard = React.useCallback((metric: BoardMetric) =>
    getLeaderboard(player, total, bestStreak, metric), [player, total, bestStreak]);
  const medalsButton = React.useRef<HTMLButtonElement>(null);
  const boardButton = React.useRef<HTMLButtonElement>(null);
  const bookButton = React.useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<string | null>(null);
  const discovery = discoveries.find(item => item.id === panel);
  useEffect(() => {
    if (panel === 'book') return () => bookButton.current?.focus({ preventScroll: true });
    if (panel === 'medals') return () => medalsButton.current?.focus({ preventScroll: true });
    if (panel === 'board') {
      return () => boardButton.current?.focus({ preventScroll: true });
    }
  }, [panel]);

  function back() {
    setPanel(null);
  }

  useEffect(() => {
    if (panel === null || panel === 'book') return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') back();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel]);

  const boardTitle = '答题榜单';
  const board = <button ref={boardButton} aria-haspopup="dialog" aria-label={boardTitle} title={boardTitle}
    aria-expanded={panel === 'board'} onClick={() => setPanel('board')}>
    <i className="enc-cup" aria-hidden="true"/>
  </button>;
  const medalWall = <button ref={medalsButton} aria-haspopup="dialog" aria-label="成就奖牌" title="成就奖牌"
    aria-expanded={panel === 'medals'} onClick={() => setPanel('medals')}>
    <i className="enc-medal" aria-hidden="true"/>
  </button>;

  return <>
    <div inert={panel !== null} hidden={panel === 'book'}>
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
            开始答题 <Play fill="currentColor" aria-hidden="true"/>
          </button>
          <div className="enc-links">
            <button className="enc-book-link" ref={bookButton}
              aria-expanded={panel === 'book'} onClick={() => setPanel('book')}>
              <BookIcon/>百科知识集
              {unread.length > 0 && <span className="enc-book-new">新</span>}
            </button>
            {board}{medalWall}
          </div>
        </div>
      </div>
    </div>
    <ChallengeLeaderboard player={player} open={panel === 'board'} close={back}
      cache={boardCache.current} load={loadBoard} firstMetric="score" title={boardTitle}
      icon={<i className="enc-art enc-cup" aria-hidden="true"/>} scoreLabel="累计答对榜" scoreUnit="题"/>
    {panel === 'book' && <KnowledgeBook answered={answered} unread={unread} onRead={onRead} close={back} musicButton={musicButton}/>}
    {(panel === 'medals' || discovery) && <div className="enc-shade" onClick={event => { if (event.target === event.currentTarget) back(); }}>
      <section className="enc-pop" role="dialog" aria-modal="true"
        aria-label={panel === 'medals' ? '成就奖牌' : discovery?.name}>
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
