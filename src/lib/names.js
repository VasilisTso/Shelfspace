// Surnames for spines and creator sort.

/** Lowercase words that belong to the surname after them ("Ursula K. Le Guin", "Ludwig van Beethoven"). */
const PARTICLES = new Set([
  'le', 'la', 'de', 'du', 'des', 'del', 'della', 'di', 'da', 'dos', 'van', 'von', 'der', 'den', 'ter', 'ten', 'st.', 'st', 'saint', 'al', 'el', 'bin', 'ibn',
]);
const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i;

/** "Ursula K. Le Guin" -> "Le Guin", "Frank Herbert" -> "Herbert". The first word is never a particle. */
export function surname(creator) {
  const words = creator.trim().split(/\s+/);
  while (words.length > 1 && SUFFIX.test(words.at(-1))) words.pop();
  let start = words.length - 1;
  while (start > 1 && PARTICLES.has(words[start - 1].toLowerCase())) start -= 1;
  return words.slice(start).join(' ').replace(/,$/, '');
}
