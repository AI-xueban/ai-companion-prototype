export const traceRecommendationDemo: Partial<Record<string, Readonly<Record<string, number>>>> = {
  // 人教版数学九下 26.2，反比例函数的应用及其三个下级点。
  '223ga': {
    '223ga1': 0.70,
    '223ga2': 1.20,
    '223ga3': 2.45,
  },
};

/** Stable display-only weights for every point in the loaded tree. */
export function getTraceDemoWeights(points: Record<string, { id: string }>): Readonly<Record<string, number>> {
  const weights: Record<string, number> = {};
  for (const point of Object.values(points)) {
    const seed = Array.from(point.id).reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);
    weights[point.id] = (50 + seed % 451) / 100;
  }
  for (const example of Object.values(traceRecommendationDemo)) Object.assign(weights, example);
  return weights;
}
