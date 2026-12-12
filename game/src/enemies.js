// Enemy templates, intent generators, floor encounter pools, and boss phase logic.
import { pick } from './random.js';

export const ENEMY_DEFS = {
  brine_lurker: {
    id: 'brine_lurker',
    name: 'Brine Lurker',
    maxHp: 30,
    art: 'lurker',
    pattern: [
      { kind: 'attack', damage: 7, label: 'Claw Swipe' },
      { kind: 'defend_buff', block: 5, fury: 1, label: 'Brine Shell' },
      { kind: 'attack_debuff', damage: 5, dimmed: 2, label: 'Spit Murk' },
    ],
  },
  lantern_leech: {
    id: 'lantern_leech',
    name: 'Lantern Leech',
    maxHp: 22,
    art: 'leech',
    pattern: [
      { kind: 'attack_debuff', damage: 5, dimmed: 1, label: 'Siphon Flame' },
      { kind: 'attack', damage: 6, label: 'Oil Bite' },
      { kind: 'buff', fury: 2, block: 4, label: 'Coil & Feed' },
    ],
  },
  drowned_bellboy: {
    id: 'drowned_bellboy',
    name: 'Drowned Bell-Kin',
    maxHp: 34,
    art: 'bellboy',
    pattern: [
      { kind: 'attack_debuff', damage: 6, exposed: 1, label: 'Toll of Rust' },
      { kind: 'attack', damage: 8, label: 'Iron Clang' },
      { kind: 'defend', block: 8, label: 'Bronze Toll' },
    ],
  },
  fog_hound: {
    id: 'fog_hound',
    name: 'Fog Hound',
    maxHp: 28,
    art: 'hound',
    pattern: [
      { kind: 'attack', damage: 8, label: 'Mist Pounce' },
      { kind: 'multi_attack', damage: 4, hits: 2, label: 'Twin Snap' },
      { kind: 'buff', fury: 2, label: 'Howl in Fog' },
    ],
  },
  barnacle_hulk: {
    id: 'barnacle_hulk',
    name: 'Barnacle Hulk',
    maxHp: 48,
    art: 'hulk',
    pattern: [
      { kind: 'attack', damage: 11, label: 'Tidal Slam' },
      { kind: 'defend', block: 10, label: 'Reef Carapace' },
      { kind: 'attack_debuff', damage: 8, exposed: 2, label: 'Crushing Grip' },
    ],
  },
  storm_wraith: {
    id: 'storm_wraith',
    name: 'Gale Gull-Wraith',
    maxHp: 32,
    art: 'wraith',
    pattern: [
      { kind: 'multi_attack', damage: 5, hits: 2, label: 'Razor Swoop' },
      { kind: 'attack_debuff', damage: 7, dimmed: 2, label: 'Squall Shriek' },
    ],
  },

  // --- Elites ---
  reef_warden: {
    id: 'reef_warden',
    name: 'The Reef Warden',
    tier: 'elite',
    maxHp: 74,
    art: 'warden',
    pattern: [
      { kind: 'attack_debuff', damage: 12, exposed: 2, label: 'Anchor Drop' },
      { kind: 'defend_buff', block: 12, fury: 2, label: 'Diving Bell' },
      { kind: 'multi_attack', damage: 7, hits: 2, label: 'Chain Lash' },
    ],
  },
  bell_choir: {
    id: 'bell_choir',
    name: 'Sunken Bell-Mother',
    tier: 'elite',
    maxHp: 68,
    art: 'choir',
    pattern: [
      { kind: 'attack_debuff', damage: 10, dimmed: 2, label: 'Abyssal Knell' },
      { kind: 'multi_attack', damage: 5, hits: 3, label: 'Threefold Peal' },
      { kind: 'buff', fury: 3, block: 8, label: 'Harmonic Surge' },
    ],
  },
  chime_wisp: {
    id: 'chime_wisp',
    name: 'Chime Wisp',
    maxHp: 24,
    art: 'wisp',
    pattern: [
      { kind: 'attack', damage: 5, label: 'Clang Bolt' },
      { kind: 'defend', block: 6, label: 'Brass Echo' },
    ],
  },

  // --- 2-Phase Boss ---
  drowned_sovereign: {
    id: 'drowned_sovereign',
    name: 'The Drowned Sovereign',
    tier: 'boss',
    maxHp: 136,
    phaseThreshold: 68,
    art: 'sovereign',
    pattern: [
      { kind: 'attack', damage: 14, label: 'Crush of the Deep' },
      { kind: 'defend_buff', block: 12, fury: 2, label: 'Maelstrom Ward' },
      { kind: 'attack_debuff', damage: 10, dimmed: 2, exposed: 2, label: 'Curse of Fog' },
    ],
    phase2Pattern: [
      { kind: 'multi_attack', damage: 8, hits: 2, label: 'Storm Unleashed' },
      { kind: 'attack_debuff', damage: 13, exposed: 2, label: 'Shattered Beacon' },
      { kind: 'defend_buff', block: 14, fury: 3, label: 'Tidal Ascension' },
    ],
  },
};

