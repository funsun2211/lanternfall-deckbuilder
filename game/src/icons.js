// Pure inline SVG generator for UI icons, intents, status badges, relics, card art, and enemies.

function svg(vb, body, cls = '') {
  return `<svg viewBox="${vb}" class="${cls}" aria-hidden="true" focusable="false">${body}</svg>`;
}

const UI_PATHS = {
  heart: '<path d="M12 21s-7-4.5-9.2-9C1.1 8.5 3.3 4.5 7 4.5c2.1 0 3.9 1.1 5 2.7 1.1-1.6 2.9-2.7 5-2.7 3.7 0 5.9 4 4.2 7.5C19 16.5 12 21 12 21z" fill="currentColor"/>',
  oil: '<path d="M12 2.5C12 2.5 5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5zm-2 13a2.5 2.5 0 0 1 2.2-3.5" fill="currentColor" stroke="#fff3c4" stroke-width="0.8"/>',
  coin: '<circle cx="12" cy="12" r="9" fill="#e5a93c" stroke="#fff0b3" stroke-width="1.6"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#8b5513" stroke-width="1.3"/><path d="M12 8.5v7M10 10.5h4" stroke="#8b5513" stroke-width="1.4" stroke-linecap="round"/>',
  deck: '<rect x="5" y="4" width="12" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 2h10a2 2 0 0 1 2 2v14" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.65"/><path d="M8 9h6M8 13h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  discard: '<rect x="4" y="6" width="16" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 11l4 4 4-4M12 3v11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  exhaust: '<path d="M12 3c2.5 3.5 5 6 5 9.5a5 5 0 1 1-10 0c0-2 1-4 2.5-6 0 2 1 3 2.5 3-1-2-.5-4.5 0-6.5z" fill="currentColor"/><path d="M5 21h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  shield: '<path d="M12 2.5L4.5 5.5v6.2c0 5 3.2 8.6 7.5 9.8 4.3-1.2 7.5-4.8 7.5-9.8V5.5L12 2.5z" fill="currentColor"/>',
  attack: '<path d="M19.5 4.5L9 15m0 0l-3.5 1 1-3.5L17 2l2.5 2.5zM6.5 17.5L4 20m9.5-8.5l2.5 2.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  buff: '<path d="M12 4l6 6h-4v9h-4v-9H6l6-6z" fill="currentColor"/>',
  debuff: '<path d="M12 20l-6-6h4V5h4v9h4l-6 6z" fill="currentColor"/>',
  burn: '<path d="M12.5 2.5C15 6 18 8.6 18 13a6 6 0 1 1-12 0c0-2.8 1.5-5 3.2-6.8-.2 2 .8 3.3 2.1 3.6-1-2.5-.4-5.2 1.2-7.3z" fill="currentColor"/>',
  luminance: '<circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  oiled: '<path d="M12 3s5.5 6.3 5.5 10.6a5.5 5.5 0 1 1-11 0C6.5 9.3 12 3 12 3z" fill="currentColor"/><circle cx="10" cy="14" r="1.4" fill="#0d1620"/>',
  dimmed: '<path d="M12 4a8 8 0 1 0 8 8 6.4 6.4 0 0 1-8-8z" fill="currentColor"/>',
  exposed: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v6M12 16.5v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  focus: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  soundOn: '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  soundOff: '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  map: '<path d="M3 6l6-2.5 6 2.5L21 3.5v14.5l-6 2.5-6-2.5-6 2.5V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 3.5v14.5M15 6v14.5" stroke="currentColor" stroke-width="1.5"/>',
};

