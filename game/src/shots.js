// shots.js — the four screenshot scenes behind ?shot=cover|scan|fuel|verdict.
// Each one builds a real mid-game state from the same rules a player reaches
// (real log entries, real cargo, real fuel math), then freezes it, so the
// frame is what a genuine game looks like at that moment.
import { BODIES, bodyById, DAY_SECONDS } from './world.js';
import { applyDiscovery } from './scan.js';

/** Seed the log with these bodies, in order, on the given days. */
function seedLog(state, ids, days) {
  ids.forEach((id, i) => applyDiscovery(state, bodyById(id), days[i] ?? 1));
}

/** Park the ship mid-route with a visible engine trail behind it. */
function parkShip(state, x, y, vx, vy, angle) {
  state.ship.x = x;
  state.ship.y = y;
  state.ship.vx = vx;
  state.ship.vy = vy;
  state.ship.angle = angle;
  state.ship.thrusting = true;
  state.ship.trail = [];
  for (let i = 0; i < 40; i += 1) {
    state.ship.trail.push({ x: x - vx * 0.02 * i, y: y - vy * 0.02 * i, life: 1 - i / 45 });
  }
}

/**
 * Put `state` into the named scene and freeze it. Any other name stages the
 * cover. Fuel is set AFTER seeding the log, because ice scans refine fuel
 * back — setting it first would be overwritten by the refines.
 */
export function stageShot(name, state) {
  state.frozen = true;
  state.time = 12;
  if (name === 'scan') {
    state.screen = 'play';
    state.elapsed = 1.4 * DAY_SECONDS;
    state.day = 2;
    state.dayFrac = 0.4;
    // VESK is the fifth discovery: its card is open as LOG #05/12.
    seedLog(state, ['nix', 'tallo', 'halcyon', 'kestrel', 'vesk'], [1, 1, 2, 2, 2]);
    state.ship.fuel = 71;
    parkShip(state, 462, 235, -40, 18, Math.PI * 0.85);
    state.scan.card = bodyById('vesk');
    state.scan.cardTimer = 999;
    state.scan.progress = 1;
    return;
  }
  if (name === 'fuel') {
    state.screen = 'play';
    state.elapsed = 5.8 * DAY_SECONDS;
    state.day = 6;
    state.dayFrac = 0.8;
    // Eight logs in, 91% ark fuel — one more run from home, but the tank is nearly dry.
    seedLog(state, ['vesk', 'nix', 'orrin', 'tallo', 'halcyon', 'meridian', 'kestrel', 'derelict'], [1, 1, 2, 2, 3, 4, 5, 5]);
    state.ship.fuel = 18;
    // Parked well clear of the star's own label, between the two remaining
    // runs: the anomaly above, PYRE below-right — each about 11–13 fuel
    // away from 18 left, so only one can be flown.
    parkShip(state, 560, 540, 12, -8, -Math.PI / 2);
    state.ship.thrusting = false;
    return;
  }
  if (name === 'verdict') {
    state.screen = 'verdict';
    state.elapsed = 6.4 * DAY_SECONDS;
    state.day = 7;
    state.dayFrac = 0.4;
    seedLog(state, BODIES.map((b) => b.id), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
    state.ship.fuel = 23;
    return;
  }
  // Cover: day 3, mid-flight between VESK and MERIDIAN DEEP, six logs in.
  state.screen = 'play';
  state.elapsed = 2.4 * DAY_SECONDS;
  state.day = 3;
  state.dayFrac = 0.4;
  seedLog(state, ['vesk', 'nix', 'tallo', 'halcyon', 'kestrel', 'orrin'], [1, 1, 2, 2, 2, 3]);
  state.ship.fuel = 64;
  parkShip(state, 560, 470, 90, -40, -0.42);
}
