// ship.js — the survey skiff: thrust, drift, fuel burn and the engine trail.
// Fuel is the mission clock in disguise: every burn spends it, every ice scan
// refines some of it back.
export const SHIP_START = { x: 640, y: 620, angle: -Math.PI / 2 };
export const THRUST_ACCEL = 170;
export const MAX_SPEED = 250;
export const DRAG = 0.35;
export const BURN_PER_SECOND = 9;
export const SCAN_FUEL_COST = 4;
export const ICE_REFINE_FUEL = 10;

/** A fresh ship at the ark-side launch point. */
export function createShip() {
  return {
    x: SHIP_START.x,
    y: SHIP_START.y,
    vx: 0,
    vy: 0,
    angle: SHIP_START.angle,
    fuel: 100,
    thrusting: false,
    trail: [],
  };
}

/** Step the ship one frame. `thrust` is -1/0/1 per axis from input; returns fuel burned. */
export function stepShip(ship, input, dt) {
  let burned = 0;
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  ship.thrusting = ax !== 0 || ay !== 0;
  if (ship.thrusting && ship.fuel > 0) {
    const len = Math.hypot(ax, ay) || 1;
    ship.vx += (ax / len) * THRUST_ACCEL * dt;
    ship.vy += (ay / len) * THRUST_ACCEL * dt;
    ship.angle = Math.atan2(ay, ax);
    burned = BURN_PER_SECOND * dt;
    ship.fuel = Math.max(0, ship.fuel - burned);
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.vx *= Math.pow(1 - DRAG, dt * 60 * 0.016);
  ship.vy *= Math.pow(1 - DRAG, dt * 60 * 0.016);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(14, Math.min(1266, ship.x));
  ship.y = Math.max(74, Math.min(786, ship.y));
  if (ship.thrusting && ship.fuel > 0) {
    ship.trail.push({ x: ship.x, y: ship.y, life: 1 });
  }
  for (const p of ship.trail) p.life -= dt * 1.6;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  if (ship.trail.length > 60) ship.trail.splice(0, ship.trail.length - 60);
  return burned;
}

/** Hard brake: kills velocity at a small fuel price. Returns fuel spent. */
export function brakeShip(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed < 5 || ship.fuel <= 0) return 0;
  ship.vx *= 0.25;
  ship.vy *= 0.25;
  const cost = Math.min(ship.fuel, 1.5);
  ship.fuel -= cost;
  return cost;
}

/** The ship's speed in km/s for the HUD (1 px/s = 0.4 km/s). */
export function shipSpeedKms(ship) {
  return Math.hypot(ship.vx, ship.vy) * 0.4;
}