const MAP_NODE_PATHS = {
  battle: '<path d="M5 19L19 5M14 5h5v5M5 5l14 14M10 19H5v-5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  elite: '<path d="M12 3l3 4 4-1-1.5 5L20 15l-4 1-4 5-4-5-4-1 2.5-4L5 6l4 1 3-4z" fill="currentColor"/><circle cx="9.5" cy="11.5" r="1.3" fill="#121820"/><circle cx="14.5" cy="11.5" r="1.3" fill="#121820"/>',
  rest: '<path d="M12 4c2.8 3.2 4.5 5.4 4.5 8.2a4.5 4.5 0 1 1-9 0c0-2.3 1.4-4.2 3-5.7 0 1.8.8 2.8 2 3.1-.8-1.9-.6-3.9-.5-5.6z" fill="currentColor"/><path d="M5 19.5h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  shop: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 6.5v11M9.3 9.5c0-1.2 1.2-2 2.7-2s2.7.8 2.7 2-1.2 1.8-2.7 2.2-2.7 1-2.7 2.3 1.2 2 2.7 2 2.7-.8 2.7-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  event: '<path d="M12 3.5l2.5 5.5 6 .8-4.4 4.1 1.1 6-5.2-2.9-5.2 2.9 1.1-6L3.5 9.8l6-.8L12 3.5z" fill="currentColor"/>',
  boss: '<path d="M4 17l2-9 4.5 4L12 5l1.5 7L18 8l2 9H4z" fill="currentColor"/><rect x="5" y="18.5" width="14" height="2.2" rx="1" fill="currentColor"/>',
};

const RELIC_PATHS = {
  lighter: '<rect x="7" y="9" width="10" height="11" rx="2" fill="#c98b32" stroke="#ffe5a3" stroke-width="1.3"/><path d="M12 3c2 2.2 3 3.8 1.5 5.5-.8.8-2.2.8-3 0C9 6.8 10 5.2 12 3z" fill="#ffca4f"/>',
  spyglass: '<path d="M4 17l13-13 3 3L7 20l-3-3z" fill="#6ab5c7" stroke="#e2f7ff" stroke-width="1.3"/><circle cx="17.5" cy="6.5" r="2.5" fill="#ffd97d"/>',
  flask: '<path d="M9.5 3h5v3.5l3.5 5.8A5.5 5.5 0 0 1 13.3 20h-2.6A5.5 5.5 0 0 1 6 12.3l3.5-5.8V3z" fill="#2c6f6d" stroke="#8de8d8" stroke-width="1.4"/><path d="M7.5 14h9a4 4 0 0 1-4 4.5h-1a4 4 0 0 1-4-4.5z" fill="#f0a83a"/>',
  bell: '<path d="M12 4a5.5 5.5 0 0 0-5.5 5.5v4.5L4.5 17h15l-2-3V9.5A5.5 5.5 0 0 0 12 4z" fill="#89a7b8" stroke="#d8ecf5" stroke-width="1.3"/><circle cx="12" cy="19.5" r="1.7" fill="#ffd56b"/>',
  charm: '<path d="M12 3l5 7-5 11-5-11 5-7z" fill="#e6edf5" stroke="#85a6bd" stroke-width="1.4"/><circle cx="12" cy="7.5" r="1.4" fill="#203040"/>',
  anchor: '<circle cx="12" cy="6" r="2.2" fill="none" stroke="#8fd3ff" stroke-width="1.8"/><path d="M12 8.2V20M7 11.5h10M5.5 15a6.5 6.5 0 0 0 13 0" fill="none" stroke="#8fd3ff" stroke-width="2" stroke-linecap="round"/>',
  prism: '<polygon points="12,3 20,18 4,18" fill="#e08926" stroke="#ffe194" stroke-width="1.4"/><polygon points="12,7 16.5,16 7.5,16" fill="#ffdf7d" opacity="0.7"/>',
  hourglass: '<path d="M6 4h12M6 20h12M7.5 4c0 4.5 4.5 5.5 4.5 8s-4.5 3.5-4.5 8M16.5 4c0 4.5-4.5 5.5-4.5 8s4.5 3.5 4.5 8" fill="none" stroke="#85e0e8" stroke-width="1.8" stroke-linecap="round"/><path d="M9 18.5h6l-3-3.5-3 3.5z" fill="#ffd166"/>',
  wick: '<path d="M12 3c2.5 3 4 5.2 4 7.8a4 4 0 1 1-8 0C8 8.2 9.5 6 12 3z" fill="#ffe066"/><path d="M12 14.5V21" stroke="#b57c3a" stroke-width="2.5" stroke-linecap="round"/>',
  rod: '<path d="M13.5 2L6 13h5.5L10 22l8.5-11.5h-5.5L13.5 2z" fill="#ffd25a" stroke="#fff3be" stroke-width="1.2"/>',
  compass: '<circle cx="12" cy="12" r="8.5" fill="#183244" stroke="#f0c76e" stroke-width="1.8"/><polygon points="12,5.5 14.2,12 12,18.5 9.8,12" fill="#5fe3d8"/><circle cx="12" cy="12" r="1.4" fill="#fff"/>',
  mirror: '<ellipse cx="12" cy="10.5" rx="6" ry="7.5" fill="#63b5cc" stroke="#f5d57d" stroke-width="1.8"/><path d="M9.5 6.5l4-2M8.5 11l6-4M12 18v3.5" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>',
};

