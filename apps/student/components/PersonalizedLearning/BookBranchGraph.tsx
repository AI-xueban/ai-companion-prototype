import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { layoutBookGraph, bookGraphFocus, knowledgeEdgePath, type GraphGroup, type Point } from './bookLearningGraph';
import { constrainGraphScreen, panGraphCamera, graphScreensAtScale, type GraphCamera } from './bookGraphCamera';

export function BookBranchGraph({ groups, selected, onSelect, onBackgroundClick, statuses = {}, recommendedId }: { groups: GraphGroup[]; selected: string | undefined; onSelect: (point: Point) => void; onBackgroundClick?: () => void; statuses?: Record<string, string>; recommendedId?: string }) {
  const { nodes: pointNodes, edges } = useMemo(() => layoutBookGraph(groups), [groups]);
  const statusNames: Record<string, string> = { unknown: '未知', new: '未知', exploring: '探索中', weak: '待攻克', reviewing: '待复习', mastered: '已掌握' };
  const statusColors: Record<string, string> = { unknown: '#a7a6bd', new: '#a7a6bd', exploring: '#7da5e9', weak: '#ed7b88', reviewing: '#e7ba58', mastered: '#59bdb5' };
  const viewport = useRef<HTMLDivElement>(null);
  const [camera, setCameraState] = useState({ x: 0, y: 0, scale: 1 });
  const cameraRef = useRef<GraphCamera>(camera);
  const setCamera = useCallback((next: GraphCamera | ((old: GraphCamera) => GraphCamera)) => {
    cameraRef.current = typeof next === 'function' ? next(cameraRef.current) : next;
    setCameraState(cameraRef.current);
  }, []);
  const motion = useRef({ frame: 0, vx: 0, vy: 0, time: 0 });
  const stopMotion = useCallback(() => { cancelAnimationFrame(motion.current.frame); motion.current.frame = 0; motion.current.vx = motion.current.vy = 0; }, []);
  useEffect(() => stopMotion, [stopMotion]);
  const [animateCamera, setAnimateCamera] = useState(false);
  const hasFocused = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: false, distance: 0, pointId: '', startX: 0, startY: 0 });
  const positions = pointNodes;
  const left = positions.length ? Math.min(...positions.map(p => p.x - 96)) : 0;
  const top = positions.length ? Math.min(...positions.map(p => p.y - 55)) : 0;
  const right = positions.length ? Math.max(...positions.map(p => p.x + 96)) : 160;
  const bottom = positions.length ? Math.max(...positions.map(p => p.y + 140)) : 130;
  const width = right - left;
  const height = bottom - top;
  const screens = useMemo(() => {
    const parentById = new Map(edges.filter(e => e.kind === 'child').map(e => [e.to.point.id, e.from.point.id]));
    const siblings = new Map<string, typeof pointNodes>();
    pointNodes.forEach(node => {
      const key = parentById.get(node.point.id) ?? 'root';
      const list = siblings.get(key) ?? [];
      list.push(node);
      siblings.set(key, list);
    });
    return [...siblings.entries()].flatMap(([group, list]) => {
      list.sort((a, b) => a.x - b.x);
      return Array.from({ length: Math.min(5, list.length) }, (_, level) => level + 1).flatMap(count => Array.from({ length: list.length - count + 1 }, (_, index) => {
        const batch = list.slice(index, index + count);
        return { group, count, left: Math.min(...batch.map(n => n.x - 96)), right: Math.max(...batch.map(n => n.x + 96)),
          top: Math.min(...batch.map(n => n.y - 55)), bottom: Math.max(...batch.map(n => n.y + 140)) };
      }));
    });
  }, [pointNodes, edges]);
  const focus = bookGraphFocus(pointNodes, edges, selected ?? recommendedId);
  const focusGroup = edges.find(e => e.kind === 'child' && e.to.point.id === focus[0]?.point.id)?.from.point.id ?? 'root';
  // A distant branch must not shrink the row the student is currently reading.
  const activeScreens = useMemo(() => screens.filter(screen => screen.group === focusGroup), [screens, focusGroup]);
  const constrain = useCallback((next: GraphCamera) => {
    const el = viewport.current;
    if (!el || !el.clientWidth || !el.clientHeight) return next;
    const view = { width: el.clientWidth, height: el.clientHeight };
    const scale = Math.max(0.3, Math.min(1, next.scale));
    return constrainGraphScreen({ ...next, scale }, graphScreensAtScale(activeScreens, scale, view), view);
  }, [activeScreens]);
  const pan = useCallback((dx: number, dy: number) => {
    const el = viewport.current;
    if (el) setCamera(old => panGraphCamera(old, dx, dy, graphScreensAtScale(activeScreens, old.scale, { width: el.clientWidth, height: el.clientHeight }), { width: el.clientWidth, height: el.clientHeight }));
  }, [activeScreens, setCamera]);
  const focusLeft = focus.length ? Math.min(...focus.map(n => n.x - 96)) : left;
  const focusRight = focus.length ? Math.max(...focus.map(n => n.x + 96)) : right;
  const focusTop = focus.length ? Math.min(...focus.map(n => n.y - 55)) : top;
  const focusBottom = focus.length ? Math.max(...focus.map(n => n.y + 140)) : bottom;
  const fit = useCallback(() => {
    const el = viewport.current;
    if (!el || !el.clientWidth || !el.clientHeight) return;
    stopMotion();
    setAnimateCamera(hasFocused.current);
    hasFocused.current = true;
    let transitionWidth = focusRight - focusLeft;
    const five = activeScreens.filter(s => s.count === Math.min(5, focus.length));
    five.forEach((s, i) => { transitionWidth = Math.max(transitionWidth, (five[i + 1] ?? s).right - s.left); });
    const scale = Math.min(1, (el.clientWidth - 32) / Math.max(1, transitionWidth), (el.clientWidth - 32) / Math.max(1, focusRight - focusLeft), (el.clientHeight - 32) / Math.max(1, focusBottom - focusTop));
    const fitted = constrain({ scale, x: el.clientWidth / 2 - (focusLeft + focusRight) / 2 * scale, y: el.clientHeight / 2 - (focusTop + focusBottom) / 2 * scale });
    setCamera(fitted);
  }, [focusLeft, focusRight, focusTop, focusBottom, constrain, activeScreens]);
  const localPoint = (x: number, y: number) => {
    const el = viewport.current!;
    const rect = el.getBoundingClientRect();
    return { x: (x - rect.left) * el.clientWidth / rect.width, y: (y - rect.top) * el.clientHeight / rect.height };
  };
  const zoom = useCallback((factor: number, x: number, y: number) => {
    stopMotion();
    setAnimateCamera(false);
    setCamera(old => {
      const scale = constrain({ ...old, scale: old.scale * factor }).scale;
      const ratio = scale / old.scale;
      return constrain({ scale, x: x - (x - old.x) * ratio, y: y - (y - old.y) * ratio });
    });
  }, [constrain]);
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const p = localPoint(event.clientX, event.clientY);
      zoom(Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.004), p.x, p.y);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    fit();
    return () => { observer.disconnect(); el.removeEventListener('wheel', wheel); };
  }, [fit, zoom]);
  const endPointer = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    if (!pointers.current.has(event.pointerId)) return;
    if (!cancelled && pointers.current.size === 1 && !gesture.current.moved) {
      const node = pointNodes.find(n => n.point.id === gesture.current.pointId);
      if (node) onSelect(node.point);
      else onBackgroundClick?.();
    }
    pointers.current.delete(event.pointerId);
    motion.current.vx = Math.max(-1.2, Math.min(1.2, motion.current.vx));
    motion.current.vy = Math.max(-1.2, Math.min(1.2, motion.current.vy));
    if (!cancelled && !pointers.current.size && gesture.current.moved && performance.now() - motion.current.time < 80 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let lastTime = performance.now(), elapsed = 0;
      const coast = (now: number) => {
        const dt = Math.min(32, now - lastTime); lastTime = now; elapsed += dt;
        const before = cameraRef.current;
        pan(motion.current.vx * dt, motion.current.vy * dt);
        const decay = Math.exp(-dt / 110);
        motion.current.vx *= decay; motion.current.vy *= decay;
        const after = cameraRef.current;
        if (elapsed < 450 && Math.hypot(after.x - before.x, after.y - before.y) > 0.05) motion.current.frame = requestAnimationFrame(coast);
        else stopMotion();
      };
      motion.current.frame = requestAnimationFrame(coast);
    }
    gesture.current.distance = 0;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return <div ref={viewport} className="bkl-branch-viewport" aria-label="可拖动缩放的知识点图谱" tabIndex={0}
    onPointerDown={event => {
      if (event.button !== 0) return;
      stopMotion();
      motion.current.time = performance.now();
      setAnimateCamera(false);
      const p = localPoint(event.clientX, event.clientY);
      if (!pointers.current.size) gesture.current = { moved: false, distance: 0, pointId: (event.target as HTMLElement).closest('[data-point-id]')?.getAttribute('data-point-id') ?? '', startX: p.x, startY: p.y };
      pointers.current.set(event.pointerId, p);
      if (pointers.current.size > 1) gesture.current.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      const previous = pointers.current.get(event.pointerId);
      if (!previous) return;
      const next = localPoint(event.clientX, event.clientY);
      const now = performance.now();
      const dt = Math.max(8, now - motion.current.time);
      const oldPoints = [...pointers.current.values()];
      pointers.current.set(event.pointerId, next);
      const nextPoints = [...pointers.current.values()];
      if (nextPoints.length > 1) {
        motion.current.vx = motion.current.vy = 0;
        const distance = (ps: { x: number; y: number }[]) => Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
        const oldDistance = distance(oldPoints), newDistance = distance(nextPoints);
        const center = { x: (nextPoints[0].x + nextPoints[1].x) / 2, y: (nextPoints[0].y + nextPoints[1].y) / 2 };
        const dx = center.x - (oldPoints[0].x + oldPoints[1].x) / 2;
        const dy = center.y - (oldPoints[0].y + oldPoints[1].y) / 2;
        setCamera(old => {
          const scale = constrain({ ...old, scale: old.scale * (oldDistance > 0 ? newDistance / oldDistance : 1) }).scale;
          const ratio = scale / old.scale;
          return constrain({ scale, x: center.x - (center.x - old.x - dx) * ratio, y: center.y - (center.y - old.y - dy) * ratio });
        });
      } else {
        const dx = next.x - previous.x, dy = next.y - previous.y;
        if (Math.hypot(next.x - gesture.current.startX, next.y - gesture.current.startY) > 4) gesture.current.moved = true;
        motion.current.vx = motion.current.vx * 0.4 + dx / dt * 0.6;
        motion.current.vy = motion.current.vy * 0.4 + dy / dt * 0.6;
        pan(dx, dy);
      }
      motion.current.time = now;
    }}
    onPointerUp={event => endPointer(event)} onPointerCancel={event => endPointer(event, true)}
    onLostPointerCapture={event => { pointers.current.delete(event.pointerId); }}>
    <div className={`bkl-branch-world${animateCamera ? ' is-focusing' : ''}`} style={{ width, height, transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})` }}>
      <svg width={width} height={height} aria-hidden="true" className="bkl-branch-lines">
        <defs><marker id="bkl-order-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#a592f2" /></marker></defs>
        {edges.map(edge => {
          const { from: previous, to: node, kind } = edge;
          return <path key={`${kind}-${previous.point.id}-${node.point.id}`} data-edge-kind={kind} data-order-from={previous.point.id} data-order-to={node.point.id}
            d={knowledgeEdgePath(edge, pointNodes, selected, Math.min(24, Math.max(12, 11 / camera.scale)))}
            fill="none" stroke="#b4a4ef" strokeWidth={kind === 'order' ? 1.6 : 1.2} markerEnd="url(#bkl-order-arrow)" />;
        })}
      </svg>
      {pointNodes.map(n => <button key={n.point.id} data-point-id={n.point.id} data-depth={n.depth} className={`bkl-branch-point ${n.depth === 0 ? 'is-mainline' : 'is-child'} ${statuses[n.point.id] ?? 'new'} ${selected === n.point.id ? 'is-selected' : ''}`} style={{ left: n.x, top: n.y }} title={n.point.treePath?.length ? [...n.point.treePath, n.point.name].join(' / ') : undefined} aria-label={`${n.point.name}，${statusNames[statuses[n.point.id] ?? 'unknown']}`} aria-pressed={selected === n.point.id} onClick={event => { if (event.detail === 0 && !gesture.current.moved) onSelect(n.point); }} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(n.point); } }}>
        {n.point.id === recommendedId && <span className="bkl-recommend-badge">推荐学习</span>}
        <span className="bkl-gem" aria-hidden="true" style={{ background: 'transparent', color: statusColors[statuses[n.point.id] ?? 'unknown'] ?? statusColors.unknown }}>
          <svg className="bkl-node-hexagon" viewBox="0 0 40 44"><path d="M17.5 2.5Q20 1 22.5 2.5L35 9.7Q37.5 11.2 37.5 14V30Q37.5 32.8 35 34.3L22.5 41.5Q20 43 17.5 41.5L5 34.3Q2.5 32.8 2.5 30V14Q2.5 11.2 5 9.7Z" fill="currentColor" stroke="white" strokeWidth="3" strokeLinejoin="round" /><path d="M6 12L20 4L34 12L20 22Z" fill="white" opacity=".18" /><path d="M20 22L34 14V30L20 38Z" fill="#514879" opacity=".09" /></svg>
          {selected === n.point.id && <svg className="bkl-selection-anchor" viewBox="0 0 56 56"><circle cx="28" cy="28" r="23" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M28 0V7M28 49V56M0 28H7M49 28H56" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>}
        </span><span className="bkl-branch-name" title={n.point.name} style={{ fontSize: Math.min(24, Math.max(12, 11 / camera.scale)) }}>{n.point.name}</span>
      </button>)}
    </div>
  </div>;
}
