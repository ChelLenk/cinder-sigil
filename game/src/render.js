// All drawing: chapel backdrop, map, combat (hand of cards, energy orb,
// enemy intents), reward/shop/rest/event screens, deck overlay. Returns
// click hitboxes via S.boxes = [{x,y,w,h,action,...}].
import { W, H, COLORS, RARITY_COLOR, NODE_INFO, FLOORS } from './config.js';
import { cardView, CARD_BY_ID, RELICS, POTIONS } from './cards.js';
import { intentText } from './enemies.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'center', bold = false) {
  ctx.fillStyle = color; ctx.font = (bold ? 'bold ' : '') + size + 'px Georgia, serif';
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, lh, size, color) {
  ctx.font = size + 'px Georgia, serif'; ctx.fillStyle = color; ctx.textAlign = 'center';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += w + ' ';
  }
  ctx.fillText(line.trim(), x, yy); return yy;
}
export function backdrop(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241631'); g.addColorStop(0.55, '#1b1220'); g.addColorStop(1, '#120d14');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // arched stained-glass windows
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 200, y = 60;
    ctx.save(); ctx.globalAlpha = 0.5;
    const wg = ctx.createLinearGradient(x, y, x, y + 300);
    wg.addColorStop(0, ['#5b3a7a','#7a2e2e','#2e4a6b','#6b4a1e','#3a5b4a'][i]);
    wg.addColorStop(1, '#120d14');
    ctx.fillStyle = wg; ctx.beginPath();
    ctx.moveTo(x, y + 300); ctx.lineTo(x, y + 70); ctx.quadraticCurveTo(x + 55, y - 30, x + 110, y + 70);
    ctx.lineTo(x + 110, y + 300); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x, y + k * 75); ctx.lineTo(x + 110, y + k * 75); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x + 55, y); ctx.lineTo(x + 55, y + 300); ctx.stroke();
    ctx.restore();
  }
  // the great bell silhouette + drifting embers
  ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = '#0d0a10';
  ctx.beginPath(); ctx.moveTo(462, 0); ctx.lineTo(562, 0); ctx.lineTo(580, 92);
  ctx.quadraticCurveTo(512, 118, 444, 92); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(512, 108, 13, 0, 7); ctx.fill(); ctx.restore();
  for (let i = 0; i < 46; i++) {
    const ex = (i * 173 + Math.sin(t / 900 + i) * 22 + W) % W;
    const ey = H - ((i * 97 + t / 28) % H);
    ctx.fillStyle = 'rgba(255,' + (140 + (i % 5) * 18) + ',70,' + (0.25 + (i % 4) * 0.14) + ')';
    ctx.beginPath(); ctx.arc(ex, ey, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, H - 92, W, 92);
}
export function hud(ctx, S) {
  ctx.fillStyle = 'rgba(10,7,12,0.82)'; ctx.fillRect(0, 0, W, 44);
  text(ctx, '♥ ' + S.hp + '/' + S.maxHp, 78, 22, 19, '#ff8fa3', 'left', true);
  // hp bar
  ctx.fillStyle = '#3a2430'; rr(ctx, 160, 14, 150, 15, 7); ctx.fill();
  ctx.fillStyle = '#e5484d'; rr(ctx, 160, 14, 150 * Math.max(0, S.hp / S.maxHp), 15, 7); ctx.fill();
  text(ctx, '◉ ' + S.gold + ' gold', 345, 22, 17, COLORS.gold, 'left');
  text(ctx, 'Floor ' + Math.max(1, S.floor) + ' / ' + FLOORS, 512, 22, 17, COLORS.ink);
  text(ctx, '🂠 Deck ' + S.deck.length + '  (D)', 660, 22, 16, COLORS.dim, 'left');
  S.boxes.push({ x: 650, y: 4, w: 130, h: 36, action: 'deck' });
  S.potions.forEach((p, i) => {
    const pot = POTIONS.find((x) => x.id === p);
    const x = 800 + i * 44;
    ctx.fillStyle = '#2e2138'; ctx.beginPath(); ctx.arc(x, 22, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = COLORS.line; ctx.stroke();
    text(ctx, pot.icon, x, 22, 16, COLORS.ember);
    S.boxes.push({ x: x - 18, y: 4, w: 36, h: 36, action: 'potion', idx: i });
  });
  S.relics.forEach((id, i) => {
    const r = RELICS.find((x) => x.id === id);
    if (r) text(ctx, r.icon, 30 + i * 30, 66, 19, COLORS.gold);
  });
}
function drawFigure(ctx, x, y, scale, hue, art, flash) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  if (flash > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 26; }
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(0, 78, 52, 13, 0, 0, 7); ctx.fill();
  const body = ctx.createLinearGradient(0, -70, 0, 80);
  body.addColorStop(0, hue); body.addColorStop(1, '#17101c');
  ctx.fillStyle = body;
  if (art === 'boss' || art === 'bellwether') { // a bell with a face
    ctx.beginPath(); ctx.moveTo(-34, -72); ctx.lineTo(34, -72); ctx.lineTo(58, 52);
    ctx.quadraticCurveTo(0, 76, -58, 52); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 66, 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#120d14';
    ctx.beginPath(); ctx.arc(-18, -8, 7, 0, 7); ctx.arc(18, -8, 7, 0, 7); ctx.fill();
    ctx.fillRect(-20, 22, 40, 6);
    ctx.strokeStyle = 'rgba(18,13,20,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30,-66); ctx.lineTo(-18,-30); ctx.lineTo(-28,4); ctx.lineTo(-14,34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36,-58); ctx.lineTo(26,-22); ctx.lineTo(38,14); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 15px Georgia'; ctx.textAlign='center'; ctx.fillText('♛', 0, -84);
  } else if (art === 'spider' || art === 'hound') {
    ctx.beginPath(); ctx.ellipse(0, 18, 46, 34, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(38, -6, 20, 0, 7); ctx.fill();
    ctx.strokeStyle = hue; ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 26, 22 + i * 6);
      ctx.lineTo(s * (66 + i * 5), 44 + i * 12); ctx.lineTo(s * (76 + i * 5), 78); ctx.stroke();
    }
    ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(46, -12, 4, 0, 7); ctx.arc(34, -12, 4, 0, 7); ctx.fill();
  } else if (art === 'golem' || art === 'sentry' || art === 'furnace' || art === 'brute') {
    rr(ctx, -42, -38, 84, 104, 16); ctx.fill();
    rr(ctx, -26, -78, 52, 46, 12); ctx.fill();
    rr(ctx, -66, -30, 24, 76, 11); ctx.fill(); rr(ctx, 42, -30, 24, 76, 11); ctx.fill();
    ctx.fillStyle = '#ffb36b'; ctx.beginPath(); ctx.arc(-11, -56, 5, 0, 7); ctx.arc(11, -56, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,179,107,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(0, 26); ctx.lineTo(20, 0); ctx.stroke();
  } else { // robed figure with hood
    ctx.beginPath(); ctx.moveTo(0, -82); ctx.quadraticCurveTo(44, -40, 40, 74);
    ctx.lineTo(-40, 74); ctx.quadraticCurveTo(-44, -40, 0, -82); ctx.fill();
    ctx.fillStyle = '#120d14'; ctx.beginPath(); ctx.arc(0, -46, 21, 0, 7); ctx.fill();
    ctx.fillStyle = hue; ctx.beginPath(); ctx.arc(-8, -48, 3.6, 0, 7); ctx.arc(8, -48, 3.6, 0, 7); ctx.fill();
    ctx.strokeStyle = hue; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(34, -6); ctx.lineTo(58, 44); ctx.stroke();
    if (art === 'knight') { ctx.fillStyle = '#7fb2d9'; rr(ctx, -58, -18, 30, 52, 8); ctx.fill(); }
    if (art === 'jaw') { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 6, 17, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a2e2e'; ctx.fillRect(-14, 2, 28, 7); }
  }
  ctx.restore();
}
export function drawCard(ctx, S, inst, x, y, w, h, opts = {}) {
  const v = cardView(inst);
  const lift = opts.hover ? -16 : 0;
  ctx.save(); ctx.translate(x, y + lift);
  if (opts.dim) ctx.globalAlpha = 0.55;
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
  ctx.fillStyle = v.type === 'attack' ? COLORS.cardAttack : v.type === 'skill' ? COLORS.cardSkill : COLORS.cardPower;
  rr(ctx, 0, 0, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.shadowColor = 'transparent';
  ctx.strokeStyle = RARITY_COLOR[v.rarity]; ctx.lineWidth = opts.selected ? 4 : 2.4;
  rr(ctx, 0, 0, w, h, 12); ctx.stroke();
  // cost orb
  ctx.fillStyle = '#1b1220'; ctx.beginPath(); ctx.arc(19, 19, 16, 0, 7); ctx.fill();
  ctx.strokeStyle = COLORS.ember; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(opts.cost != null ? opts.cost : v.cost), 19, 20, 19, COLORS.ember, 'center', true);
  text(ctx, v.name, w / 2 + 8, 20, w > 130 ? 15 : 13, '#fff', 'center', true);
  // art window
  const ag = ctx.createLinearGradient(0, 36, 0, h * 0.52);
  ag.addColorStop(0, '#2a1a2e'); ag.addColorStop(1, '#120d14');
  ctx.fillStyle = ag; rr(ctx, 9, 36, w - 18, h * 0.52 - 36, 8); ctx.fill();
  const icons = { sword:'⚔', shield:'🛡', flame:'🔥', sparks:'✦', sweep:'〰', hook:'🪝', venom:'☠', bell:'🔔',
    wind:'≋', wire:'⌁', eye:'👁', ash:'∴', cross:'✚', wall:'▦', echo:'◎', bolt:'⚡', briar:'❦',
    bloom:'✿', coin:'◉', sigil:'⬟' };
  text(ctx, icons[v.art] || '✦', w / 2, (36 + h * 0.52) / 2, 40, COLORS.ember);
  text(ctx, v.type.toUpperCase() + ' · ' + v.rarity, w / 2, h * 0.52 + 13, 10.5, RARITY_COLOR[v.rarity]);
  wrap(ctx, v.text, w / 2, h * 0.52 + 34, w - 20, 16, 13.5, COLORS.ink);
  ctx.restore();
}
export function drawTitle(ctx, S, t) {
  backdrop(ctx, t);
  drawFigure(ctx, 512, 300, 1.5, '#ffd166', 'boss', 0);
  text(ctx, 'CINDER SIGIL', 512, 118, 64, COLORS.ember, 'center', true);
  text(ctx, 'a roguelike deckbuilder beneath the drowned chapel', 512, 162, 19, COLORS.dim);
  wrap(ctx, 'Climb 15 floors of branching rooms. Draft a deck from 38 cards, read enemy intents, spend energy wisely, gather relics — and silence THE DROWNED BELL.',
       512, 478, 760, 24, 17, COLORS.ink);
  const bx = 392, by = 548;
  ctx.fillStyle = '#7a2e2e'; rr(ctx, bx, by, 240, 56, 14); ctx.fill();
  ctx.strokeStyle = COLORS.ember; ctx.lineWidth = 2.5; rr(ctx, bx, by, 240, 56, 14); ctx.stroke();
  text(ctx, '▶  BEGIN THE CLIMB', 512, by + 28, 21, '#fff', 'center', true);
  S.boxes.push({ x: bx, y: by, w: 240, h: 56, action: 'begin' });
  text(ctx, 'Seed ' + S.seed + '  ·  daily seed by default  ·  ?seed=N for a custom run', 512, 640, 14, COLORS.dim);
  text(ctx, 'Click cards & rooms · 1–9 play card · E/Space end turn · Tab target · D deck · Q potion', 512, 668, 14, COLORS.dim);
}
export function drawMap(ctx, S, t) {
  backdrop(ctx, t); hud(ctx, S);
  text(ctx, 'Choose your path', 512, 66, 26, COLORS.ember, 'center', true);
  const avail = S.availableNodes();
  ctx.lineWidth = 3;
  for (const n of S.map) for (const m of n.next) {
    ctx.strokeStyle = avail.includes(m) && n === S.currentNode ? 'rgba(255,179,107,0.95)' : 'rgba(184,168,143,0.30)';
    ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
  }
  for (const n of S.map) {
    const info = NODE_INFO[n.type];
    const isAvail = avail.includes(n), isCur = n === S.currentNode;
    const r = n.type === 'boss' ? 27 : 19;
    ctx.fillStyle = isCur ? '#7a2e2e' : isAvail ? '#33243f' : 'rgba(24,16,28,0.85)';
    ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = isAvail ? COLORS.ember : info.color; ctx.lineWidth = isAvail ? 3.4 : 2; ctx.stroke();
    text(ctx, info.icon, n.x, n.y + 1, n.type === 'boss' ? 24 : 17, info.color);
    if (n.visited && !isCur) text(ctx, '✓', n.x + r - 2, n.y - r + 2, 13, COLORS.verdigris);
    if (isAvail) S.boxes.push({ x: n.x - r, y: n.y - r, w: r * 2, h: r * 2, action: 'node', node: n });
  }
  text(ctx, '⚔ Fight   ☠ Elite (relic)   ◉ Shop   ♨ Rest (heal / upgrade)   ? Mystery   ◆ Treasure   ♛ Boss',
       512, 694, 15, COLORS.dim);
  if (S.log) text(ctx, S.log, 512, 96, 15, COLORS.ink);
}
export function drawCombat(ctx, S, t) {
  backdrop(ctx, t); hud(ctx, S);
  // player
  const px = 215, py = 330;
  drawFigure(ctx, px, py, 1.25, '#e5484d', 'cultist', S.hurtFlash);
  text(ctx, 'YOU — the Sigil-Bearer', px, py + 112, 16, COLORS.ink, 'center', true);
  if (S.block > 0) { ctx.fillStyle = '#2e4a6b'; ctx.beginPath(); ctx.arc(px + 74, py - 40, 24, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7fb2d9'; ctx.stroke(); text(ctx, '🛡' + S.block, px + 74, py - 40, 16, '#fff', 'center', true); }
  const stats = [];
  if (S.str) stats.push('Str ' + S.str); if (S.dex) stats.push('Dex ' + S.dex);
  if (S.thorns) stats.push('Thorns ' + S.thorns);
  if (stats.length) text(ctx, stats.join('  ·  '), px, py + 136, 14, COLORS.ember);
  // enemies
  const alive = S.enemies;
  alive.forEach((e, i) => {
    const ex = alive.length === 1 ? 720 : 590 + i * 185;
    const ey = 320; e.x = ex;
    if (e.dead) { ctx.save(); ctx.globalAlpha = 0.25; drawFigure(ctx, ex, ey + 30, 0.9, '#555', e.art, 0); ctx.restore();
      text(ctx, 'ash', ex, ey + 96, 14, COLORS.dim); return; }
    const bob = Math.sin(t / 480 + i * 2) * 5;
    drawFigure(ctx, ex, ey + bob, e.boss ? 1.55 : e.elite ? 1.3 : 1.12, e.hue, e.art, e.flash);
    if (e.flash > 0) e.flash--;
    // intent bubble — the telegraph
    ctx.fillStyle = 'rgba(10,7,12,0.9)'; rr(ctx, ex - 62, ey - 158 + bob, 124, 34, 10); ctx.fill();
    ctx.strokeStyle = e.intent && e.intent.k === 'atk' ? COLORS.blood : COLORS.verdigris; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, intentText(e), ex, ey - 141 + bob, 18, e.intent && e.intent.k === 'atk' ? '#ff8fa3' : COLORS.verdigris, 'center', true);
    text(ctx, e.name, ex, ey + 104, 16, COLORS.ink, 'center', true);
    ctx.fillStyle = '#3a2430'; rr(ctx, ex - 70, ey + 118, 140, 15, 7); ctx.fill();
    ctx.fillStyle = '#e5484d'; rr(ctx, ex - 70, ey + 118, 140 * Math.max(0, e.hp / e.maxHp), 15, 7); ctx.fill();
    text(ctx, e.hp + '/' + e.maxHp + (e.block ? '  🛡' + e.block : ''), ex, ey + 126, 12.5, '#fff');
    const st = [];
    if (e.poison) st.push('☠' + e.poison); if (e.vuln) st.push('Vuln ' + e.vuln);
    if (e.weak) st.push('Weak ' + e.weak); if (e.str) st.push('Str ' + e.str);
    if (st.length) text(ctx, st.join('  '), ex, ey + 148, 13.5, COLORS.verdigris);
    if (S.target === i) { ctx.strokeStyle = COLORS.ember; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(ex, ey + 88, 62, 14, 0, 0, 7); ctx.stroke(); }
    S.boxes.push({ x: ex - 80, y: ey - 120, w: 160, h: 250, action: 'target', idx: i });
  });
  if (S.hurtFlash > 0) S.hurtFlash--;
  // energy orb + piles
  ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(66, 560, 40, 0, 7); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, S.energy + '/3', 66, 552, 26, COLORS.gold, 'center', true);
  text(ctx, 'ENERGY', 66, 580, 11, COLORS.gold);
  text(ctx, '🂠 Draw ' + S.drawPile.length, 66, 632, 14, COLORS.dim);
  text(ctx, 'Discard ' + S.discardPile.length + ' · Exhaust ' + S.exhaustPile.length, 66, 654, 12.5, COLORS.dim);
  // hand of cards
  const n = S.hand.length, cw = n > 5 ? 120 : 138, ch = 196;
  const totalW = n * (cw - 10);
  S.hand.forEach((inst, i) => {
    const x = 500 - totalW / 2 + i * (cw - 10), y = 500;
    const cost = S.costOf(inst);
    drawCard(ctx, S, inst, x, y, cw, ch, { hover: S.hover === i, selected: S.selected === i,
      dim: cost > S.energy, cost });
    text(ctx, String(i + 1), x + cw / 2, y + ch + 13, 13, COLORS.dim);
    S.boxes.push({ x, y: y - 16, w: cw, h: ch + 16, action: 'card', idx: i });
  });
  // end turn
  ctx.fillStyle = '#7a2e2e'; rr(ctx, 884, 528, 124, 52, 12); ctx.fill();
  ctx.strokeStyle = COLORS.ember; ctx.lineWidth = 2.5; rr(ctx, 884, 528, 124, 52, 12); ctx.stroke();
  text(ctx, 'END TURN', 946, 546, 17, '#fff', 'center', true);
  text(ctx, '(E / Space)', 946, 566, 12, COLORS.dim);
  S.boxes.push({ x: 884, y: 528, w: 124, h: 52, action: 'endturn' });
  // keyboard hints, tucked under the End Turn button so the hand stays clear
  text(ctx, '1–9 play card · Tab target', 946, 604, 11.5, COLORS.dim);
  text(ctx, 'Q potion · D deck', 946, 624, 11.5, COLORS.dim);
  text(ctx, S.log || '', 512, 478, 15.5, COLORS.ink);
  drawFloaters(ctx, S);
}
function drawFloaters(ctx, S) {
  S.floaters = S.floaters.filter((f) => f.t < 55);
  for (const f of S.floaters) { f.t++; text(ctx, f.text, f.x, f.y - f.t * 1.1, 24, f.color, 'center', true); }
}
export function drawReward(ctx, S, t) {
  backdrop(ctx, t); hud(ctx, S);
  text(ctx, 'VICTORY!', 512, 110, 44, COLORS.gold, 'center', true);
  text(ctx, 'Spoils: ◉ ' + S.pendingGold + ' gold' + (S.rewardRelic ? '  ·  relic: ' + S.rewardRelic.name : ''),
       512, 156, 19, COLORS.ink);
  text(ctx, 'Choose a card for your deck (or skip):', 512, 196, 17, COLORS.dim);
  S.rewardCards.forEach((id, i) => {
    const x = 512 - 245 + i * 175, y = 230;
    drawCard(ctx, S, { id, up: false }, x, y, 155, 220, { hover: S.hover === i });
    S.boxes.push({ x, y: y - 16, w: 155, h: 236, action: 'reward', idx: i });
  });
  ctx.fillStyle = '#33243f'; rr(ctx, 452, 500, 120, 46, 12); ctx.fill();
  ctx.strokeStyle = COLORS.line; ctx.stroke();
  text(ctx, 'Skip card', 512, 523, 17, COLORS.ink);
  S.boxes.push({ x: 452, y: 500, w: 120, h: 46, action: 'reward-skip' });
  text(ctx, 'Deck: ' + S.deck.length + ' cards · HP ' + S.hp + '/' + S.maxHp, 512, 590, 15, COLORS.dim);
}
export function drawShop(ctx, S, t) {
  backdrop(ctx, t); hud(ctx, S);
  text(ctx, '◉ The Ash Merchant', 512, 100, 34, COLORS.gold, 'center', true);
  text(ctx, '“Everything must burn, eventually. Spend while you can.”   You have ◉ ' + S.gold, 512, 140, 16, COLORS.dim);
  S.shopCards.forEach((item, i) => {
    const x = 190 + i * 175, y = 180;
    drawCard(ctx, S, { id: item.id, up: false }, x, y, 150, 212, { dim: item.sold || S.gold < item.price, hover: S.hover === i });
    text(ctx, item.sold ? 'SOLD' : '◉ ' + item.price, x + 75, y + 232, 17, item.sold ? COLORS.dim : COLORS.gold, 'center', true);
    if (!item.sold) S.boxes.push({ x, y: y - 16, w: 150, h: 240, action: 'shop-card', idx: i });
  });
  const opts = [
    { label: 'Remove a card — ◉ 75', action: 'shop-remove', dis: S.gold < 75 },
    { label: 'Buy a potion — ◉ 40', action: 'shop-potion', dis: S.gold < 40 || S.potions.length >= 3 },
    { label: 'Leave shop →', action: 'leave' },
  ];
  opts.forEach((o, i) => {
    const x = 202 + i * 220, y = 478;
    ctx.fillStyle = o.dis ? '#241a2a' : '#33243f'; rr(ctx, x, y, 200, 48, 12); ctx.fill();
    ctx.strokeStyle = COLORS.line; ctx.stroke();
    text(ctx, o.label, x + 100, y + 24, 15.5, o.dis ? COLORS.dim : COLORS.ink);
    if (!o.dis) S.boxes.push({ x, y, w: 200, h: 48, action: o.action });
  });
  if (S.log) text(ctx, S.log, 512, 580, 15, COLORS.ember);
}
export function drawRest(ctx, S, t) {
  backdrop(ctx, t); hud(ctx, S);
  drawFigure(ctx, 512, 270, 1.2, '#4fd1a5', 'acolyte', 0);
  text(ctx, '♨ A Quiet Alcove', 512, 110, 34, COLORS.verdigris, 'center', true);
  const heal = Math.floor(S.maxHp * 0.3);
  const opts = [
    { label: 'Rest — heal ' + heal + ' HP', action: 'rest-heal' },
    { label: 'Smith — upgrade a card', action: 'rest-upgrade' },
  ];
  opts.forEach((o, i) => {
    const x = 272 + i * 260, y = 440;
    ctx.fillStyle = '#33243f'; rr(ctx, x, y, 240, 56, 12); ctx.fill();
    ctx.strokeStyle = COLORS.verdigris; ctx.lineWidth = 2; rr(ctx, x, y, 240, 56, 12); ctx.stroke();
    text(ctx, o.label, x + 120, y + 28, 17, COLORS.ink);
    S.boxes.push({ x, y, w: 240, h: 56, action: o.action });
  });
  text(ctx, 'HP ' + S.hp + '/' + S.maxHp + ' · next floor: ' + (S.floor + 1), 512, 560, 15, COLORS.dim);
}
export function drawEvent(ctx, S, t) {
  backdrop(ctx, t); hud(ctx, S);
  const ev = S.currentEvent;
  text(ctx, '? ' + ev.title, 512, 130, 34, COLORS.violet, 'center', true);
  wrap(ctx, ev.body, 512, 196, 700, 26, 18, COLORS.ink);
  ev.choices.forEach((c, i) => {
    const y = 300 + i * 74;
    ctx.fillStyle = '#33243f'; rr(ctx, 232, y, 560, 56, 12); ctx.fill();
    ctx.strokeStyle = COLORS.violet; ctx.lineWidth = 2; rr(ctx, 232, y, 560, 56, 12); ctx.stroke();
    text(ctx, c.label, 512, y + 28, 16.5, COLORS.ink);
    S.boxes.push({ x: 232, y, w: 560, h: 56, action: 'event', idx: i });
  });
  if (S.log) text(ctx, S.log, 512, 620, 15, COLORS.ember);
}
export function drawTreasure(ctx, S, t) {
  backdrop(ctx, t); hud(ctx, S);
  text(ctx, '◆ A Gilded Coffer', 512, 150, 36, COLORS.gold, 'center', true);
  text(ctx, 'Inside: ◉ ' + S.pendingGold + ' gold' + (S.rewardRelic ? ' and the ' + S.rewardRelic.name + ' ' + S.rewardRelic.icon : ''),
       512, 220, 20, COLORS.ink);
  if (S.rewardRelic) wrap(ctx, S.rewardRelic.text, 512, 262, 600, 24, 16, COLORS.dim);
  ctx.fillStyle = '#7a2e2e'; rr(ctx, 402, 380, 220, 56, 12); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2.5; rr(ctx, 402, 380, 220, 56, 12); ctx.stroke();
  text(ctx, 'TAKE IT ALL', 512, 408, 20, '#fff', 'center', true);
  S.boxes.push({ x: 402, y: 380, w: 220, h: 56, action: 'treasure-take' });
}
export function drawPickCard(ctx, S, t) {
  backdrop(ctx, t); hud(ctx, S);
  text(ctx, S.pickTitle || 'Choose a card', 512, 96, 28, COLORS.ember, 'center', true);
  const list = S.deck.map((inst, i) => ({ inst, i }))
    .filter(({ inst }) => S.pickMode !== 'upgrade' || !inst.up);
  list.slice(0, 18).forEach(({ inst, i }, k) => {
    const x = 92 + (k % 6) * 148, y = 140 + Math.floor(k / 6) * 196;
    drawCard(ctx, S, inst, x, y, 132, 182, { hover: S.hover === k });
    S.boxes.push({ x, y: y - 16, w: 132, h: 198, action: 'pick', idx: i });
  });
  ctx.fillStyle = '#33243f'; rr(ctx, 462, 656, 100, 40, 10); ctx.fill();
  text(ctx, 'Cancel', 512, 676, 15, COLORS.ink);
  S.boxes.push({ x: 462, y: 656, w: 100, h: 40, action: 'pick-cancel' });
}
export function drawEnd(ctx, S, t, won) {
  backdrop(ctx, t);
  drawFigure(ctx, 512, 290, 1.6, won ? '#ffd166' : '#555', 'boss', 0);
  text(ctx, won ? '🔔 THE BELL IS SILENT' : 'THE BELL TOLLS FOR YOU', 512, 110, 42,
       won ? COLORS.gold : COLORS.blood, 'center', true);
  wrap(ctx, won ? 'Dawn leaks through the stained glass. Your deck, scarred and gilded, is a story the chapel will keep.'
                : 'Ash settles on the pews. Somewhere below, a new sigil-bearer lights a candle.',
       512, 452, 720, 25, 17, COLORS.ink);
  text(ctx, 'Floor reached ' + S.floor + '/' + FLOORS + ' · Deck ' + S.deck.length + ' cards · Relics ' +
       S.relics.length + ' · Gold ◉ ' + S.gold + ' · Seed ' + S.seed, 512, 528, 16, COLORS.dim);
  ctx.fillStyle = '#7a2e2e'; rr(ctx, 392, 566, 240, 54, 12); ctx.fill();
  ctx.strokeStyle = COLORS.ember; ctx.lineWidth = 2.5; rr(ctx, 392, 566, 240, 54, 12); ctx.stroke();
  text(ctx, '↻ NEW RUN', 512, 593, 20, '#fff', 'center', true);
  S.boxes.push({ x: 392, y: 566, w: 240, h: 54, action: 'restart' });
}
export function drawDeckOverlay(ctx, S) {
  ctx.fillStyle = 'rgba(8,5,10,0.94)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'Your deck — ' + S.deck.length + ' cards (click / D to close)', 512, 44, 24, COLORS.ember, 'center', true);
  const sorted = S.deck.slice().sort((a, b) => CARD_BY_ID[a.id].cost - CARD_BY_ID[b.id].cost);
  sorted.slice(0, 24).forEach((inst, k) => {
    const x = 52 + (k % 8) * 118, y = 84 + Math.floor(k / 8) * 196;
    drawCard(ctx, S, inst, x, y, 108, 178, {});
  });
  if (S.relics.length) text(ctx, 'Relics: ' + S.relics.map((id) => {
    const r = RELICS.find((x) => x.id === id); return r ? r.icon + ' ' + r.name : id;
  }).join('   '), 512, 692, 14, COLORS.gold);
  S.boxes.push({ x: 0, y: 0, w: W, h: H, action: 'deck-close' });
}
