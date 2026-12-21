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

// The bend is the interior angle between two consecutive main-line segments.
// Reserve a readable chord at tablet size even if the graph must be panned.
function mainlineSpacing(count: number, width: number, height: number) {
  const angle = count <= 3 ? 180 : count <= 5 ? 180 - (count - 3) * 15
    : count <= 8 ? 150 - (count - 5) * 10 : Math.max(100, 120 - (count - 8) * 5);
  const slope = (180 - angle) * Math.PI / 360;
  const ratio = Math.max(.16, .26 - Math.max(0, count - 3) * .01);
  // Two steps separate captions on the same side (136px selected, 115px normal).
  const length = Math.min(width * .26, Math.max(width * ratio, 70 / Math.cos(slope), 84));
  const rise = Math.min(height * .3, length * Math.sin(slope));
  return { pitch: Math.sqrt(length ** 2 - rise ** 2), rise };
}

export function layoutBookGraph(groups: GraphGroup[], width = 440, height = 360) {
  const nodes: PositionedKnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];
  const roots = groups.flatMap(g => g.roots);
  const flat = roots.every(n => !n.children.length);
  const ring = roots.length === 1 && roots[0].children.length >= 6 &&
    roots[0].children.every(c => !c.children.length);
  const { pitch, rise } = mainlineSpacing(roots.length, width, height);
  const layout = flat ? (rise ? 'wave' : 'line') : ring ? 'ring' : 'tree';
  function add(n: KnowledgeNode, x: number, y: number, depth = 0) {
    const item = { point: n.point, x, y, depth };
    nodes.push(item);
    return item;
  }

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
      // Keep deeper subtrees in their own horizontal lanes.
      // Size adjacent lanes independently. A long name at one end should not
      // stretch the entire fan, or determine the length of its middle spoke.
      const leaves = children.every(c => !c.extent);
      const widths = children.map(c => leaves
        ? Math.min(136, Math.max(56, c.from.point.name.length * 18 + 8)) : 0);
      let cursor = 0;
      const offsets = children.map((child, i) => {
        const offset = cursor - child.left + widths[i] / 2;
        cursor = offset + child.right + widths[i] / 2 + (leaves ? 10 : step);
        return offset;
      });
      const mid = (children.length - 1) / 2;
      const center = leaves ? (offsets[Math.floor(mid)] + offsets[Math.ceil(mid)]) / 2
        : (offsets[0] + offsets.at(-1)!) / 2;
      const outward = depth || roots.length < 2 ? 0 : roots[0] === n ? -1 : roots.at(-1) === n ? 1 : 0;
      const shift = children.length === 1 ? 0 : outward * 32;
      const baseline = row - Math.min(...children.map(c => c.top));
      // Reserve a caption and recommendation badge in the middle. The outer
      // points can sit higher since their arrows pass beside the caption.
      const middleY = n.point.name.length > 6 ? 152 : 128;
      children.forEach((child, i) => {
        const dx = offsets[i] - center;
        const t = (i - mid) / Math.max(1, mid);
        const dy = leaves ? middleY - (children.length >= 4 ? 48 : 28) * t * t : baseline;
        for (const p of child.items) {
          p.x += dx + shift;
          p.y += dy;
        }
      });
    }
    for (const child of children) edges.push({ from, to: child.from, kind: 'child', radial });
    const items = nodes.slice(start);
    return { from, items, left: Math.min(...items.map(p => p.x)), right: Math.max(...items.map(p => p.x)),
      top: Math.min(...items.map(p => p.y)), extent: Math.max(...items.map(p => Math.hypot(p.x, p.y))) };
  }
  const branches = roots.map(n => branch(n, 0));
  let x = 100;
  branches.forEach((b, i) => {
    const prev = branches[i - 1];
    const crest = i % 2 === 1;
    const count = roots[i].children.length;
    // Reserve a lane below the main line for each small branch, including crests.
    const below = count >= 1 && count <= 5;
    const y = crest ? -rise : 0;
    if (!prev) x -= b.left;
    else {
      // Only widen the interval occupied by the two facing subtrees.
      const span = prev.right - b.left;
      const radial = roots[i - 1].children.length >= 6 || roots[i].children.length >= 6;
      const clearance = radial ? step : 144;
      const adjacentBranches = count > 0 && roots[i - 1].children.length > 0;
      const gap = Math.max(pitch, span || adjacentBranches ? span + clearance : 0,
        radial ? rise / Math.tan(10 * Math.PI / 180) : 0);
      x += gap;
      edges.push({ from: prev.from, to: b.from, kind: 'order' });
    }
    for (const p of b.items) {
      p.x += x;
      // Only the parent follows the wave. Its children start from the lower
      // baseline, so their labels clear the adjacent main-line segments.
      if (!below || p === b.from) p.y += y;
      if (crest && rise && p === b.from && count <= 5) p.labelAbove = true;
    }
  });
  const top = Math.min(0, ...nodes.map(n => n.y));
  for (const n of nodes) n.y += 104 - top;
  return { nodes, edges, layout };
}

