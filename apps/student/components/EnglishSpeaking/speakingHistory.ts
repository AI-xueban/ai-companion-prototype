import { speakingScenes } from './speakingScenes';
import { speakingSceneSnapshot, type SpeakingReport } from '../../services/englishSpeakingDemo';

export type Turn = { originalAudioUrl?: string; expressions?: string[]; question: string; translation: string; answer: string; usedHint: boolean; answerZh?: string; textOnly?: boolean; hintAnswer?: string; hintTranslation?: string; source?: 'speech' | 'translation' | 'reading' };
export type Session = { id: string; userLevel?: string; catalogVersion?: 3; topic: number; scene?: number; turns: Turn[]; sceneSnapshot?: ReturnType<typeof speakingSceneSnapshot>; report?: SpeakingReport; createdAt?: string; demoVersion?: 2 };

const STORAGE_KEY = 'ai_friend_english_speaking_history_v1';

export function createSpeakingSession(topic = 0, scene = 0): Session {
  return { id: crypto.randomUUID(), topic, scene, catalogVersion: 3, turns: [], sceneSnapshot: speakingSceneSnapshot(topic, scene), createdAt: new Date().toISOString(), demoVersion: 2 };
}

export function loadSpeakingHistory(): Session[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(stored)) return [];
    return stored.map(item => item && item.catalogVersion !== 3 ? { ...item, topic: item.topic + 3, catalogVersion: 3 } : item).filter((item): item is Session => (
      item && typeof item.id === 'string' && Number.isInteger(item.topic)
      && speakingScenes[item.topic]?.[item.scene ?? 0]
      && Array.isArray(item.turns) && item.turns.length > 0
      && item.turns.every((turn: Turn) => turn && typeof turn.question === 'string'
        && typeof turn.translation === 'string' && typeof turn.answer === 'string'
        && typeof turn.usedHint === 'boolean'
        && (turn.expressions === undefined || (Array.isArray(turn.expressions) && turn.expressions.every(text => typeof text === 'string')))
        && (turn.textOnly === undefined || typeof turn.textOnly === 'boolean')
        && [turn.answerZh, turn.hintAnswer, turn.hintTranslation].every(text => text === undefined || typeof text === 'string'))
    )).map(item => ({ ...item, turns: item.turns.map(turn => ({ ...turn, originalAudioUrl: undefined })), sceneSnapshot: speakingSceneSnapshot(item.topic, item.scene ?? 0), report: undefined }));
  } catch {
    return [];
  }
}

export function saveSpeakingHistory(sessions: Session[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions, (key, value) => key === 'originalAudioUrl' ? undefined : value));
    return true;
  } catch {
    return false;
  }
}
