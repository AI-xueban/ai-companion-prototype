import type { SelfTestTreeNode } from '../data/juniorSyncAssessment';
import manifest from '../data/questionStockManifest.json';

/** The supplied QuesCount snapshot, ordered by DegreeID 11 through 15. */
export type DegreeTotals = [number, number, number, number, number];
export interface BookStock {
  bookId: string;
  counts: Record<string, DegreeTotals>;
}
export interface PracticeCoveragePoint {
  /** Known inventory when counts is the student's unseen count; never infer it from practice times. */
  inventoryCounts?: DegreeTotals;
  id: string;
  title: string;
  chapter?: string;
  counts: DegreeTotals | null;
  /** All selected catalogue placements of the same point, within this book. */
  sourceIds?: string[];
  pointNo?: string;
}
export interface PracticeCoverageSnapshot {
  difficultyLevel: number;
  included: { id: string; title: string }[];
  omitted: { id: string; title: string }[];
}
const validCounts = (counts?: DegreeTotals): counts is DegreeTotals => Boolean(counts
  && counts.length === 5 && counts.every(n => Number.isInteger(n) && n >= 0));

/** Coverage always expands to leaves; a parent total cannot prove its points have questions. */
export function selectedPointCoverage(tree: SelfTestTreeNode[], selectedIds: Iterable<string>, stock: BookStock): PracticeCoveragePoint[] {
  const selected = new Set(selectedIds);
  const points = new Map<string, PracticeCoveragePoint>();
  const known = new Set<string>();
  const visit = (node: SelfTestTreeNode, inherited = false, chapter = node.title) => {
    known.add(node.id);
    const active = inherited || selected.has(node.id);
    if (node.children?.length) { node.children.forEach(child => visit(child, active, chapter)); return; }
    if (!active) return;
    const pointNo = node.kind === 'knowledge' && node.id.includes('::') ? node.id.split('::').pop() : undefined;
    const key = pointNo ? `point:${pointNo}` : node.id;
    const raw = stock.counts[node.id];
    const counts = validCounts(raw) ? raw : null;
    const existing = points.get(key);
    if (existing) {
      existing.sourceIds!.push(node.id);
      if (!counts || !existing.counts || counts.some((n, i) => n !== existing.counts![i])) existing.counts = null;
    } else points.set(key, { id: node.id, title: node.title, chapter, counts, sourceIds: [node.id], pointNo });
  };
  tree.forEach(node => visit(node));
  selected.forEach(id => { if (!known.has(id)) points.set(id, { id, title: '所选内容', counts: null, sourceIds: [id] }); });
  return [...points.values()];
}

/** Returns only the confirmed difficulty's scopes; it never changes the user's original selection. */
export function coveredPracticeScope(points: PracticeCoveragePoint[], difficultyLevel: number) {
  if (difficultyLevel < 1 || difficultyLevel > 5 || points.some(point => !point.counts)) return null;
  const included = points.filter(point => point.counts![difficultyLevel - 1] > 0);
  if (!included.length) return null;
  const omitted = points.filter(point => point.counts![difficultyLevel - 1] === 0);
  const brief = (point: PracticeCoveragePoint) => ({ id: point.id, title: point.title });
  return {
    selectedIds: included.map(point => point.id),
    pointNos: included.flatMap(point => point.pointNo ? [point.pointNo] : []),
    coverage: { difficultyLevel, included: included.map(brief), omitted: omitted.map(brief) } as PracticeCoverageSnapshot,
  };
}
export const STOCK_BOOKS = manifest.books;
const chapterBooks = manifest.chapters as Record<string, string>;
const pending = new Map<string, Promise<BookStock>>();

export function stockBookForTree(tree: SelfTestTreeNode[]): string | undefined {
  return tree.map(node => chapterBooks[node.id]).find(Boolean);
}

export function loadBookStock(bookId: string, refresh = false): Promise<BookStock> {
  if (refresh) pending.delete(bookId);
  if (!pending.has(bookId)) {
    const request = fetch(new URL(`question-stock/${bookId}.json`, window.location.href))
      .then(async response => {
        if (!response.ok) throw new Error('题量数据加载失败');
        const data = await response.json() as BookStock;
        if (data.bookId !== bookId || !data.counts) throw new Error('题量数据不匹配');
        return data;
      })
      .catch(error => { pending.delete(bookId); throw error; });
    pending.set(bookId, request);
  }
  return pending.get(bookId)!;
}

/** Collapse complete subtrees before summing; counts across distinct scopes are reference upper bounds. */
export function selectedStock(tree: SelfTestTreeNode[], selectedIds: Iterable<string>, stock: BookStock) {
  const selected = new Set(selectedIds);
  const totals: DegreeTotals = [0, 0, 0, 0, 0];
  const countedPoints = new Set<string>();
  let ranges = 0;
  let missing = false;
  const known = new Set<string>();
  const index = (node: SelfTestTreeNode) => { known.add(node.id); node.children?.forEach(index); };
  tree.forEach(index);
  if ([...selected].some(id => !known.has(id))) missing = true;
  const isCovered = (node: SelfTestTreeNode): boolean => selected.has(node.id)
    || Boolean(node.children?.length && node.children.every(isCovered));
  const add = (node: SelfTestTreeNode) => {
    const counts = stock.counts[node.id];
    if (!validCounts(counts)) {
      missing = true;
      return;
    }
    const pointNo = node.kind === 'knowledge' && node.id.includes('::') ? node.id.split('::').pop() : undefined;
    if (pointNo && countedPoints.has(pointNo)) return;
    if (pointNo) countedPoints.add(pointNo);
    counts.forEach((n, i) => { totals[i] += n; });
    ranges += 1;
  };
  const visit = (node: SelfTestTreeNode) => {
    if (isCovered(node) && stock.counts[node.id]) add(node);
    else if (node.children?.length) node.children.forEach(visit);
    else if (selected.has(node.id)) add(node);
  };
  tree.forEach(visit);
  return { counts: ranges && !missing ? totals : null, reference: true, ranges };
}

export function questionLimits(available: number | null, maximum = 20) {
  if (available === null || !Number.isFinite(available) || available <= 0) return { min: 0, max: 0 };
  const max = Math.min(Math.floor(available), maximum);
  return { min: max < 5 ? 1 : 5, max };
}
