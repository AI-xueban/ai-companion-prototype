import React, { useEffect, useState } from 'react';
import {
  CheckCircle2, CircleHelp, ChevronLeft, ChevronRight, Flame, Star, LockKeyhole, Play, X,
} from 'lucide-react';
import { getLeaderboard, discoveries, medals, type BoardMetric } from '../../data/encyclopedia';

import { EncyclopediaScene } from './EncyclopediaScene';

type ExploreProps = {
  intro: boolean;
  bestStreak: number;
  musicButton: React.ReactNode;
  start: () => void;
  player: string;
  close: () => void;
  total: number;
};

function MedalWall({ total, start }: Pick<ExploreProps, 'total' | 'start'>) {
  const next = medals.find(medal => total < medal.target);
  return <div className="enc-medals">
    <h2>成就奖牌</h2>
    <div className="enc-goal">
      <p>累计答对 <b>{total}</b> 题</p>
      <p>{next ? <>再答对 <b>{next.target - total}</b> 题，获得「{next.name}」</> : '全部奖牌已集齐！'}</p>
    </div>
    <progress aria-label="下一枚奖牌进度" value={total} max={next?.target ?? total}/>
    <ul>
      {medals.map(medal => {
        const unlocked = total >= medal.target;
        return <li key={medal.target} data-earned={unlocked} aria-current={medal === next ? 'step' : undefined}>
          <i className="enc-medal" style={{ backgroundPosition: medal.position }} aria-hidden="true"/>
          <strong>{medal.name}</strong>
          <span>{unlocked ? <CheckCircle2/> : <LockKeyhole/>}
            <span className="sr-only">{unlocked ? '已获得' : '未获得'}</span>
            答对 {medal.target} 题
          </span>
        </li>;
      })}
    </ul>
    <button className="enc-primary" onClick={start}>去答题 <ChevronRight size={18}/></button>
  </div>;
}

function Leaderboard({ player, total, bestStreak, open, close }: Pick<ExploreProps, 'player' | 'total' | 'bestStreak' | 'close'> & { open: boolean }) {
  const dismiss = React.useRef<HTMLButtonElement>(null);
  const help = React.useRef<HTMLDivElement>(null);
  const helpId = React.useId();
  const [showRules, setShowRules] = useState(false);
  const list = React.useRef<HTMLOListElement>(null);
  const myRow = React.useRef<HTMLLIElement>(null);
  const [metric, setMetric] = useState<BoardMetric>('score');
  const { rows, mine } = React.useMemo(() => getLeaderboard(player, total, bestStreak, metric),
    [player, total, bestStreak, metric]);
  const [visible, setVisible] = useState(false);

  React.useLayoutEffect(() => {
    if (!open) {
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

  function renderScore(row: typeof mine) {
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
      <ol key={metric} ref={list} tabIndex={0} onScroll={showRules ? () => setShowRules(false) : undefined} aria-label={metric === 'score' ? '累计答对排名' : '最高连对排名'}>
        {rows.map(row => <li key={row.me ? 'current' : row.name} ref={row.me ? myRow : undefined}
          className={row.me ? 'enc-row enc-me' : 'enc-row'} aria-current={row.me || undefined}
          aria-hidden={row.me && !visible || undefined}>
          {renderScore(row)}
        </li>)}
      </ol>
      {!visible && <div className="enc-row enc-me enc-pinned" aria-label="我的排名">
        {renderScore(mine)}
      </div>}
      <small>其他玩家为演示数据</small>
    </aside>
  </div>;
}

export function EncyclopediaExplore({ intro, bestStreak, start, player, close, total, musicButton }: ExploreProps) {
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
            开始答题 <Play fill="currentColor" aria-hidden="true"/>
          </button>
          <div className="enc-links">{board}{medalWall}</div>
        </div>
      </div>
    </div>
    <Leaderboard player={player} bestStreak={bestStreak} total={total} open={panel === 'board'} close={back}/>
    {(panel === 'medals' || discovery) && <div className="enc-shade" onClick={event => { if (event.target === event.currentTarget) back(); }}>
      <section className="enc-pop" role="dialog" aria-modal="true" aria-label={panel === 'medals' ? '成就奖牌' : discovery?.name}>
        <button className="enc-dismiss" aria-label="关闭" autoFocus onClick={back}><X/></button>
        {panel === 'medals' ? <MedalWall total={total} start={start}/> : discovery &&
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
