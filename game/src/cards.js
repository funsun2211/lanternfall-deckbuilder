// Card catalog (32 distinct cards), instance factory, upgrades, and live combat text formatting.

export const CARD_DEFS = {
  // --- Starter ---
  beam_strike: {
    id: 'beam_strike',
    name: 'Beam Strike',
    type: 'attack',
    rarity: 'starter',
    target: 'enemy',
    art: 'beam',
    base: { cost: 1, damage: 6 },
    up: { cost: 1, damage: 9 },
  },
  brass_shutter: {
    id: 'brass_shutter',
    name: 'Brass Shutter',
    type: 'skill',
    rarity: 'starter',
    target: 'self',
    art: 'shutter',
    base: { cost: 1, block: 5 },
    up: { cost: 1, block: 8 },
  },
  oil_splash: {
    id: 'oil_splash',
    name: 'Oil Splash',
    type: 'skill',
    rarity: 'starter',
    target: 'enemy',
    art: 'oil',
    base: { cost: 1, oiled: 3, dimmed: 2 },
    up: { cost: 1, oiled: 4, dimmed: 3 },
  },
  kindle_wick: {
    id: 'kindle_wick',
    name: 'Kindle Wick',
    type: 'attack',
    rarity: 'starter',
    target: 'enemy',
    art: 'wick',
    base: { cost: 0, damage: 4, luminance: 2 },
    up: { cost: 0, damage: 6, luminance: 3 },
  },

  // --- Common ---
  flare_bolt: {
    id: 'flare_bolt',
    name: 'Flare Bolt',
    type: 'attack',
    rarity: 'common',
    target: 'enemy',
    art: 'flare',
    base: { cost: 1, damage: 7, lumScale: 2 },
    up: { cost: 1, damage: 9, lumScale: 3 },
  },
  tallow_torch: {
    id: 'tallow_torch',
    name: 'Tallow Torch',
    type: 'attack',
    rarity: 'common',
    target: 'enemy',
    art: 'torch',
    base: { cost: 1, damage: 5, burning: 4, oiledBonusBurn: 3 },
    up: { cost: 1, damage: 7, burning: 6, oiledBonusBurn: 4 },
  },
  mirror_ward: {
    id: 'mirror_ward',
    name: 'Mirror Ward',
    type: 'skill',
    rarity: 'common',
    target: 'self',
    art: 'mirror',
    base: { cost: 1, block: 7, luminance: 2 },
    up: { cost: 1, block: 10, luminance: 3 },
  },
  foghorn_toll: {
    id: 'foghorn_toll',
    name: 'Foghorn Toll',
    type: 'skill',
    rarity: 'common',
    target: 'self',
    art: 'horn',
    base: { cost: 1, block: 6, exposedAll: 2 },
    up: { cost: 1, block: 8, exposedAll: 3 },
  },
  harpoon_sweep: {
    id: 'harpoon_sweep',
    name: 'Harpoon Sweep',
    type: 'attack',
    rarity: 'common',
    target: 'all',
    art: 'harpoon',
    base: { cost: 1, damage: 6 },
    up: { cost: 1, damage: 9 },
  },
  trim_wick: {
    id: 'trim_wick',
    name: 'Trim the Wick',
    type: 'skill',
    rarity: 'common',
    target: 'self',
    art: 'trim',
    base: { cost: 0, draw: 2, lumThreshold: 3, bonusEnergy: 1 },
    up: { cost: 0, draw: 2, lumThreshold: 2, bonusEnergy: 1 },
  },
  salt_iron_plate: {
    id: 'salt_iron_plate',
    name: 'Salt-Iron Plate',
    type: 'skill',
    rarity: 'common',
    target: 'self',
    art: 'plate',
    base: { cost: 2, block: 13, dimmedAll: 1 },
    up: { cost: 2, block: 17, dimmedAll: 2 },
  },
  double_refraction: {
    id: 'double_refraction',
    name: 'Double Refraction',
    type: 'attack',
    rarity: 'common',
    target: 'enemy',
    art: 'prism',
    base: { cost: 1, damage: 4, hits: 2 },
    up: { cost: 1, damage: 6, hits: 2 },
  },
  pitch_jar: {
    id: 'pitch_jar',
    name: 'Pitch Jar',
    type: 'skill',
    rarity: 'common',
    target: 'enemy',
    art: 'jar',
    exhaust: true,
    base: { cost: 1, oiled: 5, burning: 5 },
    up: { cost: 0, oiled: 6, burning: 6 },
  },
  bell_strike: {
    id: 'bell_strike',
    name: 'Bell Strike',
    type: 'attack',
    rarity: 'common',
    target: 'enemy',
    art: 'bell',
    base: { cost: 1, damage: 8, dimmed: 2 },
    up: { cost: 1, damage: 11, dimmed: 3 },
  },

  // --- Uncommon ---
  fresnel_beam: {
    id: 'fresnel_beam',
    name: 'Fresnel Beam',
    type: 'attack',
    rarity: 'uncommon',
    target: 'enemy',
    art: 'fresnel',
    base: { cost: 2, damage: 12, lumScale: 4, consumeLum: true },
    up: { cost: 2, damage: 16, lumScale: 5, consumeLum: true },
  },
  stormglass_barrier: {
    id: 'stormglass_barrier',
    name: 'Stormglass Barrier',
    type: 'skill',
    rarity: 'uncommon',
    target: 'self',
    art: 'stormglass',
    base: { cost: 1, block: 5, lumBlockMult: 1 },
    up: { cost: 1, block: 6, lumBlockMult: 2 },
  },
  ignite_spill: {
    id: 'ignite_spill',
    name: 'Ignite the Spill',
    type: 'skill',
    rarity: 'uncommon',
    target: 'enemy',
    art: 'ignite',
    base: { cost: 1, doubleBurn: true },
    up: { cost: 0, doubleBurn: true },
  },
  beacon_overdrive: {
    id: 'beacon_overdrive',
    name: 'Beacon Overdrive',
    type: 'skill',
    rarity: 'uncommon',
    target: 'self',
    art: 'overdrive',
    exhaust: true,
    base: { cost: 0, energy: 2, selfHpLoss: 3, draw: 0 },
    up: { cost: 0, energy: 2, selfHpLoss: 2, draw: 1 },
  },
  prismatic_volley: {
    id: 'prismatic_volley',
    name: 'Prismatic Volley',
    type: 'attack',
    rarity: 'uncommon',
    target: 'all',
    art: 'volley',
    base: { cost: 2, damage: 5, randomHits: 3, lumPerHit: 1 },
    up: { cost: 2, damage: 7, randomHits: 3, lumPerHit: 1 },
  },
  counterbell_ward: {
    id: 'counterbell_ward',
    name: 'Counterbell Ward',
    type: 'power',
    rarity: 'uncommon',
    target: 'self',
    art: 'counterbell',
    base: { cost: 1, powerId: 'prism', amount: 4 },
    up: { cost: 1, powerId: 'prism', amount: 6 },
  },
  brass_reservoir: {
    id: 'brass_reservoir',
    name: 'Brass Reservoir',
    type: 'power',
    rarity: 'uncommon',
    target: 'self',
    art: 'reservoir',
    base: { cost: 2, powerId: 'reservoir', amount: 1 },
    up: { cost: 1, powerId: 'reservoir', amount: 1 },
  },
  lighthouse_sweep: {
    id: 'lighthouse_sweep',
    name: 'Lighthouse Sweep',
    type: 'power',
    rarity: 'uncommon',
    target: 'self',
    art: 'sweep',
    base: { cost: 1, powerId: 'sweep', amount: 2 },
    up: { cost: 1, powerId: 'sweep', amount: 3 },
  },
  spillway_torch: {
    id: 'spillway_torch',
    name: 'Spillway Torch',
    type: 'attack',
    rarity: 'uncommon',
    target: 'all',
    art: 'spillway',
    base: { cost: 1, damage: 6, burning: 3, oiledBonusBurn: 4 },
    up: { cost: 1, damage: 8, burning: 5, oiledBonusBurn: 5 },
  },
  keepers_focus: {
    id: 'keepers_focus',
    name: "Keeper's Focus",
    type: 'skill',
    rarity: 'uncommon',
    target: 'self',
    art: 'focus',
    base: { cost: 1, block: 8, focus: 5 },
    up: { cost: 1, block: 11, focus: 8 },
  },

  // --- Rare ---
  solar_sovereign: {
    id: 'solar_sovereign',
    name: 'Solar Sovereign',
    type: 'power',
    rarity: 'rare',
    target: 'self',
    art: 'solar',
    base: { cost: 2, powerId: 'sovereign', amount: 3, drawAmount: 1 },
    up: { cost: 1, powerId: 'sovereign', amount: 3, drawAmount: 1 },
  },
  shatter_lens: {
    id: 'shatter_lens',
    name: 'Shatter the Lens',
    type: 'attack',
    rarity: 'rare',
    target: 'enemy',
    art: 'shatter',
    exhaust: true,
    base: { cost: 2, damage: 18, exposed: 3, dimmed: 3 },
    up: { cost: 2, damage: 24, exposed: 4, dimmed: 4 },
  },
  seafire_deluge: {
    id: 'seafire_deluge',
    name: 'Sea-Fire Deluge',
    type: 'attack',
    rarity: 'rare',
    target: 'all',
    art: 'deluge',
    exhaust: true,
    base: { cost: 2, damage: 10, burning: 6 },
    up: { cost: 2, damage: 14, burning: 9 },
  },
  glass_bastion: {
    id: 'glass_bastion',
    name: 'Glass Bastion',
    type: 'skill',
    rarity: 'rare',
    target: 'self',
    art: 'bastion',
    base: { cost: 2, doubleBlock: true, block: 6 },
    up: { cost: 2, doubleBlock: true, block: 10 },
  },
  clockwork_striker: {
    id: 'clockwork_striker',
    name: 'Clockwork Striker',
    type: 'power',
    rarity: 'rare',
    target: 'self',
    art: 'clockwork',
    base: { cost: 1, powerId: 'striker', amount: 3 },
    up: { cost: 1, powerId: 'striker', amount: 5 },
  },
  grand_beacon: {
    id: 'grand_beacon',
    name: 'Grand Beacon',
    type: 'skill',
    rarity: 'rare',
    target: 'self',
    art: 'beacon',
    exhaust: true,
    base: { cost: 1, tripleLum: true },
    up: { cost: 0, tripleLum: true },
  },
  astral_bell: {
    id: 'astral_bell',
    name: 'Astral Bell',
    type: 'attack',
    rarity: 'rare',
    target: 'enemy',
    art: 'astral',
    base: { cost: 3, damage: 26, costPerLumStep: 3 },
    up: { cost: 3, damage: 34, costPerLumStep: 3 },
  },
  tide_reversal: {
    id: 'tide_reversal',
    name: 'Tide Reversal',
    type: 'skill',
    rarity: 'rare',
    target: 'self',
    art: 'reversal',
    exhaust: true,
    base: { cost: 1, draw: 3, freeDrawn: true },
    up: { cost: 0, draw: 3, freeDrawn: true },
  },
};

