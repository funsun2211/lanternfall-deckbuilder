// Relic catalog (12 distinct relics across starter, common, uncommon, and rare tiers).

export const RELIC_DEFS = {
  brass_lighter: {
    id: 'brass_lighter',
    name: "Keeper's Lighter",
    rarity: 'starter',
    icon: 'lighter',
    summary: 'Start each battle with +2 Luminance.',
  },
  cracked_spyglass: {
    id: 'cracked_spyglass',
    name: 'Cracked Spyglass',
    rarity: 'common',
    icon: 'spyglass',
    summary: 'Start of battle: apply 2 Exposed to a random enemy.',
  },
  whale_oil_flask: {
    id: 'whale_oil_flask',
    name: 'Whale-Oil Flask',
    rarity: 'common',
    icon: 'flask',
    summary: 'First Skill each battle draws 1 card and applies 2 Oiled to ALL.',
  },
  salt_bell: {
    id: 'salt_bell',
    name: 'Salt-Crusted Bell',
    rarity: 'common',
    icon: 'bell',
    summary: 'On pickup: gain +10 Max HP and heal 10 HP.',
  },
  wraith_charm: {
    id: 'wraith_charm',
    name: 'Wraith-Tooth Charm',
    rarity: 'common',
    icon: 'charm',
    summary: 'Heal 5 HP after winning any battle.',
  },
  storm_anchor: {
    id: 'storm_anchor',
    name: 'Storm Anchor',
    rarity: 'uncommon',
    icon: 'anchor',
    summary: 'Retain up to 8 Block between turns.',
  },
  amber_prism: {
    id: 'amber_prism',
    name: 'Amber Prism',
    rarity: 'uncommon',
    icon: 'prism',
    summary: 'Whenever you apply Burning, apply +2 extra Burning.',
  },
  tide_hourglass: {
    id: 'tide_hourglass',
    name: 'Tide-Glass Timer',
    rarity: 'uncommon',
    icon: 'hourglass',
    summary: 'Every 3rd card played in a turn grants +1 Oil.',
  },
  beacon_wick: {
    id: 'beacon_wick',
    name: 'Ever-Lit Wick',
    rarity: 'uncommon',
    icon: 'wick',
    summary: 'Gain +1 Luminance at the start of every turn.',
  },
  lightning_rod: {
    id: 'lightning_rod',
    name: 'Copper Surge Rod',
    rarity: 'rare',
    icon: 'rod',
    summary: 'Start of battle: deal 10 damage to ALL enemies.',
  },
  drowned_compass: {
    id: 'drowned_compass',
    name: 'Drowned Compass',
    rarity: 'rare',
    icon: 'compass',
    summary: 'Start every turn with +1 max Lantern Oil.',
  },
  sirens_mirror: {
    id: 'sirens_mirror',
    name: "Siren's Mirror",
    rarity: 'rare',
    icon: 'mirror',
    summary: 'Your first Attack each turn deals +50% damage.',
  },
};

export const COLLECTIBLE_RELIC_IDS = Object.keys(RELIC_DEFS).filter(
  (id) => RELIC_DEFS[id].rarity !== 'starter',
);