const CARD_ART = {
  beam: '<polygon points="8,52 56,10 60,26 22,56" fill="#ffd463" opacity="0.9"/><polygon points="12,52 54,14 57,20 18,54" fill="#fff6cf"/><circle cx="14" cy="50" r="7" fill="#ff9f2e"/>',
  shutter: '<rect x="14" y="10" width="36" height="44" rx="5" fill="#3a4c5e" stroke="#c89e52" stroke-width="3"/><path d="M18 20h28M18 30h28M18 40h28" stroke="#85a4ba" stroke-width="2.5" stroke-linecap="round"/><circle cx="43" cy="32" r="3" fill="#f3c563"/>',
  oil: '<path d="M24 14h16v6l7 10v18a6 6 0 0 1-6 6H23a6 6 0 0 1-6-6V30l7-10v-6z" fill="#2c3e4c" stroke="#64b8a9" stroke-width="2.5"/><path d="M19 36h26v12a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V36z" fill="#e5972d"/><circle cx="44" cy="18" r="5" fill="#f2ad43" opacity="0.85"/>',
  wick: '<rect x="26" y="34" width="12" height="20" rx="2" fill="#b77f39" stroke="#f0c875" stroke-width="2"/><path d="M32 9c5 7 9 11.5 9 17a9 9 0 1 1-18 0c0-5.5 4-10 9-17z" fill="#ffae34"/><path d="M32 16c2.5 4 4.5 6.5 4.5 9.5a4.5 4.5 0 1 1-9 0c0-3 2-5.5 4.5-9.5z" fill="#fff3b0"/>',
  flare: '<circle cx="32" cy="32" r="14" fill="#ff9d2b"/><polygon points="32,4 37,21 54,14 43,28 59,34 42,39 51,54 36,44 32,60 28,44 13,54 22,39 5,34 21,28 10,14 27,21" fill="#ffe178" opacity="0.85"/><circle cx="32" cy="32" r="7" fill="#fff"/>',
  torch: '<path d="M27 32h10l-2 24h-6l-2-24z" fill="#8b5d33" stroke="#d49e5d" stroke-width="2"/><path d="M32 8c6 8 11 12 11 19a11 11 0 1 1-22 0c0-7 5-11 11-19z" fill="#ff6b2b"/><path d="M32 15c3.5 5 6 8 6 12a6 6 0 1 1-12 0c0-4 2.5-7 6-12z" fill="#ffe169"/>',
  mirror: '<ellipse cx="32" cy="30" rx="17" ry="22" fill="#2c6f89" stroke="#f2ca6b" stroke-width="3.5"/><path d="M22 20l14-8M19 32l21-12M25 42l15-9" stroke="#b9f3ff" stroke-width="2.5" stroke-linecap="round"/>',
  horn: '<path d="M12 38c8 0 16-6 34-18v24C28 32 20 38 12 38z" fill="#cf9844" stroke="#ffe096" stroke-width="2.4"/><ellipse cx="47" cy="32" rx="4.5" ry="12" fill="#6f4719" stroke="#ffe096" stroke-width="2"/><path d="M53 24c4 4 4 12 0 16" fill="none" stroke="#85e0ff" stroke-width="2.4" stroke-linecap="round"/>',
  harpoon: '<path d="M12 52L50 14" stroke="#b7d2e0" stroke-width="4" stroke-linecap="round"/><polygon points="54,10 38,14 50,26" fill="#eef9ff"/><path d="M18 40c8-4 18 4 28-4" fill="none" stroke="#53b3cf" stroke-width="2.4" stroke-dasharray="4 3"/>',
  trim: '<path d="M16 44l14-14M16 20l14 14M30 32l18-10M30 32l18 10" stroke="#c8d6df" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="18" r="5" fill="#ffd966"/><circle cx="16" cy="20" r="4" fill="none" stroke="#c8d6df" stroke-width="2.5"/><circle cx="16" cy="44" r="4" fill="none" stroke="#c8d6df" stroke-width="2.5"/>',
  plate: '<path d="M32 8L12 16v16c0 14 8.5 21 20 25 11.5-4 20-11 20-25V16L32 8z" fill="#3a5266" stroke="#9fc1d6" stroke-width="3"/><path d="M32 16v33M20 28h24" stroke="#d8edf8" stroke-width="2.5"/>',
  prism: '<polygon points="32,10 52,48 12,48" fill="#2c708a" stroke="#9beeff" stroke-width="2.5"/><path d="M6 28l18 2M40 28l18-8M40 34l18 6" stroke="#ffe270" stroke-width="3" stroke-linecap="round"/>',
  jar: '<rect x="20" y="18" width="24" height="34" rx="5" fill="#4f2f21" stroke="#f0a84c" stroke-width="2.5"/><rect x="24" y="11" width="16" height="7" rx="2" fill="#b87e3c"/><path d="M22 36h20v12a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3V36z" fill="#ff6a2b"/>',
  bell: '<path d="M32 11a14 14 0 0 0-14 14v13l-5 8h38l-5-8V25a14 14 0 0 0-14-14z" fill="#6f8fa2" stroke="#cfe7f5" stroke-width="2.5"/><circle cx="32" cy="51" r="4.5" fill="#ffd15c"/>',
  fresnel: '<circle cx="32" cy="32" r="20" fill="none" stroke="#ffe27a" stroke-width="2.5"/><circle cx="32" cy="32" r="13" fill="none" stroke="#ffba42" stroke-width="3"/><circle cx="32" cy="32" r="6" fill="#fff6c7"/><path d="M6 32h52M32 6v52" stroke="#ffd86b" stroke-width="2" opacity="0.75"/>',
  stormglass: '<path d="M32 8L14 18v15c0 12 7.5 19 18 23 10.5-4 18-11 18-23V18L32 8z" fill="#1e5769" stroke="#6ce5f2" stroke-width="3"/><path d="M22 30l8-10-2 8h8l-8 12 2-10h-8z" fill="#d9fbff"/>',
  ignite: '<path d="M12 46c8-6 14 2 20-2s12-4 20 2v8H12v-8z" fill="#e56224"/><path d="M32 10c7 8 12 13 12 21a12 12 0 1 1-24 0c0-8 5-13 12-21z" fill="#ff8e2b"/><path d="M32 20c3.5 4.5 6 7.5 6 11.5a6 6 0 1 1-12 0c0-4 2.5-7 6-11.5z" fill="#fff099"/>',
  overdrive: '<circle cx="32" cy="34" r="16" fill="#3a231c" stroke="#ff9642" stroke-width="3"/><path d="M32 10v8M16 18l5 5M48 18l-5 5" stroke="#ffd452" stroke-width="3" stroke-linecap="round"/><path d="M33 23l-7 11h6l-2 10 8-12h-6l1-9z" fill="#ffe97d"/>',
  volley: '<path d="M10 18l44 10M10 34l44-4M10 48l44-10" stroke="#9befff" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="28" r="4" fill="#ffe270"/><circle cx="52" cy="30" r="3" fill="#ff9e3d"/><circle cx="52" cy="38" r="4" fill="#ffe270"/>',
  counterbell: '<path d="M32 14a12 12 0 0 0-12 12v12l-4 7h32l-4-7V26a12 12 0 0 0-12-12z" fill="#3d6a78" stroke="#98e9f5" stroke-width="2.5"/><path d="M11 26c-3 4-3 10 0 14M53 26c3 4 3 10 0 14" fill="none" stroke="#ffd36b" stroke-width="2.5" stroke-linecap="round"/>',
  reservoir: '<rect x="16" y="18" width="32" height="32" rx="6" fill="#5e4323" stroke="#e5b55a" stroke-width="3"/><path d="M20 34h24v12a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V34z" fill="#f0a832"/><circle cx="32" cy="24" r="5" fill="#ffe27a"/>',
  sweep: '<path d="M24 54h16l-3-26H27l-3 26z" fill="#465c6e" stroke="#b9d1e0" stroke-width="2"/><rect x="25" y="16" width="14" height="12" rx="2" fill="#ffe075"/><polygon points="39,18 62,10 62,32 39,26" fill="#ffd966" opacity="0.75"/>',
  spillway: '<path d="M8 22h48v24c-12 6-36 6-48 0V22z" fill="#2c3e4d"/><path d="M14 26c4-8 8-12 8-12s4 4 4 12M30 24c4-9 8-14 8-14s4 5 4 14M44 27c3-7 6-10 6-10s3 3 3 10" fill="#ff7d2b"/>',
  focus: '<circle cx="32" cy="32" r="19" fill="none" stroke="#7de2f0" stroke-width="2.5"/><circle cx="32" cy="32" r="10" fill="none" stroke="#ffd56b" stroke-width="2.5"/><circle cx="32" cy="32" r="4" fill="#fff"/><path d="M32 6v10M32 48v10M6 32h10M48 32h10" stroke="#7de2f0" stroke-width="2.4"/>',
  solar: '<circle cx="32" cy="32" r="14" fill="#ffc43b" stroke="#fff3b5" stroke-width="2.5"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6" stroke="#ffd966" stroke-width="3" stroke-linecap="round"/>',
  shatter: '<polygon points="12,18 34,10 52,24 44,50 18,48" fill="#52b8cf" opacity="0.45" stroke="#c8f6ff" stroke-width="2"/><path d="M34 10L28 32l16 18M12 18l16 14-10 16M52 24L28 32" stroke="#fff" stroke-width="2.2"/>',
  deluge: '<path d="M6 44c8-6 14 2 22-4s16-6 30 4v12H6V44z" fill="#ff6624"/><path d="M16 12c6 8 10 14 10 21a10 10 0 1 1-20 0c0-7 4-13 10-21zM36 8c7 9 11 16 11 23a11 11 0 1 1-22 0c0-7 4-14 11-23zM49 18c4 6 7 11 7 16a7 7 0 1 1-14 0c0-5 3-10 7-16z" fill="#ffae38"/>',
  bastion: '<path d="M12 48V22l10-8 10 8 10-8 10 8v26H12z" fill="#2c6078" stroke="#9beeff" stroke-width="3"/><path d="M22 14v34M42 14v34M12 34h40" stroke="#78d4eb" stroke-width="2"/>',
  clockwork: '<circle cx="28" cy="34" r="13" fill="none" stroke="#e5b357" stroke-width="4" stroke-dasharray="6 3"/><circle cx="28" cy="34" r="5" fill="#ffd878"/><circle cx="45" cy="21" r="8" fill="none" stroke="#9ac0d4" stroke-width="3.5" stroke-dasharray="4 3"/>',
  beacon: '<path d="M22 54l5-24h10l5 24H22z" fill="#5b6e7d"/><polygon points="32,8 42,24 22,24" fill="#ffe785"/><polygon points="4,16 26,22 26,28 4,36" fill="#ffd466" opacity="0.7"/><polygon points="60,16 38,22 38,28 60,36" fill="#ffd466" opacity="0.7"/>',
  astral: '<path d="M32 10a15 15 0 0 0-15 15v13l-5 8h40l-5-8V25a15 15 0 0 0-15-15z" fill="#32466e" stroke="#f0ca6b" stroke-width="2.5"/><circle cx="32" cy="27" r="5" fill="#ffe98a"/><circle cx="22" cy="18" r="1.5" fill="#fff"/><circle cx="43" cy="21" r="1.5" fill="#fff"/>',
  reversal: '<path d="M16 26a16 16 0 0 1 28-8M48 38a16 16 0 0 1-28 8" fill="none" stroke="#6ce5f2" stroke-width="3.5" stroke-linecap="round"/><polygon points="46,12 48,22 38,20" fill="#6ce5f2"/><polygon points="18,52 16,42 26,44" fill="#6ce5f2"/>',
};

