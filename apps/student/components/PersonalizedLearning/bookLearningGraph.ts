export type Point = { id: string; name: string; treePath?: string[]; children?: Point[] };
export type Catalog = { id: string; name: string; children: Catalog[]; points: Point[] };
export type KnowledgeNode = { point: Point; children: KnowledgeNode[] };
export type GraphGroup = { catalog: Catalog; points: Point[]; roots: KnowledgeNode[] };


export function catalogPath(nodes: Catalog[], id?: string): Catalog[] {
  if (!id) return [];
  for (const node of nodes) {
    if (node.id === id) return [node];
    const path = catalogPath(node.children, id);
    if (path.length) return [node, ...path];
  }
  return [];
}

export function initialSection(chapters: Catalog[], savedId?: string) {
  const saved = catalogPath(chapters, savedId).at(-1);
  if (saved && !saved.children.length) return saved;
  let fallback: Catalog | undefined;
  function firstMapped(node: Catalog, inherited: boolean): Catalog | undefined {
    const hasPoints = inherited || node.points.length > 0;
    if (!node.children.length) {
      fallback ??= node;
      return hasPoints ? node : undefined;
    }
    for (const child of node.children) {
      const leaf = firstMapped(child, hasPoints);
      if (leaf) return leaf;
    }
  }
  for (const chapter of chapters) {
    const leaf = firstMapped(chapter, false);
    if (leaf) return leaf;
  }
  return fallback;
}

// Only direct points along this exact path participate. Index before linking
// so that a parent can occur after its children or be absent from this book.
export function buildBookGraph(path: Catalog[]): GraphGroup[] {
  const catalog = path.at(-1);
  if (!catalog || catalog.children.length) return [];
  const index = new Map<string, KnowledgeNode>();
  for (const section of path) {
    for (const point of section.points) {
      if (!index.has(point.id)) index.set(point.id, { point, children: [] });
    }
  }
  const roots: KnowledgeNode[] = [];
  const points: Point[] = [];
  for (const id of [...index.keys()].sort()) {
    const node = index.get(id)!;
    let parent = id.slice(0, -1);
    while (parent && !index.has(parent)) parent = parent.slice(0, -1);
    (index.get(parent)?.children ?? roots).push(node);
    points.push(node.point);
  }
  return points.length ? [{ catalog, points, roots }] : [];
}

/** Learn each branch's children before its parent; preserve sibling code order. */
export function bookLearningOrder(groups: GraphGroup[]): Point[] {
  const result: Point[] = [];
  const seen = new Set<string>();
  const visit = (node: KnowledgeNode) => {
    if (seen.has(node.point.id)) return;
    seen.add(node.point.id);
    node.children.forEach(visit);
    result.push(node.point);
  };
  groups.forEach(group => group.roots.forEach(visit));
  return result;
}

export type PositionedKnowledgeNode = { point: Point; shortName?: string; dense?: boolean; labelAbove?: boolean; captionX?: number; depth: number; x: number; y: number };
export type KnowledgeEdge = { from: PositionedKnowledgeNode; to: PositionedKnowledgeNode; kind: 'order' | 'child'; radial?: boolean };
const step = 164;
const row = 184;

// At an endpoint only the side facing the next main-line node needs a gap.
function endpointFan(count: number, spread: number, openRight: boolean) {
  const limit = 148;
  const step = (count > 10 ? .84 : .96) * 2 * limit / (count - 1);
  const radians = Math.PI / 180;
  const width = 84 + 2 * spread, height = 114 + 2 * spread;
  const centered = count % 2 === 1;
  const slots = Math.ceil((count + Number(centered)) / 2);
  let radius = Math.max(200, spread * 2 + 200);
  for (;;) {
    const half: number[] = [];
    for (let deg = centered ? 0 : step / 2; deg <= limit; deg += step / 32) {
      const angle = deg * radians;
      const prev = half.at(-1);
      if (prev === undefined) {
        if (deg && 2 * radius * Math.sin(angle) < height) continue;
      } else if (radius * (Math.cos(prev) - Math.cos(angle)) < width &&
                 radius * Math.abs(Math.sin(prev) - Math.sin(angle)) < height) continue;
      half.push(angle);
      if (half.length === slots) break;
      deg += step * 31 / 32;
    }
    if (half.length === slots) {
      const axis = openRight ? Math.PI / 2 : 3 * Math.PI / 2;
      const angles = half.flatMap(a => a ? [axis - a, axis + a] : [axis]);
      return { radius, angles };
    }
    radius *= 1.025;
  }
}

