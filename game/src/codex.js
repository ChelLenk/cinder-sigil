// codex.js — Codex of Cinders: browsable encyclopedia overlay.
// Tabs: cards, relics (+potions), enemies, and an authored strategy guide.
// Pure canvas 2d, no external assets. The renderer owns S.boxes; this
// module only pushes click targets into it and reads/writes S.codexTab
// and S.codexPage.

import { W, H, COLORS, RARITY_COLOR, NODE_INFO } from './config.js';
import { CARDS, RELICS, POTIONS } from './cards.js';
import { ENEMIES } from './enemies.js';

export const CODEX_TABS = ['cards', 'relics', 'enemies', 'guide'];

const TAB_LABELS = { cards: 'Cards', relics: 'Relics & Potions', enemies: 'Enemies', guide: 'Guide' };

// ---- layout (single source of truth for draw + input) -------------------
const PANEL = { x: 28, y: 20, w: W - 56, h: H - 40 };
const CONTENT = { x: PANEL.x + 24, y: 124, w: PANEL.w - 48, h: 508 };
const COL_GAP = 16;
const ROW_GAP = 8;

// Entries per page, per tab. Page-count logic everywhere derives from this.
const PER_PAGE = { cards: 8, relics: 10, enemies: 6, guide: 3 };

const RARITY_ORDER = { starter: 0, common: 1, uncommon: 2, rare: 3 };

// ---- guide content (authored) -------------------------------------------
const GUIDE = [
  {
    title: 'Reading Intents',
    body: 'Every enemy telegraphs its next move above its head — trust it. Before you play a single card, add up the incoming damage for the turn and decide what this turn is for: killing, blocking, or setting up. If an enemy is buffing or debuffing instead of attacking, that is a free turn to play your Powers and scaling cards. The one unforgivable mistake is ending your turn with unspent energy while taking damage you could have blocked.',
  },
  {
    title: 'The Energy Curve',
    body: 'You get 3 energy a turn, so build a deck that spends it cleanly. A pile of 2-cost cards leaves you playing one card and wasting a third of your turn; a pile of 0-cost cards runs out of hand before it runs out of energy. Aim for a core of efficient 1-cost cards, a few heavy 2-cost finishers, and draw effects to smooth the turns where the curve stumbles. When offered a reward, ask "what does this replace in my worst hand?" — not "is this card strong?"',
  },
  {
    title: 'Block Math',
    body: 'Block is worth exactly the HP it saves, no more — block beyond the incoming damage is wasted unless it carries over. Compare honestly: 8 block against a 6-damage hit is really 6 block and a wasted card. Conversely, never trade 1 HP for 1 damage on a normal turn; your HP is a resource that must last the whole act, while the enemy only has to die once. The exception is lethal: if attacking ends the fight, every point of block you skipped was free.',
  },
  {
    title: 'Poison, Vulnerable, Weak',
    body: 'Poison ignores block and ticks down each turn, so it shines against high-HP elites and bosses — apply it early and then play defense while it works. Vulnerable makes the target take 50% more attack damage: sequence it first, then unload your attacks in the same turn. Weak cuts enemy attack damage by a quarter, which is often worth more than a block card against multi-hit enemies, since it shrinks every hit. Debuffs stack in duration, so refresh before they expire.',
  },
  {
    title: 'Rest or Upgrade?',
    body: 'Upgrade when you can survive the next two fights; rest when you cannot. An upgrade is permanent power for every remaining floor, while healing only buys time — but dead climbers upgrade nothing. As a rule of thumb: above roughly two-thirds HP, upgrade your most-played card (usually a key attack or your block engine). Below one-third, rest. In between, look at the map: a rest before an elite or boss is worth more than one before a hallway fight.',
  },
  {
    title: 'Shop Priorities',
    body: 'Card removal is the most underrated purchase in the game — removing a starting Strike or Defend makes every future draw better, forever. After that, buy relics that fix a weakness (energy, draw, healing) over relics that amplify a strength, and potions you will actually use before the boss. Skip cards that do not solve a problem your deck has. Leaving a shop with gold unspent is fine; leaving with a bloated deck is not.',
  },
  {
    title: 'Elite Risk',
    body: 'Elites pay out relics, and relics win runs — but they also end them. Fight an elite when your deck has a plan for its specific gimmick (burst for the ones that scale, block or Weak for the multi-hitters) and enough HP to survive a bad draw. Two elites in one act is a strong run; three is greed unless you are steamrolling. If you are unsure, take the safer path and let the next act\'s stronger deck do the hunting.',
  },
  {
    title: 'Boss Prep',
    body: 'The boss is a longer fight, so scaling beats burst: Powers, Poison, and Strength gain value every turn it stays alive. In the floors before it, top off HP, hold your best potion, and upgrade the card you will play most in a ten-turn fight rather than a five-turn one. Check the Enemies tab for its intent cycle — knowing which turns it attacks hard lets you plan block turns and free turns in advance instead of reacting.',
  },
  { title: 'Map Legend', legend: true },
];