export function bookGraphFocus(nodes: PositionedKnowledgeNode[], edges: KnowledgeEdge[], selected?: string) {
  const current = nodes.find(n => n.point.id === selected) ?? nodes[0];
  if (!current || nodes.length <= 5 || (nodes.length === 6 && nodes.filter(n => n.depth === 1).length === 5)) return nodes;
  const parent = edges.find(e => e.kind === 'child' && e.to === current)?.from;
  const hub = edges.find(e => e.radial && e.from === current)?.from
    ?? edges.find(e => e.radial && e.to === current)?.from;
  if (hub) return [hub, ...edges.filter(e => e.from === hub && e.radial).map(e => e.to)];
  const siblings = parent ? edges.filter(e => e.from === parent && e.kind === 'child').map(e => e.to)
    : nodes.filter(n => n.depth === 0);
  const start = Math.max(0, Math.min(siblings.indexOf(current) - 2, siblings.length - 5));
  const focus = siblings.slice(start, start + 5);
  if (parent) focus.push(parent);
  else {
    const children = edges.filter(e => e.from === current && e.kind === 'child');
    const limit = children.length === 1 ? 1 : 5 - focus.length;
    focus.push(...children.slice(0, limit).map(e => e.to));
  }
  return focus;
}

export function knowledgeEdgePath({ from, to, kind, radial }: KnowledgeEdge, ring: boolean, recommended?: string, fontSize = 14, selected?: string) {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (kind === 'order') {
    const length = Math.hypot(dx, dy);
    const ux = dx / length, uy = dy / length;
    return `M${from.x + ux * 28},${from.y + uy * 28} L${to.x - ux * 30},${to.y - uy * 30}`;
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
  const direction = Math.sign(dy);
  // Intersect the outgoing ray with the caption box, leaving room for the arrowhead.
  const textWidth = from.point.name.length * fontSize;
  const expanded = from.point.id === selected;
  const lines = Math.ceil(textWidth / (expanded ? 128 : 107));
  const badge = from.labelAbove && from.point.id === recommended ? 30 : 0;
  const label = Math.min(76, textWidth / 2 + 12);
  const vertical = (from.depth ? 19 : 30) + (expanded ? lines : Math.min(2, lines)) * fontSize * 1.4 + badge + 10;
  const length = Math.hypot(dx, dy);
  const end = 1 - (direction < 0 ? 18 : above(to)) / length;
  const start = from.labelAbove && dy > 0 ? 30 / length
    : Math.min(vertical / Math.abs(dy), label / Math.abs(dx), end - 14 / length);
  return `M${from.x + dx * start},${from.y + dy * start} L${from.x + dx * end},${from.y + dy * end}`;
}
