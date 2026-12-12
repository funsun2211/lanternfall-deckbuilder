// Main application controller: state transitions, mouse/keyboard controls, enemy turn pacing, and ?shot mode.
import { createAudio } from './audio.js';
import {
  beginEnemyTurn,
  createBattle,
  playCard,
  resolveEnemyStep,
  startPlayerTurn,
} from './battle.js';
import { CARD_DEFS, cardCost } from './cards.js';
import { EVENT_DEFS } from './events.js';
import { getReachableNodeIds, pickUnusedEventId } from './map.js';
import { createRandom, pick } from './random.js';
import { RELIC_DEFS } from './relics.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import {
  addCardToDeck,
  createBattleReward,
  createRunState,
  createShopState,
  generateCardChoices,
  grantRelic,
  healPlayer,
  hurtPlayer,
  pickUnownedRelic,
  removeCardFromDeck,
  upgradeDeckCard,
} from './state.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const initialSeed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 899999 + 100000);

const appEl = document.getElementById('app');
const tooltipEl = document.getElementById('tooltip');
const srStatusEl = document.getElementById('sr-status');

const audio = createAudio();
const renderer = createRenderer(appEl, tooltipEl, srStatusEl);

const ui = {
  screen: 'title',
  seed: initialSeed,
  run: null,
  battle: null,
  reward: null,
  shop: null,
  eventState: null,
  restDone: false,
  restMessage: '',
  modal: null,
  hoveredEnemyUid: null,
  pointer: { x: 0, y: 0 },
  muted: false,
  announcement: 'Lanternfall ready.',
  isShot: false,
};

let popupTimer = null;

function refresh(announceMsg = '') {
  if (announceMsg) ui.announcement = announceMsg;
  ui.muted = audio.muted;
  renderer.render(ui);

  if (!ui.isShot && ui.battle && ui.battle.popups.length > 0) {
    clearTimeout(popupTimer);
    popupTimer = setTimeout(() => {
      if (!ui.battle) return;
      ui.battle.popups = [];
      appEl.querySelectorAll('.popup-layer').forEach((el) => el.remove());
    }, 1050);
  }
}

function startNewRun(customSeed = null) {
  const s = customSeed && Number.isInteger(customSeed) && customSeed > 0
    ? customSeed
    : Math.floor(Math.random() * 899999 + 100000);
  ui.seed = s;
  ui.run = createRunState(createRandom(s), s);
  ui.battle = null;
  ui.reward = null;
  ui.shop = null;
  ui.eventState = null;
  ui.modal = null;
  ui.screen = 'map';
  audio.playBell();
  refresh(`Run started with seed ${s}. Pick a Floor 1 battle.`);
}

function enterMapNode(nodeId) {
  const run = ui.run;
  const reachable = getReachableNodeIds(run.map, run.currentNodeId);
  if (!reachable.has(nodeId)) return;

  if (run.currentNodeId) run.visitedNodeIds.push(run.currentNodeId);
  run.currentNodeId = nodeId;
  const node = run.map.byId.get(nodeId);
  run.floor = node.floor;
  ui.modal = null;

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    ui.battle = createBattle(run, node.type, node.floor);
    ui.screen = 'battle';
    audio.playBell();
    refresh(`Floor ${node.floor} ${node.type} started.`);
  } else if (node.type === 'shop') {
    ui.shop = createShopState(run);
    ui.screen = 'shop';
    audio.playCoin();
    refresh("Entered Smuggler's Hold.");
  } else if (node.type === 'rest') {
    ui.restDone = false;
    ui.restMessage = '';
    ui.screen = 'rest';
    refresh("Arrived at Keeper's Hearth.");
  } else if (node.type === 'event') {
    const evId = pickUnusedEventId(run.rng, EVENT_DEFS.map((e) => e.id), run.seenEvents);
    run.seenEvents.push(evId);
    ui.eventState = { eventId: evId, resolvedText: '', extraCards: null };
    ui.screen = 'event';
    refresh('Encountered a lighthouse event.');
  }
}

