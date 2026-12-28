import primaryMath from './learning-books/point-trees/math3.json' with { type: 'json' };
import juniorMath from './learning-books/point-trees/math.json' with { type: 'json' };

export const seconds = 60;
export const bonusSeconds = 2;

// 以判题时刻为准，不能在准备阶段或归零后抢答，也不积攒超出上限的时间。
export function deadlineAfterAnswer(deadline: number, now: number, right: boolean) {
  const cap = now + seconds * 1000;
  if (deadline <= now || deadline > cap) return null;
  return right ? Math.min(cap, deadline + bonusSeconds * 1000) : deadline;
}

export const phases = ['热身', '加速', '高能', '冲刺'];
export const phaseIndex = (left: number) => left > 40 ? 0 : left > 20 ? 1 : left > 10 ? 2 : 3;
export const basePoints = 10;
export const multiplier = (streak: number) => streak >= 20 ? 2 : streak >= 10 ? 1.5 : streak >= 5 ? 1.2 : 1;
export const points = (streak: number) => basePoints * multiplier(streak);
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

export const stages = [
  { id: 'primary', name: '小学' },
  { id: 'junior', name: '初中' },
] as const;
export type Stage = typeof stages[number];

function gradeNumber(grade: string) {
  const label = grade.trim().replace(/^小学/, '');
  return '一二三四五六七八九'.indexOf(label[0]) + 1 || Number.parseInt(label, 10) || 3;
}

export function defaultStage(grade: string, schoolSystem = '六三制'): Stage {
  const firstJuniorYear = schoolSystem === '五四制' ? 6 : 7;
  return /^初/.test(grade) || gradeNumber(grade) >= firstJuniorYear ? stages[1] : stages[0];
}

// 每档单独统计连续表现，换档不影响整局的积分连击。
const promoteAfter = [5, 5, 6, 6] as const;
export const initialDifficulty = { level: 0, rightRun: 0, wrongRun: 0, promotionPending: false };
type Difficulty = typeof initialDifficulty;

// 兼容原有单个数字的档位存档。仅升档首题的待判定状态跨局保留。
export function resumeDifficulty(saved: unknown): Difficulty {
  const record = typeof saved === 'object' && saved !== null ? saved : null;
  const level = record && 'level' in record ? record.level : saved;
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 0 || level > promoteAfter.length) {
    return initialDifficulty;
  }
  const promotionPending = !!record && level > 0 && 'promotionPending' in record && record.promotionPending === true;
  return { ...initialDifficulty, level, promotionPending };
}

export function nextDifficulty(prev: Difficulty, right: boolean): Difficulty {
  const { level } = prev;
  const rightRun = right && level < promoteAfter.length ? prev.rightRun + 1 : 0;
  const wrongRun = !right && level > 0 ? prev.wrongRun + 1 : 0;
  if (level < promoteAfter.length && rightRun >= promoteAfter[level]) {
    return { ...initialDifficulty, level: level + 1, promotionPending: true };
  }
  if (wrongRun >= 2 || (prev.promotionPending && wrongRun === 1)) {
    return { ...initialDifficulty, level: level - 1 };
  }
  return { level, rightRun, wrongRun, promotionPending: false };
}

type PointNode = { id: string; name: string; children: PointNode[] };
type MathPoint = { pointId: string; pointName: string; subjectCode: 'math3' | 'math' };
type Calculation = MathPoint & { prompt: string; answer: string; opener: boolean };

// 菁优网 point2 的叶节点是抽题单位。学段和档位由下方的速算规则控制。
const mathPoints = new Map<string, MathPoint>();
function indexPoints(nodes: PointNode[], subjectCode: MathPoint['subjectCode']) {
  for (const { id, name, children } of nodes) {
    if (children.length) indexPoints(children, subjectCode);
    else mathPoints.set(id, { pointId: id, pointName: name, subjectCode });
  }
}
indexPoints(primaryMath, 'math3');
indexPoints(juniorMath, 'math');

type Add = (pointId: string, prompt: string, result: number, opener?: boolean) => void;
type Pattern = (add: Add, a: number, b: number) => void;

