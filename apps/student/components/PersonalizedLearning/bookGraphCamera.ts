export type GraphCamera = { x: number; y: number; scale: number };
export type GraphBounds = { left: number; top: number; right: number; bottom: number };
export type GraphScreen = GraphBounds & { count: number };

/** Zoom determines the readable screenful; panning never changes its scale. */
export function graphScreensAtScale<T extends GraphScreen>(screens: T[], scale: number, viewport: { width: number; height: number }): T[] {
  for (let count = 5; count >= 1; count--) {
    const row = screens.filter(s => s.count === count);
    if (row.length && row.every((s, i) => {
      const neighbor = row[i + 1] ?? s;
      return (neighbor.right - s.left) * scale <= viewport.width - 32 + 1e-7
        && (s.bottom - s.top) * scale <= viewport.height - 32 + 1e-7;
    })) return row;
  }
  return screens.filter(s => s.count === 1);
}

/** Follow a continuous segment through the union of legal screen regions, never jump to another group. */
export function panGraphCamera(camera: GraphCamera, dx: number, dy: number, screens: GraphBounds[], viewport: { width: number; height: number }): GraphCamera {
  const padding = (size: number) => Math.min(16, size / 4);
  const intervals: [number, number][] = [];
  for (const b of screens) {
    const limits = [
      [camera.x, dx, padding(viewport.width) - b.left * camera.scale, viewport.width - padding(viewport.width) - b.right * camera.scale],
      [camera.y, dy, padding(viewport.height) - b.top * camera.scale, viewport.height - padding(viewport.height) - b.bottom * camera.scale],
    ];
    let start = 0, end = Infinity;
    for (const [origin, delta, min, max] of limits) {
      if (min > max + 1e-7) { end = -1; break; }
      if (Math.abs(delta) < 1e-9) { if (origin < min - 1e-7 || origin > max + 1e-7) end = -1; }
      else { const a = (min - origin) / delta, z = (max - origin) / delta; start = Math.max(start, Math.min(a, z)); end = Math.min(end, Math.max(a, z)); }
    }
    if (end >= start) intervals.push([start, end]);
  }
  intervals.sort((a, b) => a[0] - b[0]);
  let reach = 0;
  for (const [start, end] of intervals) { if (start > reach + 1e-7) break; reach = Math.max(reach, end); }
  const distance = Math.hypot(dx, dy);
  // Ease into the last 48px while remaining strictly inside the legal region.
  const remaining = reach * distance;
  const resistance = Math.min(1, Math.max(0, remaining / 48));
  const t = Math.max(0, Math.min(1, reach, resistance));
  return { ...camera, x: camera.x + dx * t, y: camera.y + dy * t };
}

/** Pick the nearest screenful, then keep that whole group (including labels) visible. */
export function constrainGraphScreen(camera: GraphCamera, screens: GraphBounds[], viewport: { width: number; height: number }): GraphCamera {
  if (!screens.length) return camera;
  let best = constrainGraphCamera(camera, screens[0], viewport);
  let distance = Infinity;
  for (const screen of screens) {
    const candidate = constrainGraphCamera(camera, screen, viewport);
    // Compare actual correction, including zoom, rather than a potentially empty world rectangle.
    const score = (candidate.x - camera.x) ** 2 + (candidate.y - camera.y) ** 2
      + ((candidate.scale - camera.scale) * Math.max(viewport.width, viewport.height)) ** 2;
    if (score < distance) { best = candidate; distance = score; }
  }
  return best;
}

export function graphScaleRange(bounds: GraphBounds, viewport: { width: number; height: number }) {
  const available = (size: number) => Math.max(1, size - Math.min(16, size / 4) * 2);
  const max = Math.min(1, available(viewport.width) / Math.max(1, bounds.right - bounds.left), available(viewport.height) / Math.max(1, bounds.bottom - bounds.top));
  return { min: Math.min(0.3, max), max };
}

/** Every node stays inside the viewport; unused space remains available for panning. */
export function constrainGraphCamera(camera: GraphCamera, bounds: GraphBounds, viewport: { width: number; height: number }): GraphCamera {
  const range = graphScaleRange(bounds, viewport);
  const scale = Math.max(0.001, Math.min(range.max, camera.scale));
  const constrainAxis = (offset: number, start: number, end: number, size: number) => {
    const padding = Math.min(16, size / 4);
    return Math.max(padding - start * scale, Math.min(size - padding - end * scale, offset));
  };
  return { scale, x: constrainAxis(camera.x, bounds.left, bounds.right, viewport.width), y: constrainAxis(camera.y, bounds.top, bounds.bottom, viewport.height) };
}
