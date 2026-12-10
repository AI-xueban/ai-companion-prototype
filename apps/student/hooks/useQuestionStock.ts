import { useEffect, useMemo, useState } from 'react';
import type { SelfTestTreeNode } from '../data/juniorSyncAssessment';
import type { PracticeShortageKind } from '../data/practiceShortageDemo';
import { loadBookStock, selectedStock, stockBookForTree, type BookStock, type DegreeTotals } from '../services/questionStock';

export interface QuestionStockState {
  status: 'loading' | 'ready' | 'error';
  counts: DegreeTotals | null;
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
    loadBookStock(bookId).then(data => { if (active) setLoaded(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [bookId, attempt]);
  const scope = useMemo(() => loaded?.bookId === bookId
    ? selectedStock(tree, selectionKey.split('|').filter(Boolean), loaded) : null,
  [loaded, bookId, tree, selectionKey]);
  const retry = () => setAttempt(n => n + 1);
  // Existing explicitly named exception chapters continue to demonstrate post-submit failures.
  if (demo) return { status: 'ready', counts: demo === 'empty_bank' ? [0, 0, 0, 0, 0] : [20, 20, 20, 20, 20], retry };
  if (failed || (loaded?.bookId === bookId && !scope?.counts)) return { status: 'error', counts: null, retry };
  return { status: scope?.counts ? 'ready' : 'loading', counts: scope?.counts ?? null, retry };
}
