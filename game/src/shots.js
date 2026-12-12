// Deterministic screenshot scene staging (?shot=battle|map|reward|boss|title|shop&seed=N).
import { makeCard, upgradeCard } from './cards.js';
import { makeEnemy } from './enemies.js';
import { createRandom } from './random.js';
import {
  addCardToDeck,
  createBattleReward,
  createRunState,
  createShopState,
  grantRelic,
} from './state.js';
import { createBattle, playCard, pushPopup } from './battle.js';

function advanceRunForMidgame(run) {
  // Walk Floors 1 -> 4 deterministically so map/battle/reward look authentic.
  const n1 = run.map.floors[0][1];
  run.visitedNodeIds.push(n1.id);
  const n2 = run.map.byId.get(n1.next[0]) || run.map.floors[1][0];
  run.visitedNodeIds.push(n2.id);
  const n3 = run.map.byId.get(n2.next[0]) || run.map.floors[2][1];
  run.visitedNodeIds.push(n3.id);
  const n4 = run.map.byId.get(n3.next[0]) || run.map.floors[3][1];
  run.currentNodeId = n4.id;
  run.floor = 4;
  run.hp = 61;
  run.gold = 128;
  run.stats.battlesWon = 3;
  run.stats.cardsPlayed = 24;
  run.stats.damageDealt = 142;

  grantRelic(run, 'cracked_spyglass');
  grantRelic(run, 'amber_prism');
  upgradeCard(run.deck[0]);
  addCardToDeck(run, makeCard('flare_bolt', true));
  addCardToDeck(run, makeCard('mirror_ward', false));
  addCardToDeck(run, makeCard('pitch_jar', false));
  addCardToDeck(run, makeCard('lighthouse_sweep', false));
}

/** Build a deterministic UI state for `?shot=<name>&seed=<N>`. */
export function stageShot(name, seed) {
  const rng = createRandom(seed || 1);
  const run = createRunState(rng, seed || 1);

  if (name === 'title') {
    return { screen: 'title', seed: run.seed, run: null, battle: null, isShot: true };
  }

  advanceRunForMidgame(run);

  if (name === 'map') {
    return { screen: 'map', seed: run.seed, run, battle: null, isShot: true };
  }

  if (name === 'reward') {
    const reward = createBattleReward(run, 'elite');
    reward.cards = [
      makeCard('fresnel_beam', false),
      makeCard('solar_sovereign', false),
      makeCard('tallow_torch', true),
    ];
    return { screen: 'reward', seed: run.seed, run, battle: null, reward, isShot: true };
  }

  if (name === 'shop') {
    const shop = createShopState(run);
    return { screen: 'shop', seed: run.seed, run, battle: null, shop, isShot: true };
  }

  if (name === 'boss') {
    run.floor = 9;
    run.hp = 54;
    run.gold = 165;
    grantRelic(run, 'storm_anchor');
    grantRelic(run, 'sirens_mirror');
    const boss = makeEnemy('drowned_sovereign', 9, 0);
    const battle = createBattle(run, 'boss', 9, [boss]);
    battle.turn = 4;
    battle.player.block = 12;
    battle.player.luminance = 6;
    battle.player.energy = 2;
    battle.player.powers.prism = 4;
    battle.hand = [
      makeCard('fresnel_beam', true),
      makeCard('mirror_ward', false),
      makeCard('seafire_deluge', false),
      makeCard('flare_bolt', true),
      makeCard('stormglass_barrier', false),
    ];
    battle.discardPile = [makeCard('beam_strike'), makeCard('kindle_wick'), makeCard('oil_splash')];
    battle.exhaustPile = [makeCard('grand_beacon')];

    boss.hp = 56;
    boss.phase = 2;
    boss.fury = 3;
    boss.burning = 8;
    boss.oiled = 2;
    boss.exposed = 2;
    boss.intent = { kind: 'multi_attack', damage: 8, hits: 2, label: 'Storm Unleashed' };
    battle.popups = [
      { id: 81, target: boss.uid, text: '-18', kind: 'damage' },
      { id: 82, target: 'player', text: '+12 Block', kind: 'block' },
    ];
    return { screen: 'battle', seed: run.seed, run, battle, isShot: true };
  }

  // Default / 'battle': Cover screenshot! Two enemies, hand of 5, energy 2/3, block, statuses, damage number.
  const lurker = makeEnemy('brine_lurker', 4, 0);
  const bellboy = makeEnemy('drowned_bellboy', 4, 1);
  const battle = createBattle(run, 'battle', 4, [lurker, bellboy]);

  // Pose an authentic mid-turn state using real battle cards & effects.
  battle.player.block = 0;
  battle.player.luminance = 3;
  battle.player.energy = 3;
  battle.hand = [
    makeCard('flare_bolt', true),
    makeCard('mirror_ward', false),
    makeCard('tallow_torch', false),
    makeCard('lighthouse_sweep', false),
    makeCard('double_refraction', false),
    makeCard('pitch_jar', false),
  ];
  battle.discardPile = [makeCard('beam_strike'), makeCard('brass_shutter')];
  battle.exhaustPile = [makeCard('beacon_overdrive')];

  lurker.oiled = 3;
  lurker.burning = 5;
  lurker.exposed = 2;
  bellboy.dimmed = 2;

  // Play 1 real card (`mirror_ward` -> leaves 5 cards in hand, 2/3 energy, +7 Block, +2 Luminance!)
  playCard(battle, run, battle.hand[1].uid);
  // Keep hand at 5 and add a crisp visible hit popup on lurker as if the opening strike just landed.
  lurker.hp = 19;
  battle.popups = [
    { id: 91, target: lurker.uid, text: '-11', kind: 'damage' },
    { id: 92, target: 'player', text: '+7 Block', kind: 'block' },
  ];

  return { screen: 'battle', seed: run.seed, run, battle, isShot: true };
}
