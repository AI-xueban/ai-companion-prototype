import React, { useEffect, useState } from 'react';
import {
  CircleHelp, ChevronLeft, ChevronRight, Flame, Star, Play, X,
} from 'lucide-react';
import { getLeaderboard, discoveries, type BoardMetric, type BoardCache } from '../../data/encyclopedia';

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

function Leaderboard({ boardCache, player, total, bestStreak, open, close }: Pick<ExploreProps, 'boardCache' | 'player' | 'total' | 'bestStreak' | 'close'> & { open: boolean }) {
  const dismiss = React.useRef<HTMLButtonElement>(null);
  const help = React.useRef<HTMLDivElement>(null);
  const helpId = React.useId();
  const [showRules, setShowRules] = useState(false);
  const list = React.useRef<HTMLOListElement>(null);
  const myRow = React.useRef<HTMLLIElement>(null);
  const [metric, setMetric] = useState<BoardMetric>('score');
  const [board, setBoard] = useState<BoardCache[BoardMetric]>();
  const [failed, setFailed] = useState(false);
  const rows = board?.rows;
  const mine = board?.mine;

  const refresh = React.useCallback(() => {
    if (!navigator.onLine) {
      setFailed(true);
      setBoard(boardCache.current[metric]);
      return;
    }
    const next = getLeaderboard(player, total, bestStreak, metric);
    boardCache.current[metric] = next;
    setBoard(next);
    setFailed(false);
  }, [boardCache, metric, player, total, bestStreak]);

  React.useLayoutEffect(() => {
    if (!open) return;
    refresh();
    const resume = () => { if (!document.hidden) refresh(); };
    const timer = window.setInterval(resume, 60000);
    window.addEventListener('online', resume);
    window.addEventListener('offline', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', resume);
      window.removeEventListener('offline', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [open, refresh]);
  const [visible, setVisible] = useState(false);

  React.useLayoutEffect(() => {
    if (!open) {
      setMetric('score');
      setShowRules(false);
      return;
    }
    list.current?.scrollTo(0, 0);
    dismiss.current?.focus({ preventScroll: true });
  }, [open]);

  React.useLayoutEffect(() => {
    const viewport = list.current;
    const row = myRow.current;
    if (!open || !viewport || !row) {
      setVisible(false);
      return;
    }
    // 相对于滚动区域判断，不受平板舞台整体缩放影响。
    const update = () => {
      const bounds = viewport.getBoundingClientRect();
      const rect = row.getBoundingClientRect();
      const center = (rect.top + rect.bottom) / 2;
      setVisible(center >= bounds.top && center <= bounds.bottom);
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(viewport);
    viewport.addEventListener('scroll', update, { passive: true });
    return () => {
      resize.disconnect();
      viewport.removeEventListener('scroll', update);
    };
  }, [open, rows]);

  function renderScore(row: NonNullable<typeof mine>) {
    return <>
      <b data-rank={row.rank}>{row.rank}</b>
      <span>{row.name}{row.me && '（我）'}</span>
      <strong>{row.value} <small>题</small></strong>
    </>;
  }

  return <div className="enc-board-layer" data-open={open} inert={!open}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <aside className="enc-board" role="dialog" aria-modal="true" aria-label="答题榜单"
      onPointerDownCapture={event => {
        if (showRules && !help.current?.contains(event.target as Node)) setShowRules(false);
      }}
      onKeyDown={event => {
        if (showRules && event.key === 'Escape') {
          event.stopPropagation();
          setShowRules(false);
        }
      }}>
      <div className="enc-board-title">
        <i className="enc-art enc-cup" aria-hidden="true"/>
        <h2>答题榜单</h2>
        <div className="enc-board-help" ref={help}>
          <button type="button" aria-label="计分规则" aria-expanded={showRules} aria-controls={helpId}
            onClick={() => setShowRules(value => !value)}>
            <CircleHelp aria-hidden="true"/>
          </button>
          <div className="enc-board-rules" id={helpId} hidden={!showRules} role="note" aria-label="计分规则">
            <strong>计分规则</strong>
            <p>每道题首次答对，累计答对和当前连对各加 1。</p>
            <p>答对过的题再答，答对不重复计数，答错也不会中断连对。</p>
          </div>
        </div>
        <button ref={dismiss} onFocus={() => setShowRules(false)} aria-label="关闭榜单" onClick={close}><X/></button>
      </div>
      <div className="enc-board-switch" onFocus={() => setShowRules(false)} role="group" aria-label="榜单类型">
        <button aria-pressed={metric === 'score'} onClick={() => setMetric('score')}>
          <Star fill="currentColor"/>累计答对榜
        </button>
        <button aria-pressed={metric === 'bestStreak'} onClick={() => setMetric('bestStreak')}>
          <Flame fill="currentColor"/>连对榜
        </button>
      </div>
      {failed && !board && <div className="enc-board-error" role="status">
        <p>榜单加载失败</p>
        <button className="enc-primary" onClick={refresh}>重新加载</button>
      </div>}
      {board && <ol key={metric} ref={list} tabIndex={0} onScroll={showRules ? () => setShowRules(false) : undefined} aria-label={metric === 'score' ? '累计答对排名' : '最高连对排名'}>
        {board.rows.map(row => <li key={row.me ? 'current' : row.name} ref={row.me ? myRow : undefined}
          className={row.me ? 'enc-row enc-me' : 'enc-row'} aria-current={row.me || undefined}
          aria-hidden={row.me && !visible || undefined}>
          {renderScore(row)}
        </li>)}
      </ol>}
      {board && !visible && <div className="enc-row enc-me enc-pinned" aria-label="我的排名">
        {mine ? renderScore(mine) : <><span>{player}（我）</span><strong>暂未上榜</strong></>}
      </div>}
      <small role="status">{failed && board ? '刷新失败，显示上次排名' : '其他玩家为演示数据'}</small>
    </aside>
  </div>;
}

export function EncyclopediaExplore({ boardCache, intro, canResume, bestStreak, start, player, close, total, musicButton, clearMedals }: ExploreProps) {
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

  const board = <button ref={boardButton} aria-haspopup="dialog"
    aria-expanded={panel === 'board'} onClick={() => setPanel('board')}>
    <i className="enc-cup"/>排行榜
  </button>;
  const medalWall = <button ref={medalsButton} aria-haspopup="dialog"
    aria-expanded={panel === 'medals'} onClick={() => setPanel('medals')}>
    <i className="enc-medal" aria-hidden="true"/>成就奖牌
  </button>;

  return <>
    <div inert={panel !== null}>
      <header className="enc-header">
        <button onClick={close} aria-label="返回首页">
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
    <Leaderboard boardCache={boardCache} player={player} bestStreak={bestStreak} total={total} open={panel === 'board'} close={back}/>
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
