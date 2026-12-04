import type { Session } from '../components/EnglishSpeaking/speakingHistory';
import { speakingScenes } from '../components/EnglishSpeaking/speakingScenes';

// Local presentation fixtures only. This module deliberately has no network client.
export type SpeakingEvaluation = {
  index: string; speaker: 'User'; content: string; needImprove: 'true' | 'false';
  paraphrase: { rawSent: string; diffs: { text: string; operation: 'EQUAL' | 'DELETE' | 'INSERT' }[] | null }[] | null;
  suggest: {
    grammar: { advice: string; score: string } | null;
    voice: { overall: string; words: { word: string; text: string }[] } | null;
  };
};
export type SpeakingReport = {
  history: SpeakingEvaluation[];
  scene: { emoji: string; name: string };
  summary: { grammarScore: string; voiceScore: string | null; wordNum: string; star: string };
};
export const demoWait = (ms = 700) => new Promise<void>(resolve => window.setTimeout(resolve, ms));
// Progress is a local demonstration, not an interpretation of vendor report stars.
export function getDemoSceneTasks(title: string, turns: number) {
  return [
    { id: 'main', title: `聊聊${title}`, main: true, completed: turns >= 1 },
    { id: 'answer', title: `回答${title.replace(/^我的/, '')}相关问题`, main: false, completed: turns >= 1 },
    { id: 'experience', title: '分享自己的经历', main: false, completed: turns >= 4 },
    { id: 'reason', title: '为回答补充一个理由', main: false, completed: turns >= 8 },
  ];
}
export function speakingSceneSnapshot(topic: number, scene: number) {
  const item = speakingScenes[topic][scene];
  return {
    content: item.en, emoji: '💬', botRole: 'Conversation partner', botGender: 'Female', userRole: 'Student',
    mainTask: `Talk about ${item.en.toLowerCase()}`,
    subTasks: ['Answer the questions about this topic', 'Share your own experience', 'Give a reason for your answer'],
  };
}
export function createDemoReport(session: Session): SpeakingReport {
  const history: SpeakingEvaluation[] = session.turns.map((turn, index) => {
    const hasVoice = !turn.textOnly;
    const needsWork = index % 3 === 0;
    const word = turn.answer.split(/\s+/).find(value => value.replace(/[^a-z]/gi, '').length > 5)?.replace(/[^a-z]/gi, '') || 'I';
    const short = turn.answer.length < 30 || turn.answer.trim().split(/\s+/).length < 3;
    return {
      index: String(index * 2 + 1), speaker: 'User', content: turn.answer, needImprove: needsWork ? 'true' : 'false',
      paraphrase: short ? null : [{ rawSent: turn.answer, diffs: needsWork ? [
        { text: turn.answer.replace(/[.!?]$/, ''), operation: 'EQUAL' },
        { text: turn.answer.match(/[.!?]$/)?.[0] || '', operation: 'DELETE' },
        { text: ', and I would like to share more about it.', operation: 'INSERT' },
      ] : null }],
      suggest: {
        grammar: index % 4 === 3 ? null : { score: String([82, 91, 88][index % 3]), advice: needsWork ? '主要意思清楚。可以在回答后补充一个相关细节，让表达更完整。' : '语法结构清楚，词语搭配自然，能完整表达自己的意思。' },
        voice: !hasVoice || index % 4 === 2 ? null : { overall: String([84, 92, 87][index % 3]), words: needsWork ? [{ word, text: `留意 ${word} 的重音与词尾，听一遍示范后再练习。` }] : [] },
      },
    };
  });
  const mean = (values: number[]) => values.length ? String(Math.round(values.reduce((a, b) => a + b, 0) / values.length)) : null;
  return {
    history, scene: { emoji: '💬', name: session.sceneSnapshot?.content || speakingScenes[session.topic][session.scene ?? 0].en },
    summary: {
      grammarScore: mean(history.flatMap(item => item.suggest.grammar ? [Number(item.suggest.grammar.score)] : [])) || '0',
      voiceScore: mean(history.flatMap(item => item.suggest.voice ? [Number(item.suggest.voice.overall)] : [])),
      wordNum: String(session.turns.reduce((sum, turn) => sum + turn.answer.trim().split(/\s+/).length, 0)),
      star: String(session.turns.length >= 8 ? 3 : session.turns.length >= 4 ? 2 : session.turns.length ? 1 : 0),
    },
  };
}

// Three local fixtures demonstrate count=3; these are not live vendor responses.
export function demoSpeakingHints(answer: string, translation: string) {
  const alternatives: Record<string, [string, string][]> = {
    'My parents and I prepare it together.': [['I help my parents prepare the meal.', '我帮父母一起准备饭菜。'], ['We all work together to get dinner ready.', '我们一起把晚餐准备好。']],
    'I play basketball with my classmates after school.': [['My classmates and I play basketball after school.', '放学后，我和同学们一起打篮球。'], ['After school, I usually play basketball with my classmates.', '放学后，我通常和同学们一起打篮球。']],
  };
  const continuation = answer.startsWith('I ') || answer.startsWith("I'm") ? answer : answer.charAt(0).toLowerCase() + answer.slice(1);
  return [{ text: answer, translation }, ...(alternatives[answer] || [['Well, ' + continuation, '嗯，' + translation], ['Actually, ' + continuation, '其实，' + translation]]).map(([text, translation]) => ({ text, translation }))];
}

// Local translation examples only; arbitrary input uses the current scene fixture.
export function demoTranslateChinese(text: string, fallback: string): string {
  const normalize = (value: string) => value.replace(/[\s，。！？、,.!?]/g, '');
  const pairs: [string, string][] = [
    ['家人和朋友会和我一起。', 'My family and friends will join me.'],
    ['我喜欢篮球。', 'I like basketball.'],
    ['我想加入篮球俱乐部。', 'I would like to join the basketball club.'],
    ...speakingScenes.flat().flatMap(scene => scene.prompts.map(prompt => [prompt[3], prompt[2]] as [string, string])),
  ];
  return pairs.find(([zh]) => normalize(zh) === normalize(text))?.[1] || fallback;
}
