const random = (max: number) => 1 + Math.floor(Math.random() * max);

export const seconds = 60;
export const demoPlayers = [
  { name: '林小雨', score: 3150 }, { name: '张子轩', score: 2400 },
  { name: '陈晨', score: 1550 }, { name: '许乐乐', score: 720 },
];
export const phases = ['热身', '加速', '高能', '冲刺'];
export const phaseIndex = (left: number) => left > 40 ? 0 : left > 20 ? 1 : left > 10 ? 2 : 3;
export const points = (streak: number) => streak >= 20 ? 200 : streak >= 10 ? 150 : streak >= 5 ? 120 : 100;
export const milestones = new Map([[5, '太棒了！'], [10, '势不可挡！'], [20, '速算之王！']]);
export const initialScore = { correct: 0, total: 0, streak: 0, longest: 0, score: 0 };
export type Score = typeof initialScore;
export function scoreAnswer(prev: Score, right: boolean): Score {
  const streak = right ? prev.streak + 1 : 0;
  return {
    total: prev.total + 1, correct: prev.correct + Number(right), streak,
    longest: Math.max(prev.longest, streak), score: prev.score + (right ? points(streak) : 0),
  };
}

export function drawCalculation(grade: string, correct: number, previous = '') {
  const year = '一二三四五六七八九'.indexOf(grade[0]) + 1 || Number.parseInt(grade, 10) || 3;
  const level = Math.min(2, Math.floor(correct / 5));
  const limit = (year === 1 ? [10, 15, 20] : year === 2 ? [20, 50, 99]
    : year <= 4 ? [30, 60, 99] : [50, 99, 150])[level];
  let prompt: string;
  let answer: number;
  do {
    const op = random(year === 1 || (year === 2 && level === 0) ? 2 : 4);
    const sum = random(limit - 1) + 1;
    const a = random(sum - 1);
    const x = random(year >= 5 ? 9 + 3 * level : 5 + 2 * level);
    const y = random(9);
    [prompt, answer] = ([
      [a + ' + ' + (sum - a), sum],
      [sum + ' − ' + a, sum - a],
      [x + ' × ' + y, x * y],
      [x * y + ' ÷ ' + y, x],
    ] as const)[op - 1];
  } while (prompt === previous);
  return { prompt, answer: String(answer) };
}