function finishBattle(outcome) {
  const run = ui.run;
  const battle = ui.battle;
  if (outcome === 'defeat') {
    ui.screen = 'gameover';
    ui.battle = null;
    refresh('Defeat. The lantern went dark.');
    return;
  }
  if (battle.roomType === 'boss') {
    run.victory = true;
    ui.screen = 'gameover';
    ui.battle = null;
    audio.playVictory();
    refresh('Victory! The Storm Crown blazes anew!');
    return;
  }
  const reward = createBattleReward(run, battle.roomType);
  ui.reward = reward;
  ui.battle = null;
  ui.screen = 'reward';
  audio.playVictory();
  refresh(`Battle won! Claimed ${reward.gold} gold.`);
}

function executeCard(cardUid, targetEnemyUid = null) {
  const battle = ui.battle;
  const run = ui.run;
  if (!battle || battle.phase !== 'player') return;
  const card = battle.hand.find((c) => c.uid === cardUid);
  if (!card) return;
  const def = CARD_DEFS[card.defId];
  if (battle.player.energy < cardCost(card, battle)) return;

  if (def.target === 'enemy' && !targetEnemyUid) {
    battle.selectedCardUid = battle.selectedCardUid === cardUid ? null : cardUid;
    audio.playSelect();
    refresh(battle.selectedCardUid ? 'Select an enemy target.' : 'Target cancelled.');
    return;
  }

  const result = playCard(battle, run, cardUid, targetEnemyUid);
  if (!result.ok) return;

  if (def.type === 'attack') audio.playAttack();
  else if (def.type === 'power') audio.playPower();
  else audio.playBlock();

  if (result.outcome !== 'ongoing') {
    refresh();
    setTimeout(() => finishBattle(result.outcome), 420);
  } else {
    refresh(`Played ${def.name}.`);
  }
}

function triggerEndTurn() {
  const battle = ui.battle;
  const run = ui.run;
  if (!battle || battle.phase !== 'player') return;

  beginEnemyTurn(battle);
  audio.playBell();
  refresh('Enemy turn.');

  const living = battle.enemies.filter((e) => e.hp > 0);
  let idx = 0;

  function stepNext() {
    if (!ui.battle || ui.screen !== 'battle') return;
    while (idx < living.length && living[idx].hp <= 0) idx += 1;
    if (idx >= living.length) {
      startPlayerTurn(battle, run, false);
      refresh(`Turn ${battle.turn}.`);
      return;
    }
    const foe = living[idx];
    idx += 1;
    const prevHp = battle.player.hp;
    const outcome = resolveEnemyStep(battle, run, foe);
    if (battle.player.hp < prevHp) audio.playHitPlayer();
    else audio.playBlock();
    refresh();

    if (outcome !== 'ongoing') {
      setTimeout(() => finishBattle(outcome), 460);
      return;
    }
    setTimeout(stepNext, 380);
  }

  setTimeout(stepNext, 320);
}

