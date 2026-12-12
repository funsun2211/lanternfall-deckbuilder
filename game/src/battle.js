// Turn-based combat engine: draws, card play, statuses, Luminance/Oil synergies, Boss Phase 2.
import {
  CARD_DEFS,
  cardCost,
  cardStats,
  previewAttackHit,
  previewBlock,
} from './cards.js';
import { ENEMY_DEFS, pickEncounter, rollNextIntent } from './enemies.js';
import { pick, shuffle } from './random.js';
import { healPlayer } from './state.js';

/** Clone deck cards into a battle draw pile without mutating master deck flags. */
function cloneBattleDeck(run) {
  return shuffle(
    run.rng,
    run.deck.map((c) => ({ ...c, freeTurn: false })),
  );
}

/** Create a live battle state from the current run and room node. */
export function createBattle(run, roomType, floor, forcedEnemies = null) {
  const enemies = forcedEnemies || pickEncounter(run.rng, roomType, floor);
  const maxEnergy = run.baseEnergy + (run.relics.includes('drowned_compass') ? 1 : 0);

  const battle = {
    roomType,
    floor,
    turn: 0,
    phase: 'player',
    player: {
      maxHp: run.maxHp,
      hp: run.hp,
      block: 0,
      energy: maxEnergy,
      maxEnergy,
      luminance: 0,
      focus: 0,
      dimmed: 0,
      exposed: 0,
      powers: {
        prism: 0,
        reservoir: 0,
        sweep: 0,
        sovereign: 0,
        sovereignDraw: 0,
        striker: 0,
      },
    },
    enemies,
    drawPile: cloneBattleDeck(run),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    selectedCardUid: null,
    cardsPlayedThisTurn: 0,
    usedSkillThisCombat: false,
    usedMirrorThisTurn: false,
    popups: [],
    nextPopupId: 1,
    shakeTrigger: 0,
    hasRelic: (id) => run.relics.includes(id),
  };

  // Start-of-battle relic triggers.
  if (battle.hasRelic('brass_lighter')) {
    gainLuminance(battle, 2);
  }
  if (battle.hasRelic('cracked_spyglass') && battle.enemies.length > 0) {
    const target = pick(run.rng, battle.enemies);
    target.exposed += 2;
    pushPopup(battle, target.uid, '2 Exposed', 'status');
  }
  if (battle.hasRelic('lightning_rod')) {
    for (const enemy of battle.enemies.slice()) {
      dealDirectDamage(battle, run, enemy, 10, 'damage');
    }
  }

  startPlayerTurn(battle, run, true);
  return battle;
}

/** Add a floating combat popup event for the renderer to animate. */
export function pushPopup(battle, target, text, kind = 'damage') {
  battle.popups.push({
    id: battle.nextPopupId++,
    target,
    text,
    kind,
  });
}

function livingEnemies(battle) {
  return battle.enemies.filter((e) => e.hp > 0);
}

/** Draw `count` cards, reshuffling discard into draw pile when exhausted. */
export function drawCards(battle, run, count, markFree = false) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (battle.hand.length >= 10) break;
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) break;
      battle.drawPile = shuffle(run.rng, battle.discardPile);
      battle.discardPile = [];
    }
    const card = battle.drawPile.pop();
    if (!card) break;
    card.freeTurn = markFree;
    battle.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

/** Begin a player turn: reset block/energy, trigger start-of-turn relics & powers, draw 5. */
export function startPlayerTurn(battle, run, isFirstTurn = false) {
  battle.turn += 1;
  run.stats.turnsPlayed += 1;
  battle.phase = 'player';
  battle.selectedCardUid = null;
  battle.cardsPlayedThisTurn = 0;
  battle.usedMirrorThisTurn = false;

  if (!isFirstTurn) {
    battle.player.dimmed = Math.max(0, battle.player.dimmed - 1);
    battle.player.exposed = Math.max(0, battle.player.exposed - 1);
    if (battle.hasRelic('storm_anchor')) {
      battle.player.block = Math.min(battle.player.block, 8);
    } else {
      battle.player.block = 0;
    }
  }

  battle.player.energy = battle.player.maxEnergy;

  if (!isFirstTurn && battle.hasRelic('beacon_wick')) {
    gainLuminance(battle, 1);
  }
  if (battle.player.powers.reservoir > 0) {
    const amt = battle.player.powers.reservoir;
    battle.player.energy += amt;
    gainLuminance(battle, amt);
    pushPopup(battle, 'player', `+${amt} Oil`, 'oil');
  }
  if (battle.player.powers.sovereign > 0) {
    gainLuminance(battle, battle.player.powers.sovereign);
  }

  const extraDraw = battle.player.powers.sovereignDraw || 0;
  drawCards(battle, run, 5 + extraDraw, false);
}

