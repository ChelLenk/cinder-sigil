// Seeded RNG (mulberry32) so a run seed fully determines map, shuffles,
// enemy patterns and rewards — daily seeds and screenshots reproduce.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // Pick an item with probability proportional to its weight.
    // Accepts either [item, weight] pairs or objects with a numeric
    // `weight` field; non-positive weights are never chosen. Falls back
    // to a uniform pick if every weight is non-positive, so callers
    // (reward rarities, enemy tables) never get undefined on a bad table.
    weightedPick(entries) {
      if (!entries || !entries.length) return undefined;
      const itemOf = (e) => (Array.isArray(e) ? e[0] : e);
      const weightOf = (e) => {
        const w = Array.isArray(e) ? e[1] : e && e.weight;
        return Number.isFinite(w) && w > 0 ? w : 0;
      };
      const total = entries.reduce((sum, e) => sum + weightOf(e), 0);
      if (total <= 0) return itemOf(entries[Math.floor(next() * entries.length)]);
      let roll = next() * total;
      for (const e of entries) {
        roll -= weightOf(e);
        if (roll < 0) return itemOf(e);
      }
      return itemOf(entries[entries.length - 1]);
    },
    shuffle(arr) {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
  };
}
export function seedFromQuery() {
  const q = new URLSearchParams(location.search);
  const s = parseInt(q.get('seed') || '', 10);
  if (Number.isFinite(s)) return s;
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
