import { buildLeaderboard, type BoardMetric } from './challengeLeaderboard.ts';
import { points, type Score, type Stage } from './speedMath.ts';

export type SpeedMathRecord = { score: number; bestStreak: number };

// 小学合并后兼容旧分段，读取时折算早期每题 100 分的成绩，不改写历史存档。
export function readStageRecord(stage: Stage, player: string, read: (key: string) => number): SpeedMathRecord {
  const ids = stage.id === 'primary' ? ['primary', 'lower', 'middle', 'upper'] : [stage.id];
  const keys = ids.map(id => id + ':' + player);
  return {
    score: Math.max(...keys.map(key => Math.max(read('points:' + key), Math.floor(read(key) / 10)))),
    bestStreak: Math.max(...keys.map(key => read('streak:' + key))),
  };
}

export function updateRecord(record: SpeedMathRecord, round: Score): SpeedMathRecord {
  return {
    score: Math.max(record.score, round.score),
    bestStreak: Math.max(record.bestStreak, round.longest),
  };
}

// 一局内的连续答对段，段与段之间有一次错答。用实际计分规则生成演示成绩。
const names = [
  '林小雨','张子轩','陈晨','许乐乐','云朵','阿宁','小禾','星辰','知夏','墨言',
  '晓风','星河','林间','南星','小满','阿澈','向阳','晴川','若竹','轻舟',
  '米粒','远山','北辰','鹿鸣','明月','青柠','小溪','春晓','书言','安安',
  '奶糖','小舟','团团','星野','阿棠','小麦','飞鱼','星愿','元宝','子衿',
  '泡泡','朵朵','小岚','夏至','小棋','小柚','乐天','小九','竹子','星月',
  '天天','木木','可乐','糖豆','小七','小春','海风','小桃','月牙','小树',
];
function streakPoints(length: number) {
  let score = 0;
  for (let i = 1; i <= length; i++) score += points(i);
  return score;
}

const offsets = { primary: 0, junior: 23 };
function demoScores(stage: Stage) {
  return names.map((name, i) => {
    const index = (i + offsets[stage.id]) % names.length;
    const bestStreak = Math.max(1, Math.round((60 - index) ** 1.4 / 6));
    const second = (index * 13 + 3) % (bestStreak + 1);
    return { name, bestStreak, score: streakPoints(bestStreak) + streakPoints(second) };
  });
}

export function getSpeedMathBoard(stage: Stage, player: string, record: SpeedMathRecord, metric: BoardMetric) {
  return buildLeaderboard(demoScores(stage), player, record.score, record.bestStreak, metric);
}