function gainBlock(battle, amount) {
  if (amount <= 0) return;
  battle.player.block += amount;
  pushPopup(battle, 'player', `+${amount} Block`, 'block');
}

function gainLuminance(battle, amount) {
  if (amount <= 0) return;
  battle.player.luminance += amount;
  pushPopup(battle, 'player', `+${amount} Lum`, 'oil');
  if (battle.player.powers.sweep > 0) {
    gainBlock(battle, battle.player.powers.sweep);
  }
}

function applyBurning(battle, enemy, baseAmount, bonusFromOiled = 0) {
  let total = baseAmount;
  if (enemy.oiled > 0) {
    total += bonusFromOiled + 2;
    enemy.oiled = Math.max(0, enemy.oiled - 1);
  }
  if (battle.hasRelic('amber_prism')) {
    total += 2;
  }
  enemy.burning += total;
  pushPopup(battle, enemy.uid, `+${total} Burn`, 'burn');
}

function checkBossPhase2(battle, enemy) {
  if (enemy.phase === 1 && enemy.phaseThreshold > 0 && enemy.hp > 0 && enemy.hp <= enemy.phaseThreshold) {
    enemy.phase = 2;
    enemy.block += 14;
    enemy.fury += 3;
    enemy.dimmed = 0;
    const def = ENEMY_DEFS[enemy.defId];
    enemy.stepIndex = 0;
    enemy.intent = { ...def.phase2Pattern[0] };
    battle.shakeTrigger += 1;
    pushPopup(battle, enemy.uid, 'STORM UNLEASHED!', 'burn');
  }
}

/** Deal damage through enemy Block (for weapon hits). */
function dealAttackDamage(battle, run, enemy, rawAmount) {
  if (enemy.hp <= 0) return 0;
  const absorbed = Math.min(enemy.block, rawAmount);
  enemy.block -= absorbed;
  const hpLost = Math.min(enemy.hp, rawAmount - absorbed);
  enemy.hp -= hpLost;
  run.stats.damageDealt += hpLost;
  if (hpLost >= 12) battle.shakeTrigger += 1;
  pushPopup(battle, enemy.uid, hpLost > 0 ? `-${hpLost}` : 'Blocked', hpLost > 0 ? 'damage' : 'block');
  checkBossPhase2(battle, enemy);
  return hpLost;
}

/** Deal direct damage ignoring enemy Block (Burning, Lightning Rod). */
function dealDirectDamage(battle, run, enemy, amount, popupKind = 'burn') {
  if (enemy.hp <= 0 || amount <= 0) return 0;
  const hpLost = Math.min(enemy.hp, amount);
  enemy.hp -= hpLost;
  run.stats.damageDealt += hpLost;
  if (hpLost >= 12) battle.shakeTrigger += 1;
  pushPopup(battle, enemy.uid, `-${hpLost}`, popupKind);
  checkBossPhase2(battle, enemy);
  return hpLost;
}

/** Sync player HP back to `run` and resolve victory/defeat state. */
export function checkBattleOutcome(battle, run) {
  run.hp = battle.player.hp;
  if (battle.player.hp <= 0) {
    battle.phase = 'defeat';
    return 'defeat';
  }
  if (livingEnemies(battle).length === 0) {
    battle.phase = 'victory';
    run.stats.battlesWon += 1;
    if (battle.roomType === 'elite') run.stats.elitesSlain += 1;
    if (battle.hasRelic('wraith_charm')) healPlayer(run, 5);
    return 'victory';
  }
  return 'ongoing';
}

/** Return true if a card in hand can currently be paid for. */
export function canPlayCard(battle, card) {
  return battle.phase === 'player' && battle.player.energy >= cardCost(card, battle);
}

