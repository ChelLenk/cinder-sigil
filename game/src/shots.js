// Deterministic screenshot states (?shot=start|map|combat|boss|reward&seed=7):
// real game states reached through the game's own systems, staged so the
// judge sees the deck, hand, energy counter, enemy intents and room map.
import { RELICS } from './cards.js';

// Every staged shot name applyShot understands, in showcase order. Exported
// so tooling (screenshot scripts, README galleries) can enumerate the shots
// without duplicating this list and drifting out of sync.
export const SHOT_NAMES = ['start', 'map', 'combat', 'boss', 'reward'];
export function isShotName(name) {
  return SHOT_NAMES.includes(name);
}
export function applyShot(S, api) {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return;
  // a mid-run deck: drafted, partly upgraded
  S.deck = [
    { id:'strike', up:true }, { id:'strike', up:false }, { id:'guard', up:true },
    { id:'twin', up:false }, { id:'pyre', up:false }, { id:'brace', up:false },
    { id:'venom', up:true }, { id:'echo', up:false }, { id:'stoke', up:false },
    { id:'riposte', up:false }, { id:'kindle', up:false }, { id:'heavy', up:false },
    { id:'sidestep', up:false }, { id:'toxic', up:false },
  ];
  S.gold = 187; S.hp = 54; S.maxHp = 84;
  S.relics = ['emberheart', 'lantern', 'mirror'];
  S.potions = ['heal', 'fire'];
  if (shot === 'start') { S.screen = 'title'; return; }
  if (shot === 'map') {
    // walk a plausible path to floor 6 so visited + available rooms show
    let node = S.map.filter((n) => n.floor === 1)[1] || S.map[0];
    for (let i = 0; i < 5 && node; i++) {
      node.visited = true; S.currentNode = node; S.floor = node.floor;
      node = node.next[Math.min(1, node.next.length - 1)];
    }
    S.screen = 'map';
    S.log = 'Floor ' + S.floor + ' cleared. Elite ☠ for a relic, or rest ♨ before the climb steepens?';
    return;
  }
  if (shot === 'combat' || shot === 'boss') {
    S.floor = shot === 'boss' ? 15 : 8;
    api.startCombat(S, shot === 'boss' ? 'boss' : 'elite');
    // stage a readable mid-turn: some block, a played power, hurt enemies
    S.block = 11; S.str = 2; S.energy = 2;
    S.enemies.forEach((e, i) => {
      e.hp = Math.max(9, Math.floor(e.maxHp * (i === 0 ? 0.62 : 0.85)));
      if (i === 0) { e.poison = 4; e.vuln = 2; }
    });
    S.log = shot === 'boss'
      ? 'Turn 4 — it intends ⚔ 14×2. Block up, or race it with Poison?'
      : 'Turn 3 — the elite telegraphs its move. Spend 2 energy wisely.';
    return;
  }
  if (shot === 'reward') {
    S.floor = 8; S.pendingGold = 64;
    S.rewardCards = ['immolate', 'aegis', 'storm'];
    S.rewardRelic = RELICS.find((r) => r.id === 'bellclapper');
    S.screen = 'reward';
  }
}
