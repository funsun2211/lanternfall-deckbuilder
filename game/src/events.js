// Narrative lighthouse events for Event rooms, with gold/HP/card/relic choices.

export const EVENT_DEFS = [
  {
    id: 'cracked_fresnel',
    title: 'The Cracked Fresnel Lens',
    art: 'fresnel',
    body: 'Halfway up the spiral stair, you find a shattered brass lens frame still pulsing with trapped noon-light. Sea salt cakes the hinges.',
    choices: [
      {
        id: 'repair',
        label: 'Re-solder the brass (Spend 40 Gold)',
        detail: 'Upgrade a random card and add a random Rare card to your deck.',
        canPick: (run) => run.gold >= 40,
      },
      {
        id: 'salvage',
        label: 'Pry out the glass shards (Lose 8 HP)',
        detail: 'Gain a random Uncommon card and +25 Gold.',
        canPick: (run) => run.hp > 8,
      },
      {
        id: 'leave',
        label: 'Sweep the alcove and move on',
        detail: 'Gain 18 Gold.',
        canPick: () => true,
      },
    ],
  },
  {
    id: 'bell_in_fog',
    title: 'Bell in the Fog',
    art: 'bell',
    body: 'A rope hangs through a breached masonry arch, leading down into churning sea-mist. A drowned bronze bell hums faintly below.',
    choices: [
      {
        id: 'haul',
        label: 'Haul the bell onto the landing (Lose 12 HP)',
        detail: 'Gain a random Relic and +20 Gold.',
        canPick: (run) => run.hp > 12,
      },
      {
        id: 'listen',
        label: 'Rest beside the warm masonry',
        detail: 'Heal 15 HP.',
        canPick: () => true,
      },
      {
        id: 'cast',
        label: 'Drop a useless weight down the shaft',
        detail: 'Remove a chosen card from your deck.',
        needsCardPick: 'remove',
        canPick: (run) => run.deck.length > 4,
      },
    ],
  },
  {
    id: 'oil_cask',
    title: 'Drifting Whale-Oil Cask',
    art: 'oil',
    body: 'Storm surge wedged an intact iron-banded oil cask into the watch-room window. Its lacquer seal still glints.',
    choices: [
      {
        id: 'temper',
        label: 'Refine a lantern wick in the oil',
        detail: 'Choose a card in your deck to Upgrade.',
        needsCardPick: 'upgrade',
        canPick: (run) => run.deck.some((c) => !c.upgraded),
      },
      {
        id: 'sell',
        label: 'Bottle the surplus pitch',
        detail: 'Gain 55 Gold.',
        canPick: () => true,
      },
    ],
  },
  {
    id: 'keepers_log',
    title: "The Former Keeper's Log",
    art: 'wick',
    body: 'Beneath a slate bench sits a waxed leather journal, margins crammed with prism formulas and storm warnings.',
    choices: [
      {
        id: 'study',
        label: 'Study the prism diagrams',
        detail: 'Choose 1 of 3 Uncommon cards to add to your deck.',
        canPick: () => true,
      },
      {
        id: 'burn',
        label: 'Burn the damp timber crate for warmth',
        detail: 'Heal 16 HP and gain +3 Max HP.',
        canPick: () => true,
      },
    ],
  },
  {
    id: 'tidepool_shrine',
    title: 'Tidepool Prism Shrine',
    art: 'prism',
    body: 'Rainwater gathers inside a hollowed basalt bowl, refracting lightning into twin beams of amber and sea-green.',
    choices: [
      {
        id: 'tribute',
        label: 'Drop coins into the basin (Spend 45 Gold)',
        detail: 'Gain +10 Max HP and heal 10 HP.',
        canPick: (run) => run.gold >= 45,
      },
      {
        id: 'blood',
        label: 'Anoint the prism with grit (Lose 10 HP)',
        detail: 'Gain a random Relic.',
        canPick: (run) => run.hp > 10,
      },
      {
        id: 'gather',
        label: 'Scrape the salt crystals',
        detail: 'Gain 30 Gold.',
        canPick: () => true,
      },
    ],
  },
];