/** Play a card from hand; returns `{ ok, needTarget, outcome }`. */
export function playCard(battle, run, cardUid, targetEnemyUid = null) {
  if (battle.phase !== 'player') return { ok: false };
  const idx = battle.hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return { ok: false };
  const card = battle.hand[idx];
  const def = CARD_DEFS[card.defId];
  const stats = cardStats(card);
  const cost = cardCost(card, battle);
  if (battle.player.energy < cost) return { ok: false };

  let targetEnemy = null;
  if (def.target === 'enemy') {
    targetEnemy = battle.enemies.find((e) => e.uid === targetEnemyUid && e.hp > 0) || null;
    if (!targetEnemy) return { ok: false, needTarget: true };
  }

  battle.player.energy -= cost;
  battle.hand.splice(idx, 1);
  card.freeTurn = false;
  battle.selectedCardUid = null;
  battle.cardsPlayedThisTurn += 1;
  run.stats.cardsPlayed += 1;

  if (battle.cardsPlayedThisTurn % 3 === 0 && battle.hasRelic('tide_hourglass')) {
    battle.player.energy += 1;
    pushPopup(battle, 'player', '+1 Oil', 'oil');
  }

  if (def.type === 'skill' && !battle.usedSkillThisCombat && battle.hasRelic('whale_oil_flask')) {
    battle.usedSkillThisCombat = true;
    drawCards(battle, run, 1, false);
    for (const foe of livingEnemies(battle)) {
      foe.oiled += 2;
      pushPopup(battle, foe.uid, '+2 Oiled', 'status');
    }
  }

  // Block effects
  if (stats.doubleBlock) {
    gainBlock(battle, battle.player.block + (stats.block || 0));
  } else if (stats.block || stats.lumBlockMult) {
    gainBlock(battle, previewBlock(card, battle));
  }

  // Attack damage effects
  if (stats.damage !== undefined) {
    if (def.target === 'enemy') {
      const hits = stats.hits || 1;
      const dmgPerHit = previewAttackHit(card, battle, targetEnemy);
      for (let h = 0; h < hits; h += 1) {
        if (targetEnemy.hp <= 0) break;
        dealAttackDamage(battle, run, targetEnemy, dmgPerHit);
      }
      if (stats.consumeLum) battle.player.luminance = 0;
    } else if (stats.randomHits) {
      for (let h = 0; h < stats.randomHits; h += 1) {
        const alive = livingEnemies(battle);
        if (alive.length === 0) break;
        const foe = pick(run.rng, alive);
        const dmg = previewAttackHit(card, battle, foe);
        dealAttackDamage(battle, run, foe, dmg);
        if (stats.lumPerHit) gainLuminance(battle, stats.lumPerHit);
      }
    } else if (def.target === 'all') {
      for (const foe of livingEnemies(battle)) {
        const dmg = previewAttackHit(card, battle, foe);
        dealAttackDamage(battle, run, foe, dmg);
      }
    }
    battle.player.focus = 0;
    battle.usedMirrorThisTurn = true;

    if (battle.player.powers.striker > 0) {
      const alive = livingEnemies(battle);
      if (alive.length > 0) {
        dealAttackDamage(battle, run, pick(run.rng, alive), battle.player.powers.striker);
      }
    }
  }

  // Status & Luminance effects
  if (stats.luminance) gainLuminance(battle, stats.luminance);
  if (stats.tripleLum && battle.player.luminance > 0) {
    gainLuminance(battle, battle.player.luminance * 2);
  }
  if (stats.focus) {
    battle.player.focus += stats.focus;
    pushPopup(battle, 'player', `+${stats.focus} Focus`, 'status');
  }

  if (targetEnemy && targetEnemy.hp > 0) {
    if (stats.oiled) {
      targetEnemy.oiled += stats.oiled;
      pushPopup(battle, targetEnemy.uid, `+${stats.oiled} Oiled`, 'status');
    }
    if (stats.burning) applyBurning(battle, targetEnemy, stats.burning, stats.oiledBonusBurn || 0);
    if (stats.doubleBurn && targetEnemy.burning > 0) {
      targetEnemy.burning *= 2;
      pushPopup(battle, targetEnemy.uid, `Burn x2`, 'burn');
      if (targetEnemy.oiled > 0) {
        dealDirectDamage(battle, run, targetEnemy, targetEnemy.burning, 'burn');
      }
    }
    if (stats.dimmed) {
      targetEnemy.dimmed += stats.dimmed;
      pushPopup(battle, targetEnemy.uid, `+${stats.dimmed} Dimmed`, 'status');
    }
    if (stats.exposed) {
      targetEnemy.exposed += stats.exposed;
      pushPopup(battle, targetEnemy.uid, `+${stats.exposed} Exposed`, 'status');
    }
  }

  if (stats.burning && def.target === 'all') {
    for (const foe of livingEnemies(battle)) {
      applyBurning(battle, foe, stats.burning, stats.oiledBonusBurn || 0);
    }
  }
  if (stats.exposedAll) {
    for (const foe of livingEnemies(battle)) {
      foe.exposed += stats.exposedAll;
      pushPopup(battle, foe.uid, `+${stats.exposedAll} Exposed`, 'status');
    }
  }
  if (stats.dimmedAll) {
    for (const foe of livingEnemies(battle)) {
      foe.dimmed += stats.dimmedAll;
      pushPopup(battle, foe.uid, `+${stats.dimmedAll} Dimmed`, 'status');
    }
  }

  // Energy / HP / Draw / Powers
  if (stats.energy) {
    battle.player.energy += stats.energy;
    pushPopup(battle, 'player', `+${stats.energy} Oil`, 'oil');
  }
  if (stats.bonusEnergy && battle.player.luminance >= stats.lumThreshold) {
    battle.player.energy += stats.bonusEnergy;
    pushPopup(battle, 'player', `+${stats.bonusEnergy} Oil`, 'oil');
  }
  if (stats.selfHpLoss) {
    battle.player.hp = Math.max(0, battle.player.hp - stats.selfHpLoss);
    pushPopup(battle, 'player', `-${stats.selfHpLoss}`, 'damage');
  }
  if (stats.draw) {
    drawCards(battle, run, stats.draw, Boolean(stats.freeDrawn));
  }
  if (stats.powerId) {
    battle.player.powers[stats.powerId] += stats.amount;
    if (stats.drawAmount) battle.player.powers.sovereignDraw += stats.drawAmount;
    pushPopup(battle, 'player', def.name, 'oil');
  }

  // Move played card to destination pile
  if (def.type !== 'power') {
    if (def.exhaust) battle.exhaustPile.push(card);
    else battle.discardPile.push(card);
  }

  const outcome = checkBattleOutcome(battle, run);
  return { ok: true, outcome };
}

