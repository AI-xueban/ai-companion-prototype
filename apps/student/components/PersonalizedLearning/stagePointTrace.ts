import type { PointTree } from './pointTrace';
import type { Point } from './bookLearningGraph';
import type { PointStatus } from '../../services/bookKnowledgeProgress';

export type StageTracePoint = Point & { parentId?: string; previousId?: string; childIds: string[]; isLeaf: boolean };
export type StageTraceIndex = Record<string, StageTracePoint>;
export type StageTraceNode = {
  point: StageTracePoint; relation: 'previous' | 'child'; boundary: boolean;
  children: StageTraceNode[];
};
export function buildStagePointIndex(roots: PointTree[]): StageTraceIndex {
  const index: StageTraceIndex = {};
  const visit = (nodes: PointTree[], parentId?: string, treePath: string[] = []) => {
    nodes.forEach((node, i) => {
      index[node.id] = { id: node.id, name: node.name, parentId, treePath,
        previousId: nodes[i - 1]?.id, childIds: node.children.map(n => n.id), isLeaf: !node.children.length };
      visit(node.children, node.id, [...treePath, node.name]);
    });
  };
  visit(roots);
  return index;
}

/** Previous siblings form the route; only weak children are entered, with no traversal through a non-weak child. */
export function buildStageTrace(index: StageTraceIndex, originId: string, status: (id: string) => PointStatus): StageTraceNode[] {
  const origin = index[originId];
  if (!origin) return [];
  const descend = (parent: StageTracePoint, seen: Set<string>): StageTraceNode[] => parent.childIds.flatMap(id => {
    const child = index[id];
    if (!child || seen.has(id) || status(id) !== 'weak') return [];
    return [{ point: child, relation: 'child' as const, boundary: false,
      children: descend(child, new Set([...seen, id])) }];
  });
  if (!origin.isLeaf) return descend(origin, new Set([origin.id]));
  const nodes: StageTraceNode[] = [], seen = new Set([originId]);
  let previous = origin.previousId ? index[origin.previousId] : undefined;
  while (previous && previous.parentId === origin.parentId && !seen.has(previous.id)) {
    seen.add(previous.id);
    const boundary = status(previous.id) !== 'weak';
    nodes.push({ point: previous, relation: 'previous', boundary,
      children: boundary ? [] : descend(previous, new Set(seen)) });
    if (boundary) break;
    previous = previous.previousId ? index[previous.previousId] : undefined;
  }
  return nodes;
}

export function flattenStageTrace(nodes: StageTraceNode[]): StageTraceNode[] {
  return nodes.flatMap(n => [n, ...flattenStageTrace(n.children)]);
}