// ---- entry lists per tab -------------------------------------------------
function entriesFor(tab) {
  if (tab === 'cards') {
    return [...CARDS].sort((a, b) =>
      (RARITY_ORDER[a.rarity] ?? 9) - (RARITY_ORDER[b.rarity] ?? 9) ||
      a.cost - b.cost ||
      a.name.localeCompare(b.name));
  }
  if (tab === 'relics') {
    return [
      { header: 'Relics — permanent boons, kept for the whole run' },
      ...RELICS.map((r) => ({ kind: 'relic', ...r })),
      { header: 'Potions — single use, drink at the right moment' },
      ...POTIONS.map((p) => ({ kind: 'potion', ...p })),
    ];
  }
  if (tab === 'enemies') {
    return Object.values(ENEMIES).sort((a, b) =>
      (a.boss ? 2 : a.elite ? 1 : 0) - (b.boss ? 2 : b.elite ? 1 : 0) ||
      a.name.localeCompare(b.name));
  }
  return GUIDE;
}

function pageCount(tab) {
  return Math.max(1, Math.ceil(entriesFor(tab).length / PER_PAGE[tab]));
}

function clampPage(S) {
  const tab = CODEX_TABS.includes(S.codexTab) ? S.codexTab : 'cards';
  S.codexTab = tab;
  const last = pageCount(tab) - 1;
  S.codexPage = Math.min(last, Math.max(0, S.codexPage | 0));
  return tab;
}

// ---- small canvas helpers ------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Wrap text to maxWidth using the ctx's current font; returns lines,
// truncated to maxLines with an ellipsis on the last line if needed.
function wrap(ctx, text, maxWidth, maxLines = 99) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width <= maxWidth || !line) line = trial;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, last.lastIndexOf(' '));
    }
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

