import { buildLearningQueryResult, formatLearningTime, type LearningConversationContext, type LearningEvidence } from './lumiLearningQueryDemo';
import type { HubCuriosityCard, HubCuriosityPack } from '../components/LumiSpace/lumiHubData';

/** Prototype signal selector only. No account switch, vendor request or persisted student profile. */
export const TOPIC_DEMO_SCENARIOS = [
  { id: 'mixed', label: '近期学习、作品和心愿' },
  { id: 'learning', label: '仅近期练习和观看' },
  { id: 'works', label: '仅作品和帮助偏好' },
  { id: 'empty', label: '没有可用记录' },
  { id: 'stale', label: '只有过期记录' },
] as const;
export type TopicDemoScenario = typeof TOPIC_DEMO_SCENARIOS[number]['id'];
let scenario: TopicDemoScenario = 'mixed';
const listeners = new Set<() => void>();
export const getTopicDemoScenario = () => scenario;
export function setTopicDemoScenario(next: TopicDemoScenario) {
  if (!TOPIC_DEMO_SCENARIOS.some(item => item.id === next)) return;
  scenario = next;
  listeners.forEach(listener => listener());
}
export const subscribeTopicDemo = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const resetTopicDemo = () => setTopicDemoScenario('mixed');

interface Candidate extends HubCuriosityCard { score: number }
export interface TopicRecommendationModel {
  signature: string;
  candidates: HubCuriosityCard[];
  reason: string;
}
const demoNow = Date.parse('2026-12-05T12:00:00+08:00');
// A review fixture, not a production retention decision.
const recentWindow = 7 * 24 * 60 * 60 * 1000;
const actions = ['找一道移项的基础题', '找优学派的移项讲解视频'];
const field = (record: LearningEvidence, label: string) => record.facts.find(([key]) => key === label)?.[1] ?? '';
const genericTopics: HubCuriosityCard[] = [
  { id: 'general-discovery', kind: 'wonder', tag: '随便聊聊', text: '想发明什么，解决身边的小麻烦？' },
  { id: 'general-today', kind: 'interest', tag: '聊聊今天', text: '今天有什么小事想分享？' },
  { id: 'general-question', kind: 'wonder', tag: '一起想想', text: '最近有什么想弄明白的问题？' },
];

