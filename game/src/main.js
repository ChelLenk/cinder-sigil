// Cinder Sigil — game state, screen flow, input. A roguelike deckbuilder:
// title → branching map → combat / shop / rest / event / treasure → reward →
// … → boss. Keyboard: 1–9 play card, E/Space end turn, Tab retarget,
// D deck, Q potion, Esc close deck. Mouse clicks do everything too.
import { START_HP, START_GOLD } from './config.js';
import { makeRng, seedFromQuery } from './random.js';
import { starterDeck, rewardPool, RELICS, POTIONS } from './cards.js';
import { generateMap, EVENTS } from './world.js';
import { startCombat, playCard, endTurn, usePotion, cardCost } from './combat.js';
import * as R from './render.js';
import { initAudio, sfx } from './audio.js';
import { applyShot } from './shots.js';
import { drawCodex, codexKey, codexAction } from './codex.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function newRun(seed) {
  const rng = makeRng(seed);
  const S = {
    seed, rng, screen: 'title', boxes: [], floaters: [], hover: -1,
    hp: START_HP, maxHp: START_HP, gold: START_GOLD, floor: 0,
    deck: starterDeck(), relics: [], potions: ['heal'], featherUsed: false,
    map: generateMap(rng), currentNode: null, enemies: [], hand: [],
    drawPile: [], discardPile: [], exhaustPile: [], energy: 3, block: 0,
    str: 0, dex: 0, thorns: 0, turn: 0, cardsThisTurn: 0, target: 0,
    selected: -1, hurtFlash: 0, log: '', showDeck: false,
    showCodex: false, codexTab: 'cards', codexPage: 0,
    rewardCards: [], rewardRelic: null, pendingGold: 0, shopCards: [],
    currentEvent: null, pickMode: null, pickTitle: '', combatKind: 'combat',
    costOf(inst) { return cardCost(this, inst); },
    relicPool() { return RELICS.filter((r) => !this.relics.includes(r.id)); },
    availableNodes() {
      if (!this.currentNode) return this.map.filter((n) => n.floor === 1);
      return this.currentNode.next;
    },
  };
  return S;
}
let S = newRun(seedFromQuery());