function drawLines(ctx, lines, x, y, lineHeight) {
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

function cell(ctx, x, y, w, h, highlight) {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = highlight ? COLORS.gold : COLORS.line;
  ctx.lineWidth = highlight ? 2 : 1;
  ctx.stroke();
}

function tag(ctx, text, x, y, color) {
  ctx.font = 'bold 11px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 12;
  rr(ctx, x - w, y - 11, w, 16, 8);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = '#14100c';
  ctx.textAlign = 'center';
  ctx.fillText(text, x - w / 2, y + 1);
  ctx.textAlign = 'left';
  return w;
}

// ---- per-tab renderers ---------------------------------------------------
function drawCards(ctx, S, items) {
  const counts = {};
  for (const inst of S.deck || []) counts[inst.id] = (counts[inst.id] || 0) + 1;
  const cw = (CONTENT.w - COL_GAP) / 2;
  const ch = (CONTENT.h - ROW_GAP * 3) / 4;
  const typeColor = { attack: COLORS.cardAttack, skill: COLORS.cardSkill, power: COLORS.cardPower };

  items.forEach((card, i) => {
    const x = CONTENT.x + (i % 2) * (cw + COL_GAP);
    const y = CONTENT.y + Math.floor(i / 2) * (ch + ROW_GAP);
    const owned = counts[card.id] || 0;
    cell(ctx, x, y, cw, ch, owned > 0);

    // cost orb
    ctx.beginPath();
    ctx.arc(x + 24, y + 24, 15, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.ember;
    ctx.fill();
    ctx.fillStyle = '#fff7ea';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(card.cost), x + 24, y + 30);
    ctx.textAlign = 'left';

    // name + rarity dot + type
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(card.name, x + 50, y + 26);
    ctx.beginPath();
    ctx.arc(x + 56, y + 40, 5, 0, Math.PI * 2);
    ctx.fillStyle = RARITY_COLOR[card.rarity] || COLORS.dim;
    ctx.fill();
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = typeColor[card.type] || COLORS.dim;
    ctx.fillText(`${card.type} · ${card.rarity}`, x + 68, y + 44);

    if (owned > 0) tag(ctx, `in deck ×${owned}`, x + cw - 12, y + 20, COLORS.gold);
    if (card.art) {
      ctx.font = '20px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(card.art), x + cw - 14, y + 46);
      ctx.textAlign = 'left';
    }

    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = COLORS.ink;
    const after = drawLines(ctx, wrap(ctx, card.text, cw - 28, 2), x + 14, y + 66, 16);
    if (card.upText && card.upText !== card.text) {
      ctx.fillStyle = COLORS.dim;
      drawLines(ctx, wrap(ctx, `▲ ${card.upText}`, cw - 28, 2), x + 14, after + 2, 16);
    }
  });
}

function drawRelics(ctx, S, items) {
  const owned = new Set(S.relics || []);
  const rh = (CONTENT.h - ROW_GAP * 9) / 10;

  items.forEach((item, i) => {
    const y = CONTENT.y + i * (rh + ROW_GAP);
    if (item.header) {
      ctx.fillStyle = COLORS.flame;
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(item.header, CONTENT.x + 2, y + rh / 2 + 5);
      ctx.strokeStyle = COLORS.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CONTENT.x + 2, y + rh - 4);
      ctx.lineTo(CONTENT.x + CONTENT.w - 2, y + rh - 4);
      ctx.stroke();
      return;
    }
    const isOwned = item.kind === 'relic' && owned.has(item.id);
    cell(ctx, CONTENT.x, y, CONTENT.w, rh, isOwned);

    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(item.icon || '◆', CONTENT.x + 14, y + rh / 2 + 8);

    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(item.name, CONTENT.x + 52, y + 20);

    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dim;
    drawLines(ctx, wrap(ctx, item.text, CONTENT.w - 210, 1), CONTENT.x + 52, y + 38, 16);

    if (isOwned) tag(ctx, 'OWNED', CONTENT.x + CONTENT.w - 12, y + rh / 2 + 4, COLORS.gold);
    else tag(ctx, item.kind.toUpperCase(), CONTENT.x + CONTENT.w - 12, y + rh / 2 + 4,
      item.kind === 'relic' ? COLORS.verdigris : COLORS.violet);
  });
}

function moveText(move) {
  const v = move.v;
  switch (move.k) {
    case 'atk': return move.hits > 1 ? `Attack ${v}×${move.hits}` : `Attack ${v}`;
    case 'def': return `Defend ${v}`;
    case 'buff': return v != null ? `Buff +${v}` : 'Buff';
    case 'debuff': return v != null ? `Debuff ${v}` : 'Debuff';
    case 'heal': return `Heal ${v}`;
    default: return `${move.k} ${v ?? ''}`.trim();
  }
}