function resolveEventChoice(idx) {
  const run = ui.run;
  const ev = EVENT_DEFS.find((e) => e.id === ui.eventState.eventId);
  const ch = ev.choices[idx];
  if (!ch || !ch.canPick(run)) return;

  if (ch.needsCardPick === 'upgrade') {
    ui.modal = { kind: 'upgrade', source: 'event' };
    refresh('Choose a card to upgrade.');
    return;
  }
  if (ch.needsCardPick === 'remove') {
    ui.modal = { kind: 'remove', source: 'event' };
    refresh('Choose a card to discard forever.');
    return;
  }

  let msg = '';
  if (ev.id === 'cracked_fresnel') {
    if (ch.id === 'repair') {
      run.gold -= 40;
      const upgradable = run.deck.filter((c) => !c.upgraded);
      if (upgradable.length > 0) upgradeDeckCard(run, pick(run.rng, upgradable).uid);
      const rareCard = generateCardChoices(run, 1, 'elite', 'rare')[0];
      if (rareCard) addCardToDeck(run, rareCard);
      msg = `You soldered the brass frame. Added Rare card ${rareCard ? CARD_DEFS[rareCard.defId].name : ''} and upgraded a card in your deck!`;
    } else if (ch.id === 'salvage') {
      hurtPlayer(run, 8);
      run.gold += 25;
      const card = generateCardChoices(run, 1, 'normal', 'uncommon')[0];
      if (card) addCardToDeck(run, card);
      msg = `Shards nicked your hands (-8 HP). Gained +25 Gold and ${card ? CARD_DEFS[card.defId].name : ''}.`;
    } else {
      run.gold += 18;
      msg = 'You swept loose brass from the alcove (+18 Gold).';
    }
  } else if (ev.id === 'bell_in_fog') {
    if (ch.id === 'haul') {
      hurtPlayer(run, 12);
      run.gold += 20;
      const relicId = pickUnownedRelic(run);
      if (relicId) grantRelic(run, relicId);
      msg = `Exhausted from hauling the bronze bell (-12 HP), you claim +20 Gold${relicId ? ` and ${RELIC_DEFS[relicId].name}` : ''}!`;
    } else {
      const healed = healPlayer(run, 15);
      msg = `Warmth returns to your joints (+${healed} HP).`;
    }
  } else if (ev.id === 'oil_cask') {
    run.gold += 55;
    msg = 'You bottled the pitch for harbor smugglers (+55 Gold).';
  } else if (ev.id === 'keepers_log') {
    if (ch.id === 'study') {
      ui.eventState.extraCards = generateCardChoices(run, 3, 'normal', 'uncommon');
      refresh('Pick 1 Uncommon card.');
      return;
    }
    run.maxHp += 3;
    const healed = healPlayer(run, 16);
    msg = `The dry blaze bolsters you (+3 Max HP, +${healed} HP).`;
  } else if (ev.id === 'tidepool_shrine') {
    if (ch.id === 'tribute') {
      run.gold -= 45;
      run.maxHp += 10;
      healPlayer(run, 10);
      msg = 'The prism hums warmly (+10 Max HP, +10 HP).';
    } else if (ch.id === 'blood') {
      hurtPlayer(run, 10);
      const relicId = pickUnownedRelic(run);
      if (relicId) grantRelic(run, relicId);
      msg = `Your offering awakens a relic (-10 HP)${relicId ? `: ${RELIC_DEFS[relicId].name}` : ''}!`;
    } else {
      run.gold += 30;
      msg = 'You gathered crystalline sea-salt (+30 Gold).';
    }
  }

  ui.eventState.resolvedText = msg;
  audio.playCoin();
  refresh(msg);
}

