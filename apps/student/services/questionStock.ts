import type { SelfTestTreeNode } from '../data/juniorSyncAssessment';
import manifest from '../data/questionStockManifest.json';

/** The supplied QuesCount snapshot, ordered by DegreeID 11 through 15. */
export type DegreeTotals = [number, number, number, number, number];
export interface BookStock {
  bookId: string;
  counts: Record<string, DegreeTotals>;
}
export const STOCK_BOOKS = manifest.books;
const chapterBooks = manifest.chapters as Record<string, string>;
const pending = new Map<string, Promise<BookStock>>();

export function stockBookForTree(tree: SelfTestTreeNode[]): string | undefined {
  return tree.map(node => chapterBooks[node.id]).find(Boolean);
}

export function loadBookStock(bookId: string): Promise<BookStock> {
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
    if (!counts || counts.length !== 5 || counts.some(n => !Number.isInteger(n) || n < 0)) {
      missing = true;
      return;
    }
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