function drawEnemies(ctx, S, items) {
  const cw = (CONTENT.w - COL_GAP) / 2;
  const ch = (CONTENT.h - ROW_GAP * 2) / 3;

  items.forEach((enemy, i) => {
    const x = CONTENT.x + (i % 2) * (cw + COL_GAP);
    const y = CONTENT.y + Math.floor(i / 2) * (ch + ROW_GAP);
    cell(ctx, x, y, cw, ch, !!enemy.boss);

    const hueColor = typeof enemy.hue === 'number'
      ? `hsl(${enemy.hue}, 70%, 65%)`
      : (enemy.hue || COLORS.ink);

    if (enemy.art) {
      ctx.font = '30px system-ui, sans-serif';
      ctx.fillText(String(enemy.art), x + 14, y + 42);
    }
    ctx.fillStyle = hueColor;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(enemy.name, x + (enemy.art ? 56 : 14), y + 32);

    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dim;
    const [lo, hi] = enemy.hp || [0, 0];
    ctx.fillText(`HP ${lo}–${hi}`, x + (enemy.art ? 56 : 14), y + 52);

    if (enemy.boss) tag(ctx, 'BOSS', x + cw - 12, y + 24, COLORS.blood);
    else if (enemy.elite) tag(ctx, 'ELITE', x + cw - 12, y + 24, COLORS.violet);

    ctx.fillStyle = COLORS.flame;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('INTENT CYCLE', x + 14, y + 78);

    ctx.fillStyle = COLORS.ink;
    ctx.font = '14px system-ui, sans-serif';
    const cycle = (enemy.moves || []).map(moveText).join('  →  ') || 'Unknown';
    drawLines(ctx, wrap(ctx, cycle, cw - 28, 3), x + 14, y + 100, 19);

    ctx.fillStyle = COLORS.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('then repeats', x + 14, y + ch - 12);
  });
}

function drawGuide(ctx, S, items) {
  const ch = (CONTENT.h - ROW_GAP * 2) / 3;

  items.forEach((section, i) => {
    const y = CONTENT.y + i * (ch + ROW_GAP);
    cell(ctx, CONTENT.x, y, CONTENT.w, ch, false);

    ctx.fillStyle = COLORS.flame;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(section.title, CONTENT.x + 16, y + 28);

    if (section.legend) {
      const kinds = Object.entries(NODE_INFO);
      const colW = (CONTENT.w - 32) / 4;
      kinds.forEach(([kind, info], j) => {
        const lx = CONTENT.x + 16 + (j % 4) * colW;
        const ly = y + 62 + Math.floor(j / 4) * 44;
        ctx.font = '20px system-ui, sans-serif';
        ctx.fillStyle = info.color || COLORS.ink;
        ctx.fillText(info.icon || '•', lx, ly);
        ctx.font = '14px system-ui, sans-serif';
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(info.label || kind, lx + 30, ly);
      });
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = COLORS.dim;
      ctx.fillText('Choose your path with the boss in mind: elites for relics, rests before hard fights, shops when rich.',
        CONTENT.x + 16, y + ch - 16);
      return;
    }

    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = COLORS.ink;
    drawLines(ctx, wrap(ctx, section.body, CONTENT.w - 32, 6), CONTENT.x + 16, y + 54, 19);
  });
}

const RENDERERS = { cards: drawCards, relics: drawRelics, enemies: drawEnemies, guide: drawGuide };