// a、b 均为 2～9。按算式结构生成可心算的题，手写和键盘只需输入整数。
const withinTen: Pattern = (add, a, b) => {
  if (a + b < 10) add('121211k', a + ' + ' + b, a + b, true);
  if (a > b) add('121211l', a + ' − ' + b, a - b, true);
};
const teens: Pattern = (add, a, b) => {
  if (a + b <= 9) add('1212121', (10 + a) + ' + ' + b, 10 + a + b);
  if (a > b) add('1212122', (10 + a) + ' − ' + b, 10 + a - b);
};
const bridgeTen: Pattern = (add, a, b) => {
  if (a + b > 10) add('1212127', a + ' + ' + b, a + b);
  if (a + b === 10) add('121211f', a + ' + ' + b, 10, true);
};
const makeTen: Pattern = (add, a, b) => {
  add('121212f', a + ' + ' + (10 - a) + ' + ' + b, 10 + b);
  if (a > b) add('121212h', (10 + a) + ' − ' + a + ' + ' + b, 10 + b);
};
const withinTwenty: Pattern = (add, a, b) => {
  if (a + b > 10) {
    add('1212127', a + ' + ' + b, a + b);
    add('121212d', (a + b) + ' − ' + a, b);
  }
};
const chainTwenty: Pattern = (add, a, b) => {
  const c = 2 + (a + b) % 6;
  if (a + b - c >= 10 && c !== b) add('121212h', a + ' + ' + b + ' − ' + c, a + b - c);
  if (a + b + c <= 20 && a + b >= 11) add('121212f', a + ' + ' + b + ' + ' + c, a + b + c);
};
const tens: Pattern = (add, a, b) => {
  add('1212131', (10 * a) + ' + ' + b, 10 * a + b, true);
  add('1212136', (10 * a + b) + ' − ' + (10 * (a - 1)), 10 + b);
};
const carry: Pattern = (add, a, b) => {
  const n = (a - 1) * 10 + 11 - b + (a % (b - 1));
  add('121213c', n + ' + ' + b, n + b);
  add('121213e', (n + b) + ' − ' + b, n);
};
const twoDigits: Pattern = (add, a, b) => {
  const x = 10 * (a % 4 + 1) + b, y = 10 * (b % 3 + 1) + a;
  if (a + b >= 10) {
    add('121213d', x + ' + ' + y, x + y);
    add('121213f', (x + y) + ' − ' + x, y);
  }
};
const chainHundred: Pattern = (add, a, b) => {
  const x = 10 * (a % 4 + 1) + b, y = 10 * (b % 3 + 1) + a, z = a + b + 7;
  add('121213i', x + ' + ' + y + ' − ' + z, x + y - z);
  if (x > z) add('121213i', x + ' − ' + z + ' + ' + y, x - z + y);
};
const times: Pattern = (add, a, b) => add('121215d', a + ' × ' + b, a * b, true);
const tables: Pattern = (add, a, b) => {
  times(add, a, b);
  add(b <= 6 ? '1212173' : '1212174', a * b + ' ÷ ' + b, a);
};
const tableMix: Pattern = (add, a, b) => {
  const c = (a + b) % 7 + 3;
  add('1212191', a + ' × ' + b + ' + ' + c, a * b + c);
  if (a * b > c) add('1212191', a + ' × ' + b + ' − ' + c, a * b - c);
};
const tableOrder: Pattern = (add, a, b) => {
  const c = 12 + a + b;
  add('1212193', c + ' + ' + a * b + ' ÷ ' + b, c + a);
  add('1212199', '(' + (a * b + c) + ' − ' + c + ') ÷ ' + b, a);
};
const roundNumbers: Pattern = (add, a, b) => {
  add('1212161', 10 * a + ' × ' + b, 10 * a * b);
  add('1212143', 100 * a + ' − ' + 10 * b, 100 * a - 10 * b);
};
const multiply: Pattern = (add, a, b) => {
  const n = 10 * (a % 3 + 1) + a;
  add('1212162', n + ' × ' + b, n * b);
};
const divide: Pattern = (add, a, b) => {
  const n = 10 * (a % 3 + 1) + a;
  add('121218b', n * b + ' ÷ ' + b, n);
};
const mixed: Pattern = (add, a, b) => {
  const n = 10 + a, c = a * 3 + b;
  add('1212192', n + ' × ' + b + ' − ' + c, n * b - c);
  add('1212192', c + ' + ' + n + ' × ' + b, c + n * b);
};
const twoFactors: Pattern = (add, a, b) => {
  add('1212169', (10 + a) + ' × ' + (10 + b), (10 + a) * (10 + b));
  add('1212168', (10 + a) + ' × ' + b * 10, (10 + a) * b * 10);
};
const divideByTens: Pattern = (add, a, b) => {
  const n = 10 + a;
  add('121218e', n * b + ' ÷ ' + n, b);
  add('121218d', 10 * a * b + ' ÷ ' + (10 * a), b, true);
};
const brackets: Pattern = (add, a, b) => {
  const n = 10 + a, c = 10 + b;
  add('121219b', '(' + (n * b + c) + ' − ' + c + ') ÷ ' + b, n);
  add('121219a', b + ' × (' + (n + c) + ' − ' + c + ')', b * n);
};
const distribute: Pattern = (add, a, b) => {
  const n = 10 + a;
  if (b < 9) add('12121a5', n + ' × ' + b + ' + ' + n + ' × ' + (10 - b), n * 10);
  add('12121a5', (100 - a) + ' × ' + b, (100 - a) * b);
};
const decimalSum: Pattern = (add, a, b) => {
  const x = 10 * a + b, y = 10 * (b + 1) - b;
  add('1212212', x / 10 + ' + ' + y / 10, a + b + 1);
  add('1212213', (x + b * 10) / 10 + ' − ' + x / 10, b);
};
// 常见小数先练凑整与倍数，再进入第五档的小数混合运算。
const decimalWarmUp: Pattern = (add, a, b) => {
  const n = 2 * a + 1;
  add('1212222', n / 2 + ' × ' + (2 * b), n * b);
  add('1212226', (a + b) + ' ÷ 0.5', 2 * (a + b));
  add('1212222', '2.5 × ' + (4 * b), 10 * b);
  add('1212222', '1.25 × ' + (8 * a), 10 * a);
};
const decimalProduct: Pattern = (add, a, b) => {
  const x = 5 * a + b;
  if (x % 5) {
    add('1212222', x / 5 + ' × ' + 5 * b, x * b);
    if (x * b < 100 && b <= 5) add('1212226', x * b + ' ÷ ' + x / 5, b * 5);
  }
  if (a % 2) add('1212222', a / 2 + ' × ' + b * 2, a * b);
};
const decimalMix: Pattern = (add, a, b) => {
  const n = 2 * a + 1;
  add('121222a', n / 2 + ' × ' + b * 2 + ' + ' + a, n * b + a);
  add('121222a', (a + b) + ' ÷ 0.5 + ' + b, (a + b) * 2 + b);
};
const decimalTrick: Pattern = (add, a, b) => {
  const n = 2 * a + 1;
  add('1212222', n / 4 + ' × ' + b * 4, n * b);
  add('1212226', (a * b + 1) + ' ÷ 0.25', (a * b + 1) * 4);
};
const decimalFinal: Pattern = (add, a, b) => {
  const n = 2 * a + 1, k = b * 4;
  add('121222a', n / 4 + ' × ' + k + ' − ' + b, n * b - b);
  add('121222a', '(' + n / 2 + ' + ' + (b + .5) + ') × ' + a, (a + b + 1) * a);
};
const fraction: Pattern = (add, a, b) => {
  const d = a + 1, n = b + 3;
  add('1212322', (d * n) + ' × ' + a + '/' + d, a * n);
  add('1212326', (a * n) + ' ÷ ' + a + '/' + d, d * n);
};
const percent: Pattern = (add, a, b) => {
  add('121241', 20 * a + ' × ' + b * 10 + '%', 2 * a * b, [2, 3, 5].includes(b));
  if (b % 2) add('121241', 4 * a + ' × ' + b * 25 + '%', a * b);
};
const fractionMix: Pattern = (add, a, b) => {
  const d = a + 1, n = b + 4;
  add('1212329', (d * n) + ' × ' + a + '/' + d + ' + ' + b, a * n + b);
  add('1212329', a * n + ' ÷ ' + a + '/' + d + ' − ' + b, d * n - b);
};
const percentMix: Pattern = (add, a, b) => {
  add('121241', (20 * a) + ' × (1 − ' + (b * 10) + '%)', 2 * a * (10 - b));
  add('121241', (a * b * 2) + ' ÷ ' + (b * 5) + '%', 40 * a);
};
const firstMix: Pattern = (add, a, b) => {
  const n = 10 * (a - 1) + 8, c = 10 * (1 + b % 2);
  if (n + b + c <= 100) add('121213g', n + ' + ' + b + ' + ' + c, n + b + c);
  if (n + b > c) add('121213i', n + ' + ' + b + ' − ' + c, n + b - c);
};
const firstFinal: Pattern = (add, a, b) => {
  const n = 10 * (a - 1) + 3;
  if (b > 3) {
    add('121213i', n + ' − ' + b + ' + ' + (10 - b), n + 10 - 2 * b);
    add('121213i', n + ' − ' + b + ' + ' + (a + 1), n - b + a + 1);
  }
};
const largeMix: Pattern = (add, a, b) => {
  const n = 10 + a, c = b + 12;
  add('1212196', n * b + ' ÷ ' + n + ' × ' + c, b * c);
  add('1212192', c + ' × ' + n + ' − ' + 10 * b, c * n - 10 * b);
};
const cleverMix: Pattern = (add, a, b) => {
  const x = 10 + a, y = 20 - a;
  add('12121a5', x + ' × ' + b + ' + ' + y + ' × ' + b, 30 * b);
  add('12121a6', 25 + ' × ' + (4 * a) + ' − ' + b * 10, 100 * a - b * 10);
};
const powerFinal: Pattern = (add, a, b) => {
  const n = a + 2;
  add('2211g', '(−' + n + ')² − ' + b + ' × 2', n * n - b * 2);
  add('2211g', '−' + b + ' + (' + n + ' − 1)²', (n - 1) ** 2 - b);
};
const radicalFinal: Pattern = (add, a, b) => {
  const n = a + 2;
  add('2212c', '(√' + n * n + ' + ' + b + ')²', (n + b) ** 2, true);
  add('2212c', '√' + n * n + ' × (' + b + '² − 1)', n * (b * b - 1));
};

