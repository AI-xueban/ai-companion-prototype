import type { MistakeItem, MistakeVaultData } from '../types';
import type { UniversalQuizQuestion } from '../components/Quiz/UniversalQuizView';

const KEY = 'ai_friend_mistake_correction_states_v1';
function readRecord(): { states: Record<string, MistakeItem['status']>; lastSessionId?: string; extraItems?: MistakeItem[] } {
  try { return JSON.parse(localStorage.getItem(KEY) || '{"states":{}}'); } catch { return { states: {} }; }
}

/** Register actual graph exercise errors in the same vault consumed by batch correction. */
export function registerPointMistakes(subject: string, point: { id: string; name: string }, questions: UniversalQuizQuestion[], answers: { questionId: string; isCorrect: boolean }[]) {
  const record = readRecord();
  const items = new Map((record.extraItems ?? []).map(item => [item.id, item]));
  const answersById = new Map(answers.map(answer => [answer.questionId, answer]));
  const updated: MistakeItem[] = [];
  for (const q of questions) {
    const answer = answersById.get(q.id);
    const previousStatus = record.states[q.id] ?? items.get(q.id)?.status;
    if (!answer || (answer.isCorrect && !previousStatus)) continue;
    const status = getNextMistakeStatus(previousStatus, answer.isCorrect);
    record.states[q.id] = status;
    const knowledgePoints = q.knowledgePoints?.length ? q.knowledgePoints : [point.name];
    const item: MistakeItem = { id: q.id, subject, topic: point.name, knowledgePoints,
      knowledgePointId: knowledgePoints.length === 1 && knowledgePoints[0] === point.name ? point.id : undefined,
      status, questionSnippet: q.content.stem, fullQuestion: q.content.stem,
      questionType: q.type, options: q.content.options, difficulty: q.difficulty,
      errorType: '其它', lastReview: '刚刚', tags: q.tags,
      stats: { errorCount: 1, reviewCount: 0, correctCount: status === 'mastered' ? 2 : status === 'reviewing' ? 1 : 0,
        lastWrongDate: items.get(q.id)?.stats.lastWrongDate ?? '', mastered: status === 'mastered', isStarred: false },
      correctAnswer: Array.isArray(q.result?.correctAnswer) ? q.result.correctAnswer.join('、') : String(q.result?.correctAnswer ?? ''),
      analysis: q.result?.explanation ?? '',
    };
    items.set(q.id, item);
    updated.push(item);
  }
  if (updated.length) {
    try { localStorage.setItem(KEY, JSON.stringify({ ...record, extraItems: [...items.values()] })); } catch { /* storage unavailable */ }
  }
  return updated;
}

function getNextMistakeStatus(current: MistakeItem['status'] | undefined, isCorrect: boolean): MistakeItem['status'] {
  if (!isCorrect) return 'new';
  return current === 'reviewing' || current === 'mastered' ? 'mastered' : 'reviewing';
}

/** Sum unresolved question weights using the ordered knowledge points supplied by the question bank. */
export function getPointMistakeWeights(
  items: MistakeItem[], subject: string, pointIndex: Record<string, { id: string; name: string }>,
) {
  const idsByName = new Map<string, string | null>();
  for (const point of Object.values(pointIndex)) {
    idsByName.set(point.name, idsByName.has(point.name) ? null : point.id);
  }
  const weights = new Map<string, number>();
  const uniqueQuestions = new Map(items.filter(item => item.subject === subject && item.id).map(item => [item.id, item]));
  for (const item of uniqueQuestions.values()) {
    if (item.status !== 'new') continue;
    const points = [...new Set((item.knowledgePoints ?? []).map(name => name.trim()).filter(Boolean))];
    const primaryWeight = [0, 1, 0.75, 0.70, 0.65][points.length] ?? 0.60;
    const secondaryWeight = points.length >= 5 ? Math.min(0.40 / (points.length - 1), 0.10)
      : points.length > 1 ? (1 - primaryWeight) / (points.length - 1) : 0;
    points.forEach((name, index) => {
      const id = points.length === 1 && item.knowledgePointId ? item.knowledgePointId : idsByName.get(name);
      if (!id || !Object.hasOwn(pointIndex, id)) return;
      weights.set(id, (weights.get(id) ?? 0) + (index === 0 ? primaryWeight : secondaryWeight * 0.7));
    });
  }
  return weights;
}

export function selectPointMistakes(items: MistakeItem[], subject: string, pointName: string, pointId?: string) {
  return [...new Map(items.filter(item => item.subject === subject && item.status !== 'mastered'
    && (pointId && item.knowledgePointId ? pointId === item.knowledgePointId
      : item.knowledgePoints?.includes(pointName) || item.topic === pointName)).map(item => [item.id, item])).values()];
}

export function recordPointCorrections(items: MistakeItem[], questions: { questionId: string; isCorrect: boolean; paperSelfGrade?: string }[], sessionId: string) {
  const record = readRecord();
  const states = record.states;
  if (record.lastSessionId === sessionId) return items.map(item => ({ ...item, status: states[item.id] ?? item.status }));
  for (const q of new Map(questions.map(q => [q.questionId, q])).values()) {
    const item = items.find(item => item.id === q.questionId);
    if (!item) continue;
    const current = states[item.id] ?? item.status;
    states[item.id] = q.paperSelfGrade === 'partial' ? 'reviewing' : getNextMistakeStatus(current, q.isCorrect);
  }
  try { localStorage.setItem(KEY, JSON.stringify({ ...record, states, lastSessionId: sessionId })); } catch { /* storage unavailable */ }
  return items.map(item => ({ ...item, status: states[item.id] ?? item.status }));
}

export function applyMistakeCorrectionStates(data: MistakeVaultData): MistakeVaultData {
  const record = readRecord();
  const states = record.states;
  const existingIds = new Set(data.groups.flatMap(group => group.items.map(item => item.id)));
  const extra = (record.extraItems ?? []).filter(item => !existingIds.has(item.id));
  const sourceGroups = [...data.groups, ...(extra.length ? [{ topic: '精准学错题', count: extra.length, items: extra }] : [])];
  const groups = sourceGroups.map(group => ({ ...group, items: group.items.map(item => ({
    ...item, status: states[item.id] ?? item.status,
    stats: { ...item.stats, mastered: (states[item.id] ?? item.status) === 'mastered' },
  })) }));
  const items = groups.flatMap(group => group.items);
  return { ...data, groups, totalPending: items.filter(item => item.status !== 'mastered').length,
    subjectStats: data.subjectStats.map(stat => {
      const list = items.filter(item => item.subject === stat.subject);
      const weak = list.filter(item => item.status === 'new').length;
      const reviewing = list.filter(item => item.status === 'reviewing').length;
      const mastered = list.filter(item => item.status === 'mastered').length;
      return { ...stat, weak, reviewing, mastered, total: list.length, pendingCount: weak + reviewing,
        solvedPercentage: list.length ? Math.round(mastered / list.length * 100) : 0 };
    }) };
}