export const COLLECTIBLE_CARD_IDS = Object.keys(CARD_DEFS).filter(
  (id) => CARD_DEFS[id].rarity !== 'starter',
);

export const STARTER_DECK_IDS = [
  'beam_strike',
  'beam_strike',
  'beam_strike',
  'beam_strike',
  'brass_shutter',
  'brass_shutter',
  'brass_shutter',
  'brass_shutter',
  'oil_splash',
  'kindle_wick',
];

let nextCardUid = 1;

/** Create a mutable card instance with a unique uid. */
export function makeCard(defId, upgraded = false) {
  const def = CARD_DEFS[defId];
  if (!def) throw new Error(`Unknown card id: ${defId}`);
  return {
    uid: nextCardUid++,
    defId,
    upgraded,
    freeTurn: false,
  };
}

/** Return the active stats block for a card instance. */
export function cardStats(card) {
  const def = CARD_DEFS[card.defId];
  return card.upgraded ? def.up : def.base;
}

/** Compute the live Oil cost of a card in hand (accounting for temporary 0-cost & Astral Bell). */
export function cardCost(card, battle = null) {
  if (card.freeTurn) return 0;
  const stats = cardStats(card);
  let cost = stats.cost;
  if (stats.costPerLumStep && battle) {
    cost = Math.max(0, cost - Math.floor((battle.player.luminance || 0) / stats.costPerLumStep));
  }
  return cost;
}

