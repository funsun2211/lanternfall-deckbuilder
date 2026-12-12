// Seeded branching lighthouse map generator (9 floors up to the Storm Crown boss).
import { pick, shuffle } from './random.js';

export const TOTAL_FLOORS = 9;

export const ROOM_META = {
  battle: { label: 'Battle', short: 'Foe' },
  elite: { label: 'Elite', short: 'Elite' },
  rest: { label: 'Hearth', short: 'Rest' },
  shop: { label: 'Smuggler', short: 'Shop' },
  event: { label: 'Event', short: 'Event' },
  boss: { label: 'Storm Crown', short: 'Boss' },
};

const FLOOR_TEMPLATES = [
  ['battle', 'battle', 'battle'],
  ['battle', 'event', 'battle'],
  ['battle', 'event', 'shop', 'battle'],
  ['elite', 'battle', 'event', 'elite'],
  ['rest', 'battle', 'shop', 'rest'],
  ['battle', 'elite', 'event', 'battle'],
  ['battle', 'shop', 'elite', 'event'],
  ['rest', 'rest', 'rest'],
  ['boss'],
];

const COL_X = {
  1: [0.5],
  3: [0.22, 0.5, 0.78],
  4: [0.16, 0.39, 0.61, 0.84],
};

/** Generate a connected, non-crossing branching map DAG from Floor 1 to Floor 9. */
export function generateMap(rng) {
  const floors = [];
  let nodeId = 1;

  for (let f = 0; f < TOTAL_FLOORS; f += 1) {
    const rawTypes = FLOOR_TEMPLATES[f];
    const types = f >= 1 && f <= 6 ? shuffle(rng, rawTypes) : rawTypes.slice();
    const xs = COL_X[types.length];
    const row = types.map((type, col) => ({
      id: `n${nodeId++}`,
      floor: f + 1,
      col,
      x: xs[col],
      y: 0.90 - (f / (TOTAL_FLOORS - 1)) * 0.80,
      type,
      next: [],
      prev: [],
    }));
    floors.push(row);
  }

  // Connect adjacent rows cleanly without edge crossings.
  for (let f = 0; f < TOTAL_FLOORS - 1; f += 1) {
    const cur = floors[f];
    const nxt = floors[f + 1];
    if (nxt.length === 1) {
      for (const a of cur) {
        a.next.push(nxt[0].id);
        nxt[0].prev.push(a.id);
      }
      continue;
    }

    let lastTarget = 0;
    for (let i = 0; i < cur.length; i += 1) {
      const a = cur[i];
      const maxReach = Math.min(
        nxt.length - 1,
        Math.round(((i + 1) / cur.length) * (nxt.length - 1)),
      );
      const minReach = Math.max(lastTarget, Math.floor((i / cur.length) * (nxt.length - 1)));
      const primary = Math.min(nxt.length - 1, Math.max(minReach, Math.min(maxReach, lastTarget + (rng() < 0.5 ? 0 : 1))));
      linkNodes(a, nxt[primary]);
      if (primary + 1 < nxt.length && rng() < 0.48 && (i === cur.length - 1 || primary + 1 <= maxReach + 1)) {
        linkNodes(a, nxt[primary + 1]);
        lastTarget = primary + 1;
      } else {
        lastTarget = primary;
      }
    }

    // Guarantee every node in `nxt` has an incoming edge without crossing existing links.
    for (let j = 0; j < nxt.length; j += 1) {
      if (nxt[j].prev.length > 0) continue;
      const ratio = j / Math.max(1, nxt.length - 1);
      const bestIdx = Math.min(cur.length - 1, Math.round(ratio * (cur.length - 1)));
      linkNodes(cur[bestIdx], nxt[j]);
    }
  }

  const byId = new Map();
  for (const row of floors) {
    for (const node of row) byId.set(node.id, node);
  }
  return { floors, byId };
}

function linkNodes(from, to) {
  if (!from.next.includes(to.id)) from.next.push(to.id);
  if (!to.prev.includes(from.id)) to.prev.push(from.id);
}

/** Return the set of node ids currently selectable on the map. */
export function getReachableNodeIds(map, currentNodeId) {
  if (!currentNodeId) {
    return new Set(map.floors[0].map((n) => n.id));
  }
  const current = map.byId.get(currentNodeId);
  return new Set(current ? current.next : []);
}

/** Pick an unvisited event id from the catalog for an Event room. */
export function pickUnusedEventId(rng, eventIds, seenEventIds) {
  const unseen = eventIds.filter((id) => !seenEventIds.includes(id));
  return pick(rng, unseen.length > 0 ? unseen : eventIds);
}
