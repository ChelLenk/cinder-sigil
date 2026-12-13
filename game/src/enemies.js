// Enemy roster: 13 regulars, 3 elites, 1 boss. Each has a readable intent
// cycle (attack / defend / buff / debuff / summon) so the player can plan a
// turn around the telegraphed move — the heart of a deckbuilder.
export const ENEMIES = {
  husk:     { name:'Ash Husk', hp:[28,34], art:'husk', hue:'#c9b8a3', moves:[{k:'atk',v:6},{k:'atk',v:8},{k:'def',v:6}] },
  cultist:  { name:'Bell Cultist', hp:[30,36], art:'cultist', hue:'#b18cff', moves:[{k:'buff',v:2},{k:'atk',v:7},{k:'atk',v:9}] },
  jaw:      { name:'Jaw Lantern', hp:[36,44], art:'jaw', hue:'#ffb36b', moves:[{k:'atk',v:9},{k:'def',v:8},{k:'atk',v:11}] },
  spider:   { name:'Chapel Spider', hp:[26,32], art:'spider', hue:'#4fd1a5', moves:[{k:'atk',v:5,hits:2},{k:'debuff',v:1},{k:'atk',v:8}] },
  knight:   { name:'Drowned Knight', hp:[44,52], art:'knight', hue:'#7fb2d9', moves:[{k:'def',v:10},{k:'atk',v:12},{k:'atk',v:8},{k:'buff',v:2}] },
  imp:      { name:'Cinder Imp', hp:[22,28], art:'imp', hue:'#ff7a45', moves:[{k:'atk',v:7},{k:'atk',v:5,hits:2},{k:'debuff',v:1}] },
  golem:    { name:'Sigil Golem', hp:[56,66], art:'golem', hue:'#a89f91', moves:[{k:'atk',v:14},{k:'def',v:14},{k:'atk',v:10,hits:2}] },
  wraith:   { name:'Choir Wraith', hp:[34,42], art:'wraith', hue:'#cfd8dc', moves:[{k:'debuff',v:2},{k:'atk',v:10},{k:'atk',v:7,hits:2}] },
  brute:    { name:'Pew Brute', hp:[50,60], art:'brute', hue:'#e5484d', moves:[{k:'atk',v:15},{k:'atk',v:9},{k:'buff',v:3}] },
  acolyte:  { name:'Ash Acolyte', hp:[30,38], art:'acolyte', hue:'#ffd166', moves:[{k:'heal',v:8},{k:'atk',v:8},{k:'def',v:8}] },
  hound:    { name:'Ember Hound', hp:[32,40], art:'hound', hue:'#ff9e57', moves:[{k:'atk',v:6,hits:2},{k:'atk',v:11},{k:'atk',v:6,hits:2}] },
  sentry:   { name:'Bronze Sentry', hp:[48,56], art:'sentry', hue:'#d9a441', moves:[{k:'def',v:12},{k:'atk',v:13},{k:'debuff',v:1}] },
  // Penitent Scribe: a frail mid-run support that chips away with Weak
  // before striking — punishes decks that ignore debuffs. Reuses the
  // cultist silhouette so no new art is required.
  scribe:   { name:'Penitent Scribe', hp:[26,34], art:'cultist', hue:'#8fd0c5', moves:[{k:'debuff',v:1},{k:'atk',v:6},{k:'atk',v:4,hits:2},{k:'def',v:7}] },
  // elites
  bellwether:{ name:'The Bellwether', hp:[96,110], art:'bellwether', hue:'#ff4d6d', elite:true, moves:[{k:'atk',v:12,hits:2},{k:'buff',v:3},{k:'atk',v:18},{k:'def',v:16}] },
  twinchoir: { name:'Twin Choir', hp:[88,100], art:'choir', hue:'#b18cff', elite:true, moves:[{k:'debuff',v:2},{k:'atk',v:9,hits:3},{k:'heal',v:12},{k:'atk',v:16}] },
  furnaceman:{ name:'Furnace Man', hp:[105,120], art:'furnace', hue:'#ff7a45', elite:true, moves:[{k:'atk',v:20},{k:'def',v:18},{k:'atk',v:10,hits:2},{k:'buff',v:2}] },
  // boss
  bell:     { name:'THE DROWNED BELL', hp:[210,210], art:'boss', hue:'#ffd166', boss:true, moves:[{k:'atk',v:14,hits:2},{k:'debuff',v:2},{k:'atk',v:24},{k:'def',v:24},{k:'buff',v:3},{k:'atk',v:11,hits:3}] },
};
const EARLY = ['husk','cultist','imp','spider','jaw'];
const MID = ['jaw','knight','wraith','hound','acolyte','imp','spider','scribe'];
const LATE = ['knight','golem','brute','sentry','wraith','hound','scribe'];
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['bell'];
  if (kind === 'elite') return [rng.pick(['bellwether','twinchoir','furnaceman'])];
  const pool = floor <= 4 ? EARLY : floor <= 9 ? MID : LATE;
  const count = floor <= 2 ? rng.int(1, 2) : rng.int(2, 3);
  const out = [];
  for (let i = 0; i < count; i++) out.push(rng.pick(pool));
  if (out.filter((x) => x === 'acolyte').length > 1) out[0] = 'husk';
  return out;
}
export function spawnEnemy(rng, id, floor) {
  const base = ENEMIES[id];
  const scale = 1 + Math.max(0, floor - 1) * 0.045;
  const hp = Math.round(rng.int(base.hp[0], base.hp[1]) * (base.boss || base.elite ? 1 : scale));
  return {
    id, name: base.name, art: base.art, hue: base.hue, elite: !!base.elite, boss: !!base.boss,
    hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
    moves: base.moves, moveIdx: rng.int(0, base.moves.length - 1), intent: null,
    flash: 0, dead: false,
  };
}
export function rollIntent(rng, e) {
  // Mostly follow the cycle (readable), sometimes repeat — never buff 3x.
  if (rng.chance(0.78)) e.moveIdx = (e.moveIdx + 1) % e.moves.length;
  e.intent = e.moves[e.moveIdx];
  return e.intent;
}
export function intentText(e) {
  const m = e.intent; if (!m) return '';
  if (m.k === 'atk') {
    let v = m.v + e.str; if (e.weak > 0) v = Math.floor(v * 0.75);
    return '⚔ ' + v + (m.hits ? '×' + m.hits : '');
  }
  if (m.k === 'def') return '🛡 ' + m.v;
  if (m.k === 'buff') return '⬆ Str +' + m.v;
  if (m.k === 'debuff') return '⬇ Weak ' + m.v;
  if (m.k === 'heal') return '✚ Heal ' + m.v;
  return m.k;
}
