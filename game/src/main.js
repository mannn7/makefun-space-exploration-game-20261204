// main.js — KEPLER-442b: the game loop, the state machine (menu → play →
// verdict), the mission clock and the win/lose rules. One frame per
// requestAnimationFrame, fixed-step physics, no network, no storage.
import { MAP_WIDTH, MAP_HEIGHT, DAY_SECONDS, MISSION_DAYS, ARK_TARGET, BODIES, buildStarfield } from './world.js';
import { createShip, stepShip, brakeShip, SCAN_FUEL_COST } from './ship.js';
import { createScan, stepScan, applyDiscovery } from './scan.js';
import { createLog } from './log.js';
import { drawFrame } from './render.js';
import { createInput, bindInput, courseThrust } from './input.js';
import { createAudio, blip, sfxDiscovery, sfxVerdict, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = MAP_WIDTH;
canvas.height = MAP_HEIGHT;

const NEBULAE = [
  { x: 300, y: 150, r: 230, color: 'rgba(80,40,140,0.20)' },
  { x: 1010, y: 660, r: 260, color: 'rgba(20,90,120,0.18)' },
  { x: 960, y: 120, r: 180, color: 'rgba(140,50,80,0.14)' },
];

/** A fresh mission: full tank, day 1, empty log, skiff at the launch point. */
function createState() {
  return {
    screen: 'menu',
    time: 0,
    elapsed: 0,
    day: 1,
    dayFrac: 0,
    arkFuel: 0,
    cargo: {},
    scanned: new Set(),
    visited: new Set(),
    ship: createShip(),
    scan: createScan(),
    log: createLog(),
    stars: buildStarfield(),
    nebulae: NEBULAE,
    audio: createAudio(),
    input: createInput(),
    frozen: false,
    strandedTimer: 0,
  };
}

let state = createState();

/** Restart from scratch, back at the menu. The input object is kept: the
 * keyboard and mouse listeners close over it, so replacing it would deafen
 * the game after the first restart. */
function restart() {
  const audio = state.audio;
  const input = state.input;
  state = createState();
  state.audio = audio;
  state.input = input;
  input.course = null;
  input.scan = false;
  input.up = input.down = input.left = input.right = input.brake = false;
}

/** Leave the menu and start the mission clock. */
function launch() {
  if (state.screen !== 'menu') return;
  state.screen = 'play';
  blip(state.audio, 660, 0.15, 'sine', 0.08);
}

/** End the mission: verdict screen, win when the ark is full. */
function endMission() {
  state.screen = 'verdict';
  sfxVerdict(state.audio, state.arkFuel >= ARK_TARGET);
}

/** One play step: clock, thrust, scan, win/lose checks. */
function stepPlay(dt) {
  state.elapsed += dt;
  state.day = Math.min(MISSION_DAYS, 1 + Math.floor(state.elapsed / DAY_SECONDS));
  state.dayFrac = (state.elapsed % DAY_SECONDS) / DAY_SECONDS;
  courseThrust(state.input, state.ship);
  stepShip(state.ship, state.input, dt);
  if (state.input.brake) {
    brakeShip(state.ship);
    state.input.brake = false;
  }
  stepScan(state.scan, state.ship, BODIES, state.scanned, dt, state.input.scan);
  if (state.scan.justCompleted) {
    const body = state.scan.justCompleted;
    state.scan.justCompleted = null;
    state.ship.fuel = Math.max(0, state.ship.fuel - SCAN_FUEL_COST);
    applyDiscovery(state, body, state.day);
    sfxDiscovery(state.audio);
    if (state.arkFuel >= ARK_TARGET) {
      endMission();
      return;
    }
  }
  if (state.elapsed >= MISSION_DAYS * DAY_SECONDS) {
    endMission();
    return;
  }
  if (state.ship.fuel <= 0) {
    state.strandedTimer += dt;
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    if (state.strandedTimer > 4 && speed < 10 && state.scan.card === null) endMission();
  } else {
    state.strandedTimer = 0;
  }
}

let last = performance.now();
let tickCount = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  state.time += dt;
  if (!state.frozen && state.screen === 'play') stepPlay(dt);
  drawFrame(ctx, state);
  tickCount += 1;
  if (tickCount === 2) window.__gameReady = true;
  requestAnimationFrame(frame);
}

bindInput(canvas, state.input, {
  launch,
  restart,
  toggleMute: () => toggleMute(state.audio),
  click: (x, y) => {
    if (state.screen === 'menu') {
      launch();
      return;
    }
    if (state.screen === 'verdict') {
      restart();
      return;
    }
    // Clicking a body in scan range starts a scan; anywhere else sets a course.
    const target = state.scan.target;
    if (target !== null && Math.hypot(target.x - x, target.y - y) < target.radius + 40) {
      state.input.scan = true;
      return;
    }
    state.input.course = { x, y };
  },
});

// Screenshot mode: ?shot=cover|scan|fuel|verdict stages a frozen scene.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot !== null) stageShot(shot, state);

requestAnimationFrame(frame);