// ---- main draw -------------------------------------------------------------
export function drawCodex(ctx, S, t) {
  const tab = clampPage(S);
  const page = S.codexPage;
  const pages = pageCount(tab);

  // dimmed backdrop
  ctx.fillStyle = 'rgba(8, 5, 3, 0.82)';
  ctx.fillRect(0, 0, W, H);

  // panel with a soft ember glow on the border
  const flicker = 0.55 + 0.2 * Math.sin((t || 0) / 420);
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fillStyle = '#1b130d';
  ctx.fill();
  ctx.strokeStyle = COLORS.ember;
  ctx.globalAlpha = flicker;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // title
  ctx.fillStyle = COLORS.flame;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CODEX OF CINDERS', W / 2, PANEL.y + 42);
  ctx.textAlign = 'left';
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(CONTENT.x, PANEL.y + 54);
  ctx.lineTo(CONTENT.x + CONTENT.w, PANEL.y + 54);
  ctx.stroke();

  // close button
  const close = { x: PANEL.x + PANEL.w - 52, y: PANEL.y + 14, w: 38, h: 38 };
  rr(ctx, close.x, close.y, close.w, close.h, 8);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = COLORS.line;
  ctx.stroke();
  ctx.fillStyle = COLORS.blood;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✕', close.x + close.w / 2, close.y + 26);
  ctx.textAlign = 'left';
  S.boxes.push({ ...close, action: 'codex-close', idx: 0 });

  // tabs
  const tabY = PANEL.y + 62;
  const tabH = 34;
  let tabX = CONTENT.x;
  CODEX_TABS.forEach((name, idx) => {
    ctx.font = 'bold 15px Georgia, serif';
    const w = ctx.measureText(TAB_LABELS[name]).width + 36;
    const active = name === tab;
    rr(ctx, tabX, tabY, w, tabH, 8);
    ctx.fillStyle = active ? COLORS.ember : COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = active ? COLORS.flame : COLORS.line;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = active ? '#fff7ea' : COLORS.dim;
    ctx.textAlign = 'center';
    ctx.fillText(TAB_LABELS[name], tabX + w / 2, tabY + 22);
    ctx.textAlign = 'left';
    S.boxes.push({ x: tabX, y: tabY, w, h: tabH, action: 'codex-tab', idx });
    tabX += w + 10;
  });

  // run summary, top right of the tab row
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.textAlign = 'right';
  ctx.fillText(
    `Floor ${S.floor ?? '—'} · HP ${S.hp ?? '—'}/${S.maxHp ?? '—'} · ${S.gold ?? 0} gold · deck ${(S.deck || []).length}`,
    CONTENT.x + CONTENT.w, tabY + 22);
  ctx.textAlign = 'left';

  // content
  const entries = entriesFor(tab);
  const items = entries.slice(page * PER_PAGE[tab], (page + 1) * PER_PAGE[tab]);
  RENDERERS[tab](ctx, S, items);

  // footer: hint left, pagination right (buttons only when a page exists)
  const footY = PANEL.y + PANEL.h - 40;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('C or Esc closes · ←/→ pages', CONTENT.x, footY + 20);

  if (pages > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`Page ${page + 1} / ${pages}`, W / 2, footY + 20);
    ctx.textAlign = 'left';

    const btnW = 92;
    const btnH = 30;
    if (page > 0) {
      const prev = { x: CONTENT.x + CONTENT.w - btnW * 2 - 10, y: footY, w: btnW, h: btnH };
      rr(ctx, prev.x, prev.y, prev.w, prev.h, 8);
      ctx.fillStyle = COLORS.panel;
      ctx.fill();
      ctx.strokeStyle = COLORS.line;
      ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'center';
      ctx.fillText('← Prev', prev.x + btnW / 2, footY + 20);
      ctx.textAlign = 'left';
      S.boxes.push({ ...prev, action: 'codex-page', idx: -1 });
    }
    if (page < pages - 1) {
      const next = { x: CONTENT.x + CONTENT.w - btnW, y: footY, w: btnW, h: btnH };
      rr(ctx, next.x, next.y, next.w, next.h, 8);
      ctx.fillStyle = COLORS.panel;
      ctx.fill();
      ctx.strokeStyle = COLORS.line;
      ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'center';
      ctx.fillText('Next →', next.x + btnW / 2, footY + 20);
      ctx.textAlign = 'left';
      S.boxes.push({ ...next, action: 'codex-page', idx: 1 });
    }
  }
}

// ---- input -----------------------------------------------------------------
export function codexKey(S, key) {
  const k = String(key || '').toLowerCase();
  clampPage(S);
  if (k === 'arrowleft') { S.codexPage = Math.max(0, S.codexPage - 1); return true; }
  if (k === 'arrowright') {
    S.codexPage = Math.min(pageCount(S.codexTab) - 1, S.codexPage + 1);
    return true;
  }
  if (k === 'tab') {
    const next = (CODEX_TABS.indexOf(S.codexTab) + 1) % CODEX_TABS.length;
    S.codexTab = CODEX_TABS[next];
    S.codexPage = 0;
    return true;
  }
  return false;
}

export function codexAction(S, box) {
  if (!box) return false;
  clampPage(S);
  if (box.action === 'codex-tab') {
    const tab = CODEX_TABS[box.idx];
    if (!tab) return false;
    S.codexTab = tab;
    S.codexPage = 0;
    return true;
  }
  if (box.action === 'codex-page') {
    const delta = box.idx < 0 ? -1 : 1;
    S.codexPage = Math.min(pageCount(S.codexTab) - 1, Math.max(0, S.codexPage + delta));
    return true;
  }
  return false; // 'codex-close' is handled by the caller
}
