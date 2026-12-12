// Full DOM + inline SVG renderer for all Lanternfall screens, card fans, tooltips, and modals.
import {
  CARD_DEFS,
  cardCost,
  cardStats,
  cardTitle,
  formatCardRules,
  previewAttackHit,
} from './cards.js';
import { ENEMY_DEFS } from './enemies.js';
import { EVENT_DEFS } from './events.js';
import {
  cardArtSvg,
  enemyArtSvg,
  iconSvg,
  keeperArtSvg,
  lighthouseBackdropSvg,
  mapNodeIcon,
  relicIconSvg,
} from './icons.js';
import { ROOM_META, TOTAL_FLOORS, getReachableNodeIds } from './map.js';
import { RELIC_DEFS } from './relics.js';

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function intentDisplay(enemy, battle) {
  const it = enemy.intent;
  const playerExposed = battle ? battle.player.exposed > 0 : false;
  let dmg = it.damage || 0;
  if (dmg > 0) {
    dmg += enemy.fury;
    if (enemy.dimmed > 0) dmg = Math.floor(dmg * 0.75);
    if (playerExposed) dmg = Math.floor(dmg * 1.5);
    dmg = Math.max(0, dmg);
  }
  const hits = it.hits || 1;

  let cls = 'intent-buff';
  const parts = [];
  const notes = [];

  if (dmg > 0) {
    cls = it.dimmed || it.exposed ? 'intent-combo' : 'intent-attack';
    parts.push(`${iconSvg('attack', 'ico')}<span>${hits > 1 ? `${dmg}x${hits}` : dmg}</span>`);
    notes.push(`Deals ${hits > 1 ? `${dmg} x ${hits}` : dmg} damage.`);
  }
  if (it.block) {
    if (dmg === 0) cls = it.fury ? 'intent-combo' : 'intent-defend';
    parts.push(`${iconSvg('shield', 'ico')}<span>${it.block}</span>`);
    notes.push(`Gains ${it.block} Block.`);
  }
  if (it.fury) {
    parts.push(`${iconSvg('buff', 'ico')}<span>+${it.fury}</span>`);
    notes.push(`Gains +${it.fury} Fury (+damage).`);
  }
  if (it.dimmed) {
    parts.push(`${iconSvg('dimmed', 'ico')}<span class="intent-sub">${it.dimmed}</span>`);
    notes.push(`Inflicts ${it.dimmed} Dimmed (-25% attack dmg).`);
  }
  if (it.exposed) {
    parts.push(`${iconSvg('exposed', 'ico')}<span class="intent-sub">${it.exposed}</span>`);
    notes.push(`Inflicts ${it.exposed} Exposed (+50% dmg taken).`);
  }

  return {
    cls,
    html: parts.join(''),
    tipTitle: it.label || 'Enemy Intent',
    tipBody: notes.join(' '),
  };
}

/** Render a single card element HTML. */
export function renderCardHtml(card, opts = {}) {
  const {
    mode = 'view',
    battle = null,
    targetEnemy = null,
    selected = false,
    playable = true,
    fanIndex = 0,
    fanCount = 1,
    action = '',
    extraClass = '',
  } = opts;

  const def = CARD_DEFS[card.defId];
  const stats = cardStats(card);
  const cost = cardCost(card, battle);
  const free = card.freeTurn || cost < stats.cost;
  const title = cardTitle(card);
  const rules = formatCardRules(card, battle, targetEnemy);

  let fanStyle = '';
  if (mode === 'hand' && fanCount > 1) {
    const mid = (fanCount - 1) / 2;
    const offset = fanIndex - mid;
    const rot = (offset * 3.1).toFixed(2);
    const y = (offset * offset * 2.2).toFixed(1);
    fanStyle = `style="--fan-rot:${rot}deg;--fan-y:${y}px;z-index:${10 + fanIndex};"`;
  }

  const classes = [
    'card',
    `rarity-${def.rarity}`,
    `type-${def.type}`,
    mode === 'hand' ? (playable ? 'playable' : 'unplayable') : '',
    mode === 'pick' ? 'pickable' : '',
    selected ? 'selected' : '',
    extraClass,
  ]
    .filter(Boolean)
    .join(' ');

  const typeLabel = def.type[0].toUpperCase() + def.type.slice(1);
  const actionAttr = action ? `data-action="${action}" data-uid="${card.uid}"` : '';

  return `<div class="${classes}" ${fanStyle} ${actionAttr}>
    <div class="card-cost ${free ? 'free' : ''}" title="Lantern Oil cost">${cost}</div>
    <div class="card-head">
      <div class="card-name ${card.upgraded ? 'upgraded' : ''}">${esc(title)}</div>
      <div class="card-type">${typeLabel} &middot; ${def.rarity}</div>
    </div>
    <div class="card-art">${cardArtSvg(def.art)}</div>
    <div class="card-body"><div>${rules}</div></div>
  </div>`;
}