function gainRelic(relic) {
  if (!relic || S.relics.includes(relic.id)) return;
  S.relics.push(relic.id);
  if (relic.onGain) relic.onGain(S);
  S.log = 'Relic gained: ' + relic.icon + ' ' + relic.name + ' — ' + relic.text;
}
function gainPotion() {
  if (S.potions.length >= 3) { S.log = 'Potion belt full.'; return; }
  const p = S.rng.pick(POTIONS); S.potions.push(p.id);
  S.log = 'Potion gained: ' + p.icon + ' ' + p.name;
}
function enterNode(node) {
  S.currentNode = node; node.visited = true; S.floor = node.floor;
  sfx.click();
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    if (node.type === 'boss') sfx.bell();
    startCombat(S, node.type);
  } else if (node.type === 'shop') {
    S.shopCards = rewardPool(S.rng, 4, false).map((id) => ({
      id, sold: false,
      price: Math.round((45 + S.rng.int(0, 45)) * (id.length > 7 ? 1.2 : 1)),
    }));
    S.screen = 'shop'; S.log = '';
  } else if (node.type === 'rest') { S.screen = 'rest'; }
  else if (node.type === 'event') { S.currentEvent = S.rng.pick(EVENTS); S.screen = 'event'; S.log = ''; }
  else if (node.type === 'treasure') {
    S.pendingGold = S.rng.int(35, 65);
    S.rewardRelic = S.rng.chance(0.75) ? S.rng.pick(S.relicPool()) : null;
    S.screen = 'treasure';
  }
}
function afterRoom() { S.screen = 'map'; S.log = 'Floor ' + S.floor + ' cleared. Choose the next room.'; }
function applyEventFx(fx) {
  if (fx.heal) { S.hp = Math.min(S.maxHp, S.hp + fx.heal); sfx.heal(); }
  if (fx.hp) S.hp = Math.max(1, S.hp + fx.hp);
  if (fx.gold) { S.gold += fx.gold; sfx.gold(); }
  if (fx.addCard) S.deck.push({ id: fx.addCard, up: false });
  if (fx.potion) gainPotion();
  if (fx.gamble) {
    if (S.gold < fx.gamble) { S.log = 'You cannot cover the bet.'; return false; }
    S.gold -= fx.gamble;
    if (S.rng.chance(0.5)) { S.gold += fx.gamble * 2; S.log = 'The teeth-dice love you: +' + fx.gamble * 2 + ' gold!'; sfx.gold(); }
    else S.log = 'The dice bite. −' + fx.gamble + ' gold.';
    return true; // stay on event screen to read result? no—move on below
  }
  if (fx.upgradeRandom) {
    const cands = S.deck.filter((c) => !c.up);
    if (cands.length) { const c = S.rng.pick(cands); c.up = true; S.log = 'A card resonates, upgraded.'; }
  }
  if (fx.removeForRelic) { S.pickMode = 'remove-relic'; S.pickTitle = 'Offer a card to the fire'; S.screen = 'pick'; return false; }
  if (fx.rareCard) { const id = rewardPool(S.rng, 1, true)[0]; S.deck.push({ id, up: false }); }
  return true;
}
function handleAction(box) {
  initAudio();
  const a = box.action;
  if (a === 'begin') { S.screen = 'map'; S.log = 'Pick a starting room — every path ends at the Bell.'; sfx.bell(); }
  else if (a === 'restart') { const seed = S.seed + 1; S = newRun(seed); S.screen = 'map'; }
  else if (a === 'node') enterNode(box.node);
  else if (a === 'card') {
    const inst = S.hand[box.idx];
    if (inst && playCard(S, box.idx, S.target)) S.hover = -1;
  }
  else if (a === 'target') { S.target = box.idx; sfx.click(); }
  else if (a === 'endturn') endTurn(S);
  else if (a === 'potion') usePotion(S, box.idx);
  else if (a === 'deck') S.showDeck = true;
  else if (a === 'deck-close') S.showDeck = false;
  else if (a === 'codex-close') S.showCodex = false;
  else if (a === 'codex-tab' || a === 'codex-page') { codexAction(S, box); sfx.click(); }
  else if (a === 'reward') {
    S.deck.push({ id: S.rewardCards[box.idx], up: false });
    S.gold += S.pendingGold; gainRelic(S.rewardRelic); afterRoom();
  }
  else if (a === 'reward-skip') { S.gold += S.pendingGold; gainRelic(S.rewardRelic); afterRoom(); }
  else if (a === 'shop-card') {
    const item = S.shopCards[box.idx];
    if (!item.sold && S.gold >= item.price) {
      S.gold -= item.price; item.sold = true;
      S.deck.push({ id: item.id, up: false }); sfx.gold();
      S.log = 'Bought a card. Deck now ' + S.deck.length + '.';
    }
  }
  else if (a === 'shop-remove') { S.pickMode = 'remove-shop'; S.pickTitle = 'Remove a card (◉ 75)'; S.screen = 'pick'; }
  else if (a === 'shop-potion') { if (S.gold >= 40) { S.gold -= 40; gainPotion(); } }
  else if (a === 'leave') afterRoom();
  else if (a === 'rest-heal') {
    S.hp = Math.min(S.maxHp, S.hp + Math.floor(S.maxHp * 0.3)); sfx.heal(); afterRoom();
  }
  else if (a === 'rest-upgrade') { S.pickMode = 'upgrade'; S.pickTitle = 'Upgrade a card'; S.screen = 'pick'; }
  else if (a === 'event') {
    const fx = S.currentEvent.choices[box.idx].fx;
    const done = applyEventFx(fx);
    if (done !== false && S.screen === 'event') afterRoom();
  }
  else if (a === 'treasure-take') { S.gold += S.pendingGold; gainRelic(S.rewardRelic); sfx.gold(); afterRoom(); }
  else if (a === 'pick') {
    if (S.pickMode === 'upgrade') { S.deck[box.idx].up = true; sfx.heal(); afterRoom(); }
    else if (S.pickMode === 'remove-shop') {
      if (S.gold >= 75) { S.gold -= 75; S.deck.splice(box.idx, 1); }
      S.screen = 'shop';
    } else if (S.pickMode === 'remove-relic') {
      S.deck.splice(box.idx, 1); gainRelic(S.rng.pick(S.relicPool())); afterRoom();
    }
    S.pickMode = null;
  }
  else if (a === 'pick-cancel') {
    S.screen = S.pickMode === 'remove-shop' ? 'shop' : S.pickMode === 'upgrade' ? 'rest' : 'map';
    S.pickMode = null;
  }
}
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * canvas.width / r.width,
           y: (ev.clientY - r.top) * canvas.height / r.height };
}
canvas.addEventListener('click', (ev) => {
  const p = canvasPos(ev);
  const box = [...S.boxes].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (box) handleAction(box);
});
canvas.addEventListener('mousemove', (ev) => {
  const p = canvasPos(ev);
  S.hover = -1;
  for (const b of S.boxes) {
    if ((b.action === 'card' || b.action === 'reward' || b.action === 'shop-card' || b.action === 'pick') &&
        p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) S.hover = b.idx;
  }
});
window.addEventListener('keydown', (ev) => {
  initAudio();
  const k = ev.key.toLowerCase();
  if (k === 'c') { S.showCodex = !S.showCodex; return; }
  if (S.showCodex) {
    if (k === 'escape') S.showCodex = false;
    else if (k === 'tab') { ev.preventDefault(); codexKey(S, k); }
    else codexKey(S, k);
    return;
  }
  if (k === 'd') { S.showDeck = !S.showDeck; return; }
  if (S.showDeck) { S.showDeck = false; return; } // any key (incl. Esc) closes the deck overlay
  if (S.screen === 'title' && (k === 'enter' || k === ' ')) {
    ev.preventDefault(); // keep Space from scrolling the page
    handleAction({ action: 'begin' });
  } else if (S.screen === 'combat') {
    if (k >= '1' && k <= '9') { const i = Number(k) - 1; if (S.hand[i]) playCard(S, i, S.target); }
    else if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(S); }
    else if (k === 'q' && S.potions.length) usePotion(S, 0);
    else if (k === 'tab') { ev.preventDefault();
      const alive = S.enemies.map((e, i) => e.dead ? -1 : i).filter((i) => i >= 0);
      S.target = alive[(alive.indexOf(S.target) + 1) % alive.length] ?? 0; }
  }
});
function frame(t) {
  S.boxes = [];
  if (S.screen === 'title') R.drawTitle(ctx, S, t);
  else if (S.screen === 'map') R.drawMap(ctx, S, t);
  else if (S.screen === 'combat') R.drawCombat(ctx, S, t);
  else if (S.screen === 'reward') R.drawReward(ctx, S, t);
  else if (S.screen === 'shop') R.drawShop(ctx, S, t);
  else if (S.screen === 'rest') R.drawRest(ctx, S, t);
  else if (S.screen === 'event') R.drawEvent(ctx, S, t);
  else if (S.screen === 'treasure') R.drawTreasure(ctx, S, t);
  else if (S.screen === 'pick') R.drawPickCard(ctx, S, t);
  else if (S.screen === 'victory') R.drawEnd(ctx, S, t, true);
  else if (S.screen === 'defeat') R.drawEnd(ctx, S, t, false);
  if (S.showDeck) R.drawDeckOverlay(ctx, S);
  if (S.showCodex) drawCodex(ctx, S, t);
  requestAnimationFrame(frame);
}
applyShot(S, { enterNode, gainRelic, startCombat });
requestAnimationFrame(frame);
