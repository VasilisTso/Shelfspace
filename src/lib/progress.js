// How far along an item is: pages, episodes, hours or minutes, depending on the kind and format.

const round1 = (n) => Math.round(n * 10) / 10;

/** `'page' | 'episode' | 'hour' | 'min'`, or null for kinds without a place to stop (board games, music). */
export function progressUnit(kind, format) {
  if (kind === 'book') return format === 'audio' ? 'hour' : 'page';
  if (kind === 'video') return 'hour';
  if (kind === 'film') return format === 'series' ? 'episode' : 'min';
  return null;
}

/** The end of the item in its progress unit, or null when unknown. */
export function progressTotal(item) {
  const unit = progressUnit(item.kind, item.format);
  if (!unit) return null;
  if (unit === 'episode') return item.episodes ?? null;
  if (item.length == null) return null;
  return unit === 'hour' ? round1(item.length / 60) : item.length;
}

/** A stored or typed progress value cleaned for the item, or null. */
export function toProgress(value, item) {
  const unit = progressUnit(item.kind, item.format);
  if (!unit || value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  const clean = unit === 'hour' ? round1(n) : Math.round(n);
  const total = progressTotal(item);
  return Math.min(clean, total ?? 99999);
}

/** 0 to 1, or null without a total. */
export function progressFraction(item) {
  const total = progressTotal(item);
  return item.progress != null && total ? Math.min(item.progress / total, 1) : null;
}

/** "Page 120 of 304", "Episode 3", "12 of 80 h". Null when nothing is recorded. */
export function progressLabel(item) {
  if (item.progress == null) return null;
  const unit = progressUnit(item.kind, item.format);
  const total = progressTotal(item);
  const of = total ? ` of ${total}` : '';
  if (unit === 'page') return `Page ${item.progress}${of}`;
  if (unit === 'episode') return `Episode ${item.progress}${of}`;
  return `${item.progress}${of} ${unit === 'hour' ? 'h' : 'min'}`;
}

/** Field label for typing progress. */
export const PROGRESS_FIELD = { page: 'Page', episode: 'Episode', hour: 'Hours in', min: 'Minutes in' };
