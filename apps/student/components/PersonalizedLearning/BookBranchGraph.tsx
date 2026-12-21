import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { layoutBookGraph, bookGraphFocus, knowledgeEdgePath, type GraphGroup, type Point } from './bookLearningGraph';
import type { GraphCamera } from './bookGraphCamera';

// Fixed chapter controls and legend share the draggable surface.
const headerSpace = 52;
const legendSpace = 44;

export function BookBranchGraph({ groups, selected, onSelect, onBackgroundClick, statuses = {}, recommendedId }: { groups: GraphGroup[]; selected: string | undefined; onSelect: (point: Point) => void; onBackgroundClick?: () => void; statuses?: Record<string, string>; recommendedId?: string }) {
  const [size, setSize] = useState({ width: 440, height: 360 });
  const { nodes: pointNodes, edges, layout } = useMemo(
    () => layoutBookGraph(groups, size.width, size.height), [groups, size]);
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
  const arrow = 'bkl-arrow-' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const bounds = (items: typeof pointNodes) => ({
    left: Math.min(...items.map(n => n.x)) - 76,
    right: Math.max(...items.map(n => n.x)) + 76,
    top: Math.min(...items.map(n => n.y - (n.labelAbove ? 104 : 66))),
    bottom: Math.max(...items.map(n => n.y)) + 104,
  });
  // Pan limits follow the visible nodes, without the label padding used for initial fit.
  const { right, bottom } = bounds(pointNodes);
  const radius = (n: typeof pointNodes[number]) => n.depth === 0 ? 20 : 10;
  const panLeft = Math.min(...pointNodes.map(n => n.x - radius(n)));
  const panRight = Math.max(...pointNodes.map(n => n.x + radius(n)));
  const panTop = Math.min(...pointNodes.map(n => n.y - radius(n)));
  const panBottom = Math.max(...pointNodes.map(n => n.y + radius(n)));
  const constrain = useCallback((next: GraphCamera, previous?: GraphCamera) => {
    const el = viewport.current;
    if (!el?.clientWidth || !el.clientHeight) return next;
    const scale = Math.max(.3, Math.min(1, next.scale));
    function axis(offset: number, start: number, end: number, viewportSize: number, old?: number) {
      const size = (end - start) * scale;
      // Allow 50% beyond either edge, even when zoomed out. For oversized
      // graphs keep the entire scroll range plus 50% of the viewport.
      const extra = .5 * Math.min(size, viewportSize);
      const min = Math.min(0, viewportSize - size) - start * scale - extra;
      const max = Math.max(0, viewportSize - size) - start * scale + extra;
      if (old !== undefined) {
        const distance = offset < old ? old - min : max - old;
        offset = old + (offset - old) * Math.min(1, .35 + Math.max(0, distance) / 60);
      }
      return Math.max(min, Math.min(max, offset));
    }
    return { scale, x: axis(next.x, panLeft, panRight, el.clientWidth, previous?.x),
      y: axis(next.y, panTop, panBottom, el.clientHeight, previous?.y) };
  }, [panLeft, panRight, panTop, panBottom]);
  const pan = useCallback((dx: number, dy = 0) => {
    setCamera(old => constrain({ ...old, x: old.x + dx, y: old.y + dy }, old));
  }, [constrain, setCamera]);
  const fit = (animate = false) => {
    const el = viewport.current;
    if (!el?.clientWidth || !el.clientHeight || !pointNodes.length) return;
    stopMotion();
    setAnimateCamera(animate && hasFocused.current);
    const id = selected ?? recommendedId;
    const target = pointNodes.find(n => n.point.id === id) ?? pointNodes[0];
    const focus = layout === 'ring' ? pointNodes : bookGraphFocus(pointNodes, edges, id);
    const box = bounds(focus);
    // Fit between fixed controls on entry. Manual gestures use the full pane.
    const availableHeight = el.clientHeight - headerSpace - legendSpace;
    const button = el.querySelector<HTMLButtonElement>('.bkl-branch-point.is-selected');
    const above = button && target.labelAbove ? button.offsetHeight - radius(target) : 24;
    const below = button && !target.labelAbove ? button.offsetTop + button.offsetHeight - target.y : 24;
    const captionHeight = above + below;
    const scale = Math.max(.3, Math.min(1, el.clientWidth / (box.right - box.left),
      availableHeight / Math.max(box.bottom - box.top, captionHeight)));
    // At minimum zoom a large ring can use the space behind the floating
    // controls. Keep the hub steady when tapping different points on it.
    const radialFocus = edges.some(e => e.radial && e.from === focus[0] && (e.from === target || e.to === target));
    const center = (start: number, end: number, size: number, pos: number) =>
      size / 2 - ((end - start) * scale > size + .1 ? pos : (start + end) / 2) * scale;
    const next = constrain({ scale, x: center(box.left, box.right, el.clientWidth, target.x),
      y: radialFocus && (box.bottom - box.top) * scale <= el.clientHeight
        ? center(box.top, box.bottom, el.clientHeight, target.y)
        : headerSpace + center(box.top, box.bottom, availableHeight, target.y) });
    // Measure the expanded caption in world coordinates, independent of the zoom transition.
    if (button) {
      const halfWidth = button.offsetWidth * scale / 2 + 6;
      const x = Math.max(halfWidth, Math.min(el.clientWidth - halfWidth, next.x + target.x * scale));
      const y = Math.max(headerSpace + above * scale, Math.min(el.clientHeight - legendSpace - below * scale, next.y + target.y * scale));
      next.x = x - target.x * scale;
      next.y = y - target.y * scale;
    }
    setCamera(next);
    hasFocused.current = true;
  };
  const fitRef = useRef(fit);
  fitRef.current = fit;
  const localPoint = (x: number, y: number) => {
    const el = viewport.current!;
    const rect = el.getBoundingClientRect();
    return { x: (x - rect.left) * el.clientWidth / rect.width, y: (y - rect.top) * el.clientHeight / rect.height };
  };
  const zoom = useCallback((factor: number, anchorX: number, anchorY: number, dx = 0, dy = 0) => {
    stopMotion();
    setAnimateCamera(false);
    setCamera(old => {
      const scale = constrain({ ...old, scale: old.scale * factor }).scale;
      return constrain({ ...old, scale, x: anchorX - (anchorX - old.x - dx) * scale / old.scale,
        y: anchorY - (anchorY - old.y - dy) * scale / old.scale });
    });
  }, [constrain, setCamera, stopMotion]);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = el;
      if (!width || !height) return;
      setSize(old => old.width === width && old.height === height ? old : { width, height });
    });
    observer.observe(el);
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (!event.ctrlKey && (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))) {
        stopMotion();
        setAnimateCamera(false);
        panRef.current(-(event.deltaX || event.deltaY));
        return;
      }
      const anchor = localPoint(event.clientX, event.clientY);
      zoomRef.current(Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * .004), anchor.x, anchor.y);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { observer.disconnect(); el.removeEventListener('wheel', wheel); };
  }, [stopMotion]);
  useEffect(() => { fitRef.current(true); }, [pointNodes, selected, recommendedId]);
  const endPointer = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    if (!pointers.current.has(event.pointerId)) return;
    if (!cancelled && pointers.current.size === 1 && !gesture.current.moved) {
      const node = pointNodes.find(n => n.point.id === gesture.current.pointId);
      if (node) {
        if (node.point.id === selected) fitRef.current(true);
        onSelect(node.point);
      }
      else onBackgroundClick?.();
    }
    pointers.current.delete(event.pointerId);
    motion.current.vy = Math.max(-1.2, Math.min(1.2, motion.current.vy));
    motion.current.vx = Math.max(-1.2, Math.min(1.2, motion.current.vx));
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
  const fontSize = Math.min(18, Math.max(12, 11 / camera.scale));
  // A level main line shares a single caption row, including expanded names.
  const flatCaption = Math.min(136, Math.max(60, size.width * .26 - 12));
  const level = groups.reduce((count, group) => count + group.roots.length, 0) <= 3;
  return <div ref={viewport} className="bkl-branch-viewport" data-layout={layout} data-wave={layout === 'wave' || layout === 'tree' || undefined} aria-label="可拖动和缩放的知识点图谱" tabIndex={0}
    onKeyDown={event => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      stopMotion();
      setAnimateCamera(false);
      pan(event.key === 'ArrowLeft' ? 90 : event.key === 'ArrowRight' ? -90 : 0,
        event.key === 'ArrowUp' ? 90 : event.key === 'ArrowDown' ? -90 : 0);
    }}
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
        if (oldDistance > 0) zoom(newDistance / oldDistance, center.x, center.y, dx, dy);
      } else {
        const dx = next.x - previous.x;
        if (Math.hypot(next.x - gesture.current.startX, next.y - gesture.current.startY) > 4) gesture.current.moved = true;
        motion.current.vx = motion.current.vx * 0.4 + dx / dt * 0.6;
        const dy = next.y - previous.y;
        motion.current.vy = motion.current.vy * 0.4 + dy / dt * 0.6;
        if (gesture.current.moved) pan(dx, dy);
      }
      motion.current.time = now;
    }}
    onPointerUp={event => endPointer(event)} onPointerCancel={event => endPointer(event, true)}
    onLostPointerCapture={event => { pointers.current.delete(event.pointerId); }}>
    <div className={`bkl-branch-world${animateCamera ? ' is-focusing' : ''}`} style={{ width: right, height: bottom, transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})` }}>
      <svg width={right} height={bottom} aria-hidden="true" className="bkl-branch-lines">
        <defs>{['order', 'child'].map(kind => <marker key={kind} id={arrow + kind} markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M1 1 L9 5 L1 9" stroke={kind === 'child' ? '#c4b8e2' : '#9376c8'} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </marker>)}</defs>
        {edges.map(edge => {
          const { from: previous, to: node, kind } = edge;
          return <path key={`${kind}-${previous.point.id}-${node.point.id}`} data-edge-kind={kind} data-order-from={previous.point.id} data-order-to={node.point.id}
            markerEnd={'url(#' + arrow + edge.kind + ')'} d={knowledgeEdgePath(edge, layout === 'ring', recommendedId, fontSize, selected)}
            className={`bkl-route-edge is-${kind}${previous.point.id === selected || node.point.id === selected ? ' is-current' : ''}`} fill="none" vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      {pointNodes.map(n => <button key={n.point.id} data-point-id={n.point.id} data-depth={n.depth} data-dense={n.dense} data-label-above={n.labelAbove} data-compact={n.shortName !== undefined || undefined} className={`bkl-branch-point ${n.depth === 0 ? 'is-mainline' : 'is-child'} ${statuses[n.point.id] ?? 'new'} ${selected === n.point.id ? 'is-selected' : ''}`} style={{ left: n.x, top: n.y }} title={n.point.treePath?.length ? [...n.point.treePath, n.point.name].join(' / ') : undefined} aria-label={`${n.point.name}，${statusNames[statuses[n.point.id] ?? 'unknown']}`} aria-pressed={selected === n.point.id} onClick={event => { if (event.detail === 0 && !gesture.current.moved) onSelect(n.point); }} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(n.point); } }}>
        {n.point.id === recommendedId && <span className="bkl-recommend-badge">推荐学习</span>}
        <span className="bkl-gem" aria-hidden="true" style={{ background: 'transparent', color: statusColors[statuses[n.point.id] ?? 'unknown'] ?? statusColors.unknown }}>
          {n.depth === 0 ? <svg className="bkl-node-hexagon" viewBox="0 0 40 44"><path d="M17.5 2.5Q20 1 22.5 2.5L35 9.7Q37.5 11.2 37.5 14V30Q37.5 32.8 35 34.3L22.5 41.5Q20 43 17.5 41.5L5 34.3Q2.5 32.8 2.5 30V14Q2.5 11.2 5 9.7Z" fill="currentColor" stroke="white" strokeWidth="3" strokeLinejoin="round" /><path d="M6 12L20 4L34 12L20 22Z" fill="white" opacity=".18" /><path d="M20 22L34 14V30L20 38Z" fill="#514879" opacity=".09" /></svg> :
            <span className={n.depth === 1 ? 'bkl-node-circle' : 'bkl-node-square'} />}
          {selected === n.point.id && <span className="bkl-route-halo" />}
        </span><span className="bkl-branch-name" title={n.point.name} style={{ fontSize, maxWidth: level && !n.depth ? flatCaption : undefined, transform: n.captionX && selected !== n.point.id ? `translateX(${n.captionX}px)` : undefined }}>{selected === n.point.id ? n.point.name : n.shortName ?? n.point.name}</span>
      </button>)}
    </div>
  </div>;
}
