import bankJson from './encyclopediaQuestions.json?raw';

export const streakStep = 10;

// 航线由已保存的连对数决定，切题、复习和重进都不会让飞机提前离开终点。
export function routeDistance(streak: number) {
  return streak > 0 ? (streak - 1) % streakStep + 1 : 0;
}

export const demoPlayers = [
  { name: '小满', score: 386, bestStreak: 86 },
  { name: '云朵', score: 291, bestStreak: 128 },
  { name: '阿宁', score: 208, bestStreak: 61 },
  { name: '小禾', score: 136, bestStreak: 39 },
  { name: '星辰', score: 78, bestStreak: 23 },
  { name: '小鹿', score: 342, bestStreak: 74 },
  { name: '晨曦', score: 265, bestStreak: 103 },
  { name: '豆豆', score: 172, bestStreak: 42 },
  { name: '向阳', score: 105, bestStreak: 58 },
  { name: '可可', score: 64, bestStreak: 18 },
  { name: '小宇', score: 38, bestStreak: 15 },
  { name: '果果', score: 26, bestStreak: 9 },
  { name: '晴空', score: 374, bestStreak: 94 },
  { name: '清风', score: 359, bestStreak: 119 },
  { name: '芒果', score: 331, bestStreak: 65 },
  { name: '知夏', score: 319, bestStreak: 82 },
  { name: '星河', score: 308, bestStreak: 96 },
  { name: '小鱼', score: 285, bestStreak: 57 },
  { name: '向日葵', score: 273, bestStreak: 68 },
  { name: '南瓜', score: 256, bestStreak: 44 },
  { name: '小林', score: 247, bestStreak: 51 },
  { name: '雨桐', score: 239, bestStreak: 76 },
  { name: '乐乐', score: 228, bestStreak: 38 },
  { name: '海星', score: 221, bestStreak: 34 },
  { name: '星野', score: 215, bestStreak: 53 },
  { name: '子墨', score: 201, bestStreak: 62 },
  { name: '橙子', score: 192, bestStreak: 49 },
  { name: '小雨', score: 184, bestStreak: 26 },
  { name: '小麦', score: 178, bestStreak: 32 },
  { name: '安安', score: 165, bestStreak: 47 },
  { name: '蓝鲸', score: 158, bestStreak: 55 },
  { name: '阿朵', score: 151, bestStreak: 28 },
  { name: '小雪', score: 145, bestStreak: 36 },
  { name: '奇奇', score: 141, bestStreak: 30 },
  { name: '豆芽', score: 131, bestStreak: 25 },
  { name: '一诺', score: 126, bestStreak: 22 },
  { name: '小北', score: 120, bestStreak: 19 },
  { name: '枫叶', score: 116, bestStreak: 40 },
  { name: '甜橙', score: 110, bestStreak: 27 },
  { name: '墨墨', score: 102, bestStreak: 17 },
  { name: '小岚', score: 98, bestStreak: 31 },
  { name: '夏至', score: 95, bestStreak: 24 },
  { name: '小棋', score: 92, bestStreak: 16 },
  { name: '小柚', score: 90, bestStreak: 13 },
  { name: '乐天', score: 87, bestStreak: 20 },
  { name: '小九', score: 84, bestStreak: 33 },
  { name: '竹子', score: 81, bestStreak: 14 },
  { name: '星月', score: 75, bestStreak: 12 },
  { name: '天天', score: 72, bestStreak: 29 },
  { name: '木木', score: 69, bestStreak: 15 },
  { name: '可乐', score: 60, bestStreak: 19 },
  { name: '糖豆', score: 57, bestStreak: 10 },
  { name: '小七', score: 53, bestStreak: 13 },
  { name: '小春', score: 49, bestStreak: 16 },
  { name: '海风', score: 44, bestStreak: 12 },
  { name: '小桃', score: 35, bestStreak: 7 },
  { name: '月牙', score: 31, bestStreak: 11 },
  { name: '小树', score: 23, bestStreak: 6 },
  { name: '晨晨', score: 17, bestStreak: 4 },
  { name: '小熊', score: 12, bestStreak: 3 },
];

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

export function getLeaderboard(name: string, score: number, bestStreak: number, metric: BoardMetric) {
  const student = { name, score, bestStreak };
  return rankLeaderboard([...demoPlayers, student].map((row, order) => ({
    name: row.name, value: row[metric], order, me: row === student,
  })));
}

export type BoardCache = Partial<Record<BoardMetric, ReturnType<typeof getLeaderboard>>>;

// 保留 Excel 的 BW 题号，后续校订无需依赖题目在文件中的行号。
type Question = {
  id: string;
  level: number;
  topic: string;
  prompt: string;
  answer: string;
  others: [string, string, string];
  fact: string;
};

const byId = new Map<string, Question>();
const byLevel = new Map<number, string[]>();
for (const question of JSON.parse(bankJson) as Question[]) {
  byId.set(question.id, question);
  if (!byLevel.has(question.level)) byLevel.set(question.level, []);
  byLevel.get(question.level)!.push(question.id);
}
if (!byId.size) throw new Error("题库为空");
const levels = [...byLevel.keys()].sort((a, b) => a - b);

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function validQuestionIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set<string>(value.filter(id => byId.has(id)))];
}

