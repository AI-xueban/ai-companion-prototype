export const knowledgePracticeCounts = {
  基础: [1, 2, 0, 0, 0],
  进阶: [0, 1, 2, 0, 0],
  拓展: [0, 0, 0, 2, 1],
} as const;

export type KnowledgePracticeDifficulty = keyof typeof knowledgePracticeCounts;

/** Available questions by difficulty, from level 1 to level 5. */
export type QuestionCounts = readonly [number, number, number, number, number];
export function knowledgePracticeLevels(difficulty: KnowledgePracticeDifficulty, counts?: QuestionCounts) {
  const allocation = knowledgePracticeCounts[difficulty];
  const levels = allocation.flatMap((count, index) =>
    Array.from({ length: Math.min(count, counts?.[index] ?? count) }, () => index + 1));
  // A shortage can only be filled from the other difficulty of this stage.
  if (counts && levels.length < 3) {
    allocation.forEach((count, index) => {
      if (!count) return;
      for (let i = count; i < counts[index] && levels.length < 3; i++) levels.push(index + 1);
    });
  }
  return levels;
}
