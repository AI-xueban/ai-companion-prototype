import type { Catalog } from '../components/PersonalizedLearning/bookLearningGraph';
import type { QuestionCounts } from './knowledgePracticeConfig';
const stageDemos = [
  { key: 'two:video', name: '有视频 · 仅前两个阶段', counts: [1, 3, 2, 0, 0] },
  { key: 'one:video', name: '有视频 · 仅第一阶段', counts: [3, 0, 0, 0, 0] },
  { key: 'no-video', name: '无视频 · 全部三个阶段', counts: undefined },
  { key: 'two:no-video', name: '无视频 · 仅前两个阶段', counts: [1, 3, 2, 0, 0] },
  { key: 'one:no-video', name: '无视频 · 仅第一阶段', counts: [3, 0, 0, 0, 0] },
] as const;
export function demoQuestionCounts(id: string): QuestionCounts | undefined {
  return isKnowledgeExceptionDemo(id) ? stageDemos.find(demo => id.endsWith(':stages:' + demo.key))?.counts : undefined;
}
export const isKnowledgeExceptionDemo = (id?: string) => Boolean(id?.startsWith('knowledge-exception:'));
export const isNoVideoDemo = (id?: string) => Boolean(id?.startsWith('knowledge-exception:') && id.endsWith(':no-video'));
/** Display-only mastery; never persisted as real learning evidence. */
export function getExceptionDemoHealth(id: string) {
  return isKnowledgeExceptionDemo(id) && id.includes(':mastered-point:')
    ? { status: 'mastered' as const, score: 100, mastered: 10, reviewing: 0, weak: 0, total: 10 }
    : undefined;
}
/** Runtime-only demo catalogs: never append these to source textbook data. */
export function createKnowledgeExceptionDemo(bookId: string): Catalog {
  const prefix = 'knowledge-exception:' + bookId;
  return { id: prefix, name: '异常情况演示', points: [], children: [
    { id: prefix + ':empty', name: '节内无知识点', points: [], children: [] },
    { id: prefix + ':mastered', name: '节内知识点全部已掌握', points: ['一', '二', '三'].map((label, index) => ({ id: prefix + ':mastered-point:' + index, name: '演示知识点' + label })), children: [] },
    ...stageDemos.map(({ key, name }) => {
      const id = key === 'no-video' ? prefix + ':no-video' : prefix + ':stages:' + key;
      return { id, name, points: [{ id, name }], children: [] };
    }),
  ] };
}
