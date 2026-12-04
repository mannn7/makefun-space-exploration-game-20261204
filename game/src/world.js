// world.js — the KEPLER-442b star system: one named star, nine named planets and
// three named survey sites, each with its resource, tonnage and ark-fuel value.
// Positions are fixed in the 1280x800 map so every screenshot is deterministic.
export const MAP_WIDTH = 1280;
export const MAP_HEIGHT = 800;
export const STAR = { name: 'KEPLER-442', x: 640, y: 430, radius: 44 };
export const DAY_SECONDS = 45;
export const MISSION_DAYS = 7;
export const ARK_TARGET = 100;

/** One surveyable body: a planet or a deep-space site. */
export const BODIES = [
  { id: 'vesk', name: 'VESK', kind: 'planet', x: 400, y: 215, radius: 30, color: '#7fd4ff', resource: 'WATER ICE', tons: 40, ark: 12, blurb: 'Glacier fields under a thin nitrogen sky. Refines to fuel.' },
  { id: 'tallo', name: 'TALLO', kind: 'planet', x: 815, y: 180, radius: 34, color: '#c98f5a', resource: 'IRON ORE', tons: 55, ark: 8, blurb: 'Rust-red highlands, rich in magnetite seams.' },
  { id: 'meridian', name: 'MERIDIAN DEEP', kind: 'planet', x: 950, y: 490, radius: 26, color: '#b78cff', resource: 'HELIUM-3', tons: 30, ark: 14, blurb: 'Storm-wrapped gas giant. He-3 skims the cloud tops.' },
  { id: 'kestrel', name: 'KESTREL-3', kind: 'planet', x: 360, y: 560, radius: 24, color: '#9fe08a', resource: 'ARTEFACT', tons: 1, ark: 10, blurb: 'A dead ring station, older than the ark itself.' },
  { id: 'orrin', name: 'ORRIN', kind: 'planet', x: 700, y: 645, radius: 28, color: '#7fd4ff', resource: 'WATER ICE', tons: 35, ark: 12, blurb: 'Frozen ocean world. Ice drills run hot here.' },
  { id: 'halcyon', name: 'HALCYON', kind: 'planet', x: 545, y: 300, radius: 22, color: '#ffd27f', resource: 'HELIUM-3', tons: 28, ark: 14, blurb: 'A hot Neptune with a glowing He-3 halo.' },
  { id: 'pyre', name: 'PYRE', kind: 'planet', x: 880, y: 665, radius: 32, color: '#ff7a5c', resource: 'SULFUR', tons: 48, ark: 7, blurb: 'Volcanic plains vent yellow sulfur plumes.' },
  { id: 'nix', name: 'NIX', kind: 'planet', x: 345, y: 385, radius: 20, color: '#cfe8ff', resource: 'WATER ICE', tons: 25, ark: 12, blurb: 'A cold dwarf world of pure blue ice.' },
  { id: 'velmora', name: 'VELMORA', kind: 'planet', x: 985, y: 300, radius: 26, color: '#8affd1', resource: 'ARTEFACT', tons: 1, ark: 10, blurb: 'Monolith field broadcasting a slow prime-number pulse.' },
  { id: 'derelict', name: 'DERELICT FREIGHTER', kind: 'site', x: 450, y: 700, radius: 14, color: '#e8e8e8', resource: 'SALVAGE', tons: 18, ark: 9, blurb: 'A drifting freighter, holds still warm.' },
  { id: 'ikaros', name: 'COMET IKAROS', kind: 'site', x: 905, y: 120, radius: 14, color: '#aee6ff', resource: 'COMET ICE', tons: 22, ark: 8, blurb: 'A long-period comet shedding bright ice.' },
  { id: 'anomaly', name: 'SIGNAL ANOMALY', kind: 'site', x: 640, y: 150, radius: 14, color: '#ff9df5', resource: 'SIGNAL', tons: 1, ark: 11, blurb: 'A repeating signal from empty space. It answers back.' },
];

export const TOTAL_DISCOVERIES = BODIES.length;

/** Distance in gigametres between two map points (1 px = 0.02 Gm). */
export function distanceGm(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay) * 0.02;
}

/** Fuel a straight burn to a target costs, from the ship's current spot. */
export function fuelCostTo(ax, ay, bx, by) {
  return Math.max(1, Math.round(distanceGm(ax, ay, bx, by) * 1.6));
}

/** The body with this id, or undefined. */
export function bodyById(id) {
  return BODIES.find((b) => b.id === id);
}

/** Deterministic starfield: 170 stars, fixed by a seeded shuffle of positions. */
export function buildStarfield() {
  const stars = [];
  let seed = 442;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 170; i += 1) {
    stars.push({ x: rnd() * MAP_WIDTH, y: rnd() * MAP_HEIGHT, r: 0.6 + rnd() * 1.6, a: 0.25 + rnd() * 0.75, tw: rnd() * Math.PI * 2 });
  }
  return stars;
}
