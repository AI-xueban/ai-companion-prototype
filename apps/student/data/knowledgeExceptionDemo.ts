import type { Catalog } from '../components/PersonalizedLearning/bookLearningGraph';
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
    { id: prefix + ':no-video', name: '知识点无视频', points: [{ id: prefix + ':no-video', name: '知识点无视频' }], children: [] },
    { id: prefix + ':mastered', name: '节内知识点全部已掌握', points: ['一', '二', '三'].map((label, index) => ({ id: prefix + ':mastered-point:' + index, name: '演示知识点' + label })), children: [] },
  ] };
}