const ENEMY_ART = {
  lurker: '<path d="M16 58c2-18 12-28 24-28s22 10 24 28l-8 6H24l-8-6z" fill="#1b4447" stroke="#53c9b7" stroke-width="2.2"/><path d="M18 44L6 22l14 10M62 44l12-22-14 10" fill="#2a6864" stroke="#76edd8" stroke-width="2.2"/><path d="M40 30c-3-10 4-16 11-16" fill="none" stroke="#62d9c6" stroke-width="2"/><circle cx="52" cy="14" r="3" fill="#ffe270"/><polygon points="30,42 36,44 31,47" fill="#9affec"/><polygon points="50,42 44,44 49,47" fill="#9affec"/><path d="M29 55l4-4 4 4 4-4 4 4 4-4 3 4" fill="none" stroke="#b9fff2" stroke-width="2" stroke-linecap="round"/>',
  leech: '<path d="M22 60c-6-14 2-32 18-38 14-5 20 6 14 14-5 7-16 4-16 12s10 10 16 12H22z" fill="#2d425c" stroke="#7ab3e0" stroke-width="2.2"/><circle cx="42" cy="27" r="3" fill="#ffca57"/><path d="M47 29l7-3M47 33l7 2" stroke="#ff9642" stroke-width="2"/>',
  bellboy: '<path d="M24 68V42a16 16 0 0 1 32 0v26H24z" fill="#4f5f66" stroke="#a6c0c9" stroke-width="2.2"/><circle cx="40" cy="30" r="13" fill="#6b5d3f" stroke="#d8b96a" stroke-width="2.5"/><rect x="33" y="25" width="14" height="8" rx="3" fill="#17242b"/><circle cx="37" cy="29" r="2" fill="#6effd8"/><circle cx="43" cy="29" r="2" fill="#6effd8"/><path d="M56 46l10 16" stroke="#b59457" stroke-width="3" stroke-linecap="round"/>',
  hound: '<path d="M16 58c6-18 14-28 24-32l12-8-3 12 11 4-10 8c3 8 0 16-6 20H16z" fill="#2f4d5e" stroke="#8ad9e8" stroke-width="2.2"/><circle cx="46" cy="31" r="2.8" fill="#d8fbff"/><path d="M10 56c8-6 18-4 28-6" stroke="#8ad9e8" stroke-width="2" opacity="0.6" fill="none"/>',
  hulk: '<path d="M14 66L18 32l14-14h16l14 14 4 34H14z" fill="#3e4b52" stroke="#90aab5" stroke-width="2.5"/><polygon points="24,18 30,8 36,20" fill="#7c96a3"/><polygon points="44,18 52,9 54,22" fill="#7c96a3"/><rect x="29" y="34" width="22" height="6" rx="2" fill="#182228"/><circle cx="35" cy="37" r="2.4" fill="#ff9e4f"/><circle cx="45" cy="37" r="2.4" fill="#ff9e4f"/>',
  wraith: '<path d="M40 24L8 12l16 20-10 14 26-8 26 8-10-14 16-20-32 12z" fill="#2c445c" stroke="#9ae5ff" stroke-width="2.2"/><circle cx="40" cy="30" r="5" fill="#182633" stroke="#9ae5ff" stroke-width="1.5"/><circle cx="38" cy="29" r="1.5" fill="#ffdf7a"/><circle cx="42" cy="29" r="1.5" fill="#ffdf7a"/>',
  warden: '<path d="M18 68V34a22 22 0 0 1 44 0v34H18z" fill="#304854" stroke="#d4a656" stroke-width="2.8"/><circle cx="40" cy="28" r="14" fill="#5e523a" stroke="#f0c869" stroke-width="2.5"/><path d="M31 28h18M40 19v18" stroke="#162128" stroke-width="3"/><circle cx="35" cy="28" r="2.2" fill="#ff6652"/><circle cx="45" cy="28" r="2.2" fill="#ff6652"/><path d="M62 24v40M55 54a7 7 0 0 0 14 0" stroke="#8ad3e8" stroke-width="3" fill="none"/>',
  choir: '<path d="M40 10a20 20 0 0 0-20 20v20l-8 12h56l-8-12V30a20 20 0 0 0-20-20z" fill="#46586b" stroke="#b9d8e8" stroke-width="2.6"/><path d="M34 24l8 12-6 10" stroke="#74f2ff" stroke-width="2.4" fill="none"/><circle cx="40" cy="65" r="5" fill="#ffd466"/>',
  wisp: '<circle cx="40" cy="40" r="14" fill="#4d6473" stroke="#99e8ff" stroke-width="2.2"/><circle cx="40" cy="40" r="6" fill="#ffd970"/><path d="M18 32c-4 5-4 11 0 16M62 32c4 5 4 11 0 16" fill="none" stroke="#99e8ff" stroke-width="2.2" stroke-linecap="round"/>',
  sovereign: '<path d="M10 72c6-16 14-24 30-24s24 8 30 24H10z" fill="#183345" stroke="#5ccbe0" stroke-width="2.4"/><path d="M22 48L26 20l14-12 14 12 4 28H22z" fill="#23485e" stroke="#f2ca6b" stroke-width="2.5"/><path d="M24 20l6-10 10 6 10-6 6 10" fill="none" stroke="#ffd86b" stroke-width="2.8"/><circle cx="34" cy="31" r="3.2" fill="#ff7d54"/><circle cx="46" cy="31" r="3.2" fill="#ff7d54"/><path d="M14 34c8-6 14 2 18-4M66 34c-8-6-14 2-18-4" stroke="#76e8ff" stroke-width="2.4" fill="none"/>',
};

