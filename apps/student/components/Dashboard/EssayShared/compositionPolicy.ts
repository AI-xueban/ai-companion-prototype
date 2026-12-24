// Product limits shared by capture, validation and the user-visible history list.
export const COMPOSITION_PHOTO_LIMIT = 4;
export const COMPOSITION_HISTORY_MONTHS = 6;
export const COMPOSITION_HISTORY_LIMIT = 50;
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;

/** A rolling six-calendar-month window in Beijing time; clamp month-end dates. */
export function compositionHistoryCutoff(now = Date.now()): number {
  const local = new Date(now + BEIJING_OFFSET_MS);
  const target = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - COMPOSITION_HISTORY_MONTHS, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(local.getUTCDate(), lastDay),
    local.getUTCHours(), local.getUTCMinutes(), local.getUTCSeconds(), local.getUTCMilliseconds()) - BEIJING_OFFSET_MS;
}

/** This is a view filter: never delete archived records or original correction data. */
export function visibleCompositionHistory<T extends { createdAt: number }>(records: readonly T[], now = Date.now()): T[] {
  const cutoff = compositionHistoryCutoff(now);
  return records.filter(record => Number.isFinite(record.createdAt) && record.createdAt >= cutoff && record.createdAt <= now)
    .sort((a, b) => b.createdAt - a.createdAt).slice(0, COMPOSITION_HISTORY_LIMIT);
}