const signed: Pattern = (add, a, b) => {
  const n = a * 3 + b;
  add('22119', n + ' + (−' + 2 * b + ')', n - 2 * b);
  add('22119', '−' + n + ' + ' + (n + a + b), a + b);
  add('2211a', a + ' − (−' + (10 + b) + ')', a + 10 + b, true);
};
const signedProducts: Pattern = (add, a, b) => {
  const n = 10 + a;
  add('2211c', '(−' + n + ') × (−' + b + ')', n * b, true);
  add('2211d', '−' + n * b + ' ÷ (−' + b + ')', n);
};
const absolute: Pattern = (add, a, b) => {
  const n = 10 + a;
  add('22115', '|−' + n + ' + ' + b + '|', n - b);
  add('22115', '|−' + n + '| − (−' + b + ')', n + b);
};
const powers: Pattern = (add, a, b) => {
  add('2211e', '(−' + (a + 2) + ')² − ' + b, (a + 2) ** 2 - b);
  add('2211e', b * b + ' + ' + (a + 2) + '²', b * b + (a + 2) ** 2);
};
const signedMix: Pattern = (add, a, b) => {
  const n = 10 + a;
  add('2211g', '−' + b + ' − ' + a + ' × (−' + n + ')', a * n - b);
  add('2211g', '|' + b + ' − ' + n + '| × ' + a, (n - b) * a, true);
};
const squareMix: Pattern = (add, a, b) => {
  add('2211g', '(−' + (a + 1) + ')² + ' + b + '²', (a + 1) ** 2 + b ** 2);
  if (a > b) add('2211g', a + '² − (−' + b + ')²', a ** 2 - b ** 2);
  add('2211g', '|' + a + '² − ' + b * 5 + '|', Math.abs(a * a - b * 5));
};
const roots: Pattern = (add, a, b) => {
  const n = a + 2;
  add('22122', '√' + n * n + ' × ' + b, n * b, true);
  add('22122', b + '² + √' + n * n, b * b + n);
};
const identities: Pattern = (add, a, b) => {
  const n = 10 * a;
  add('2214f', (n - b) + ' × ' + (n + b), n * n - b * b);
  add('2214f', (n + b) + '² − ' + (n - b) + '²', 4 * n * b);
};
const rootMix: Pattern = (add, a, b) => {
  const n = a + 2;
  add('2212c', '√' + n * n + ' × ' + b + '²', n * b * b);
  add('2212c', '|√' + n * n + ' − ' + b + '²|', Math.abs(n - b * b));
};