let nextEnemyUid = 1;

/** Instantiate an enemy for battle from a template id, optional floor scaling & phase turn offset. */
export function makeEnemy(defId, floor = 1, turnOffset = 0) {
  const def = ENEMY_DEFS[defId];
  const scale = def.tier === 'boss' || def.tier === 'elite' ? 1 : 1 + Math.max(0, floor - 1) * 0.05;
  const maxHp = Math.round(def.maxHp * scale);
  const pattern = def.pattern;
  const stepIndex = turnOffset % pattern.length;
  return {
    uid: nextEnemyUid++,
    defId,
    name: def.name,
    tier: def.tier || 'normal',
    art: def.art,
    maxHp,
    hp: maxHp,
    block: 0,
    fury: 0,
    burning: 0,
    oiled: 0,
    dimmed: 0,
    exposed: 0,
    phase: 1,
    phaseThreshold: def.phaseThreshold || 0,
    stepIndex,
    intent: { ...pattern[stepIndex] },
  };
}

/** Advance an enemy to its next intent in its active phase pattern. */
export function rollNextIntent(enemy) {
  const def = ENEMY_DEFS[enemy.defId];
  const pattern = enemy.phase === 2 && def.phase2Pattern ? def.phase2Pattern : def.pattern;
  enemy.stepIndex = (enemy.stepIndex + 1) % pattern.length;
  enemy.intent = { ...pattern[enemy.stepIndex] };
}

/** Choose a seeded enemy encounter appropriate for `roomType` and `floor`. */
export function pickEncounter(rng, roomType, floor) {
  if (roomType === 'boss') {
    return [makeEnemy('drowned_sovereign', floor, 0)];
  }
  if (roomType === 'elite') {
    const choice = rng() < 0.5 ? 'warden' : 'choir';
    if (choice === 'warden') return [makeEnemy('reef_warden', floor, 0)];
    return [makeEnemy('bell_choir', floor, 0), makeEnemy('chime_wisp', floor, 1)];
  }
  if (floor <= 2) {
    const pools = [
      ['brine_lurker', 'lantern_leech'],
      ['drowned_bellboy', 'lantern_leech'],
      ['barnacle_hulk'],
    ];
    const group = pick(rng, pools);
    return group.map((id, idx) => makeEnemy(id, floor, idx));
  }
  if (floor <= 5) {
    const pools = [
      ['fog_hound', 'drowned_bellboy'],
      ['brine_lurker', 'storm_wraith'],
      ['barnacle_hulk', 'lantern_leech'],
    ];
    const group = pick(rng, pools);
    return group.map((id, idx) => makeEnemy(id, floor, idx));
  }
  const latePools = [
    ['barnacle_hulk', 'storm_wraith'],
    ['fog_hound', 'storm_wraith', 'lantern_leech'],
    ['drowned_bellboy', 'fog_hound'],
  ];
  const group = pick(rng, latePools);
  return group.map((id, idx) => makeEnemy(id, floor, idx));
}
