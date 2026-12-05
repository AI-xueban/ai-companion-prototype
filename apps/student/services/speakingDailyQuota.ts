// Local prototype quota. Production limits must be checked by the backend.
export const SPEAKING_DAILY_QUOTA_KEY = 'ai_friend_english_speaking_daily_quota_v1';
export const SPEAKING_DAILY_LIMIT = 3;
type QuotaStorage = Pick<Storage, 'getItem' | 'setItem'>;
type Quota = { day: string; sessionIds: string[] };

function dayKey(now: Date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(now);
}

function readQuota(storage: QuotaStorage, now: Date): Quota {
  const day = dayKey(now);
  const raw = storage.getItem(SPEAKING_DAILY_QUOTA_KEY);
  let saved: Partial<Quota> | null = null;
  try { saved = raw ? JSON.parse(raw) : null; } catch { /* Ignore corrupt demo state. */ }
  return { day, sessionIds: saved?.day === day && Array.isArray(saved.sessionIds)
    ? [...new Set(saved.sessionIds.filter((id): id is string => typeof id === 'string' && id.length > 0))] : [] };
}

export function remainingSpeakingPractices(storage: QuotaStorage = localStorage, now = new Date()) {
  return Math.max(0, SPEAKING_DAILY_LIMIT - readQuota(storage, now).sessionIds.length);
}

export function consumeSpeakingPractice(sessionId: string, storage: QuotaStorage = localStorage, now = new Date()) {
  const quota = readQuota(storage, now);
  if (!sessionId) return { allowed: false, remaining: remainingSpeakingPractices(storage, now) };
  if (quota.sessionIds.includes(sessionId)) return { allowed: true, remaining: Math.max(0, SPEAKING_DAILY_LIMIT - quota.sessionIds.length) };
  if (quota.sessionIds.length >= SPEAKING_DAILY_LIMIT) return { allowed: false, remaining: 0 };
  quota.sessionIds.push(sessionId);
  storage.setItem(SPEAKING_DAILY_QUOTA_KEY, JSON.stringify(quota));
  return { allowed: true, remaining: SPEAKING_DAILY_LIMIT - quota.sessionIds.length };
}

export function resetSpeakingPractices(storage: QuotaStorage = localStorage, now = new Date()) {
  storage.setItem(SPEAKING_DAILY_QUOTA_KEY, JSON.stringify({ day: dayKey(now), sessionIds: [] }));
  return SPEAKING_DAILY_LIMIT;
}