export function iconSvg(key, cls = 'ico') {
  return svg('0 0 24 24', UI_PATHS[key] || UI_PATHS.luminance, cls);
}

export function mapNodeIcon(type, cls = 'node-ico') {
  return svg('0 0 24 24', MAP_NODE_PATHS[type] || MAP_NODE_PATHS.battle, cls);
}

export function relicIconSvg(key, cls = 'relic-ico') {
  return svg('0 0 24 24', RELIC_PATHS[key] || RELIC_PATHS.lighter, cls);
}

export function cardArtSvg(key, cls = 'card-art-svg') {
  return svg('0 0 64 64', CARD_ART[key] || CARD_ART.beam, cls);
}

export function enemyArtSvg(key, phase = 1, cls = 'enemy-art-svg') {
  const aura =
    phase === 2
      ? '<circle cx="40" cy="38" r="34" fill="rgba(255,108,64,0.18)" stroke="#ff8e53" stroke-width="2" stroke-dasharray="5 4"/>'
      : '';
  return svg('0 0 80 76', aura + (ENEMY_ART[key] || ENEMY_ART.lurker), cls);
}

export function keeperArtSvg() {
  return svg(
    '0 0 80 86',
    `<path d="M16 82l8-36 16-8 16 8 8 36H16z" fill="#233748" stroke="#6aa5bf" stroke-width="2.2"/>
     <circle cx="40" cy="24" r="10" fill="#2c4457" stroke="#c9b489" stroke-width="2"/>
     <path d="M27 20l13-11 13 11H27z" fill="#8f6731" stroke="#f0cb78" stroke-width="1.8"/>
     <path d="M54 44h12v14H54z" fill="#ffe073" stroke="#d49539" stroke-width="2"/>
     <circle cx="60" cy="51" r="11" fill="#ffd966" opacity="0.22"/>`,
    'keeper-art-svg',
  );
}

export function lighthouseBackdropSvg() {
  return svg(
    '0 0 400 260',
    `<defs>
       <linearGradient id="beamGrad" x1="0%" y1="50%" x2="100%" y2="25%">
         <stop offset="0%" stop-color="#ffe88a" stop-opacity="0.34"/>
         <stop offset="100%" stop-color="#ffe88a" stop-opacity="0"/>
       </linearGradient>
     </defs>
     <polygon points="108,58 400,6 400,118" fill="url(#beamGrad)"/>
     <polygon points="92,58 0,24 0,94" fill="url(#beamGrad)" opacity="0.55"/>
     <path d="M74 250L86 68h28l12 182H74z" fill="#13222e" stroke="#2f4d63" stroke-width="1.5"/>
     <rect x="82" y="48" width="36" height="20" rx="2" fill="#203747" stroke="#f0c76b" stroke-width="1.5"/>
     <circle cx="100" cy="58" r="7" fill="#ffe682"/>
     <path d="M84 48l16-14 16 14H84z" fill="#2b4559" stroke="#f0c76b" stroke-width="1.4"/>`,
    'bg-lighthouse-svg',
  );
}
