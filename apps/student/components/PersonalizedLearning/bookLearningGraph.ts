export type Point = { id: string; name: string; treePath?: string[]; children?: Point[] };
export type Catalog = { id: string; name: string; children: Catalog[]; points: Point[] };
export type KnowledgeNode = { point: Point; children: KnowledgeNode[] };
export type GraphGroup = { catalog: Catalog; points: Point[]; roots: KnowledgeNode[] };


// Match a subsection's named knowledge point, without guessing from point IDs or taxonomy paths.
const catalogTitle = (name: string) => name.replace(/^\s*(?:第[\d一二三四五六七八九十百]+[章节课单元]+\s*|\d+(?:\.\d+)*[.、．]?\s*)/, '').replace(/\s/g, '');

// Confirmed display grouping, also used by editions that flatten subsection Points.
// These are textbook UI relationships, not edges from point2 or prerequisite claims.
const confirmedChildren: Record<string, string[]> = { '22115': ['22116', '22118'] };

/** Mainline order follows the textbook. Branches express textbook grouping, not prerequisites. */
export function buildBookGraph(scope: Catalog): GraphGroup[] {
  const fromPoint = (point: Point): KnowledgeNode => ({ point, children: (point.children ?? []).map(fromPoint) });
  const visit = (node: Catalog, isScope = false): KnowledgeNode[] => {
    const descendants = node.children.flatMap(child => visit(child));
    const own = node.points.map(fromPoint);
    // The selected section is a container. Its named point must not swallow the whole mainline.
    const anchor = (!isScope || !node.children.length)
      ? own.find(n => catalogTitle(n.point.name) === catalogTitle(node.name)) : undefined;
    if (anchor) {
      anchor.children.push(...descendants, ...own.filter(n => n !== anchor));
      return [anchor];
    }
    // The selected directory's explicit Points come first, even when it has subsections.
    // A directory title/ID alone never creates a knowledge point.
    return isScope ? [...own, ...descendants] : [...descendants, ...own];
  };
  const roots: KnowledgeNode[] = [];
  const index = new Map<string, KnowledgeNode>();
  const append = (raw: KnowledgeNode, target: KnowledgeNode[], ancestors: Set<string>) => {
    if (ancestors.has(raw.point.id)) return;
    let node = index.get(raw.point.id);
    if (!node) {
      node = { point: raw.point, children: [] };
      index.set(raw.point.id, node);
      target.push(node);
    }
    const path = new Set([...ancestors, raw.point.id]);
    raw.children.forEach(child => append(child, node!.children, path));
  };
  visit(scope, true).forEach(node => append(node, roots, new Set()));
  Object.entries(confirmedChildren).forEach(([parentId, childIds]) => {
    const parent = index.get(parentId);
    if (!parent) return;
    childIds.forEach(id => {
      const position = roots.findIndex(node => node.point.id === id);
      if (position >= 0) parent.children.push(...roots.splice(position, 1));
    });
  });
  const points: Point[] = [];
  const flatten = (node: KnowledgeNode) => { points.push(node.point); node.children.forEach(flatten); };
  roots.forEach(flatten);
  return points.length ? [{ catalog: scope, points, roots }] : [];
}

export type PositionedKnowledgeNode = { point: Point; depth: number; x: number; y: number };
export type KnowledgeEdge = { from: PositionedKnowledgeNode; to: PositionedKnowledgeNode; kind: 'order' | 'child' };

/** Show the nearest five siblings, keeping textbook order at both ends of a row. */
export function bookGraphFocus(nodes: PositionedKnowledgeNode[], edges: KnowledgeEdge[], selected?: string) {
  const current = nodes.find(node => node.point.id === selected) ?? nodes[0];
  if (!current) return [];
  const parent = edges.find(edge => edge.kind === 'child' && edge.to.point.id === current.point.id)?.from.point.id;
  const siblings = nodes.filter(node => node.depth === current.depth &&
    edges.find(edge => edge.kind === 'child' && edge.to.point.id === node.point.id)?.from.point.id === parent).sort((a, b) => a.x - b.x);
  const index = siblings.findIndex(node => node.point.id === current.point.id);
  const start = Math.max(0, Math.min(index - 2, siblings.length - 5));
  return siblings.slice(start, start + 5);
}

