// Turn-based card combat: energy, hand/draw/discard/exhaust piles, block,
// Strength/Dexterity, Vulnerable/Weak/Poison/Thorns, enemy intents, potions
// and relic hooks. Pure state transitions; render.js only draws.
import { BASE_ENERGY, HAND_SIZE } from './config.js';
import { cardView, rewardPool } from './cards.js';
import { encounterFor, spawnEnemy, rollIntent } from './enemies.js';
import { sfx } from './audio.js';

export function startCombat(S, kind) {
  const ids = encounterFor(S.rng, S.floor, kind);
  S.enemies = ids.map((id) => spawnEnemy(S.rng, id, S.floor));
  S.combatKind = kind;
  S.drawPile = S.rng.shuffle(S.deck.map((c) => ({ ...c })));
  S.hand = []; S.discardPile = []; S.exhaustPile = [];
  S.block = S.relics.includes('mirror') ? 8 : 0;
  S.str = S.relics.includes('whetstone') ? 1 : 0;
  S.dex = S.relics.includes('silkboots') ? 1 : 0;
  S.thorns = S.relics.includes('thorncrown') ? 2 : 0;
  S.retainBlock = S.relics.includes('anchor');
  S.turn = 0; S.cardsThisTurn = 0;
  if (S.relics.includes('vial')) S.enemies.forEach((e) => { e.poison += 2; });
  S.enemies.forEach((e) => rollIntent(S.rng, e));
  S.log = kind === 'boss' ? 'The Drowned Bell tolls for you.' :
          kind === 'elite' ? 'An elite bars the way!' : 'Enemies approach!';
  S.screen = 'combat'; S.selected = -1; S.target = 0;
  beginTurn(S, true);
}
export function beginTurn(S, first) {
  S.turn++; S.cardsThisTurn = 0;
  if (!first && !S.retainBlock) S.block = 0;
  S.retainBlock = S.relics.includes('anchor');
  S.energy = BASE_ENERGY + (S.relics.includes('hourglass') && S.turn % 3 === 0 ? 1 : 0);
  const drawN = HAND_SIZE + (first && S.relics.includes('lantern') ? 1 : 0);
  drawCards(S, drawN);
  S.log = 'Turn ' + S.turn + ' — play cards, then End Turn (E).';
}
export function drawCards(S, n) {
  for (let i = 0; i < n; i++) {
    if (!S.drawPile.length) {
      if (!S.discardPile.length) return;
      S.drawPile = S.rng.shuffle(S.discardPile); S.discardPile = [];
      S.log = 'Discard shuffled into draw pile.';
    }
    if (S.hand.length < 10) S.hand.push(S.drawPile.pop());
  }
}
function damageEnemy(S, e, raw) {
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; e.flash = 12;
  S.floaters.push({ x: e.x || 700, y: 210, text: '-' + (dmg + blocked), color: '#ffb36b', t: 0 });
  if (e.hp <= 0 && !e.dead) { e.dead = true; S.log = e.name + ' crumbles to ash!'; }
  sfx.hit();
}
function damagePlayer(S, raw, source) {
  let dmg = raw;
  const blocked = Math.min(S.block, dmg);
  S.block -= blocked; dmg -= blocked;
  S.hp -= dmg; S.hurtFlash = 10;
  S.floaters.push({ x: 215, y: 250, text: '-' + dmg, color: '#e5484d', t: 0 });
  if (dmg > 0) sfx.hurt(); else sfx.block();
  if (source && S.thorns > 0 && !source.dead) damageEnemy(S, source, S.thorns);
  if (S.hp <= 0) {
    if (S.relics.includes('feather') && !S.featherUsed) {
      S.featherUsed = true; S.hp = Math.floor(S.maxHp / 2);
      S.log = 'The Phoenix Feather burns — you rise at half health!';
    } else { S.hp = 0; S.screen = 'defeat'; sfx.lose(); }
  }
}
export function cardCost(S, inst) {
  const v = cardView(inst);
  if (S.relics.includes('bellclapper') && S.cardsThisTurn === 2) return 0;
  return v.cost;
}
// Preview the damage a card would deal to one enemy, without mutating any
// state — for tooltips / lethal checks. Mirrors playCard + damageEnemy:
// Strength is added per hit, Vulnerable multiplies per hit (floored), and
// the target's Block absorbs hits in order. Returns per-hit and total
// figures; totalHpDamage is what actually reaches HP after Block.
export function previewDamage(S, inst, target) {
  const fx = cardView(inst).fx;
  const hits = fx.dmg ? (fx.hits || 1) : 0;
  let perHit = 0;
  if (fx.blockAsDmg) perHit = S.block + S.str;
  else if (fx.dmg) perHit = fx.dmg + S.str;
  if (target && target.vuln > 0) perHit = Math.floor(perHit * 1.5);
  const totalHits = fx.blockAsDmg ? 1 : hits;
  let blockLeft = target ? target.block : 0;
  let totalHpDamage = 0;
  for (let h = 0; h < totalHits; h++) {
    const blocked = Math.min(blockLeft, perHit);
    blockLeft -= blocked;
    totalHpDamage += perHit - blocked;
  }
  return {
    perHit,
    hits: totalHits,
    total: perHit * totalHits,
    totalHpDamage,
    lethal: !!target && totalHpDamage >= target.hp,
  };
}
export function playCard(S, handIdx, targetIdx) {
  const inst = S.hand[handIdx]; if (!inst) return false;
  const v = cardView(inst), fx = v.fx, cost = cardCost(S, inst);
  if (cost > S.energy) { S.log = 'Not enough energy for ' + v.name + '.'; return false; }
  const alive = S.enemies.filter((e) => !e.dead);
  if (!alive.length) return false;
  let target = S.enemies[targetIdx] && !S.enemies[targetIdx].dead ? S.enemies[targetIdx] : alive[0];
  S.energy -= cost; S.cardsThisTurn++;
  S.hand.splice(handIdx, 1);
  sfx.card();
  const targets = fx.aoe ? alive : [target];
  if (fx.blockAsDmg) damageEnemy(S, target, S.block + S.str);
  if (fx.dmg) for (const t of targets) for (let h = 0; h < (fx.hits || 1); h++) if (!t.dead) damageEnemy(S, t, fx.dmg + S.str);
  if (fx.poison) { targets.forEach((t) => { t.poison += fx.poison; }); sfx.poison(); }
  if (fx.vuln) targets.forEach((t) => { t.vuln += fx.vuln; });
  if (fx.weak) targets.forEach((t) => { t.weak += fx.weak; });
  if (fx.block) { S.block += fx.block + S.dex; sfx.block(); }
  if (fx.retain) S.retainBlock = true;
  if (fx.str) S.str += fx.str;
  if (fx.dex) S.dex += fx.dex;
  if (fx.thorns) S.thorns += fx.thorns;
  if (fx.heal) { S.hp = Math.min(S.maxHp, S.hp + fx.heal); sfx.heal(); }
  if (fx.energy) S.energy += fx.energy;
  if (fx.gainGold) { S.gold += fx.gainGold; sfx.gold(); }
  if (fx.discardDraw) { S.discardPile.push(...S.hand); S.hand = []; drawCards(S, fx.discardDraw); }
  if (fx.draw) drawCards(S, fx.draw);
  if (v.type === 'power' || fx.exhaust) S.exhaustPile.push(inst); else S.discardPile.push(inst);
  S.log = 'Played ' + v.name + '.';
  checkVictory(S);
  return true;
}
export function endTurn(S) {
  if (S.screen !== 'combat') return;
  S.discardPile.push(...S.hand); S.hand = []; S.selected = -1;
  // poison ticks, then enemies act on their intents
  for (const e of S.enemies) {
    if (e.dead) continue;
    if (e.poison > 0) { e.hp -= e.poison; e.poison--; e.flash = 8;
      S.floaters.push({ x: e.x || 700, y: 180, text: '☠' + (e.poison + 1), color: '#4fd1a5', t: 0 });
      if (e.hp <= 0) { e.dead = true; continue; } }
    e.block = 0;
    const m = e.intent;
    if (m.k === 'atk') {
      let v = m.v + e.str; if (e.weak > 0) v = Math.floor(v * 0.75);
      for (let h = 0; h < (m.hits || 1); h++) { damagePlayer(S, v, e); if (S.screen !== 'combat') return; }
    } else if (m.k === 'def') e.block += m.v;
    else if (m.k === 'buff') e.str += m.v;
    else if (m.k === 'debuff') { S.weakTurns = (S.weakTurns || 0) + m.v; S.str = Math.max(0, S.str - 1); }
    else if (m.k === 'heal') { const ally = S.enemies.filter((x) => !x.dead).sort((a, b) => a.hp - b.hp)[0]; if (ally) ally.hp = Math.min(ally.maxHp, ally.hp + m.v); }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    rollIntent(S.rng, e);
  }
  if (checkVictory(S)) return;
  beginTurn(S, false);
}
export function checkVictory(S) {
  if (S.enemies.length && S.enemies.every((e) => e.dead)) {
    const kind = S.combatKind;
    if (kind === 'boss') { S.screen = 'victory'; sfx.bell(); sfx.win(); return true; }
    let gold = kind === 'elite' ? S.rng.int(55, 80) : S.rng.int(18, 34);
    if (S.relics.includes('purse')) gold = Math.round(gold * 1.25);
    S.pendingGold = gold;
    S.rewardCards = rewardPool(S.rng, 3, kind === 'elite');
    S.rewardRelic = kind === 'elite' ? S.rng.pick(S.relicPool()) : null;
    S.screen = 'reward'; sfx.gold();
    return true;
  }
  return false;
}
export function usePotion(S, idx) {
  const p = S.potions[idx]; if (!p) return;
  S.potions.splice(idx, 1);
  if (p === 'heal') { S.hp = Math.min(S.maxHp, S.hp + 20); sfx.heal(); S.log = 'Healed 20 HP.'; }
  if (p === 'energy' && S.screen === 'combat') { S.energy += 2; S.log = '+2 Energy.'; }
  if (p === 'block' && S.screen === 'combat') { S.block += 12; S.log = '+12 Block.'; }
  if (p === 'fire' && S.screen === 'combat') {
    S.enemies.filter((e) => !e.dead).forEach((e) => damageEnemy(S, e, 20));
    checkVictory(S);
  }
}
