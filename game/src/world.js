// Branching room map: 15 floors × 5 lanes, edges only to adjacent lanes,
// guaranteed reachable boss, shops/rests/elites placed by floor band.
import { FLOORS, LANES } from './config.js';
export function generateMap(rng) {
  const nodes = [];
  for (let f = 1; f <= FLOORS; f++) {
    for (let lane = 0; lane < LANES; lane++) {
      if (f === FLOORS && lane !== 2) continue;
      if (f > 1 && f < FLOORS && rng.chance(0.18)) continue; // gaps make paths matter
      nodes.push({ floor: f, lane, type: 'combat', next: [], visited: false,
                   x: 150 + lane * 180 + rng.int(-18, 18), y: 0 });
    }
  }
  const at = (f, lane) => nodes.find((n) => n.floor === f && n.lane === lane);
  for (const n of nodes) {
    if (n.floor === FLOORS) continue;
    for (const dl of [-1, 0, 1]) {
      const t = at(n.floor + 1, n.lane + dl) || (n.floor + 1 === FLOORS ? at(FLOORS, 2) : null);
      if (t && !n.next.includes(t)) n.next.push(t);
    }
    if (!n.next.length) { // reconnect orphans to nearest next-floor node
      const cands = nodes.filter((m) => m.floor === n.floor + 1);
      if (cands.length) n.next.push(cands.sort((a, b) => Math.abs(a.lane - n.lane) - Math.abs(b.lane - n.lane))[0]);
    }
  }
  // prune unreachable from floor 1
  const reach = new Set(nodes.filter((n) => n.floor === 1));
  for (let f = 1; f < FLOORS; f++)
    for (const n of [...reach]) if (n.floor === f) n.next.forEach((t) => reach.add(t));
  const kept = nodes.filter((n) => reach.has(n));
  for (const n of kept) n.next = n.next.filter((t) => reach.has(t));
  // type assignment by band
  for (const n of kept) {
    if (n.floor === FLOORS) { n.type = 'boss'; continue; }
    if (n.floor === 1) { n.type = 'combat'; continue; }
    if (n.floor === FLOORS - 1) { n.type = 'rest'; continue; }
    const r = rng.next();
    if (n.floor >= 5 && r < 0.13) n.type = 'elite';
    else if (r < 0.24) n.type = 'event';
    else if (r < 0.35) n.type = 'rest';
    else if (r < 0.45) n.type = 'shop';
    else if (r < 0.52) n.type = 'treasure';
    else n.type = 'combat';
  }
  // guarantee at least one shop and one elite per run
  const mid = kept.filter((n) => n.floor >= 4 && n.floor <= 11 && n.type === 'combat');
  if (mid.length && !kept.some((n) => n.type === 'shop')) rng.pick(mid).type = 'shop';
  if (mid.length && !kept.some((n) => n.type === 'elite')) rng.pick(mid).type = 'elite';
  // guarantee a rest or shop in the back half (floors 8..FLOORS-2) so the
  // player always has a chance to recover or spend before the boss climb;
  // floor FLOORS-1 is already all rests, this covers the approach to it.
  const backHalf = kept.filter((n) => n.floor >= 8 && n.floor <= FLOORS - 2);
  if (backHalf.length && !backHalf.some((n) => n.type === 'rest' || n.type === 'shop')) {
    const spare = backHalf.filter((n) => n.type === 'combat');
    if (spare.length) rng.pick(spare).type = 'rest';
  }
  for (const n of kept) n.y = 652 - (n.floor - 1) * 36;
  return kept;
}
// Node-count helpers: handy for map sanity checks, balance tests and any
// future "rooms remaining" UI without re-walking the graph ad hoc.
export function countNodes(nodes) {
  return Array.isArray(nodes) ? nodes.length : 0;
}
export function countByType(nodes) {
  const counts = {};
  for (const n of nodes || []) counts[n.type] = (counts[n.type] || 0) + 1;
  return counts;
}
export const EVENTS = [
  { title:'The Sunken Font', body:'Black water mirrors a face that is almost yours. Drink, or fill a vial?',
    choices:[{label:'Drink deep (+14 HP, gain a Curse-like Strike)', fx:{heal:14,addCard:'strike'}},
             {label:'Fill a vial (gain a potion)', fx:{potion:true}},
             {label:'Leave it be', fx:{}}] },
  { title:'A Gambler of Ashes', body:'“Double or nothing, sigil-bearer?” His dice are teeth.',
    choices:[{label:'Bet 40 gold', fx:{gamble:40}},
             {label:'Walk away', fx:{}}] },
  { title:'The Choir Loft', body:'A hymn in a language of bells. Listening changes you.',
    choices:[{label:'Listen (upgrade a random card)', fx:{upgradeRandom:true}},
             {label:'Cover your ears (+30 gold from the collection plate)', fx:{gold:30}}] },
  { title:'Furnace Shrine', body:'Offer a card to the fire; it returns something brighter.',
    choices:[{label:'Offer a card (remove 1, gain a relic)', fx:{removeForRelic:true}},
             {label:'Warm your hands (+8 HP)', fx:{heal:8}}] },
  { title:'The Drowned Confessional', body:'Whisper a sin. The water whispers one back.',
    choices:[{label:'Confess (lose 6 HP, gain a rare card)', fx:{hp:-6,rareCard:true}},
             {label:'Stay silent', fx:{}}] },
];
