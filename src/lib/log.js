// Activity log helpers: grouping, names and stats. Pure; entry dates are local `YYYY-MM-DDTHH:mm`.

import { KINDS, lengthUnit } from './kinds';

const byDateDesc = (a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1);

/** Entries newest first, grouped by calendar month: `[{ key: 'YYYY-MM', label, entries }]`. */
export function groupByMonth(activity, now = new Date()) {
  const groups = [];
  for (const entry of [...activity].sort(byDateDesc)) {
    const key = entry.date.slice(0, 7);
    let group = groups.at(-1);
    if (!group || group.key !== key) {
      const [y, m] = key.split('-').map(Number);
      const opts = { month: 'long' };
      if (y !== now.getFullYear()) opts.year = 'numeric';
      const label = Number.isFinite(y) && Number.isFinite(m) ? new Date(y, m - 1, 1).toLocaleDateString(undefined, opts) : 'Undated';
      group = { key, label, entries: [] };
      groups.push(group);
    }
    group.entries.push(entry);
  }
  return groups;
}

const fold = (name) => name.trim().toLowerCase();

/**
 * Names to offer in the log dialog: tonight's going guests, then maybes, then the rest of
 * the guest list, then everyone from past plays (most frequent first). Deduped, case-insensitive.
 */
export function knownPlayerNames(night, plays) {
  const seen = new Set();
  const out = [];
  const push = (name) => {
    const key = fold(name);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(name.trim());
  };
  const guests = night?.guests ?? [];
  for (const status of ['going', 'maybe', 'not-going']) {
    guests.filter((g) => g.status === status).forEach((g) => push(g.name));
  }
  const counts = new Map();
  for (const play of plays) {
    for (const name of play.players) {
      const key = fold(name);
      const entry = counts.get(key) ?? { name, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).forEach((e) => push(e.name));
  return out;
}

const DAY = 24 * 60 * 60 * 1000;

/** Whole days between a local date string and now (never negative). */
export function daysSince(date, now = Date.now()) {
  const t = new Date(date).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((now - t) / DAY));
}

/** "today", "3 days ago", "5 weeks ago", "8 months ago", "2 years ago". */
export function agoLabel(days) {
  if (days == null) return '';
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 730) return `${Math.round(days / 30.4)} months ago`;
  return `${Math.round(days / 365)} years ago`;
}

/** True when the item counts in reading stats as pages (print and ebook). */
const countsPages = (item) => item.kind === 'book' && lengthUnit(item.kind, item.format) === 'pages';

/** Items still waiting their turn: owned and not finished, dropped or only wished for. */
const OPEN_STATUSES = new Set(['backlog', 'active']);

const byLatest = (a, b) => (b.last ?? '').localeCompare(a.last ?? '');

/**
 * Everything the Log stats show, for the kinds in scope (empty `kinds` means every kind).
 * Headline figures cover the calendar year of `now`; the rest covers the whole log.
 * Time figures are estimates from each item's listed length: a board game's playtime per
 * session, and a whole item's length once when it is finished.
 * @returns {{
 *   year: number, entries: number, kinds: string[],
 *   figures: { id: 'finished' | 'nights' | 'pages' | 'played' | 'watched' | 'watchedHeard' | 'listened', value: number }[],
 *   byKind: { kind: object, count: number }[],
 *   mostUsed: { item: object, count: number, last: string }[],
 *   winners: { name: string, wins: number, played: number }[] | null,
 *   dusty: { item: object, last: string | null, days: number | null }[],
 * }}
 */