/** End the player's turn and move hand to discard. */
export function beginEnemyTurn(battle) {
  if (battle.phase !== 'player') return;
  battle.selectedCardUid = null;
  while (battle.hand.length > 0) {
    const c = battle.hand.pop();
    c.freeTurn = false;
    battle.discardPile.push(c);
  }
  battle.phase = 'enemy_turn';
}

/** Resolve one enemy's turn (Burning tick, intent action, status decay, next intent). */
export function resolveEnemyStep(battle, run, enemy) {
  if (!enemy || enemy.hp <= 0 || battle.player.hp <= 0) return 'ongoing';

  // Burning ticks before enemy acts.
  if (enemy.burning > 0) {
    dealDirectDamage(battle, run, enemy, enemy.burning, 'burn');
    enemy.burning = Math.max(0, enemy.burning - 1);
    if (enemy.hp <= 0) {
      return checkBattleOutcome(battle, run);
    }
  }

  enemy.block = 0;
  const intent = enemy.intent;

  if (intent.damage) {
    const hits = intent.hits || 1;
    let dmg = intent.damage + enemy.fury;
    if (enemy.dimmed > 0) dmg = Math.floor(dmg * 0.75);
    if (battle.player.exposed > 0) dmg = Math.floor(dmg * 1.5);
    dmg = Math.max(0, dmg);

    for (let h = 0; h < hits; h += 1) {
      if (battle.player.hp <= 0) break;
      const blocked = Math.min(battle.player.block, dmg);
      battle.player.block -= blocked;
      const hpLoss = Math.min(battle.player.hp, dmg - blocked);
      battle.player.hp -= hpLoss;
      if (hpLoss > 0) {
        if (hpLoss >= 10) battle.shakeTrigger += 1;
        pushPopup(battle, 'player', `-${hpLoss}`, 'damage');
      } else {
        pushPopup(battle, 'player', 'Blocked', 'block');
      }

      if (battle.player.powers.prism > 0 && enemy.hp > 0) {
        dealAttackDamage(battle, run, enemy, battle.player.powers.prism);
      }
      if (battle.player.hp <= 0) {
        run.causeOfDeath = `Slain by ${enemy.name} on Floor ${battle.floor}`;
        break;
      }
    }
  }

  if (enemy.hp > 0 && battle.player.hp > 0) {
    if (intent.block) {
      enemy.block += intent.block;
      pushPopup(battle, enemy.uid, `+${intent.block} Block`, 'block');
    }
    if (intent.fury) {
      enemy.fury += intent.fury;
      pushPopup(battle, enemy.uid, `+${intent.fury} Fury`, 'status');
    }
    if (intent.dimmed) {
      battle.player.dimmed += intent.dimmed;
      pushPopup(battle, 'player', `+${intent.dimmed} Dimmed`, 'status');
    }
    if (intent.exposed) {
      battle.player.exposed += intent.exposed;
      pushPopup(battle, 'player', `+${intent.exposed} Exposed`, 'status');
    }
  }

  enemy.dimmed = Math.max(0, enemy.dimmed - 1);
  enemy.exposed = Math.max(0, enemy.exposed - 1);
  rollNextIntent(enemy);

  return checkBattleOutcome(battle, run);
}

/** Synchronous full enemy turn helper (used by automated tests and shot staging). */
export function resolveAllEnemiesSync(battle, run) {
  beginEnemyTurn(battle);
  for (const enemy of battle.enemies) {
    const res = resolveEnemyStep(battle, run, enemy);
    if (res !== 'ongoing') return res;
  }
  startPlayerTurn(battle, run, false);
  return 'ongoing';
}