export function buildTopicRecommendations(
  selected: TopicDemoScenario,
  live: LearningConversationContext = {},
  consumedEvents: readonly string[] = [],
  options: { avoidLearning?: boolean; latestActivity?: 'practice' | 'video' } = {},
): TopicRecommendationModel {
  const candidates: Candidate[] = [];
  const used = new Set(consumedEvents);
  const add = (record: LearningEvidence, date: string, card: Omit<Candidate, 'id' | 'recommendation'>, query: string, opener: string, replies: string[]) => {
    const at = Date.parse(selected === 'stale' ? '2026-10-01T12:00:00+08:00' : date);
    if (!Number.isFinite(at) || at > demoNow || demoNow - at > recentWindow || used.has(record.id)) return;
    candidates.push({ ...card, id: `topic-${record.id}`, recommendation: { eventId: record.id, query, opener, evidence: [record], replies } });
  };
  const records = (kind: 'learning' | 'works' | 'growth' | 'memory') => buildLearningQueryResult('', kind).evidence;
  const hasBase = selected !== 'empty';
  if (hasBase && ['mixed', 'works', 'stale'].includes(selected)) {
    const work = records('works')[0];
    add(work, '2026-12-01T12:00:00+08:00', { kind: 'interest', tag: '你的作品', text: `《${work.title.split(' · ')[0]}》，聊聊结尾？`, hint: `${work.source} · ${work.time}：${work.summary}`, score: 70 }, '我的作文作品怎么样了？', `《${work.title.split(' · ')[0]}》又改了一版！\n想怎么让结尾回应开头？`, ['我的作文作品怎么样了？', '我最近数学学得怎么样？']);
  }
  if (hasBase && ['mixed', 'learning', 'stale'].includes(selected)) {
    if (!live.practice) {
      const practice = records('learning')[0];
      add(practice, '2026-12-03T12:00:00+08:00', { kind: 'subject', tag: '学后聊聊', text: '练过移项了，哪一步想再聊聊？', hint: `${practice.source} · ${practice.time}：${practice.summary}`, score: 85 }, '我最近数学学得怎么样？', '最近练过移项了，\n你最想聊哪一步的思路？', actions);
    }
    if (!live.video) {
      const video = records('learning')[1];
      const position = field(video, '播放位置').split(' / ')[0];
      add(video, '2026-12-02T12:00:00+08:00', { kind: 'subject', tag: '接着上次', text: '移项讲解，接着看还是换个例子？', hint: `${video.source} · ${video.time}：${video.summary}`, score: 80 }, '找优学派的移项讲解视频', `上次的讲解停在${position}，\n接着看，还是先聊聊？`, actions);
    }
  }
  if (hasBase && ['mixed', 'works', 'learning', 'stale'].includes(selected)) {
    const preference = records('memory')[0];
    add(preference, '2026-12-02T12:00:00+08:00', { kind: 'interest', tag: '按你的方式', text: '先看例子，再慢慢讲，好吗？', hint: `${preference.source} · ${preference.time}：${preference.summary}`, score: 60 }, '我的帮助偏好是什么？', '你喜欢先看例子、再分步讲。\n这次还按这个节奏吗？', ['我的帮助偏好是什么？', '找优学派的移项讲解视频']);
  }
  if (hasBase && ['mixed', 'stale'].includes(selected)) {
    const wish = records('growth')[0];
    add(wish, '2026-12-04T12:00:00+08:00', { kind: 'interest', tag: '心愿新进展', text: '科普书心愿通过啦，想聊聊吗？', hint: `${wish.source} · ${wish.time}：${wish.summary}`, score: 95 }, '我的心愿怎么样了？', '科普书的心愿通过审核啦！\n你最想先探索什么？', ['我的心愿怎么样了？', '我最近数学学得怎么样？', '今天先不聊学习']);
  }
  // Real actions inside the prototype override the corresponding historical fixture.
  const liveEvidence = buildLearningQueryResult('结合刚才的练习和观看，我接下来怎么学？', 'learning', 'ready', live).evidence;
  if (live.practice && !used.has(live.practice.id)) {
    const p = live.practice;
    const record = liveEvidence.find(item => item.id === p.id)!;
    const text = p.attempted === 0 ? '刚才那组题，要先从一个例子聊起吗？' : p.correct === p.total ? '刚才都答对了！哪一步做起来最顺手？' : '刚才练习里，你最想聊哪一步的思路？';
    candidates.push({ id: `topic-${p.id}`, kind: 'subject', tag: '刚才的练习', text, hint: record.summary, score: options.latestActivity === 'practice' ? 220 : 200, recommendation: { eventId: p.id, query: '结合刚才的练习，我接下来怎么学？', opener: text, evidence: [record], replies: actions } });
  }
  if (live.video && !used.has(live.video.id)) {
    const v = live.video;
    const record = liveEvidence.find(item => item.id === v.id)!;
    const text = v.positionSeconds >= v.video.seconds ? '讲解已经播到结尾，想试一道题聊聊理解吗？' : `视频停在${formatLearningTime(v.positionSeconds)}，接着看还是聊聊卡点？`;
    candidates.push({ id: `topic-${v.id}`, kind: 'subject', tag: '刚才的观看', text, hint: record.summary, score: options.latestActivity === 'video' ? 220 : 200, recommendation: { eventId: v.id, query: '结合刚才的观看，我接下来怎么学？', opener: text, evidence: [record], replies: actions } });
  }
  const ordered = candidates.filter(card => !options.avoidLearning || card.tag === '心愿新进展').sort((a, b) => b.score - a.score);
  return {
    signature: `${selected}:${live.practice?.id ?? ''}:${live.video?.id ?? ''}:${consumedEvents.join(',')}:${options.avoidLearning}:${options.latestActivity}`,
    candidates: ordered,
    reason: ordered.length ? '结合近期可用记录，以及本轮实际练习或观看选择话题。' : selected === 'stale' ? '可用样例记录已过期，本次使用不声称了解个人经历的通用话题。' : consumedEvents.length ? '这批相关事件已经聊过，不重复推荐同一事件；可以自由开口。' : '当前没有可用于推荐的个人记录，本次使用通用话题。',
  };
}

/** One invitation at a time on the companion homepage; never loop an exhausted batch. */
export function selectConversationTopic(model: TopicRecommendationModel, position: number): HubCuriosityCard | undefined {
  if (position < 0) return undefined;
  const available = model.candidates.length ? model.candidates : genericTopics;
  return available[position];
}

/** A different conversation direction, grounded in an available recent topic when possible. */
export function selectKnowledgeTopic(model: TopicRecommendationModel, consumedEvents: readonly string[]): HubCuriosityCard {
  const equation = model.candidates.flatMap(card => card.recommendation?.evidence ?? [])
    .find(record => /移项|等式|方程/.test(record.title + record.summary));
  const eventId = equation ? `knowledge:${equation.id}:number-magic` : 'knowledge:general:number-magic';
  if (!consumedEvents.includes(eventId)) {
    const opener = equation
      ? '或者，我们玩个等式猜数魔术？\n不说心里的数，也能猜中最后的结果。'
      : '或者，我们玩个猜数魔术？\n不说心里的数，也能猜中最后的结果。';
    return { id: eventId, kind: 'wonder', tag: '知识趣问', text: opener, recommendation: {
      eventId, query: '', opener, evidence: equation ? [equation] : [], replies: [],
    } };
  }
  return { id: 'knowledge-imagination', kind: 'wonder', tag: '一起想想', text: '如果书里的角色来到你的学校，\n你最想先带他去哪里？' };
}

export function selectTopicPack(model: TopicRecommendationModel, page: number, skipOpening = false): HubCuriosityPack {
  const available = model.candidates.length ? model.candidates.slice(skipOpening ? 1 : 0) : genericTopics;
  const batch = available.slice(Math.max(0, page) * 3, Math.max(0, page) * 3 + 3);
  if (!batch.length) return { id: `${model.signature}:end`, status: 'exhausted', hero: { id: 'topics-seen', kind: 'interest', tag: '你来选', text: '这批话题已经看过了，你现在最想聊什么？' }, secondary: [] };
  return { id: `${model.signature}:${page}`, status: model.candidates.length ? 'personalized' : 'general', hero: batch[0], secondary: batch.slice(1) };
}
