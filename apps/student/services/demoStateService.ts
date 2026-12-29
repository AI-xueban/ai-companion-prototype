import { SPEAKING_DAILY_QUOTA_KEY } from './speakingDailyQuota';
import { resetCompositionQuota } from './compositionQuota';
import { clearPaperDocuments } from './printedFileService';
import { resetTopicDemo } from './lumiTopicRecommendations';
import { studentLoginKey } from './studentLoginDemo';

const LOCAL_STORAGE_KEYS = new Set([
  studentLoginKey,
  SPEAKING_DAILY_QUOTA_KEY,
  'ai_friend_english_speaking_history_v1',
  'ai_friend_book_knowledge_progress_v1',
  'ai_friend_mistake_correction_states_v1',
  'ai_friend_daily_word_check_ins',
  'ai_friend_mistake_reasons',
  'ai_friend_question_feedback',
  'ai_friend_reward_ledger_v1',
  'ai_friend_reward_history_v1',
  'ai_friend_similar_attempts',
  'ai_friend_tutor_explain_feedback',
  'ai_friend_tutor_auto_voice',
  'ai_friend_textbook_versions_v1',
  'ai_friend_academic_context_v1',
  'kg-chinese-display-scheme',
  'kg-mastery-overrides',
  'lumi-space-auto-voice',
  'mockTeacherToken',
  'ai-companion:print-question-type-preferences:v1',
  'ai-companion:printed-files:v1',
  'ai-companion:teacher-student-registry:v1',
  'ai-companion:teacher-school-management:v1',
  'ai-companion-device-controls-v2',
  'ai-companion-device-control-history-v2',
]);

const LOCAL_STORAGE_PREFIXES = [
  'ai-companion:encyclopedia:v1:',
  'ai-companion:encyclopedia-history:v1:',
  'ai-companion:encyclopedia-music:v1:',
  'ai-companion:speed-math:v1:',
  'ai-companion:speed-math:v2:',
  'ai-companion:speed-math:v3:',
  'ai-companion:composition:',
  'ai-companion-borrowing-v3:',
  'ai_friend_reward_stats_',
  'kg-last-scope-',
  'sync-lesson-progress-',
];

const SESSION_STORAGE_KEYS = new Set([
  'kg-practice-pending',
]);

const SESSION_STORAGE_PREFIXES = [
  'kg-return-node-',
  'kg-sync-lesson-kpoints-',
];

function removeProjectEntries(
  storage: Storage,
  exactKeys: Set<string>,
  prefixes: string[],
): number {
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
    .filter((key): key is string => Boolean(key));

  const projectKeys = keys.filter((key) => (
    exactKeys.has(key) || prefixes.some((prefix) => key.startsWith(prefix))
  ));

  projectKeys.forEach((key) => storage.removeItem(key));
  return projectKeys.length;
}

export function resetDemoPersistentState(): number {
  if (typeof window === 'undefined') return 0;
  resetTopicDemo();
  void resetCompositionQuota().catch(console.error);
  void clearPaperDocuments().catch(console.error);

  return removeProjectEntries(localStorage, LOCAL_STORAGE_KEYS, LOCAL_STORAGE_PREFIXES)
    + removeProjectEntries(sessionStorage, SESSION_STORAGE_KEYS, SESSION_STORAGE_PREFIXES);
}
