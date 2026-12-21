import { useEffect, useMemo, useState } from 'react';
import type { SelfTestTreeNode } from '../data/juniorSyncAssessment';
import type { PracticeShortageKind } from '../data/practiceShortageDemo';
import { loadBookStock, selectedStock, selectedPointCoverage, stockBookForTree, type BookStock, type DegreeTotals, type PracticeCoveragePoint } from '../services/questionStock';

export interface QuestionStockState {
  status: 'loading' | 'ready' | 'error';
  counts: DegreeTotals | null;
  coveragePoints?: PracticeCoveragePoint[];
  retry: () => void;
}

export function useQuestionStock(tree: SelfTestTreeNode[], ids: Iterable<string>, demo?: PracticeShortageKind | null): QuestionStockState {
  const bookId = stockBookForTree(tree);
  const [loaded, setLoaded] = useState<BookStock | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const selectionKey = [...ids].sort().join('|');
  useEffect(() => {
    let active = true;
    setFailed(false);
    setLoaded(null);
    if (!bookId) { setFailed(true); return; }
    loadBookStock(bookId, attempt > 0).then(data => { if (active) setLoaded(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [bookId, attempt]);
  const scope = useMemo(() => loaded && loaded.bookId === bookId
    ? selectedStock(tree, selectionKey.split('|').filter(Boolean), loaded) : null,
  [loaded, bookId, tree, selectionKey]);
  const coveragePoints = useMemo(() => loaded && loaded.bookId === bookId
    ? selectedPointCoverage(tree, selectionKey.split('|').filter(Boolean), loaded) : undefined,
  [loaded, bookId, tree, selectionKey]);
  const retry = () => setAttempt(n => n + 1);
  // Existing explicitly named exception chapters continue to demonstrate post-submit failures.
  if (demo) return { status: 'ready', counts: demo === 'empty_bank' ? [0, 0, 0, 0, 0] : [20, 20, 20, 20, 20], retry };
  if (failed || (loaded && loaded.bookId === bookId && !scope?.counts)) return { status: 'error', counts: null, coveragePoints, retry };
  // A parent may have stock outside its selectable leaves. Never offer a band no selected point has.
  const counts = scope?.counts?.map((n, index) => coveragePoints?.length && coveragePoints.every(point => point.counts && point.counts[index] === 0) ? 0 : n) as DegreeTotals | undefined;
  return { status: counts ? 'ready' : 'loading', counts: counts ?? null, coveragePoints, retry };
}
