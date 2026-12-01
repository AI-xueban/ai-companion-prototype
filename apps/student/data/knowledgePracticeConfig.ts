export const knowledgePracticeCounts = {
  基础: [1, 2, 0, 0, 0],
  进阶: [0, 1, 2, 0, 0],
  拓展: [0, 0, 0, 2, 1],
} as const;

export type KnowledgePracticeDifficulty = keyof typeof knowledgePracticeCounts;

export function knowledgePracticeLevels(difficulty: KnowledgePracticeDifficulty) {
  return knowledgePracticeCounts[difficulty].flatMap((count, index) => Array.from({ length: count }, () => index + 1));
}