// --- Delegated Clicks ---
appEl.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) {
    if (ui.battle && ui.battle.selectedCardUid) {
      ui.battle.selectedCardUid = null;
      refresh();
    }
    return;
  }

  const action = el.dataset.action;
  if (action === 'start-run') {
    const input = document.getElementById('seed-input');
    const val = input ? Number.parseInt(input.value, 10) : NaN;
    startNewRun(Number.isInteger(val) && val > 0 ? val : null);
  } else if (action === 'restart') {
    ui.screen = 'title';
    ui.run = null;
    ui.battle = null;
    ui.modal = null;
    refresh('Returned to title screen.');
  } else if (action === 'toggle-mute') {
    audio.toggleMute();
    refresh();
  } else if (action === 'goto-map') {
    ui.screen = 'map';
    ui.modal = null;
    refresh('Viewing ascent map.');
  } else if (action === 'open-deck') {
    ui.modal = { kind: 'deck' };
    refresh();
  } else if (action === 'open-pile') {
    ui.modal = { kind: el.dataset.pile };
    refresh();
  } else if (action === 'close-modal' || (action === 'close-modal-bg' && ev.target === el)) {
    ui.modal = null;
    refresh();
  } else if (action === 'pick-node') {
    enterMapNode(el.dataset.node);
  } else if (action === 'play-card') {
    executeCard(Number(el.dataset.uid), null);
  } else if (action === 'target-enemy') {
    if (ui.battle && ui.battle.selectedCardUid) {
      executeCard(ui.battle.selectedCardUid, Number(el.dataset.enemy));
    }
  } else if (action === 'end-turn') {
    triggerEndTurn();
  } else if (action === 'pick-reward') {
    const uid = Number(el.dataset.uid);
    const card = ui.reward.cards.find((c) => c.uid === uid);
    if (card) {
      addCardToDeck(ui.run, card);
      audio.playSelect();
      ui.reward = null;
      ui.screen = 'map';
      refresh(`Added ${CARD_DEFS[card.defId].name} to deck.`);
    }
  } else if (action === 'skip-reward') {
    ui.reward = null;
    ui.screen = 'map';
    refresh('Skipped card reward.');
  } else if (action === 'buy-card') {
    const slot = ui.shop.cards[Number(el.dataset.idx)];
    if (slot && !slot.sold && ui.run.gold >= slot.price) {
      ui.run.gold -= slot.price;
      slot.sold = true;
      addCardToDeck(ui.run, slot.card);
      audio.playCoin();
      refresh(`Bought ${CARD_DEFS[slot.card.defId].name}.`);
    }
  } else if (action === 'buy-relic') {
    const slot = ui.shop.relics[Number(el.dataset.idx)];
    if (slot && !slot.sold && ui.run.gold >= slot.price) {
      ui.run.gold -= slot.price;
      slot.sold = true;
      grantRelic(ui.run, slot.relicId);
      audio.playCoin();
      refresh(`Bought ${RELIC_DEFS[slot.relicId].name}.`);
    }
  } else if (action === 'shop-remove') {
    if (!ui.shop.removeUsed && ui.run.gold >= ui.shop.removeCost) {
      ui.modal = { kind: 'remove', source: 'shop' };
      refresh('Choose a card to purge.');
    }
  } else if (action === 'leave-room') {
    ui.shop = null;
    ui.eventState = null;
    ui.restDone = false;
    ui.screen = 'map';
    refresh('Returned to ascent map.');
  } else if (action === 'rest-heal') {
    const amt = Math.max(10, Math.round(ui.run.maxHp * 0.3));
    const gained = healPlayer(ui.run, amt);
    ui.restDone = true;
    ui.restMessage = `You tended the lighthouse hearth and restored ${gained} HP.`;
    audio.playPower();
    refresh(ui.restMessage);
  } else if (action === 'rest-upgrade') {
    ui.modal = { kind: 'upgrade', source: 'rest' };
    refresh('Choose a card to upgrade.');
  } else if (action === 'modal-pick-card') {
    const uid = Number(el.dataset.uid);
    const kind = ui.modal?.kind;
    const src = ui.modal?.source;
    if (kind === 'upgrade' && upgradeDeckCard(ui.run, uid)) {
      ui.modal = null;
      audio.playPower();
      if (src === 'rest') {
        ui.restDone = true;
        ui.restMessage = 'You tempered the glass lens — card permanently upgraded!';
      } else if (src === 'event') {
        ui.eventState.resolvedText = 'You refined your wick in the whale oil — card permanently upgraded!';
      }
      refresh('Card upgraded.');
    } else if (kind === 'remove' && removeCardFromDeck(ui.run, uid)) {
      ui.modal = null;
      audio.playCoin();
      if (src === 'shop') {
        ui.run.gold -= ui.shop.removeCost;
        ui.shop.removeUsed = true;
      } else if (src === 'event') {
        ui.eventState.resolvedText = 'You cast the heavy scrap down the fog shaft — card purged.';
      }
      refresh('Card purged from deck.');
    }
  } else if (action === 'event-choice') {
    resolveEventChoice(Number(el.dataset.idx));
  } else if (action === 'pick-event-card') {
    const uid = Number(el.dataset.uid);
    const card = ui.eventState.extraCards.find((c) => c.uid === uid);
    if (card) {
      addCardToDeck(ui.run, card);
      ui.eventState.extraCards = null;
      ui.eventState.resolvedText = `Studied the prism charts and added ${CARD_DEFS[card.defId].name} to your deck.`;
      audio.playSelect();
      refresh('Added card from event.');
    }
  }
});