// Alternate near/far points clockwise. Reserve only the occupied main-line sides.
function staggeredFan(count: number, left: boolean, right: boolean) {
  const half = Math.ceil(count / 2);
  const angles: number[] = [];
  let pitch: number;
  if (left && right) {
    const arc = 118 * Math.PI / 180;
    pitch = arc / (half - 1);
    for (const axis of [0, Math.PI]) {
      const size = axis ? half : count - half;
      for (let i = 0; i < size; i++) angles.push(axis - arc / 2 + arc * i / (size - 1));
    }
  } else if (left || right) {
    const axis = left ? Math.PI / 2 : -Math.PI / 2;
    pitch = (150 * Math.PI / 180) / Math.floor(count / 2);
    for (let i = 0; i < count; i++) angles.push(axis + (i - (left ? half - 1 : Math.floor(count / 2))) * pitch);
  } else {
    // With an odd count leave the extra slot at the seam between two outer nodes.
    pitch = Math.PI / half;
    for (let i = 0; i < count; i++) angles.push(i * pitch);
  }
  // Every other point shares a radius. Its chord must clear a two-line label.
  const inner = Math.max(200, 58 / Math.sin(pitch));
  const ordered = angles.map(a => (a + 2 * Math.PI) % (2 * Math.PI)).sort((a,b) => a-b);
  // Tighten the stagger as long as adjacent 74 × 86 caption boxes stay separate.
  const positions = (gap: number) => ordered.map((angle,i) => ({
    angle, radius: inner + (i % 2 ? 0 : gap),
  }));
  const compact = positions(80);
  const overlaps = compact.some(({angle,radius},i) => {
    const next = compact[(i+1) % count];
    return Math.abs(radius * Math.sin(angle) - next.radius * Math.sin(next.angle)) < 74 &&
      Math.abs(radius * Math.cos(angle) - next.radius * Math.cos(next.angle)) < 86;
  });
  const points = overlaps ? positions(90) : compact;
  // On the open side, tuck the two nearest inner points towards the axis.
  // Their two-line captions then fit between the outward rays.
  if (left !== right) {
    const axis = left ? Math.PI / 2 : 3 * Math.PI / 2;
    for (const p of points) {
      const delta = p.angle - axis;
      if (p.radius === inner && Math.abs(delta) <= Math.PI / 10 && Math.abs(delta) > .001) {
        p.angle = axis + Math.sign(delta) * Math.asin(44 / inner);
      }
    }
  }
  return points;
}

