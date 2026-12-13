// The card pool: 38 original cards across three archetypes that interlock —
// Ember (burn/poison ticks + vulnerable), Aegis (block that becomes damage),
// and Echo (draw, energy and replaying cheap cards). `fx` is interpreted by
// combat.js; `up` overrides fields when the card is upgraded at a rest site.
// fx keys: dmg, hits, block, draw, energy, vuln, weak, poison, heal, str,
// dex, thorns, exhaust, retain, aoe, blockAsDmg, discardDraw, gainGold.
export const CARDS = [
  // starter
  { id:'strike', name:'Cinder Strike', type:'attack', rarity:'starter', cost:1, fx:{dmg:6}, up:{fx:{dmg:9}}, text:'Deal 6 damage.', upText:'Deal 9 damage.', art:'sword' },
  { id:'guard', name:'Ashen Guard', type:'skill', rarity:'starter', cost:1, fx:{block:5}, up:{fx:{block:8}}, text:'Gain 5 Block.', upText:'Gain 8 Block.', art:'shield' },
  { id:'kindle', name:'Kindle', type:'skill', rarity:'starter', cost:0, fx:{energy:1,exhaust:true}, up:{fx:{energy:2,exhaust:true}}, text:'Gain 1 Energy. Exhaust.', upText:'Gain 2 Energy. Exhaust.', art:'flame' },
  // common attacks
  { id:'twin', name:'Twin Sparks', type:'attack', rarity:'common', cost:1, fx:{dmg:4,hits:2}, up:{fx:{dmg:5,hits:2}}, text:'Deal 4 damage twice.', upText:'Deal 5 damage twice.', art:'sparks' },
  { id:'sweep', name:'Ember Sweep', type:'attack', rarity:'common', cost:1, fx:{dmg:5,aoe:true}, up:{fx:{dmg:8,aoe:true}}, text:'Deal 5 damage to ALL enemies.', upText:'Deal 8 damage to ALL enemies.', art:'sweep' },
  { id:'hook', name:'Grave Hook', type:'attack', rarity:'common', cost:1, fx:{dmg:7,vuln:1}, up:{fx:{dmg:9,vuln:2}}, text:'Deal 7 damage. Apply 1 Vulnerable.', upText:'Deal 9 damage. Apply 2 Vulnerable.', art:'hook' },
  { id:'venom', name:'Venom Etch', type:'attack', rarity:'common', cost:1, fx:{dmg:4,poison:3}, up:{fx:{dmg:5,poison:5}}, text:'Deal 4 damage. Apply 3 Poison.', upText:'Deal 5 damage. Apply 5 Poison.', art:'venom' },
  { id:'pommel', name:'Bell Pommel', type:'attack', rarity:'common', cost:1, fx:{dmg:8,draw:1}, up:{fx:{dmg:10,draw:2}}, text:'Deal 8 damage. Draw 1 card.', upText:'Deal 10 damage. Draw 2 cards.', art:'bell' },
  { id:'shove', name:'Shield Shove', type:'attack', rarity:'common', cost:1, fx:{blockAsDmg:true}, up:{fx:{blockAsDmg:true,block:4}}, text:'Deal damage equal to your Block.', upText:'Gain 4 Block. Deal damage equal to your Block.', art:'shield' },
  // common skills
  { id:'brace', name:'Brace', type:'skill', rarity:'common', cost:1, fx:{block:8}, up:{fx:{block:11}}, text:'Gain 8 Block.', upText:'Gain 11 Block.', art:'shield' },
  { id:'sidestep', name:'Sidestep', type:'skill', rarity:'common', cost:1, fx:{block:5,draw:1}, up:{fx:{block:7,draw:2}}, text:'Gain 5 Block. Draw 1 card.', upText:'Gain 7 Block. Draw 2 cards.', art:'wind' },
  { id:'trip', name:'Tripwire', type:'skill', rarity:'common', cost:0, fx:{weak:2,exhaust:true}, up:{fx:{weak:3,exhaust:true}}, text:'Apply 2 Weak. Exhaust.', upText:'Apply 3 Weak. Exhaust.', art:'wire' },
  { id:'expose', name:'Expose', type:'skill', rarity:'common', cost:1, fx:{vuln:2}, up:{fx:{vuln:3}}, text:'Apply 2 Vulnerable.', upText:'Apply 3 Vulnerable.', art:'eye' },
  { id:'sift', name:'Sift Ashes', type:'skill', rarity:'common', cost:0, fx:{discardDraw:2}, up:{fx:{discardDraw:3}}, text:'Discard your hand, draw 2.', upText:'Discard your hand, draw 3.', art:'ash' },
  { id:'bandage', name:'Field Dressing', type:'skill', rarity:'common', cost:1, fx:{heal:4,exhaust:true}, up:{fx:{heal:7,exhaust:true}}, text:'Heal 4 HP. Exhaust.', upText:'Heal 7 HP. Exhaust.', art:'cross' },
  // uncommon
  { id:'heavy', name:'Falling Bell', type:'attack', rarity:'uncommon', cost:2, fx:{dmg:16}, up:{fx:{dmg:21}}, text:'Deal 16 damage.', upText:'Deal 21 damage.', art:'bell' },
  { id:'flurry', name:'Cinder Flurry', type:'attack', rarity:'uncommon', cost:2, fx:{dmg:3,hits:4}, up:{fx:{dmg:4,hits:4}}, text:'Deal 3 damage 4 times.', upText:'Deal 4 damage 4 times.', art:'sparks' },
  { id:'pyre', name:'Pyre Wave', type:'attack', rarity:'uncommon', cost:2, fx:{dmg:10,aoe:true,poison:2}, up:{fx:{dmg:13,aoe:true,poison:3}}, text:'Deal 10 damage and 2 Poison to ALL enemies.', upText:'Deal 13 damage and 3 Poison to ALL enemies.', art:'flame' },
  { id:'riposte', name:'Riposte', type:'attack', rarity:'uncommon', cost:1, fx:{dmg:6,block:6}, up:{fx:{dmg:8,block:8}}, text:'Deal 6 damage. Gain 6 Block.', upText:'Deal 8 damage. Gain 8 Block.', art:'sword' },
  { id:'siphon', name:'Siphon Sigil', type:'attack', rarity:'uncommon', cost:1, fx:{dmg:7,heal:3}, up:{fx:{dmg:9,heal:5}}, text:'Deal 7 damage. Heal 3 HP.', upText:'Deal 9 damage. Heal 5 HP.', art:'sigil' },
  { id:'wall', name:'Chapel Wall', type:'skill', rarity:'uncommon', cost:2, fx:{block:16}, up:{fx:{block:20}}, text:'Gain 16 Block.', upText:'Gain 20 Block.', art:'wall' },
  { id:'echo', name:'Echo Step', type:'skill', rarity:'uncommon', cost:1, fx:{draw:2}, up:{fx:{draw:3}}, text:'Draw 2 cards.', upText:'Draw 3 cards.', art:'echo' },
  { id:'surge', name:'Surge', type:'skill', rarity:'uncommon', cost:0, fx:{energy:2,exhaust:true}, up:{cost:0,fx:{energy:3,exhaust:true}}, text:'Gain 2 Energy. Exhaust.', upText:'Gain 3 Energy. Exhaust.', art:'bolt' },
  { id:'stoke', name:'Stoke', type:'power', rarity:'uncommon', cost:1, fx:{str:2}, up:{fx:{str:3}}, text:'Gain 2 Strength.', upText:'Gain 3 Strength.', art:'flame' },
  { id:'footwork', name:'Footwork', type:'power', rarity:'uncommon', cost:1, fx:{dex:2}, up:{fx:{dex:3}}, text:'Gain 2 Dexterity.', upText:'Gain 3 Dexterity.', art:'wind' },
  { id:'thorns', name:'Briar Coat', type:'power', rarity:'uncommon', cost:1, fx:{thorns:3}, up:{fx:{thorns:5}}, text:'Gain 3 Thorns.', upText:'Gain 5 Thorns.', art:'briar' },
  { id:'toxic', name:'Toxic Bloom', type:'skill', rarity:'uncommon', cost:1, fx:{poison:6}, up:{fx:{poison:9}}, text:'Apply 6 Poison.', upText:'Apply 9 Poison.', art:'bloom' },
  { id:'greed', name:'Gilded Cut', type:'attack', rarity:'uncommon', cost:1, fx:{dmg:9,gainGold:12}, up:{fx:{dmg:12,gainGold:18}}, text:'Deal 9 damage. Gain 12 gold.', upText:'Deal 12 damage. Gain 18 gold.', art:'coin' },
  // Aegis/Echo bridge: block that also softens the incoming hit, priced
  // like Riposte's 6+6 split but defensive, so it never outclasses Brace.
  { id:'cinderveil', name:'Cinder Veil', type:'skill', rarity:'uncommon', cost:1, fx:{block:7,weak:1}, up:{fx:{block:9,weak:2}}, text:'Gain 7 Block. Apply 1 Weak.', upText:'Gain 9 Block. Apply 2 Weak.', art:'ash' },
  // rare
  { id:'execution', name:'Final Toll', type:'attack', rarity:'rare', cost:3, fx:{dmg:32}, up:{fx:{dmg:42}}, text:'Deal 32 damage. The bell tolls once.', upText:'Deal 42 damage. The bell tolls once.', art:'bell' },
  { id:'immolate', name:'Immolate', type:'attack', rarity:'rare', cost:2, fx:{dmg:18,aoe:true,exhaust:true}, up:{fx:{dmg:24,aoe:true,exhaust:true}}, text:'Deal 18 damage to ALL enemies. Exhaust.', upText:'Deal 24 damage to ALL enemies. Exhaust.', art:'flame' },
  { id:'aegis', name:'Aegis of Ash', type:'skill', rarity:'rare', cost:2, fx:{block:12,draw:2}, up:{fx:{block:16,draw:2}}, text:'Gain 12 Block. Draw 2 cards.', upText:'Gain 16 Block. Draw 2 cards.', art:'shield' },
  { id:'phoenix', name:'Phoenix Sigil', type:'power', rarity:'rare', cost:2, fx:{str:2,dex:2,heal:6}, up:{fx:{str:3,dex:3,heal:10}}, text:'Gain 2 Strength, 2 Dexterity, heal 6.', upText:'Gain 3 Strength, 3 Dexterity, heal 10.', art:'sigil' },
  { id:'plague', name:'Plague Choir', type:'skill', rarity:'rare', cost:2, fx:{poison:8,aoe:true,vuln:1}, up:{fx:{poison:12,aoe:true,vuln:2}}, text:'Apply 8 Poison and 1 Vulnerable to ALL enemies.', upText:'Apply 12 Poison and 2 Vulnerable to ALL enemies.', art:'bloom' },
  { id:'perfect', name:'Perfect Guard', type:'skill', rarity:'rare', cost:1, fx:{block:10,retain:true}, up:{fx:{block:14,retain:true}}, text:'Gain 10 Block. Retain Block next turn.', upText:'Gain 14 Block. Retain Block next turn.', art:'wall' },
  { id:'storm', name:'Sigil Storm', type:'attack', rarity:'rare', cost:2, fx:{dmg:5,hits:5,aoe:false}, up:{fx:{dmg:6,hits:5}}, text:'Deal 5 damage 5 times.', upText:'Deal 6 damage 5 times.', art:'bolt' },
  { id:'secondwind', name:'Second Wind', type:'skill', rarity:'rare', cost:1, fx:{energy:1,draw:3,exhaust:true}, up:{fx:{energy:2,draw:3,exhaust:true}}, text:'Gain 1 Energy. Draw 3 cards. Exhaust.', upText:'Gain 2 Energy. Draw 3 cards. Exhaust.', art:'echo' },
  // Ember finisher that rewards a poisoned target without scaling past
  // Final Toll: flat damage plus a fresh poison stack, exhausting so the
  // burst is once per combat.
  { id:'ashenrequiem', name:'Ashen Requiem', type:'attack', rarity:'rare', cost:2, fx:{dmg:14,poison:4,vuln:1,exhaust:true}, up:{fx:{dmg:18,poison:6,vuln:2,exhaust:true}}, text:'Deal 14 damage. Apply 4 Poison and 1 Vulnerable. Exhaust.', upText:'Deal 18 damage. Apply 6 Poison and 2 Vulnerable. Exhaust.', art:'sigil' },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export function starterDeck() {
  return ['strike','strike','strike','strike','strike','guard','guard','guard','guard','kindle']
    .map((id) => ({ id, up: false }));
}
export function cardView(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!inst.up) return { ...base, up: false };
  return { ...base, ...(base.up || {}), fx: (base.up && base.up.fx) || base.fx,
           text: base.upText || base.text, name: base.name + '+', up: true };
}
export function rewardPool(rng, n, elite) {
  const weights = elite ? { common: 40, uncommon: 45, rare: 15 } : { common: 62, uncommon: 30, rare: 8 };
  const out = [];
  const seen = new Set();
  while (out.length < n) {
    const roll = rng.int(1, 100);
    const rarity = roll <= weights.common ? 'common' : roll <= weights.common + weights.uncommon ? 'uncommon' : 'rare';
    const pool = CARDS.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!pool.length) continue;
    const c = rng.pick(pool); seen.add(c.id); out.push(c.id);
  }
  return out;
}
export const RELICS = [
  { id:'emberheart', name:'Ember Heart', icon:'♥', text:'+12 Max HP, heal 12.', onGain:(s)=>{s.maxHp+=12;s.hp=Math.min(s.maxHp,s.hp+12);} },
  { id:'whetstone', name:'Whetstone', icon:'⚒', text:'Start each combat with 1 Strength.' },
  { id:'silkboots', name:'Silk Boots', icon:'≋', text:'Start each combat with 1 Dexterity.' },
  { id:'lantern', name:'Cinder Lantern', icon:'✦', text:'Draw 1 extra card on turn 1.' },
  { id:'purse', name:'Gilded Purse', icon:'◉', text:'Gain 25% more gold.' },
  { id:'vial', name:'Venom Vial', icon:'⚗', text:'Enemies start combat with 2 Poison.' },
  { id:'mirror', name:'Ash Mirror', icon:'◇', text:'Start each combat with 8 Block.' },
  { id:'bellclapper', name:'Bell Clapper', icon:'♪', text:'Every 3rd card each turn costs 0.' },
  { id:'feather', name:'Phoenix Feather', icon:'🪶', text:'Revive once at 50% HP.' },
  { id:'anchor', name:'Iron Anchor', icon:'⚓', text:'Block is retained between turns.' },
  { id:'hourglass', name:'Hourglass', icon:'⌛', text:'+1 Energy every 3rd turn.' },
  { id:'thorncrown', name:'Thorn Crown', icon:'♕', text:'Start each combat with 2 Thorns.' },
];
export const POTIONS = [
  { id:'heal', name:'Ember Draught', icon:'♥', text:'Heal 20 HP.' },
  { id:'energy', name:'Spark Phial', icon:'⚡', text:'Gain 2 Energy (combat).' },
  { id:'block', name:'Stone Salve', icon:'▣', text:'Gain 12 Block (combat).' },
  { id:'fire', name:'Fire Flask', icon:'✹', text:'Deal 20 damage to all enemies.' },
];