/** Reserve space for every subtree before positioning it, including third and deeper levels. */
export function layoutBookGraph(groups: GraphGroup[]) {
  const nodes: PositionedKnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];
  const roots = groups.flatMap(group => group.roots);
  const mainSpacing = roots.length <= 2 ? 230 : 200;
  const levelSpacing = 180;
  const span = (node: KnowledgeNode): number => Math.max(180, node.children.reduce((sum, child) => sum + span(child), 0));
  let offset = 30;
  let previous: PositionedKnowledgeNode | undefined;
  const place = (node: KnowledgeNode, x: number, y: number, level: number): PositionedKnowledgeNode => {
    const positioned = { point: node.point, depth: level, x, y };
    nodes.push(positioned);
    let childLeft = x - span(node) / 2;
    node.children.forEach(child => {
      const childWidth = span(child);
      const next = place(child, childLeft + childWidth / 2, y + levelSpacing, level + 1);
      edges.push({ from: positioned, to: next, kind: 'child' });
      childLeft += childWidth;
    });
    return positioned;
  };
  roots.forEach(root => {
    const width = Math.max(mainSpacing, span(root));
    const positioned = place(root, offset + width / 2, 45, 0);
    if (previous) edges.push({ from: previous, to: positioned, kind: 'order' });
    previous = positioned;
    offset += width;
  });
  return { nodes, edges };
}

/** Keep straight segments outside the two-line label and use the outside lane for row changes. */
export function knowledgeEdgePath(edge: KnowledgeEdge, nodes: PositionedKnowledgeNode[], selected: string | undefined, fontSize: number) {
  const { from, to, kind } = edge;
  const radius = (node: PositionedKnowledgeNode, end = false) => (node.depth ? 19 : 23) + (selected === node.point.id ? 9 : 0) + (end ? 3 : 0);
  const dx = to.x - from.x, dy = to.y - from.y;
  if (kind === 'child' && dy > 0) {
    // Fan out from separate positions below the caption, as in the approved UI.
    const startX = from.x + Math.max(-54, Math.min(54, dx * .35));
    const startY = from.y + (from.depth ? 27 : 30) + 2 * fontSize * 1.4 + 10;
    const branchX = to.x - startX, branchY = to.y - startY;
    const distance = Math.hypot(branchX, branchY) || 1;
    return `M${startX},${startY} L${to.x - branchX / distance * radius(to, true)},${to.y - branchY / distance * radius(to, true)}`;
  }
  if (kind === 'order' && dy > 0 && Math.abs(dx) < 1 && !nodes.some(node => node !== from && node !== to && Math.abs(node.x - from.x) < 90 && node.y > from.y && node.y < to.y)) {
    const labelBottom = (from.depth ? 27 : 30) + 2 * fontSize * 1.4 + 10;
    return `M${from.x},${from.y + labelBottom} L${to.x},${to.y - radius(to, true)}`;
  }
  if (kind === 'order' && dy !== 0) {
    const left = Math.min(...nodes.map(node => node.x)), right = Math.max(...nodes.map(node => node.x));
    const direction = from.x - left < right - from.x ? -1 : 1;
    const corridor = direction < 0 ? left - 120 : right + 120;
    return `M${from.x + direction * radius(from)},${from.y} L${corridor},${from.y} L${corridor},${to.y} L${to.x + direction * radius(to, true)},${to.y}`;
  }
  if (dy > 0) {
    const labelBottom = (from.depth ? 27 : 30) + 2 * fontSize * 1.4 + 10;
    return `M${from.x},${from.y + labelBottom} L${to.x},${to.y - radius(to, true)}`;
  }
  const distance = Math.hypot(dx, dy) || 1;
  return `M${from.x + dx / distance * radius(from)},${from.y + dy / distance * radius(from)} L${to.x - dx / distance * radius(to, true)},${to.y - dy / distance * radius(to, true)}`;
}

