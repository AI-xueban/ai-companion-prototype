import { speakingScenes, type SpeakingScene } from '../components/EnglishSpeaking/speakingScenes';
import { buildSpeakingPrompts } from '../components/EnglishSpeaking/speakingFollowUps';

export const RESTRICTED_TOPIC_DEMO = '违规话题演示';

// Local fixtures, matching the rest of the speaking prototype. Never substitute an
// unrelated English topic when the requested Chinese text has no demo translation.
const customTopicExamples = [
  { zh: '在学校向外教介绍我的社团', en: 'Introducing my school club to a foreign teacher' },
  { zh: '去超市买水果', en: 'Buying fruit at the supermarket' },
  { zh: '和朋友讨论周末计划', en: 'Discussing weekend plans with a friend' },
];
const translations = [
  ...customTopicExamples,
  { zh: RESTRICTED_TOPIC_DEMO, en: 'Restricted topic demo' },
  { zh: '我想练习在餐厅点餐', en: 'Ordering food at a restaurant' },
  { zh: '在机场办理登机手续', en: 'Checking in at the airport' },
  { zh: '介绍我的家乡', en: 'Introducing my hometown' },
  { zh: '向老师请假', en: 'Asking my teacher for leave' },
  { zh: '和朋友聊篮球', en: 'Talking about basketball with a friend' },
  ...speakingScenes.flat().map(scene => ({ zh: scene.title, en: scene.en })),
];
const normalize = (text: string) => text.trim().replace(/[，。！？、,.!?\s]/g, '');
export function translateCustomTopicDemo(text: string): string | null {
  if (!/\p{Script=Han}/u.test(text)) return text.trim();
  return translations.find(item => normalize(item.zh) === normalize(text))?.en ?? null;
}

type CustomSceneResult = { code: '0'; scene: SpeakingScene } | { code: 'AIDIALOG019' | 'AIDIALOG020' };

export function generateCustomSpeakingSceneDemo(english: string, chinese = ''): CustomSceneResult {
  // Deterministic fixtures for the vendor error paths. The real service classifies content.
  if (english.toLowerCase() === 'restricted topic demo') return { code: 'AIDIALOG019' };
  if (english.toLowerCase() === 'restricted reply demo') return { code: 'AIDIALOG020' };

  const scene: SpeakingScene = {
    title: chinese || english, en: english, description: '自定义话题练习', words: [],
    prompts: buildSpeakingPrompts(english, [
      `Let's practice this situation: ${english}. What would you like to say first?`,
      `我们来练习这个情景${chinese ? `：${chinese}` : ''}。你想先说些什么？`,
      'Hello! I would like to ask you a few questions.', '你好！我想问你几个问题。',
    ]),
  };
  return { code: '0', scene };
}