// --- Pointer Hover, Aiming Line, Right-Click Cancel, Tooltips ---
appEl.addEventListener('contextmenu', (ev) => {
  if (ui.battle && ui.battle.selectedCardUid) {
    ev.preventDefault();
    ui.battle.selectedCardUid = null;
    refresh();
  }
});

appEl.addEventListener('mousemove', (ev) => {
  ui.pointer.x = ev.clientX;
  ui.pointer.y = ev.clientY;
  if (ui.battle && ui.battle.selectedCardUid) {
    renderer.drawAimLine(ui.battle, ui.pointer);
  }

  const tipTarget = ev.target.closest('[data-tip-title]');
  if (tipTarget) {
    renderer.showTooltip(tipTarget.dataset.tipTitle, tipTarget.dataset.tipBody || '', ev.clientX, ev.clientY);
  } else {
    renderer.hideTooltip();
  }

  const enemyHover = ev.target.closest('[data-enemy-hover]');
  const nextUid = enemyHover ? Number(enemyHover.dataset.enemyHover) : null;
  if (ui.battle && ui.battle.selectedCardUid && nextUid !== ui.hoveredEnemyUid) {
    ui.hoveredEnemyUid = nextUid;
    refresh();
  } else {
    ui.hoveredEnemyUid = nextUid;
  }
});

appEl.addEventListener('mouseleave', () => renderer.hideTooltip());

// --- Keyboard Shortcuts ---
window.addEventListener('keydown', (ev) => {
  if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
  const key = ev.key.toLowerCase();

  if (key === 'm') {
    audio.toggleMute();
    refresh();
    return;
  }
  if (key === 'escape') {
    if (ui.modal) {
      ui.modal = null;
      refresh();
    } else if (ui.battle && ui.battle.selectedCardUid) {
      ui.battle.selectedCardUid = null;
      refresh();
    }
    return;
  }

  if (ui.modal) return;

  if (ui.screen === 'title' && (key === 'enter' || key === ' ')) {
    ev.preventDefault();
    startNewRun(ui.seed);
    return;
  }

  if (ui.screen === 'battle' && ui.battle) {
    if (key === 'e' || key === ' ') {
      ev.preventDefault();
      triggerEndTurn();
      return;
    }
    if (key === 'd') {
      ui.modal = { kind: 'draw' };
      refresh();
      return;
    }
    if (key === 'x') {
      ui.modal = { kind: 'discard' };
      refresh();
      return;
    }
    const num = Number.parseInt(key, 10);
    if (num >= 1 && num <= 9) {
      const card = ui.battle.hand[num - 1];
      if (!card) return;
      const def = CARD_DEFS[card.defId];
      if (def.target === 'enemy' && ui.battle.selectedCardUid === card.uid) {
        const firstAlive = ui.battle.enemies.find((e) => e.hp > 0);
        if (firstAlive) executeCard(card.uid, firstAlive.uid);
      } else {
        executeCard(card.uid, null);
      }
    }
  }
});

// --- Boot / Shot Mode ---
if (shotParam) {
  const staged = stageShot(shotParam, Number.isInteger(seedParam) ? seedParam : 1);
  Object.assign(ui, staged);
  refresh();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  });
} else {
  refresh();
}
