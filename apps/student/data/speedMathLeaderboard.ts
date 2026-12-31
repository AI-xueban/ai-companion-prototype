import { rankLeaderboard } from './challengeLeaderboard.ts';
import type { Score } from './speedMath.ts';

// 沿用演示重置已覆盖的前缀，旧版等阶及学段成绩不参与分榜。
export const mathPrefix = 'ai-companion:speed-math:v3:';
export const selectionKey = (player: string) => mathPrefix + 'selected:twelve:' + player;
export const levelScope = (level: number, player: string) => 'twelve:' + level + ':' + player;

// 旧积分局可以续时，无法换算成固定一分钟的答对数。
export const bestKey = (scope: string) => mathPrefix + 'correct60:' + scope;
export function updateRecord(best: number, round: Score) {
  return Math.max(best, round.correct);
}

const names = [
  '林小雨','张子轩','陈晨','许乐乐','云朵','阿宁','小禾','星辰','知夏','墨言',
  '晓风','星河','林间','南星','小满','阿澈','向阳','晴川','若竹','轻舟',
  '米粒','远山','北辰','鹿鸣','明月','青柠','小溪','春晓','书言','安安',
  '奶糖','小舟','团团','星野','阿棠','小麦','飞鱼','星愿','元宝','子衿',
  '泡泡','朵朵','小岚','夏至','小棋','小柚','乐天','小九','竹子','星月',
  '天天','木木','可乐','糖豆','小七','小春','海风','小桃','月牙','小树',
];

export function getSpeedMathBoard(level: number, player: string, best: number) {
  // 演示成绩随等阶提高而降低，按预设达成顺序处理同题数。
  const top = 45 - (level - 1) * 2;
  const entries = names.map((name, order) => {
    const index = (order + (level - 1) * 7) % names.length;
    const value = Math.ceil(top * (names.length - index) / names.length);
    return { name, value, order, me: false };
  });
  return rankLeaderboard([...entries, { name: player, value: best, order: names.length, me: true }]);
}