// 每档只混合当前目标技能，不再从所有低档题中抽取。
export type Track = {
  range: string;
  example: [string, string];
  tiers: [Pattern[], Pattern[], Pattern[], Pattern[], Pattern[]];
};
// 学制和年级只用于确定学段。每个学段使用一套固定的五档模板。
const tracks: Record<Stage['id'], Track> = {
  primary: {
    range: '整数四则、小数、分数与百分数', example: ['8 + 7', '15'],
    tiers: [
      [withinTen, teens, bridgeTen, withinTwenty],
      [makeTen, chainTwenty, tens, carry, twoDigits, firstMix, firstFinal, chainHundred],
      [tables, tableMix, tableOrder, roundNumbers, multiply, divide],
      [mixed, twoFactors, divideByTens, brackets, distribute, largeMix, cleverMix, decimalSum, decimalWarmUp],
      [decimalProduct, decimalTrick, decimalMix, decimalFinal, fraction, percent, fractionMix, percentMix],
    ],
  },
  junior: {
    range: '有理数、乘方、平方根与平方差', example: ['6 − (−15)', '21'],
    tiers: [
      [signed],
      [signedProducts, absolute],
      [powers, roots],
      [signedMix, squareMix, powerFinal, rootMix],
      [identities, radicalFinal],
    ],
  },
};

