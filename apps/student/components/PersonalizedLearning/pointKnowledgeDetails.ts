export type PointKnowledgeDetails = { desc: string; counts: number[] };

export function getPointDifficulty(details?: PointKnowledgeDetails) {
  const counts = Array.from({ length: 5 }, (_, index) => {
    const count = Number(details?.counts[index]);
    return Number.isFinite(count) && count > 0 ? count : 0;
  });
  const total = counts.reduce((sum, count) => sum + count, 0);
  const largestCount = Math.max(...counts);
  // Use the most represented difficulty; ties go to the harder level.
  const stars = total ? counts.lastIndexOf(largestCount) + 1 : null;
  return { counts, total, stars };
}