export function createRenderer(appEl, tooltipEl, srStatusEl) {
  let lastShake = 0;

  // Populate lighthouse sky art once.
  const lhLayer = document.getElementById('lighthouse-layer');
  if (lhLayer) lhLayer.innerHTML = lighthouseBackdropSvg();

  function showTooltip(title, body, clientX, clientY) {
    if (!title && !body) {
      tooltipEl.classList.add('hidden');
      return;
    }
    tooltipEl.innerHTML = `<div class="tooltip-title">${esc(title)}</div><div>${esc(body)}</div>`;
    tooltipEl.classList.remove('hidden');
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = clientX + pad;
    let y = clientY + pad;
    if (x + rect.width > window.innerWidth - 10) x = clientX - rect.width - pad;
    if (y + rect.height > window.innerHeight - 10) y = clientY - rect.height - pad;
    tooltipEl.style.left = `${Math.max(8, x)}px`;
    tooltipEl.style.top = `${Math.max(8, y)}px`;
  }

  function hideTooltip() {
    tooltipEl.classList.add('hidden');
  }

  function renderHud(ui) {
    const run = ui.run;
    const relicsHtml = run.relics
      .map((id) => {
        const r = RELIC_DEFS[id];
        return `<div class="relic-chip" data-tip-title="${esc(r.name)}" data-tip-body="${esc(r.summary)}">${relicIconSvg(r.icon)}</div>`;
      })
      .join('');

    return `<header class="hud">
      <div class="hud-group">
        <span class="brand-mini">LANTERNFALL</span>
        <span class="hud-pill hud-hp">${iconSvg('heart')}<span>${run.hp}/${run.maxHp}</span></span>
        <span class="hud-pill hud-gold">${iconSvg('coin')}<span>${run.gold}</span></span>
        <span class="hud-pill hud-floor">Floor ${Math.max(1, run.floor)}/${TOTAL_FLOORS}</span>
      </div>
      <div class="relic-strip" aria-label="Relics">${relicsHtml}</div>
      <div class="hud-group">
        ${ui.screen !== 'map' && !ui.battle ? `<button class="btn" data-action="goto-map">${iconSvg('map')}Map</button>` : ''}
        <button class="btn" data-action="open-deck">${iconSvg('deck')}Deck (${run.deck.length})</button>
        <button class="btn" data-action="toggle-mute" title="Toggle sound [M]">${iconSvg(ui.muted ? 'soundOff' : 'soundOn')}</button>
        <button class="btn" data-action="restart">New Run</button>
      </div>
    </header>`;
  }

  function renderTitle(ui) {
    return `<main class="title-screen">
      <section class="title-card">
        <div class="title-emblem">${iconSvg('luminance', 'title-emblem')}</div>
        <h1 class="title-heading">LANTERNFALL</h1>
        <p class="title-sub">Climb the storm-swept lighthouse. Stoke the beacon, outlast the drowned tide, and relight the Crown.</p>
        <div class="how-grid">
          <div class="how-box">
            <h3>${iconSvg('oil')}1. Spend Lantern Oil</h3>
            <p>Play Attacks, Skills, and Powers from your 5-card hand. Stack <strong>Luminance</strong> to boost Attacks and soak foes in <strong>Oil &amp; Burn</strong>.</p>
          </div>
          <div class="how-box">
            <h3>${iconSvg('attack')}2. Read Enemy Intents</h3>
            <p>Icons above sea wraiths telegraph incoming damage, Block, or curses. Click a targeted Attack, then click an enemy to strike.</p>
          </div>
          <div class="how-box">
            <h3>${iconSvg('map')}3. Ascend Nine Floors</h3>
            <p>Choose your path through Battles, Elites, Smugglers, Hearths, and Events to face the two-phase <strong>Drowned Sovereign</strong>.</p>
          </div>
        </div>
        <div class="title-actions">
          <label style="font-size:13px;color:#a8c4d6;">Seed
            <input id="seed-input" class="seed-input" type="number" value="${ui.seed}" min="1" step="1">
          </label>
          <button class="btn btn-gold btn-lg" data-action="start-run">Light the Beacon — Start Run</button>
        </div>
      </section>
    </main>`;
  }

  function renderMap(ui) {
    const run = ui.run;
    const map = run.map;
    const reachable = getReachableNodeIds(map, run.currentNodeId);
    const visited = new Set(run.visitedNodeIds);

    const edges = [];
    for (const row of map.floors) {
      for (const a of row) {
        for (const nextId of a.next) {
          const b = map.byId.get(nextId);
          if (!b) continue;
          const traveled = visited.has(a.id) && (visited.has(b.id) || b.id === run.currentNodeId);
          const available = a.id === run.currentNodeId && reachable.has(b.id);
          const cls = traveled ? 'traveled' : available ? 'available' : '';
          const x1 = (a.x * 100).toFixed(2);
          const y1 = (a.y * 100).toFixed(2);
          const x2 = (b.x * 100).toFixed(2);
          const y2 = (b.y * 100).toFixed(2);
          edges.push(`<line class="map-edge ${cls}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%"/>`);
        }
      }
    }

    const nodes = [];
    const floorLabels = [];
    for (let f = 0; f < map.floors.length; f += 1) {
      const row = map.floors[f];
      const yPct = (row[0].y * 100).toFixed(2);
      floorLabels.push(`<div class="floor-label" style="top:${yPct}%">FLOOR ${f + 1}</div>`);
      for (const node of row) {
        const isCurrent = node.id === run.currentNodeId;
        const isVisited = visited.has(node.id);
        const isReach = reachable.has(node.id);
        const cls = [
          'map-node',
          `type-${node.type}`,
          isVisited ? 'visited' : '',
          isCurrent ? 'current' : '',
          isReach ? 'reachable' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const meta = ROOM_META[node.type];
        const attr = isReach ? `data-action="pick-node" data-node="${node.id}"` : '';
        nodes.push(`<button class="${cls}" style="left:${(node.x * 100).toFixed(2)}%;top:${(node.y * 100).toFixed(2)}%;" ${attr} data-tip-title="Floor ${node.floor}: ${meta.label}" data-tip-body="${isReach ? 'Click to enter this room.' : isCurrent ? 'Your current position.' : 'Path ahead.'}">
          ${mapNodeIcon(node.type)}
          <span class="node-tag">${meta.short}</span>
        </button>`);
      }
    }

    const legendItems = ['battle', 'elite', 'rest', 'shop', 'event', 'boss']
      .map(
        (t) => `<div class="legend-row">
          <div class="legend-dot">${mapNodeIcon(t)}</div>
          <div><strong>${ROOM_META[t].label}</strong></div>
        </div>`,
      )
      .join('');

    return `<main class="map-screen">
      <section class="map-board" aria-label="Lighthouse climb map">
        <div class="map-tower-bg"></div>
        <svg class="map-edges">${edges.join('')}</svg>
        ${floorLabels.join('')}
        ${nodes.join('')}
      </section>
      <aside class="side-panel">
        <h2>Ascent Chart</h2>
        <p style="margin:0;font-size:13px;color:#c3dae8;line-height:1.45;">
          ${run.currentNodeId ? 'Select a glowing room above to climb higher toward the Storm Crown.' : 'Choose any Floor 1 Sea-Gate battle to begin your climb.'}
        </p>
        <div class="legend-list">${legendItems}</div>
        <div style="margin-top:auto;padding-top:10px;border-top:1px solid rgba(155,196,216,0.2);font-size:13px;color:#a8c4d6;">
          <div>Seed: <strong>#${run.seed}</strong></div>
          <div>Battles Won: <strong>${run.stats.battlesWon}</strong> &middot; Deck: <strong>${run.deck.length} cards</strong></div>
        </div>
      </aside>
    </main>`;
  }

  function renderStatusBadges(unit, isPlayer) {
    const badges = [];
    if (unit.block > 0) badges.push(['st-block', 'shield', unit.block, 'Block', 'Absorbs incoming damage this turn.']);
    if (isPlayer && unit.luminance > 0) badges.push(['st-lum', 'luminance', unit.luminance, 'Luminance', `All Attacks deal +${unit.luminance} damage.`]);
    if (isPlayer && unit.focus > 0) badges.push(['st-focus', 'focus', `+${unit.focus}`, 'Focus', `Next Attack deals +${unit.focus} damage.`]);
    if (!isPlayer && unit.burning > 0) badges.push(['st-burn', 'burn', unit.burning, 'Burning', `Takes ${unit.burning} damage at start of its turn, then decays by 1.`]);
    if (!isPlayer && unit.oiled > 0) badges.push(['st-oiled', 'oiled', unit.oiled, 'Oiled', 'Next Burning applied gains +2 (and bonus flame card effects).']);
    if (!isPlayer && unit.fury > 0) badges.push(['st-exposed', 'buff', `+${unit.fury}`, 'Fury', `Enemy attacks deal +${unit.fury} damage.`]);
    if (unit.dimmed > 0) badges.push(['st-dimmed', 'dimmed', unit.dimmed, 'Dimmed', 'Deals 25% less attack damage.']);
    if (unit.exposed > 0) badges.push(['st-exposed', 'exposed', unit.exposed, 'Exposed', 'Takes 50% more attack damage.']);

    if (isPlayer) {
      if (unit.powers.prism > 0) badges.push(['st-block', 'shield', `P${unit.powers.prism}`, 'Counterbell Prism', `Reflects ${unit.powers.prism} damage when attacked.`]);
      if (unit.powers.reservoir > 0) badges.push(['st-lum', 'oil', `+${unit.powers.reservoir}`, 'Brass Reservoir', `Gain +${unit.powers.reservoir} Oil & Luminance each turn.`]);
      if (unit.powers.sweep > 0) badges.push(['st-block', 'luminance', `S${unit.powers.sweep}`, 'Lighthouse Sweep', `Gaining Luminance grants ${unit.powers.sweep} Block.`]);
      if (unit.powers.sovereign > 0) badges.push(['st-lum', 'luminance', `R${unit.powers.sovereign}`, 'Solar Sovereign', `Start of turn: +${unit.powers.sovereign} Luminance & draw ${unit.powers.sovereignDraw}.`]);
      if (unit.powers.striker > 0) badges.push(['st-burn', 'attack', `C${unit.powers.striker}`, 'Clockwork Striker', `Playing an Attack deals ${unit.powers.striker} to a random enemy.`]);
    }

    return badges
      .map(
        ([cls, ico, val, title, body]) =>
          `<span class="stat-badge ${cls}" data-tip-title="${esc(title)}" data-tip-body="${esc(body)}">${iconSvg(ico)}<span>${val}</span></span>`,
      )
      .join('');
  }

  function renderPopups(battle, target) {
    const pops = battle.popups.filter((p) => p.target === target);
    if (pops.length === 0) return '';
    return `<div class="popup-layer">${pops
      .map((p) => `<div class="float-pop pop-${p.kind}">${esc(p.text)}</div>`)
      .join('')}</div>`;
  }

  function renderBattle(ui) {
    const battle = ui.battle;
    const p = battle.player;
    const selectedCard = battle.hand.find((c) => c.uid === battle.selectedCardUid) || null;
    const targeting = Boolean(selectedCard && CARD_DEFS[selectedCard.defId].target === 'enemy');
    const hoveredEnemy = battle.enemies.find((e) => e.uid === ui.hoveredEnemyUid && e.hp > 0) || null;

    const pHpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100)).toFixed(1);

    const enemiesHtml = battle.enemies
      .map((e) => {
        const dead = e.hp <= 0;
        const intent = intentDisplay(e, battle);
        const hpPct = Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100)).toFixed(1);
        const targetCls = !dead && targeting ? 'targetable' : '';
        const actionAttr = !dead && targeting ? `data-action="target-enemy" data-enemy="${e.uid}"` : '';
        const tierLabel =
          e.tier === 'boss'
            ? `<span class="tier-tag boss">BOSS &middot; PHASE ${e.phase}</span>`
            : e.tier === 'elite'
              ? `<span class="tier-tag">ELITE</span>`
              : '';
        return `<div class="combatant enemy-card tier-${e.tier} ${dead ? 'dead' : ''} ${targetCls}" ${actionAttr} data-enemy-hover="${e.uid}">
          ${!dead ? `<div class="intent-pill ${intent.cls}" data-tip-title="${esc(intent.tipTitle)}" data-tip-body="${esc(intent.tipBody)}">${intent.html}</div>` : '<div class="intent-pill">Vanquished</div>'}
          <div class="sprite-stage">${renderPopups(battle, e.uid)}${enemyArtSvg(e.art, e.phase)}</div>
          ${tierLabel}
          <div class="unit-name">${esc(e.name)}</div>
          <div class="hp-bar-wrap">
            <div class="hp-fill" style="width:${hpPct}%"></div>
            ${e.phaseThreshold > 0 ? '<div class="phase-notch" title="Phase II threshold (50%)"></div>' : ''}
            <div class="hp-text">${e.hp} / ${e.maxHp}</div>
          </div>
          <div class="status-row">${renderStatusBadges(e, false)}</div>
        </div>`;
      })
      .join('');

    const handHtml = battle.hand
      .map((c, idx) => {
        const cost = cardCost(c, battle);
        const playable = battle.phase === 'player' && p.energy >= cost;
        return renderCardHtml(c, {
          mode: 'hand',
          battle,
          targetEnemy: hoveredEnemy,
          selected: c.uid === battle.selectedCardUid,
          playable,
          fanIndex: idx,
          fanCount: battle.hand.length,
          action: 'play-card',
        });
      })
      .join('');

    return `<main class="battle-screen">
      <svg id="aim-svg" class="aim-svg"></svg>
      <section class="arena">
        <div class="combatant player-zone">
          <div class="sprite-stage">${renderPopups(battle, 'player')}${keeperArtSvg()}</div>
          <div class="unit-name">The Keeper</div>
          <div class="hp-bar-wrap">
            <div class="hp-fill" style="width:${pHpPct}%"></div>
            <div class="hp-text">${p.hp} / ${p.maxHp}</div>
          </div>
          <div class="status-row">${renderStatusBadges(p, true)}</div>
        </div>
        <div class="enemies-zone">${enemiesHtml}</div>
      </section>

      <section class="battle-tray">
        ${targeting ? `<div class="target-banner">Select an enemy to strike with ${esc(cardTitle(selectedCard))} (Esc or right-click to cancel)</div>` : ''}
        <div class="tray-col">
          <div class="oil-orb" data-tip-title="Lantern Oil" data-tip-body="Your energy for playing cards this turn. Refills to ${p.maxEnergy} each turn.">
            <div class="oil-num">${p.energy}/${p.maxEnergy}</div>
            <div class="oil-lbl">Oil</div>
          </div>
          <button class="pile-btn" data-action="open-pile" data-pile="draw" title="Inspect Draw Pile [D]">
            ${iconSvg('deck')}<span>Draw ${battle.drawPile.length}</span>
          </button>
        </div>

        <div class="hand-fan">${handHtml}</div>

        <div class="tray-col">
          <button class="btn btn-gold end-turn-btn" data-action="end-turn" ${battle.phase !== 'player' ? 'disabled' : ''}>
            End Turn [E]
          </button>
          <div class="pile-row">
            <button class="pile-btn" data-action="open-pile" data-pile="discard" title="Inspect Discard Pile [X]">
              ${iconSvg('discard')}<span>${battle.discardPile.length}</span>
            </button>
            <button class="pile-btn pile-exhaust" data-action="open-pile" data-pile="exhaust" title="Extinguished (Exhausted) Cards">
              ${iconSvg('exhaust')}<span>${battle.exhaustPile.length}</span>
            </button>
          </div>
        </div>
      </section>
    </main>`;
  }

  function renderReward(ui) {
    const rw = ui.reward;
    const relicHtml = rw.relicId
      ? `<div class="hud-pill" style="border-color:var(--brass-bright);">
           ${relicIconSvg(RELIC_DEFS[rw.relicId].icon)}
           <span>Relic Found: <strong>${esc(RELIC_DEFS[rw.relicId].name)}</strong></span>
         </div>`
      : '';

    const cardsHtml = rw.cards
      .map((c) => renderCardHtml(c, { mode: 'pick', action: 'pick-reward' }))
      .join('');

    return `<main class="center-screen">
      <section class="room-panel">
        <h1>${rw.roomType === 'elite' ? 'Elite Vanquished!' : 'Battle Won!'}</h1>
        <div class="spoils-bar">
          <div class="hud-pill hud-gold">${iconSvg('coin')}<span>+${rw.gold} Gold Claimed</span></div>
          ${relicHtml}
        </div>
        <p style="margin:0;color:#cbe0ed;">Choose 1 card to add to your deck, or skip to continue ascending.</p>
        <div class="card-choices">${cardsHtml}</div>
        <button class="btn" data-action="skip-reward">Skip Card Reward &rarr; Return to Map</button>
      </section>
    </main>`;
  }

  function renderShop(ui) {
    const shop = ui.shop;
    const run = ui.run;
    const cardsHtml = shop.cards
      .map((slot, idx) => {
        const afford = run.gold >= slot.price && !slot.sold;
        return `<div class="shop-slot">
          ${renderCardHtml(slot.card, { mode: 'shop', extraClass: slot.sold ? 'unplayable' : '' })}
          <button class="btn ${afford ? 'btn-gold' : ''} price-btn" data-action="buy-card" data-idx="${idx}" ${!afford ? 'disabled' : ''}>
            ${slot.sold ? 'SOLD' : `${iconSvg('coin')} ${slot.price}g`}
            ${slot.sale && !slot.sold ? '<span class="sale-tag">SALE</span>' : ''}
          </button>
        </div>`;
      })
      .join('');

    const relicsHtml = shop.relics
      .map((slot, idx) => {
        const r = RELIC_DEFS[slot.relicId];
        const afford = run.gold >= slot.price && !slot.sold;
        return `<div class="relic-offer" data-tip-title="${esc(r.name)}" data-tip-body="${esc(r.summary)}">
          ${relicIconSvg(r.icon)}
          <div>
            <div style="font-size:13px;font-weight:700;">${esc(r.name)}</div>
            <div style="font-size:11px;color:#9fc0d4;">${esc(r.summary)}</div>
          </div>
          <button class="btn ${afford ? 'btn-gold' : ''}" data-action="buy-relic" data-idx="${idx}" ${!afford ? 'disabled' : ''}>
            ${slot.sold ? 'SOLD' : `${slot.price}g`}
          </button>
        </div>`;
      })
      .join('');

    const canRemove = !shop.removeUsed && run.gold >= shop.removeCost && run.deck.length > 3;
    return `<main class="center-screen">
      <section class="room-panel">
        <h1>Smuggler's Hold</h1>
        <p style="margin:0;color:#cbe0ed;">Salt-stained curiosities and tempered glass traded beneath the breakwater.</p>
        <div class="shop-grid">${cardsHtml}</div>
        <div class="shop-bottom">
          ${relicsHtml}
          <button class="btn btn-teal" data-action="shop-remove" ${!canRemove ? 'disabled' : ''}>
            ${shop.removeUsed ? 'Card Purge Used' : `Purge a Card (${shop.removeCost}g)`}
          </button>
          <button class="btn btn-gold" data-action="leave-room">Leave Shop &rarr; Map</button>
        </div>
      </section>
    </main>`;
  }

  function renderRest(ui) {
    const run = ui.run;
    const healAmt = Math.max(10, Math.round(run.maxHp * 0.3));
    const hasUpgradable = run.deck.some((c) => !c.upgraded);

    if (ui.restDone) {
      return `<main class="center-screen">
        <section class="room-panel" style="max-width:560px;">
          <h1>Keeper's Hearth</h1>
          <p class="event-body">${esc(ui.restMessage)}</p>
          <button class="btn btn-gold btn-lg" data-action="leave-room">Continue Ascent</button>
        </section>
      </main>`;
    }

    return `<main class="center-screen">
      <section class="room-panel" style="max-width:740px;">
        <h1>Keeper's Hearth</h1>
        <p style="margin:0;color:#cbe0ed;">Warm dry air inside the masonry gallery. Prepare for the storm above.</p>
        <div class="rest-options">
          <button class="choice-card" data-action="rest-heal">
            <strong>Tend the Fire (+${healAmt} HP)</strong>
            <span>Restore 30% of your Max HP (${run.hp}/${run.maxHp} &rarr; ${Math.min(run.maxHp, run.hp + healAmt)}/${run.maxHp}).</span>
          </button>
          <button class="choice-card" data-action="rest-upgrade" ${!hasUpgradable ? 'disabled' : ''}>
            <strong>Temper Glass (Upgrade a Card)</strong>
            <span>Choose a card in your deck to permanently empower its stats or reduce cost.</span>
          </button>
        </div>
      </section>
    </main>`;
  }

  function renderEvent(ui) {
    const ev = EVENT_DEFS.find((e) => e.id === ui.eventState.eventId);
    if (ui.eventState.extraCards) {
      const cardsHtml = ui.eventState.extraCards
        .map((c) => renderCardHtml(c, { mode: 'pick', action: 'pick-event-card' }))
        .join('');
      return `<main class="center-screen">
        <section class="room-panel">
          <h1>${esc(ev.title)}</h1>
          <p style="margin:0;color:#cbe0ed;">Choose 1 Uncommon card from the Keeper's diagrams.</p>
          <div class="card-choices">${cardsHtml}</div>
        </section>
      </main>`;
    }

    if (ui.eventState.resolvedText) {
      return `<main class="center-screen">
        <section class="room-panel" style="max-width:640px;">
          <h1>${esc(ev.title)}</h1>
          <p class="event-body">${esc(ui.eventState.resolvedText)}</p>
          <button class="btn btn-gold btn-lg" data-action="leave-room">Continue Ascent</button>
        </section>
      </main>`;
    }

    const choicesHtml = ev.choices
      .map((ch, idx) => {
        const ok = ch.canPick(ui.run);
        return `<button class="choice-card" data-action="event-choice" data-idx="${idx}" ${!ok ? 'disabled' : ''}>
          <strong>${esc(ch.label)}</strong>
          <span>${esc(ch.detail)}</span>
        </button>`;
      })
      .join('');

    return `<main class="center-screen">
      <section class="room-panel" style="max-width:740px;">
        <div style="width:68px;height:68px;">${cardArtSvg(ev.art)}</div>
        <h1>${esc(ev.title)}</h1>
        <p class="event-body">${esc(ev.body)}</p>
        <div class="event-choices">${choicesHtml}</div>
      </section>
    </main>`;
  }

  function renderGameOver(ui) {
    const run = ui.run;
    const win = run.victory;
    return `<main class="center-screen">
      <section class="room-panel" style="max-width:740px;">
        <h1>${win ? 'THE BEACON BLAZES ANEW!' : 'THE LANTERN WENT DARK'}</h1>
        <p class="event-body">${win ? 'You shattered the Drowned Sovereign and relit the Storm Crown above the sea.' : esc(run.causeOfDeath || 'Claimed by the storm.')}</p>
        <div class="stats-grid">
          <div class="stat-cell"><b>${run.floor} / ${TOTAL_FLOORS}</b><span>Floors Climbed</span></div>
          <div class="stat-cell"><b>${run.stats.battlesWon}</b><span>Battles Won</span></div>
          <div class="stat-cell"><b>${run.stats.elitesSlain}</b><span>Elites Slain</span></div>
          <div class="stat-cell"><b>${run.stats.cardsPlayed}</b><span>Cards Played</span></div>
          <div class="stat-cell"><b>${run.stats.damageDealt}</b><span>Damage Dealt</span></div>
          <div class="stat-cell"><b>${run.deck.length}</b><span>Final Deck Size</span></div>
        </div>
        <button class="btn btn-gold btn-lg" data-action="restart">Start New Run</button>
      </section>
    </main>`;
  }

  function renderModal(ui) {
    const m = ui.modal;
    if (!m) return '';
    let title = 'Deck';
    let cards = ui.run.deck;
    let action = '';

    if (m.kind === 'draw') {
      title = `Draw Pile (${ui.battle.drawPile.length})`;
      cards = ui.battle.drawPile;
    } else if (m.kind === 'discard') {
      title = `Discard Pile (${ui.battle.discardPile.length})`;
      cards = ui.battle.discardPile;
    } else if (m.kind === 'exhaust') {
      title = `Extinguished Cards (${ui.battle.exhaustPile.length})`;
      cards = ui.battle.exhaustPile;
    } else if (m.kind === 'deck') {
      title = `Master Deck (${ui.run.deck.length})`;
      cards = ui.run.deck;
    } else if (m.kind === 'upgrade') {
      title = 'Choose a Card to Upgrade';
      cards = ui.run.deck.filter((c) => !c.upgraded);
      action = 'modal-pick-card';
    } else if (m.kind === 'remove') {
      title = 'Choose a Card to Purge';
      cards = ui.run.deck;
      action = 'modal-pick-card';
    }

    const body =
      cards.length === 0
        ? `<p style="color:#9fc0d4;">No cards in this pile.</p>`
        : cards
            .map((c) => renderCardHtml(c, { mode: action ? 'pick' : 'view', action }))
            .join('');

    return `<div class="modal-backdrop" data-action="close-modal-bg">
      <div class="modal-box">
        <div class="modal-head">
          <h2>${esc(title)}</h2>
          <button class="btn" data-action="close-modal">Close [Esc]</button>
        </div>
        <div class="modal-grid">${body}</div>
      </div>
    </div>`;
  }

  function drawAimLine(battle, pointer) {
    const svg = document.getElementById('aim-svg');
    if (!svg) return;
    if (!battle || !battle.selectedCardUid) {
      svg.innerHTML = '';
      return;
    }
    const sel = appEl.querySelector('.card.selected');
    if (!sel) {
      svg.innerHTML = '';
      return;
    }
    const r = sel.getBoundingClientRect();
    const x1 = r.left + r.width / 2;
    const y1 = r.top + 8;
    const x2 = pointer.x || x1;
    const y2 = pointer.y || y1 - 120;
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) - 65;
    svg.innerHTML = `<path d="M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}" fill="none" stroke="#ffd978" stroke-width="4" stroke-dasharray="9 6" stroke-linecap="round"/>
      <circle cx="${x2}" cy="${y2}" r="9" fill="rgba(255,217,120,0.35)" stroke="#fff3b0" stroke-width="2.5"/>`;
  }

  function render(ui) {
    hideTooltip();
    let content = '';
    if (ui.screen === 'title') {
      content = renderTitle(ui);
    } else {
      const hud = renderHud(ui);
      let body = '';
      if (ui.screen === 'map') body = renderMap(ui);
      else if (ui.screen === 'battle') body = renderBattle(ui);
      else if (ui.screen === 'reward') body = renderReward(ui);
      else if (ui.screen === 'shop') body = renderShop(ui);
      else if (ui.screen === 'rest') body = renderRest(ui);
      else if (ui.screen === 'event') body = renderEvent(ui);
      else if (ui.screen === 'gameover') body = renderGameOver(ui);
      content = hud + body + renderModal(ui);
    }

    appEl.innerHTML = content;

    if (ui.battle) {
      if (ui.battle.shakeTrigger > lastShake) {
        lastShake = ui.battle.shakeTrigger;
        appEl.classList.remove('shake');
        void appEl.offsetWidth;
        appEl.classList.add('shake');
      }
      drawAimLine(ui.battle, ui.pointer);
    } else {
      lastShake = 0;
    }
    if (srStatusEl && ui.announcement) srStatusEl.textContent = ui.announcement;
  }

  return { render, drawAimLine, showTooltip, hideTooltip };
}
