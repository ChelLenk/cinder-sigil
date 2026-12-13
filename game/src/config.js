// Cinder Sigil — tuning constants shared by every module.
// Re-authored fresh for the bounty build; values are the shipped tuning.
export const W = 1024;
export const H = 720;
export const FLOORS = 15;          // map rows; row 15 is the boss
export const LANES = 5;            // map columns
export const START_HP = 72;
export const START_GOLD = 99;
export const BASE_ENERGY = 3;
export const HAND_SIZE = 5;

// Difficulty presets. `normal` is the shipped balance above (START_HP /
// START_GOLD / BASE_ENERGY); the others are ready for a title-screen picker
// without touching combat code — scale enemy intent by `enemyDmgMul` and
// seed a run from `startHp`/`startGold` instead of the constants.
export const DIFFICULTY = {
  ember:  { label: 'Ember (gentle)', startHp: 84, startGold: 129, enemyDmgMul: 0.85 },
  normal: { label: 'Cinder (normal)', startHp: START_HP, startGold: START_GOLD, enemyDmgMul: 1 },
  bell:   { label: 'The Bell (hard)', startHp: 64, startGold: 79, enemyDmgMul: 1.15 },
};
export const DEFAULT_DIFFICULTY = 'normal';

// Accessibility defaults, referenced by render/input code that wants them:
// larger hit targets and reduced flashing stay opt-in so the default look
// and timing are unchanged.
export const ACCESSIBILITY = {
  minHitTargetPx: 44,      // WCAG-friendly minimum for clickable cards/nodes
  reduceFlash: false,      // when true, skip full-screen hit flashes
  highContrastText: false, // when true, prefer COLORS.ink over COLORS.dim
};

export const COLORS = {
  ink: '#f0e6d2', dim: '#b8a88f', ember: '#ffb36b', flame: '#ff7a45',
  blood: '#e5484d', verdigris: '#4fd1a5', violet: '#b18cff', gold: '#ffd166',
  cardAttack: '#7a2e2e', cardSkill: '#2e4a6b', cardPower: '#5b3a7a',
  panel: 'rgba(24,16,28,0.88)', line: '#6b4a3a',
};
export const RARITY_COLOR = { starter: '#9a8f7a', common: '#cfd8dc', uncommon: '#4fd1a5', rare: '#ffd166' };
export const NODE_INFO = {
  combat:  { icon: '⚔', label: 'Fight',    color: '#e5484d' },
  elite:   { icon: '☠', label: 'Elite',    color: '#ff7a45' },
  shop:    { icon: '◉', label: 'Shop',     color: '#ffd166' },
  rest:    { icon: '♨', label: 'Rest',     color: '#4fd1a5' },
  event:   { icon: '?', label: 'Mystery',  color: '#b18cff' },
  treasure:{ icon: '◆', label: 'Treasure', color: '#ffd166' },
  boss:    { icon: '♛', label: 'THE BELL', color: '#ff4d6d' },
};
