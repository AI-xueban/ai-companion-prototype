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

export type PositionedKnowledgeNode = { point: Point; depth: number; x: number; y: number };
export type KnowledgeEdge = { from: PositionedKnowledgeNode; to: PositionedKnowledgeNode; kind: 'order' | 'child' };
const step = 164;
const row = 184;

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
  } else if (ring) {
    const children = roots[0].children;
    const radius = Math.max(190, 108 / Math.sin(Math.PI / children.length));
    const center = radius + 100;
    const from = add(roots[0], center, center);
    children.forEach((child, i) => {
      const angle = i * 2 * Math.PI / children.length;
      const to = add(child, center + radius * Math.sin(angle), center - radius * Math.cos(angle), 1);
      edges.push({ from, to, kind: 'child' });
    });
  } else {
    let x = 100;
    // Reserve a column per leaf. Internal nodes sit above the center of their children.
    function place(n: KnowledgeNode, depth: number): PositionedKnowledgeNode {
      const from = add(n, x, 70 + depth * row, depth);
      if (!n.children.length) x += step;
      else {
        const children = n.children.map(c => place(c, depth + 1));
        from.x = (children[0].x + children[children.length - 1].x) / 2;
        children.forEach(to => edges.push({ from, to, kind: 'child' }));
      }
      return from;
    }
    let previous: PositionedKnowledgeNode | undefined;
    for (const root of roots) {
      const to = place(root, 0);
      if (previous) edges.push({ from: previous, to, kind: 'order' });
      previous = to;
    }
  }
  return { nodes, edges, layout };
}

export function bookGraphFocus(nodes: PositionedKnowledgeNode[], edges: KnowledgeEdge[], selected?: string) {
  const current = nodes.find(n => n.point.id === selected) ?? nodes[0];
  if (!current || nodes.length <= 5) return nodes;
  const parent = edges.find(e => e.kind === 'child' && e.to === current)?.from;
  const siblings = parent ? edges.filter(e => e.from === parent && e.kind === 'child').map(e => e.to)
    : nodes.filter(n => n.depth === 0);
  const start = Math.max(0, Math.min(siblings.indexOf(current) - 2, siblings.length - 5));
  const focus = siblings.slice(start, start + 5);
  if (parent) focus.push(parent);
  else if (focus.length < 5) focus.push(...edges.filter(e => e.from === current && e.kind === 'child').slice(0, 5 - focus.length).map(e => e.to));
  return focus;
}

export function knowledgeEdgePath({ from, to, kind }: KnowledgeEdge, ring: boolean, recommended?: string) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const sign = Math.sign(dx);
  if (kind === 'order') {
    if (!dy) return `M${from.x + sign * 32},${from.y} L${to.x - sign * 34},${to.y}`;
    const bend = from.x > 100 ? 108 : -108;
    return `M${from.x + Math.sign(bend) * 32},${from.y} C${from.x + bend},${from.y} ${to.x + bend},${to.y} ${to.x + Math.sign(bend) * 34},${to.y}`;
  }
  const above = (n: PositionedKnowledgeNode) => n.point.id === recommended ? 58 : 34;
  if (ring) {
    const length = Math.hypot(dx, dy);
    const ux = dx / length, uy = dy / length;
    // Leave room for a two-line caption below and a possible badge above.
    const gap = (n: PositionedKnowledgeNode, y: number) =>
      Math.min(76 / Math.abs(ux), (y > 0 ? 88 : above(n)) / Math.abs(y));
    const a = Math.abs(uy) < .25 ? 34 : gap(from, uy);
    const b = Math.abs(uy) < .25 ? 34 : gap(to, -uy);
    return `M${from.x + ux*a},${from.y + uy*a} L${to.x - ux*b},${to.y - uy*b}`;
  }
  const start = from.y + 100, end = to.y - above(to);
  return `M${from.x + sign * 12},${start} L${to.x},${end}`;
}