export function layoutBookGraph(groups: GraphGroup[]) {
  const nodes: PositionedKnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];
  const roots = groups.flatMap(g => g.roots);
  const flat = roots.every(n => !n.children.length);
  const ring = roots.length === 1 && roots[0].children.length >= 6 &&
    roots[0].children.every(c => !c.children.length);
  const layout = flat ? (roots.length > 10 ? 'snake' : 'line') : ring ? 'ring' : 'tree';
  function add(n: KnowledgeNode, x: number, y: number, depth = 0) {
    const item = { point: n.point, x, y, depth };
    nodes.push(item);
    return item;
  }
  if (flat) {
    roots.forEach((n, i) => {
      const line = layout === 'snake' ? Math.floor(i / 5) : 0;
      const col = layout === 'line' ? i : line % 2 ? 4 - i % 5 : i % 5;
      const item = add(n, 100 + col * step, 70 + line * row);
      if (i) edges.push({ from: nodes[i - 1], to: item, kind: 'order' });
    });
  } else {
    // Build each branch around its own origin, then align roots on the main line.
    function branch(n: KnowledgeNode, depth: number): { from: PositionedKnowledgeNode; items: PositionedKnowledgeNode[]; left: number; right: number; top: number; extent: number } {
      const start = nodes.length;
      const from = add(n, 0, 0, depth);
      const children = n.children.map(child => branch(child, depth + 1));
      const radial = children.length >= 6;
      if (radial) {
        // Leave horizontal corridors for the main line, and a vertical one
        // for an incoming parent edge when the ring is below the main line.
        const count = children.length;
        const spread = Math.max(...children.map(c => c.extent));
        const largerHalf = Math.ceil(count / 2);
        // Keep distinctive suffixes visible when siblings share a topic prefix.
        const labels = children.map(({from}) => {
          const name = from.point.name;
          const split = name.indexOf('_');
          if (split <= 0) return name;
          const prefix = name.slice(0, split + 1);
          return children.some(c => c.from !== from && c.from.point.name.startsWith(prefix))
            ? name.slice(split + 1) || name : name;
        });
        children.forEach(({from}, i) => {
          from.shortName = labels.indexOf(labels[i]) === labels.lastIndexOf(labels[i]) ? labels[i] : from.point.name;
        });
        // Space captions horizontally along a shallow arc. Narrowing the fan
        // then needs only the label width, not a full diagonal per child.
        const halfAngle = Math.min(59, 42 + (largerHalf - 4) * 3) * Math.PI / 180;
        // Nested fans can rotate with their parent, so reserve the diagonal there.
        const spacing = (depth ? 140 : 84) + 2 * spread;
        const halfWidth = (largerHalf - 1) * spacing / 2;
        const atEnd = !depth && roots.length > 1 && (roots[0] === n || roots.at(-1) === n);
        const dense = !depth && count >= 12 && !spread;
        const staggered = dense ? staggeredFan(count, roots[0] !== n, roots.at(-1) !== n) : undefined;
        if (dense) children.forEach(c => { c.from.dense = true; });
        const endpoint = atEnd && !dense ? endpointFan(count, spread, roots.at(-1) === n) : undefined;
        const baseRadius = endpoint?.radius ?? (ring
          ? Math.max(200, 70 / Math.sin(Math.PI / count))
          : Math.max(200, halfWidth / Math.sin(halfAngle), Math.hypot(halfWidth, spread + 105)));
        const angles: number[] = endpoint?.angles ?? [];
        if (!dense && !endpoint && !ring) for (const half of [0, 1]) {
          const total = half ? largerHalf : count - largerHalf;
          const width = (total - 1) * spacing / 2;
          for (let j = 0; j < total; j++) {
            const x = width * (2 * j / (total - 1) - 1);
            angles.push(half * Math.PI + Math.asin(x / baseRadius));
          }
        }
        const rotation = depth ? Math.PI / 2 : 0;
        const ordered = angles.map(a => (a + rotation + Math.PI * 2) % (Math.PI * 2)).sort((a,b) => a-b);
        children.forEach((child, i) => {
          const angle = staggered?.[i].angle ?? (ring ? i * 2 * Math.PI / count : ordered[i]);
          const radius = staggered?.[i].radius ?? baseRadius;
          const sin = Math.sin(angle), cos = Math.cos(angle);
          if (dense && cos > 1e-6) child.from.labelAbove = true;
          // Move diagonal inner captions away from the next outer spoke.
          if (dense && i % 2 && Math.abs(sin) > .45 && Math.abs(sin) < .86) {
            child.from.captionX = Math.sign(sin) * 14;
          }
          // Descendants extend away from the hub. Text stays upright.
          for (const p of child.items) {
            const { x, y } = p;
            p.x = -x * cos + (radius + y) * sin;
            p.y = -x * sin - (radius + y) * cos;
          }
        });
      } else if (children.length) {
        let cursor = 0;
        const offsets = children.map(child => {
          const offset = cursor - child.left;
          cursor = offset + child.right + step;
          return offset;
        });
        const center = (offsets[0] + offsets[offsets.length - 1]) / 2;
        const baseline = row - Math.min(...children.map(c => c.top));
        children.forEach((child,i) => {
          for (const p of child.items) {
            p.x += offsets[i] - center;
            p.y += baseline;
          }
        });
      }
      for (const child of children) edges.push({ from, to: child.from, kind: 'child', radial });
      const items = nodes.slice(start);
      return { from, items, left: Math.min(...items.map(p => p.x)), right: Math.max(...items.map(p => p.x)),
        top: Math.min(...items.map(p => p.y)), extent: Math.max(...items.map(p => Math.hypot(p.x, p.y))) };
    }
    const branches = roots.map(n => branch(n, 0));
    const baseline = 70 - Math.min(...branches.map(b => b.top));
    let cursor = 100;
    branches.forEach((b, i) => {
      const offset = cursor - b.left;
      for (const p of b.items) { p.x += offset; p.y += baseline; }
      cursor = offset + b.right + step;
      if (i) edges.push({ from: branches[i - 1].from, to: b.from, kind: 'order' });
    });
  }
  return { nodes, edges, layout };
}