// 旧版只保存该档剩余题号。已出过的题无法区分正误，保留旧成绩，不重复计分。
export function legacyAnswered(pending: string[]) {
  if (!pending.length) return [];
  const current = byId.get(pending[0])!.level;
  const remaining = new Set(pending);
  return levels.filter(level => level <= current).flatMap(level => byLevel.get(level)!)
    .filter(id => /^BW\d{5}$/.test(id) && Number(id.slice(2)) <= 10000 && !remaining.has(id));
}

// 只在恢复存档或一批题耗尽时重排。新版本增加的题号会自然排在旧题之前。
export function questionQueue(answered: string[], missed: string[], previous?: string, saved: string[] = []) {
  const seen = new Set(answered);
  const unseen = (id: string) => !seen.has(id);
  for (const level of levels) {
    const ids = byLevel.get(level)!;
    if (!ids.some(unseen)) continue;
    const remaining = saved.filter(id => unseen(id) && byId.get(id)!.level === level);
    if (remaining.length) return remaining;
    return shuffle(ids.filter(unseen));
  }

  // 最后一题刚答错且只剩这一道时，先隔一道已答题，避免立即重放答案。
  if (missed.length === 1 && missed[0] === previous && byId.size > 1) {
    const spacer = saved.find(id => id !== previous);
    if (spacer) return [spacer];
    const others = [...byId.keys()].filter(id => id !== previous);
    return [others[Math.floor(Math.random() * others.length)]];
  }

  const unresolved = new Set(missed);
  const remaining = missed.length ? saved.filter(id => unresolved.has(id)) : saved;
  const queue = remaining.length ? remaining : shuffle(missed.length ? missed : [...byId.keys()]);
  if (queue.length > 1 && queue[0] === previous) {
    [queue[0], queue[1]] = [queue[1], queue[0]];
  }
  return queue;
}

export function prepareQuestion(id: string) {
  const q = byId.get(id)!;
  return { ...q, options: shuffle([q.answer, ...q.others]) };
}

// 两组奖牌都由已有成绩推导，不另外保存解锁标记。
export const medals = [
  { target: 10, name: '好奇新星', position: '0% 0%' },
  { target: 50, name: '知识飞行员', position: '100% 0%' },
  { target: 100, name: '环球探险家', position: '0% 100%' },
  { target: 300, name: '博学大师', position: '50% 100%' },
  { target: 600, name: '深海领航员', icon: 'anchor' },
  { target: 1000, name: '百科传奇', position: '100% 100%' },
  { target: 2000, name: '星空观察家', icon: 'scope' },
  { target: 3000, name: '星际旅行家', icon: 'rocket' },
  { target: 4500, name: '星际领航员', position: '50% 0%' },
  { target: 6000, name: '银河探索家', icon: 'orbit' },
  { target: 8000, name: '宇宙领航员', icon: 'gem' },
  { target: 10000, name: '万题全通', icon: 'cup' },
] as const;

export const streakMedals = [
  { target: 10, name: '十连高手', icon: 'fire' },
  { target: 30, name: '势如破竹', icon: 'swords' },
  { target: 60, name: '一路领先', icon: 'wing' },
  { target: 100, name: '百连大师', icon: 'shield' },
  { target: 150, name: '闪电快手', icon: 'bolt' },
  { target: 250, name: '连对达人', icon: 'target' },
  { target: 400, name: '星光领航员', icon: 'spark' },
  { target: 600, name: '巅峰挑战者', icon: 'peak' },
  { target: 1000, name: '千连传奇', icon: 'crown' },
] as const;

export type EncyclopediaMedal = (typeof medals | typeof streakMedals)[number];
type MedalScores = { total: number; bestStreak: number };

export function newMedals(before: MedalScores, after: MedalScores): EncyclopediaMedal[] {
  return [
    ...medals.filter(m => before.total < m.target && after.total >= m.target),
    ...streakMedals.filter(m => before.bestStreak < m.target && after.bestStreak >= m.target),
  ];
}

export function nextTotalMedal(total: number) {
  return medals.find(m => m.target > total);
}

export const discoveries = [
  { id: 'guide', name: '蒸汽飞机', title: '蒸汽也能让飞机飞起来吗？', text: '1933 年，一架蒸汽飞机真的飞上了天！\n高压蒸汽推动活塞，带动螺旋桨旋转。\n落地后，螺旋桨还能反转，帮飞机减速。' },
  { id: 'pyramid', name: '金字塔', title: '为什么叫金字塔？', text: '从侧面看，埃及金字塔上面尖、下面宽，轮廓很像汉字“金”的上半部分，中文里就把它叫作金字塔。' },
  { id: 'dino', name: '恐龙', title: '恐龙的亲戚就在身边', text: '今天的鸟类是从一支兽脚类恐龙演化来的。窗边跳来跳去的小麻雀，也是恐龙家族的一员哦！' },
  { id: 'whale', name: '鲸鱼', title: '鲸鱼的“喷泉”从哪里来？', text: '鲸浮出海面换气时，呼出的暖湿气体遇冷形成白雾，还会带起一些水滴，看起来就像喷泉。' },
];
