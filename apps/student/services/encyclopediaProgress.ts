import { legacyAnswered, questionQueue, validQuestionIds } from '../data/encyclopedia';

export type EncyclopediaProgress = {
  total: number;
  streak: number;
  bestStreak: number;
  pending: string[];
  answered: string[];
  missed: string[];
  previous?: string;
  cards?: string[];
};

const prefix = 'ai-companion:encyclopedia:v1:';

function count(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

// 旧版每轮独立计分，只继承可确认的单轮最高连对，不拼接不同轮的答案。
function previousBest(player: string): number {
  try {
    const history = JSON.parse(localStorage.getItem('ai-companion:encyclopedia-history:v1:' + player) ?? '[]');
    if (Array.isArray(history)) return history.reduce((best, row) => Math.max(best, count(row?.bestStreak)), 0);
  } catch { /* 旧记录不可读时仍保留累计成绩 */ }
  return 0;
}

export function readSession(player: string) {
  let raw;
  try {
    raw = JSON.parse(localStorage.getItem(prefix + player) ?? '0');
  } catch { /* 使用初始进度 */ }
  // 旧演示版清空后单独记录奖牌，按清空后的成绩恢复，避免封面重新显示旧分数。
  const scores = typeof raw?.demoMedals?.total === 'number' ? raw.demoMedals : raw;
  const total = count(typeof scores === 'number' ? scores : scores?.total);
  const streak = Math.min(total, count(scores?.streak));
  const best = scores?.bestStreak ?? previousBest(player);
  const saved = validQuestionIds(raw?.pending);
  const answered = Array.isArray(raw?.answered) ? validQuestionIds(raw.answered) : legacyAnswered(saved);
  const seen = new Set(answered);
  const missed = validQuestionIds(raw?.missed).filter(id => seen.has(id));
  const previous = seen.has(raw?.previous) ? raw.previous : undefined;
  const progress: EncyclopediaProgress = {
    total, streak, bestStreak: Math.min(total, Math.max(streak, count(best))),
    answered, missed, previous,
    pending: questionQueue(answered, missed, previous, saved),
    cards: Array.isArray(raw?.cards) ? raw.cards : undefined,
  };
  // 首次打开封面也会预排题目，只有存档中的待答题或作答记录才代表曾经开始过。
  return { progress, canResume: saved.length > 0 || answered.length > 0 || total > 0 };
}

export function readProgress(player: string): EncyclopediaProgress {
  return readSession(player).progress;
}

export function saveProgress(player: string, progress: EncyclopediaProgress) {
  try {
    localStorage.setItem(prefix + player, JSON.stringify(progress));
  } catch { /* 本地存储不可用时仍可在当前会话中答题 */ }
}

export function clearDemoMedals(progress: EncyclopediaProgress): EncyclopediaProgress {
  return { ...progress, total: 0, streak: 0, bestStreak: 0 };
}

// 新题和未答对的题都结算连对；已答对的题再次练习不影响任何成绩。
export function applyAnswer(progress: EncyclopediaProgress, correct: boolean): EncyclopediaProgress {
  const [id, ...pending] = progress.pending;
  const first = !progress.answered.includes(id);
  const retry = progress.missed.includes(id);
  const answered = first ? [...progress.answered, id] : progress.answered;
  let missed = progress.missed;
  if (first && !correct) missed = [...missed, id];
  if (retry && correct) missed = missed.filter(item => item !== id);

  const counts = first || retry;
  const streak = !counts ? progress.streak : correct ? progress.streak + 1 : 0;
  return {
    ...progress, answered, missed, previous: id,
    total: progress.total + Number(correct && counts),
    streak, bestStreak: Math.max(progress.bestStreak, streak),
    pending: pending.length ? pending : questionQueue(answered, missed, id),
  };
}