export function trackFor(stage: Stage): Track {
  return tracks[stage.id];
}

// 单步加法、乘法交换两个数仍算同一道。复合式保留运算顺序。
export function questionKey(prompt: string) {
  const pair = prompt.match(/^(\S+) ([+×]) (\S+)$/);
  return pair && pair[1] > pair[3] ? pair[3] + ' ' + pair[2] + ' ' + pair[1] : prompt;
}

function makePointPools(patterns: Pattern[]) {
  const groups = new Map<string, Calculation[]>();
  const keys = new Set<string>();
  const add: Add = (pointId, prompt, result, opener = false) => {
    const point = mathPoints.get(pointId);
    if (!point) throw new Error('未找到速算知识点 ' + pointId);
    const key = questionKey(prompt);
    if (keys.has(key) || !Number.isInteger(result) || result < 0 || result > 999) return;
    keys.add(key);
    const group = groups.get(pointId) ?? [];
    group.push({ ...point, prompt, answer: String(result), opener });
    groups.set(pointId, group);
  };
  for (const pattern of patterns) {
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) pattern(add, a, b);
    }
  }
  return [...groups.values()];
}

export function createDeck(stage: Stage, previous: string[] = []) {
  const track = trackFor(stage);
  const seen = new Set<string>();
  const avoid = new Set(previous.map(questionKey));
  let last = questionKey(previous[0] || '');
  let level = -1;
  let bank: Calculation[][] = [], pools: Calculation[][] = [];

  function refill(skipPrevious: boolean) {
    pools = bank.map(group => group.filter(item => {
      const key = questionKey(item.prompt);
      return key !== last && !seen.has(key) && !(skipPrevious && avoid.has(key));
    })).filter(group => group.length);
  }

  function draw(difficulty: number) {
    if (difficulty !== level) {
      level = difficulty;
      bank = makePointPools(track.tiers[level]);
      // 每次进入一档（含重开、升档和降档）都从该档基础题中选一道。
      const starters = bank.flat().filter(q => q.opener && questionKey(q.prompt) !== last);
      const unused = starters.filter(q => !seen.has(questionKey(q.prompt)));
      const fresh = unused.filter(q => !avoid.has(questionKey(q.prompt)));
      const choices = fresh.length ? fresh : unused.length ? unused : starters;
      const first = choices[Math.floor(Math.random() * choices.length)];
      last = questionKey(first.prompt);
      seen.add(last);
      refill(true);
      return first;
    }
    // 当前档位耗尽时只放开这一档的限制，下一档继续避开上局的题。
    if (!pools.length) refill(false);
    if (!pools.length) {
      for (const group of bank) for (const item of group) seen.delete(questionKey(item.prompt));
      refill(false);
    }
    // 等概率选一个尚有可用题目的知识点，再从该点无放回抽题。
    const group = pools[Math.floor(Math.random() * pools.length)];
    const index = Math.floor(Math.random() * group.length);
    const question = group[index];
    group[index] = group[group.length - 1];
    group.pop();
    if (!group.length) pools = pools.filter(pool => pool.length);
    last = questionKey(question.prompt);
    seen.add(last);
    return question;
  }
  return { draw, history: () => Array.from(seen) };
}