/** Compute preview attack damage for a single hit before target Exposed/Block. */
export function previewAttackHit(card, battle, targetEnemy = null) {
  const stats = cardStats(card);
  if (stats.damage === undefined) return 0;
  const lum = battle ? battle.player.luminance : 0;
  const focus = battle ? battle.player.focus : 0;
  let dmg = stats.damage + lum + focus;
  if (stats.lumScale) dmg += lum * stats.lumScale;
  if (battle && battle.hasRelic('sirens_mirror') && !battle.usedMirrorThisTurn) {
    dmg = Math.floor(dmg * 1.5);
  }
  if (battle && battle.player.dimmed > 0) {
    dmg = Math.floor(dmg * 0.75);
  }
  if (targetEnemy && targetEnemy.exposed > 0) {
    dmg = Math.floor(dmg * 1.5);
  }
  return Math.max(0, dmg);
}

/** Compute preview Block gained by a card. */
export function previewBlock(card, battle) {
  const stats = cardStats(card);
  if (!stats.block && !stats.lumBlockMult) return 0;
  const lum = battle ? battle.player.luminance : 0;
  let blk = stats.block || 0;
  if (stats.lumBlockMult) blk += lum * stats.lumBlockMult;
  return blk;
}

/** Build structured rules tokens for legible card rendering (highlights live numbers). */
export function formatCardRules(card, battle = null, targetEnemy = null) {
  const def = CARD_DEFS[card.defId];
  const s = cardStats(card);
  const parts = [];

  if (s.damage !== undefined) {
    const baseDmg = s.damage;
    const live = battle ? previewAttackHit(card, battle, targetEnemy) : baseDmg;
    const modClass = live > baseDmg ? 'val-up' : live < baseDmg ? 'val-down' : 'val-num';
    const shown = `<strong class="${modClass}">${live}</strong>`;
    if (s.hits) {
      parts.push(`Deal ${shown} dmg x${s.hits}.`);
    } else if (s.randomHits) {
      parts.push(`Deal ${shown} dmg ${s.randomHits}x to random foes.`);
    } else if (def.target === 'all') {
      parts.push(`Deal ${shown} dmg to ALL.`);
    } else {
      parts.push(`Deal ${shown} dmg.`);
    }
  }

  if (s.lumScale) {
    parts.push(
      s.consumeLum
        ? `Consume all <b>Luminance</b> (+${s.lumScale} dmg each).`
        : `+${s.lumScale} extra dmg per <b>Luminance</b>.`,
    );
  }

  if (s.doubleBlock) {
    parts.push(`Double Block, then +<b>${s.block}</b> Block.`);
  } else if (s.lumBlockMult) {
    const blk = battle ? previewBlock(card, battle) : s.block;
    const mult = s.lumBlockMult > 1 ? `${s.lumBlockMult}x ` : '';
    parts.push(`Gain <strong class="val-block">${blk}</strong> Block (+${mult}<b>Luminance</b>).`);
  } else if (s.block) {
    parts.push(`Gain <strong class="val-block">${s.block}</strong> Block.`);
  }

  if (s.luminance) parts.push(`Gain <b>${s.luminance} Luminance</b>.`);
  if (s.lumPerHit) parts.push(`Gain <b>${s.lumPerHit} Luminance</b> per hit.`);
  if (s.tripleLum) parts.push(`Triple your <b>Luminance</b>.`);
  if (s.oiled) parts.push(`Apply <b>${s.oiled} Oiled</b>.`);

  if (s.burning) {
    const scope = def.target === 'all' ? ' to ALL' : '';
    const extra = s.oiledBonusBurn ? ` (+${s.oiledBonusBurn} if Oiled)` : '';
    parts.push(`Apply <b>${s.burning} Burning</b>${scope}${extra}.`);
  }

  if (s.doubleBurn) parts.push(`Double Burning; if Oiled, trigger now.`);
  if (s.dimmed) parts.push(`Apply <b>${s.dimmed} Dimmed</b>.`);
  if (s.dimmedAll) parts.push(`Apply <b>${s.dimmedAll} Dimmed</b> to ALL.`);
  if (s.exposed) parts.push(`Apply <b>${s.exposed} Exposed</b>.`);
  if (s.exposedAll) parts.push(`Apply <b>${s.exposedAll} Exposed</b> to ALL.`);
  if (s.focus) parts.push(`Next Attack +<b>${s.focus}</b> dmg.`);

  if (s.draw) {
    parts.push(`Draw <b>${s.draw}</b>${s.freeDrawn ? ' (cost 0 this turn)' : ''}.`);
  }
  if (s.bonusEnergy) {
    parts.push(`If Luminance >= ${s.lumThreshold}, +<b>${s.bonusEnergy} Oil</b>.`);
  }
  if (s.energy) parts.push(`Gain +<b>${s.energy} Oil</b>.`);
  if (s.selfHpLoss) parts.push(`Lose <b>${s.selfHpLoss}</b> HP.`);
  if (s.costPerLumStep) parts.push(`Costs 1 less per ${s.costPerLumStep} Luminance.`);

  if (s.powerId === 'prism') parts.push(`When hit, deal <b>${s.amount}</b> dmg back.`);
  if (s.powerId === 'reservoir') parts.push(`Start of turn: +<b>${s.amount} Oil</b> & <b>${s.amount} Luminance</b>.`);
  if (s.powerId === 'sweep') parts.push(`Gaining Luminance grants <b>${s.amount}</b> Block.`);
  if (s.powerId === 'sovereign') parts.push(`Start of turn: +<b>${s.amount} Luminance</b>, draw <b>${s.drawAmount}</b>.`);
  if (s.powerId === 'striker') parts.push(`On Attack played: <b>${s.amount}</b> dmg to random foe.`);

  if (def.exhaust) parts.push(`<em class="kw-extinguish">Extinguish.</em>`);
  return parts.join(' ');
}

/** Upgrade a card instance in place; returns true if upgraded. */
export function upgradeCard(card) {
  if (card.upgraded) return false;
  card.upgraded = true;
  return true;
}

/** Display title including + suffix when upgraded. */
export function cardTitle(card) {
  return CARD_DEFS[card.defId].name + (card.upgraded ? '+' : '');
}
