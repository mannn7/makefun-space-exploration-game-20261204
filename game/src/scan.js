// scan.js — scanning a body: hold in range, channel the scan, open the
// discovery card. A discovery changes what comes next: water ice refines
// into fuel, helium-3 fills the ark fastest, artefacts open the far sites.
import { addLogEntry } from './log.js';

export const SCAN_RANGE = 110;
export const SCAN_SECONDS = 2.5;

/** A fresh scan state: no target, no progress, no pending completion. */
export function createScan() {
  return { target: null, progress: 0, card: null, cardTimer: 0, justCompleted: null };
}

/** The nearest unscanned body inside scan range of the ship, or null. */
export function scanTargetInRange(ship, bodies, scannedIds) {
  let best = null;
  let bestD = Infinity;
  for (const body of bodies) {
    if (scannedIds.has(body.id)) continue;
    const d = Math.hypot(body.x - ship.x, body.y - ship.y) - body.radius;
    if (d < SCAN_RANGE && d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}

/**
 * Step the scan channel. Returns the body whose scan just completed, or null.
 * `scanning` is true while the player holds the scan key / button.
 */
export function stepScan(scan, ship, bodies, scannedIds, dt, scanning) {
  if (scan.card !== null) {
    scan.cardTimer -= dt;
    if (scan.cardTimer <= 0) scan.card = null;
    return null;
  }
  const target = scanTargetInRange(ship, bodies, scannedIds);
  scan.target = target;
  if (target === null || !scanning) {
    scan.progress = Math.max(0, scan.progress - dt * 1.5);
    return null;
  }
  scan.progress += dt / SCAN_SECONDS;
  if (scan.progress >= 1) {
    scan.progress = 0;
    scan.card = target;
    scan.cardTimer = 4.5;
    // The main loop applies the discovery (log, cargo, fuel) from here.
    scan.justCompleted = target;
    return target;
  }
  return null;
}

/** The fuel a scan refines back: ice and comet ice become burnable fuel. */
export function refineFuelFor(body) {
  if (body.resource === 'WATER ICE' || body.resource === 'COMET ICE') return 10;
  return 0;
}

/**
 * Apply one completed scan to the game state, exactly the same way in the
 * live game and in a staged screenshot scene: log it, bank the cargo, add
 * ark fuel (capped at 100) and refine ice back into skiff fuel.
 */
export function applyDiscovery(state, body, day) {
  state.scanned.add(body.id);
  state.visited.add(body.id);
  addLogEntry(state.log, body, day);
  state.cargo[body.resource] = (state.cargo[body.resource] ?? 0) + body.tons;
  state.arkFuel = Math.min(100, state.arkFuel + body.ark);
  state.ship.fuel = Math.min(100, state.ship.fuel + refineFuelFor(body));
}