export function logStats(activity, items, { kinds = [], top = 5, now = Date.now() } = {}) {
  const scope = kinds.length ? KINDS.filter((k) => kinds.includes(k.id)).map((k) => k.id) : KINDS.map((k) => k.id);
  const inScope = (item) => scope.includes(item.kind);
  const itemById = new Map(items.map((i) => [i.id, i]));
  const scopedItems = items.filter(inScope);
  // Entries for removed items only count when every kind is in view.
  const entries = activity.filter((a) => {
    const item = itemById.get(a.itemId);
    return item ? inScope(item) : kinds.length === 0;
  });

  const year = new Date(now).getFullYear();
  const thisYear = entries.filter((a) => a.date.startsWith(`${year}-`));
  const has = (kind) => scope.includes(kind);

  let finished = 0;
  let pages = 0;
  let playMinutes = 0;
  let watchMinutes = 0;
  const nights = new Set();
  for (const entry of thisYear) {
    const item = itemById.get(entry.itemId);
    if (entry.type === 'finished') finished += 1;
    if (item?.kind === 'board' && entry.type === 'session') {
      // A night needs company: someone besides you on the list (the host is never listed).
      if (entry.players.length > 0) nights.add(entry.date.slice(0, 10));
      playMinutes += item.length ?? 0;
    } else if (item && entry.type === 'finished') {
      if (countsPages(item)) pages += item.length ?? 0;
      else if (item.kind === 'video') playMinutes += item.length ?? 0;
      else watchMinutes += item.length ?? 0;
    }
  }
  const hours = (minutes) => Math.round(minutes / 60);

  const figures = [{ id: 'finished', value: finished }];
  if (has('board')) figures.push({ id: 'nights', value: nights.size });
  if (has('book')) figures.push({ id: 'pages', value: pages });
  if (has('board') || has('video')) figures.push({ id: 'played', value: hours(playMinutes) });
  if (has('film') || has('music') || has('book')) {
    // Audiobooks count here too, so books in scope mean listening.
    const id = has('film') ? (has('music') || has('book') ? 'watchedHeard' : 'watched') : 'listened';
    figures.push({ id, value: hours(watchMinutes) });
  }
  // Board-only scope: finishing does not apply, so lead with nights.
  if (scope.length === 1 && scope[0] === 'board') figures.shift();

  const byKind = KINDS.filter((k) => has(k.id))
    .map((kind) => ({ kind, count: thisYear.filter((a) => itemById.get(a.itemId)?.kind === kind.id).length }))
    .filter((k) => k.count > 0)
    .sort((a, b) => b.count - a.count);

  // Most used: sessions and finishes per item still in the library.
  const uses = new Map();
  const lastUse = new Map();
  for (const entry of entries) {
    if (!itemById.has(entry.itemId)) continue;
    if (!lastUse.get(entry.itemId) || entry.date > lastUse.get(entry.itemId)) lastUse.set(entry.itemId, entry.date);
    if (entry.type === 'started') continue;
    uses.set(entry.itemId, (uses.get(entry.itemId) ?? 0) + 1);
  }
  const mostUsed = [...uses.entries()]
    .map(([id, count]) => ({ item: itemById.get(id), count, last: lastUse.get(id) }))
    .sort((a, b) => b.count - a.count || byLatest(a, b) || a.item.title.localeCompare(b.item.title))
    .slice(0, top);

  // Win leaderboard, board games only: names matched case-insensitively, shown as first written.
  let winners = null;
  if (has('board')) {
    const people = new Map();
    const person = (name) => {
      const key = fold(name);
      if (!people.has(key)) people.set(key, { name: name.trim(), wins: 0, played: 0 });
      return people.get(key);
    };
    for (const entry of entries) {
      const item = itemById.get(entry.itemId);
      if (entry.type !== 'session' || (item && item.kind !== 'board')) continue;
      const won = new Set(entry.winners.map(fold));
      for (const name of entry.players) {
        const p = person(name);
        p.played += 1;
        if (won.has(fold(name))) p.wins += 1;
      }
      // A winner not listed as a player still counts as having played.
      for (const name of entry.winners) {
        if (!entry.players.some((n) => fold(n) === fold(name))) {
          const p = person(name);
          p.played += 1;
          p.wins += 1;
        }
      }
    }
    winners = [...people.values()]
      .filter((p) => p.wins > 0)
      .sort((a, b) => b.wins - a.wins || a.played - b.played || a.name.localeCompare(b.name))
      .slice(0, top);
  }

  // Gathering dust: open items never touched first (oldest added first), then the longest since last use.
  const dusty = scopedItems
    .filter((item) => OPEN_STATUSES.has(item.status))
    .map((item) => ({ item, last: lastUse.get(item.id) ?? null }))
    .sort((a, b) => {
      if (!a.last && !b.last) return (a.item.addedAt ?? '').localeCompare(b.item.addedAt ?? '') || a.item.title.localeCompare(b.item.title);
      if (!a.last) return -1;
      if (!b.last) return 1;
      return a.last.localeCompare(b.last);
    })
    .slice(0, top)
    .map((entry) => ({ ...entry, days: entry.last ? daysSince(entry.last, now) : null }));

  return { year, entries: entries.length, kinds: scope, figures, byKind, mostUsed, winners, dusty };
}

/** Entries whose item is one of `kinds` (all entries when `kinds` is empty; removed items only then). */
export function filterActivityByKind(activity, items, kinds) {
  if (!kinds.length) return activity;
  const kindOf = new Map(items.map((i) => [i.id, i.kind]));
  return activity.filter((a) => kinds.includes(kindOf.get(a.itemId)));
}

/** Years that have entries, newest first. */
export function logYears(activity) {
  return [...new Set(activity.map((a) => a.date.slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))].sort().reverse().map(Number);
}

/**
 * One year of the log for the review page: the Log stats of that year alone, plus what was
 * finished (month by month), the best rated finishes and the people at the table.
 */
export function yearReview(activity, items, year) {
  const entries = activity.filter((a) => a.date.startsWith(`${year}-`));
  const itemById = new Map(items.map((i) => [i.id, i]));
  const stats = logStats(entries, items, { now: new Date(year, 11, 31).getTime() });

  const finishes = entries
    .filter((a) => a.type === 'finished' && itemById.has(a.itemId))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => ({ entry, item: itemById.get(entry.itemId) }));
  const months = [];
  for (const finish of finishes) {
    const month = Number(finish.entry.date.slice(5, 7)) - 1;
    if (months.at(-1)?.month !== month) {
      months.push({ month, label: new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long' }), finishes: [] });
    }
    months.at(-1).finishes.push(finish);
  }

  const best = finishes
    .map(({ entry, item }) => ({ item, rating: entry.rating || item.rating }))
    .filter((f) => f.rating >= 4)
    .sort((a, b) => b.rating - a.rating)
    .filter((f, i, all) => all.findIndex((x) => x.item.id === f.item.id) === i)
    .slice(0, 5);

  const people = new Map();
  for (const entry of entries) {
    for (const name of entry.players) {
      const key = fold(name);
      const person = people.get(key) ?? { name: name.trim(), count: 0 };
      person.count += 1;
      people.set(key, person);
    }
  }
  const company = [...people.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 5);

  return { year, entries: entries.length, stats, months, best, company };
}