export function bookGraphFocus(nodes: PositionedKnowledgeNode[], edges: KnowledgeEdge[], selected?: string) {
  const current = nodes.find(n => n.point.id === selected) ?? nodes[0];
  if (!current || nodes.length <= 5) return nodes;
  const parent = edges.find(e => e.kind === 'child' && e.to === current)?.from;
  const hub = edges.find(e => e.radial && e.from === current)?.from
    ?? edges.find(e => e.radial && e.to === current)?.from;
  if (hub) return [hub, ...edges.filter(e => e.from === hub && e.radial).map(e => e.to)];
  const siblings = parent ? edges.filter(e => e.from === parent && e.kind === 'child').map(e => e.to)
    : nodes.filter(n => n.depth === 0);
  const start = Math.max(0, Math.min(siblings.indexOf(current) - 2, siblings.length - 5));
  const focus = siblings.slice(start, start + 5);
  if (parent) focus.push(parent);
  else if (focus.length < 5) focus.push(...edges.filter(e => e.from === current && e.kind === 'child').slice(0, 5 - focus.length).map(e => e.to));
  return focus;
}

export function knowledgeEdgePath({ from, to, kind, radial }: KnowledgeEdge, ring: boolean, recommended?: string) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const sign = Math.sign(dx);
  if (kind === 'order') {
    if (!dy) return `M${from.x + sign * 32},${from.y} L${to.x - sign * 34},${to.y}`;
    const bend = from.x > 100 ? 108 : -108;
    return `M${from.x + Math.sign(bend) * 32},${from.y} C${from.x + bend},${from.y} ${to.x + bend},${to.y} ${to.x + Math.sign(bend) * 34},${to.y}`;
  }
  const above = (n: PositionedKnowledgeNode) => n.point.id === recommended ? 58 : 34;
  if (ring || radial) {
    const length = Math.hypot(dx, dy);
    const ux = dx / length, uy = dy / length;
    // Leave room for a two-line caption below and a possible badge above.
    const gap = (n: PositionedKnowledgeNode, y: number) =>
      Math.min(76 / Math.abs(ux), (y > 0 ? 88 : above(n)) / Math.abs(y));
    const a = Math.abs(uy) < .25 ? 34 : gap(from, uy);
    // Dense captions face away from the hub. Leave 6px beyond the 10px dot.
    const b = to.dense ? 16 : Math.abs(uy) < .25 ? 34 : gap(to, -uy);
    return `M${from.x + ux*a},${from.y + uy*a} L${to.x - ux*b},${to.y - uy*b}`;
  }
  const start = from.y + 100, end = to.y - above(to);
  return `M${from.x + sign * 12},${start} L${to.x},${end}`;
}
