import React, { useState } from 'react';
import { CircleHelp, Flame, Star, X } from 'lucide-react';
import type { BoardMetric, BoardCache } from '../../data/challengeLeaderboard';
import './challengeLeaderboard.css';

type BoardProps = {
  player: string;
  title: string;
  icon?: React.ReactNode;
  titleArt?: React.ReactNode;
  badge?: React.ReactNode;
  rules?: React.ReactNode;
  scoreColumnLabel?: string;
  scoreLabel: string;
  scoreUnit: string;
  firstMetric: BoardMetric;
  singleMetric?: boolean;
  pinMine?: boolean;
  cache: BoardCache;
  load: (metric: BoardMetric) => NonNullable<BoardCache[BoardMetric]>;
  open: boolean;
  close: () => void;
};

export function ChallengeLeaderboard({
  player, title, icon, titleArt, badge, rules, scoreColumnLabel, scoreLabel, scoreUnit, firstMetric, singleMetric, pinMine, cache, load, open, close,
}: BoardProps) {
  const tabs: BoardMetric[] = [firstMetric, firstMetric === 'score' ? 'bestStreak' : 'score'];
  const dismiss = React.useRef<HTMLButtonElement>(null);
  const help = React.useRef<HTMLDivElement>(null);
  const helpId = React.useId();
  const [showRules, setShowRules] = useState(false);
  const list = React.useRef<HTMLOListElement>(null);
  const myRow = React.useRef<HTMLLIElement>(null);
  const [metric, setMetric] = useState<BoardMetric>(firstMetric);
  const [board, setBoard] = useState<BoardCache[BoardMetric]>();
  const [failed, setFailed] = useState(false);
  const rows = board?.rows;
  const mine = board?.mine;

  const refresh = React.useCallback(() => {
    if (!navigator.onLine) {
      setFailed(true);
      setBoard(cache[metric]);
      return;
    }
    const next = load(metric);
    cache[metric] = next;
    setBoard(next);
    setFailed(false);
  }, [cache, metric, load]);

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
      setMetric(firstMetric);
      setShowRules(false);
      return;
    }
    list.current?.scrollTo(0, 0);
    dismiss.current?.focus({ preventScroll: true });
  }, [open, firstMetric]);

  React.useLayoutEffect(() => {
    const viewport = list.current;
    const row = myRow.current;
    if (pinMine || !open || !viewport || !row) {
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
  }, [open, rows, pinMine]);

  function renderScore(row: NonNullable<typeof mine>) {
    return <>
      <b data-rank={row.rank}>{row.rank}</b>
      <span>{row.name}{row.me && '（我）'}</span>
      <strong>{row.value} <small>{metric === 'score' ? scoreUnit : '题'}</small></strong>
    </>;
  }

  return <div className="challenge-board-layer" data-open={open} inert={!open}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <aside className="challenge-board" role="dialog" aria-modal="true" aria-label={title}
      onPointerDownCapture={event => {
        if (showRules && !help.current?.contains(event.target as Node)) setShowRules(false);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          if (showRules) setShowRules(false);
          else close();
        }
        if (event.key === 'Tab') {
          const targets = event.currentTarget.querySelectorAll<HTMLElement>('button, [tabindex="0"]');
          const last = targets.length - 1;
          if (document.activeElement === targets[event.shiftKey ? 0 : last]) {
            event.preventDefault();
            targets[event.shiftKey ? last : 0].focus();
          }
        }
      }}>
      <div className="challenge-board-title">
        {icon}
        <h2 aria-label={title}>{titleArt ?? title}</h2>
        {badge}
        {rules && <div className="challenge-board-help" ref={help}>
          <button type="button" aria-label="计分规则" aria-expanded={showRules} aria-controls={helpId}
            onClick={() => setShowRules(value => !value)}>
            <CircleHelp aria-hidden="true"/>
          </button>
          <div className="challenge-board-rules" id={helpId} hidden={!showRules} role="note" aria-label="计分规则">
            <strong>计分规则</strong>
            {rules}
          </div>
        </div>}
        <button ref={dismiss} onFocus={() => setShowRules(false)} aria-label="关闭榜单" onClick={close}><X/></button>
      </div>
      {!singleMetric && <div className="challenge-board-switch" onFocus={() => setShowRules(false)} role="group" aria-label="榜单类型">
        {tabs.map(tab => <button key={tab} aria-pressed={metric === tab} onClick={() => setMetric(tab)}>
          {tab === 'score' ? <><Star fill="currentColor"/>{scoreLabel}</> : <><Flame fill="currentColor"/>连对榜</>}
        </button>)}
      </div>}
      {failed && !board && <div className="challenge-board-error" role="status">
        <p>榜单加载失败</p>
        <button className="challenge-reload" onClick={refresh}>重新加载</button>
      </div>}
      {board && scoreColumnLabel && <div className="challenge-board-columns">
        <span>名次</span><span>学员</span><span>{scoreColumnLabel}</span>
      </div>}
      {board && <ol key={metric === 'score' ? scoreLabel : metric} ref={list} tabIndex={0} onScroll={showRules ? () => setShowRules(false) : undefined} aria-label={metric === 'score' ? scoreLabel + '排名' : '最高连对排名'}>
        {board.rows.map(row => <li key={row.me ? 'current' : row.name} ref={row.me ? myRow : undefined}
          className={row.me ? 'challenge-row challenge-me' : 'challenge-row'} aria-current={row.me || undefined}
          aria-hidden={row.me && !pinMine && !visible || undefined}>
          {renderScore(row)}
        </li>)}
      </ol>}
      {board && (pinMine || !visible) && <div className="challenge-row challenge-me challenge-pinned" aria-label="我的排名">
        {mine ? renderScore(mine) : <><span>{player}（我）</span><strong>暂未上榜</strong></>}
      </div>}
      <small role="status">{failed && board ? '刷新失败，显示上次排名' : '其他玩家为演示数据'}</small>
    </aside>
  </div>;
}
