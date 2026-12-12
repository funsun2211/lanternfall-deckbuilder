// Run state lifecycle: deck, HP, gold, relics, shop inventory, card rewards, and stats.
import { CARD_DEFS, COLLECTIBLE_CARD_IDS, STARTER_DECK_IDS, makeCard, upgradeCard } from './cards.js';
import { RELIC_DEFS, COLLECTIBLE_RELIC_IDS } from './relics.js';
import { generateMap } from './map.js';
import { pick, randInt, shuffle, weightedPick } from './random.js';

const RARITY_WEIGHTS = {
  normal: [
    { rarity: 'common', weight: 62 },
    { rarity: 'uncommon', weight: 30 },
    { rarity: 'rare', weight: 8 },
  ],
  elite: [
    { rarity: 'common', weight: 28 },
    { rarity: 'uncommon', weight: 46 },
    { rarity: 'rare', weight: 26 },
  ],
};

const SHOP_PRICE_BY_RARITY = {
  common: [48, 58],
  uncommon: [76, 92],
  rare: [125, 148],
};

const RELIC_PRICE_BY_RARITY = {
  common: 115,
  uncommon: 150,
  rare: 195,
};

/** Create a fresh roguelike run state driven by `rng`. */
export function createRunState(rng, seed) {
  const deck = STARTER_DECK_IDS.map((id) => makeCard(id, false));
  const map = generateMap(rng);
  return {
    seed,
    rng,
    maxHp: 72,
    hp: 72,
    gold: 90,
    baseEnergy: 3,
    deck,
    relics: ['brass_lighter'],
    map,
    currentNodeId: null,
    visitedNodeIds: [],
    floor: 0,
    seenEvents: [],
    stats: {
      battlesWon: 0,
      elitesSlain: 0,
      turnsPlayed: 0,
      cardsPlayed: 0,
      damageDealt: 0,
      goldEarned: 0,
    },
    causeOfDeath: '',
    victory: false,
  };
}

/** Return true if the player owns `relicId`. */
export function hasRelic(run, relicId) {
  return run.relics.includes(relicId);
}

/** Add a relic to the run and apply immediate pickup effects. */
export function grantRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return false;
  run.relics.push(relicId);
  if (relicId === 'salt_bell') {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
  return true;
}

/** Pick an unowned relic id (optionally filtered by rarities), or null if all owned. */
export function pickUnownedRelic(run, rarities = null) {
  const pool = COLLECTIBLE_RELIC_IDS.filter(
    (id) => !run.relics.includes(id) && (!rarities || rarities.includes(RELIC_DEFS[id].rarity)),
  );
  if (pool.length === 0) {
    const fallback = COLLECTIBLE_RELIC_IDS.filter((id) => !run.relics.includes(id));
    return fallback.length > 0 ? pick(run.rng, fallback) : null;
  }
  return pick(run.rng, pool);
}

/** Heal the player up to `maxHp`. */
export function healPlayer(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + Math.max(0, amount));
  return run.hp - before;
}

/** Damage the player outside combat, clamping at 0. */
export function hurtPlayer(run, amount) {
  run.hp = Math.max(0, run.hp - Math.max(0, amount));
}

/** Add a card to the player's master deck. */
export function addCardToDeck(run, card) {
  run.deck.push(card);
}

/** Remove a card from the player's master deck by uid. */
export function removeCardFromDeck(run, cardUid) {
  const idx = run.deck.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return false;
  run.deck.splice(idx, 1);
  return true;
}

/** Upgrade a card in the master deck by uid. */
export function upgradeDeckCard(run, cardUid) {
  const card = run.deck.find((c) => c.uid === cardUid);
  return card ? upgradeCard(card) : false;
}

/** Generate `count` distinct card reward options. */
export function generateCardChoices(run, count = 3, tier = 'normal', fixedRarity = null) {
  const weights = RARITY_WEIGHTS[tier] || RARITY_WEIGHTS.normal;
  const chosenIds = new Set();
  const cards = [];

  let guard = 0;
  while (cards.length < count && guard < 120) {
    guard += 1;
    const rarity = fixedRarity || weightedPick(run.rng, weights).rarity;
    const pool = COLLECTIBLE_CARD_IDS.filter(
      (id) => CARD_DEFS[id].rarity === rarity && !chosenIds.has(id),
    );
    if (pool.length === 0) continue;
    const id = pick(run.rng, pool);
    chosenIds.add(id);
    const upgraded = run.floor >= 5 && run.rng() < 0.22;
    cards.push(makeCard(id, upgraded));
  }
  return cards;
}

/** Build post-battle reward state (gold, 3 card choices, optional elite relic). */
export function createBattleReward(run, roomType) {
  const isElite = roomType === 'elite';
  const gold = isElite ? randInt(run.rng, 38, 52) : randInt(run.rng, 20, 32);
  run.gold += gold;
  run.stats.goldEarned += gold;

  const relicId = isElite ? pickUnownedRelic(run, ['common', 'uncommon', 'rare']) : null;
  if (relicId) grantRelic(run, relicId);

  return {
    roomType,
    gold,
    goldClaimed: true,
    relicId,
    cards: generateCardChoices(run, 3, isElite ? 'elite' : 'normal'),
    pickedCardUid: null,
    skipped: false,
  };
}

/** Build Smuggler's Hold shop inventory (5 cards, 2 relics, card removal service). */
export function createShopState(run) {
  const cardPool = shuffle(run.rng, COLLECTIBLE_CARD_IDS).slice(0, 5);
  const discountIdx = Math.floor(run.rng() * cardPool.length);
  const cards = cardPool.map((id, idx) => {
    const rarity = CARD_DEFS[id].rarity;
    const [lo, hi] = SHOP_PRICE_BY_RARITY[rarity];
    let price = randInt(run.rng, lo, hi);
    const sale = idx === discountIdx;
    if (sale) price = Math.round(price * 0.72);
    return {
      card: makeCard(id, false),
      price,
      sale,
      sold: false,
    };
  });

  const relics = [];
  const usedRelics = new Set(run.relics);
  for (let i = 0; i < 2; i += 1) {
    const avail = COLLECTIBLE_RELIC_IDS.filter((id) => !usedRelics.has(id));
    if (avail.length === 0) break;
    const relicId = pick(run.rng, avail);
    usedRelics.add(relicId);
    relics.push({
      relicId,
      price: RELIC_PRICE_BY_RARITY[RELIC_DEFS[relicId].rarity] + randInt(run.rng, -10, 12),
      sold: false,
    });
  }

  return {
    cards,
    relics,
    removeCost: 75,
    removeUsed: false,
  };
}
