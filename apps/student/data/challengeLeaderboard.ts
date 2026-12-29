export type BoardMetric = 'score' | 'bestStreak';
const boardLimit = 50;

// 演示玩家的两项成绩已在本次体验之前产生，按预置顺序先后达成。
// 正式接入时由服务端针对每个榜单提供该成绩首次达成的顺序。
type BoardEntry = { name: string; value: number; order: number; me: boolean };

export function rankLeaderboard(entries: BoardEntry[]) {
  const ranked = entries.filter(entry => entry.value > 0)
    .sort((a, b) => b.value - a.value || a.order - b.order)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  return { rows: ranked.slice(0, boardLimit), mine: ranked.find(row => row.me) };
}

type Player = { name: string; score: number; bestStreak: number };

export function buildLeaderboard(demoPlayers: Player[], name: string, score: number, bestStreak: number, metric: BoardMetric) {
  const student = { name, score, bestStreak };
  return rankLeaderboard([...demoPlayers, student].map((row, order) => ({
    name: row.name, value: row[metric], order, me: row === student,
  })));
}

export type BoardCache = Partial<Record<BoardMetric, ReturnType<typeof rankLeaderboard>>>;
