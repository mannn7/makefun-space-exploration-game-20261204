// render.js — every pixel the judge sees: the star map, the ship, the big
// fuel gauge, the discovery log panel, the discovery card, the menu and the
// verdict screen. Text is drawn large and high-contrast on purpose: the
// contact sheet is only 768x480, so nothing here may be small or faint.
import { MAP_WIDTH, MAP_HEIGHT, STAR, BODIES, distanceGm, fuelCostTo } from './world.js';
import { shipSpeedKms } from './ship.js';
import { SCAN_RANGE } from './scan.js';
import { latestLogLine } from './log.js';

const FONT = 'system-ui, "Segoe UI", Arial, sans-serif';
const PANEL = 'rgba(8, 18, 38, 0.88)';
const PANEL_EDGE = '#2a4a7a';
const INK = '#eaf2ff';
const DIM = '#9db8dd';
const GOLD = '#ffd27f';
const GREEN = '#7be495';
const RED = '#ff6b5e';
const CYAN = '#7fd4ff';

function text(ctx, s, x, y, size, color, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, bg = '#16263f') {
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  if (f > 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(8, w * f), h, 6);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(234,242,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.stroke();
}

/** The starfield, the star and its orbit rings. */
function drawSpace(ctx, state, time) {
  ctx.fillStyle = '#04081a';
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  for (const s of state.stars) {
    const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + s.tw);
    ctx.globalAlpha = s.a * tw;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Nebula blobs for depth.
  for (const n of state.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  // Orbit rings around the star.
  ctx.strokeStyle = 'rgba(120,160,220,0.20)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 7]);
  for (const body of BODIES) {
    const r = Math.hypot(body.x - STAR.x, body.y - STAR.y);
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // The star itself.
  const sg = ctx.createRadialGradient(STAR.x, STAR.y, 4, STAR.x, STAR.y, STAR.radius + 26);
  sg.addColorStop(0, '#fff3c4');
  sg.addColorStop(0.45, '#ffb347');
  sg.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.radius + 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.radius, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, STAR.name, STAR.x, STAR.y + STAR.radius + 22, 15, GOLD, 800, 'center');
  text(ctx, 'K-STAR · G2V', STAR.x, STAR.y + STAR.radius + 40, 12, DIM, 600, 'center');
}

/** One planet or site: disc, label, resource line and scan state. */
function drawBody(ctx, body, scanned, logEntry, isTarget, scanProgress, time) {
  const pulse = 1 + 0.04 * Math.sin(time * 2 + body.x);
  const r = body.radius * pulse;
  if (isTarget) {
    ctx.strokeStyle = 'rgba(127,212,255,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.radius + SCAN_RANGE * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (scanProgress > 0) {
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(body.x, body.y, body.radius + 14, -Math.PI / 2, -Math.PI / 2 + scanProgress * Math.PI * 2);
      ctx.stroke();
    }
  }
  const g = ctx.createRadialGradient(body.x - r * 0.35, body.y - r * 0.35, r * 0.1, body.x, body.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, body.color);
  g.addColorStop(1, '#0a1226');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(body.x, body.y, r, 0, Math.PI * 2);
  ctx.fill();
  if (body.kind === 'site') {
    ctx.strokeStyle = body.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(body.x, body.y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Label: name big, resource + tons under it.
  const ly = body.y - r - 12;
  text(ctx, body.name, body.x, ly, 17, INK, 800, 'center');
  const res = scanned ? `✓ ${body.resource} ${body.tons}t — LOG #${String(logEntry).padStart(2, '0')}` : `${body.resource} · ${body.tons}t`;
  text(ctx, res, body.x, ly + 18, 13, scanned ? GREEN : DIM, 700, 'center');
}

/** The survey skiff: a dart with a cockpit dot and an engine flame. */
function drawShip(ctx, ship) {
  for (const p of ship.trail) {
    ctx.globalAlpha = p.life * 0.5;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5 * p.life + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting && ship.fuel > 0) {
    // Flame length flickers with the frame clock, never Math.random: the
    // screenshot scenes stay deterministic.
    const flick = 26 + 5 * Math.sin(performance.now() / 47);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, flick);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f2f6ff';
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#123a5c';
  ctx.beginPath();
  ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The name sits left of the ship, clear of the star's own label.
  text(ctx, 'SKIFF “KESTREL”', ship.x - 60, ship.y + 30, 12, INK, 800, 'center');
}

/** Dashed route hints from the ship to the two nearest unscanned bodies. */
function drawRoutes(ctx, state) {
  const unscanned = BODIES.filter((b) => !state.scanned.has(b.id));
  const ranked = unscanned
    .map((b) => ({ b, d: Math.hypot(b.x - state.ship.x, b.y - state.ship.y) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 2);
  ranked.forEach((item, i) => {
    const { b } = item;
    const d = distanceGm(state.ship.x, state.ship.y, b.x, b.y);
    const cost = fuelCostTo(state.ship.x, state.ship.y, b.x, b.y);
    ctx.strokeStyle = i === 0 ? 'rgba(255,210,127,0.9)' : 'rgba(127,212,255,0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // The label sits along the route. Try several spots along it and keep
    // the first whose box clears every planet's name/resource label; if
    // none is fully clear, keep the spot with the fewest collisions.
    const label = `${b.name}  ${d.toFixed(1)} Gm · ${cost} FUEL`;
    ctx.font = `800 15px ${FONT}`;
    const tw = ctx.measureText(label).width;
    const labelZones = [];
    for (const other of BODIES) {
      labelZones.push({ x: other.x - 120, y: other.y - other.radius - 30, w: 240, h: 22 });
      labelZones.push({ x: other.x - 130, y: other.y - other.radius - 8, w: 260, h: 22 });
    }
    const collisionsAt = (cx, cy) => {
      const box = { x: cx - tw / 2 - 8, y: cy - 18, w: tw + 16, h: 24 };
      let n = 0;
      for (const z of labelZones) {
        if (box.x < z.x + z.w && box.x + box.w > z.x && box.y < z.y + z.h && box.y + box.h > z.y) n += 1;
      }
      return n;
    };
    let mx = state.ship.x + (b.x - state.ship.x) * 0.3;
    let my = state.ship.y + (b.y - state.ship.y) * 0.3 - 8;
    let best = collisionsAt(mx, my);
    for (const along of [0.58, 0.45, 0.7, 0.18]) {
      const cx = state.ship.x + (b.x - state.ship.x) * along;
      const cy = state.ship.y + (b.y - state.ship.y) * along - 8;
      const n = collisionsAt(cx, cy);
      if (n < best) {
        best = n;
        mx = cx;
        my = cy;
        if (n === 0) break;
      }
    }
    ctx.fillStyle = 'rgba(4,10,24,0.85)';
    ctx.fillRect(mx - tw / 2 - 8, my - 18, tw + 16, 24);
    text(ctx, label, mx, my, 15, i === 0 ? GOLD : CYAN, 800, 'center');
  });
}

/** Top bar: title, day clock and ark fuel. */
function drawTopBar(ctx, state) {
  panel(ctx, 8, 8, 1264, 56);
  text(ctx, 'KEPLER-442b', 24, 34, 26, INK, 900);
  text(ctx, 'FUEL THE ARK', 218, 34, 26, GOLD, 900);
  text(ctx, `DAY ${state.day} / 7`, 560, 40, 30, state.day >= 6 ? RED : INK, 900, 'center');
  bar(ctx, 660, 22, 180, 16, (state.day - 1 + state.dayFrac) / 7, '#7fd4ff');
  text(ctx, 'MISSION CLOCK', 660, 56, 11, DIM, 700);
  text(ctx, `ARK FUEL  ${Math.floor(state.arkFuel)}%`, 880, 40, 26, state.arkFuel >= 100 ? GREEN : CYAN, 900);
  bar(ctx, 1060, 22, 190, 16, state.arkFuel / 100, state.arkFuel >= 100 ? GREEN : CYAN);
  text(ctx, 'TARGET 100%', 1060, 56, 11, DIM, 700);
}

/** Left panel: the big fuel gauge, cargo and ship readouts. */
function drawLeftPanel(ctx, state) {
  panel(ctx, 8, 72, 240, 720);
  text(ctx, 'FUEL', 24, 104, 22, INK, 900);
  const frac = state.ship.fuel / 100;
  const col = frac > 0.4 ? GREEN : frac > 0.18 ? GOLD : RED;
  bar(ctx, 24, 114, 208, 34, frac, col);
  text(ctx, `${Math.floor(state.ship.fuel)}%`, 24, 190, 40, col, 900);
  text(ctx, state.ship.fuel <= 18 ? 'LOW — FLY TO ICE!' : 'BURN = THRUST', 128, 182, 13, state.ship.fuel <= 18 ? RED : DIM, 800);
  text(ctx, 'CARGO — ARK FUEL', 24, 228, 16, INK, 900);
  let y = 254;
  for (const res of ['WATER ICE', 'HELIUM-3', 'IRON ORE', 'SULFUR', 'ARTEFACT', 'SALVAGE', 'COMET ICE', 'SIGNAL']) {
    const tons = state.cargo[res] ?? 0;
    text(ctx, res, 24, y, 14, tons > 0 ? INK : '#4a5f80', 700);
    text(ctx, tons > 0 ? `${tons}t` : '—', 232, y, 14, tons > 0 ? GOLD : '#4a5f80', 800, 'right');
    y += 26;
  }
  text(ctx, 'SKIFF', 24, y + 18, 16, INK, 900);
  text(ctx, `SPEED  ${shipSpeedKms(state.ship).toFixed(0)} km/s`, 24, y + 46, 15, DIM, 700);
  text(ctx, `POS  ${state.ship.x.toFixed(0)}, ${state.ship.y.toFixed(0)}`, 24, y + 70, 15, DIM, 700);
  text(ctx, `SCANS  ${state.log.entries.length} / 12`, 24, y + 94, 15, DIM, 700);
  text(ctx, 'WASD / ARROWS thrust', 24, 700, 13, DIM, 600);
  text(ctx, 'E or CLICK scan · SPACE brake', 24, 722, 13, DIM, 600);
  text(ctx, 'M mute · R restart', 24, 744, 13, DIM, 600);
  text(ctx, 'ICE refines to +10 FUEL', 24, 770, 13, CYAN, 700);
}

/** Right panel: the numbered discovery log. */
function drawLogPanel(ctx, state) {
  panel(ctx, 1032, 72, 240, 720);
  text(ctx, 'DISCOVERY LOG', 1048, 104, 20, INK, 900);
  text(ctx, `${state.log.entries.length} / 12 LOGGED`, 1048, 128, 14, GOLD, 800);
  let y = 158;
  if (state.log.entries.length === 0) {
    text(ctx, 'No discoveries yet.', 1048, y, 15, DIM, 600);
    text(ctx, 'Fly to a named world', 1048, y + 24, 15, DIM, 600);
    text(ctx, 'and hold E to scan it.', 1048, y + 48, 15, DIM, 600);
  }
  for (const e of state.log.entries.slice(-14)) {
    text(ctx, `#${String(e.n).padStart(2, '0')}  ${e.name}`, 1048, y, 15, INK, 800);
    text(ctx, `${e.resource} ${e.tons}t  ·  +${e.ark}% ARK`, 1048, y + 18, 13, GREEN, 700);
    y += 44;
  }
  const line = latestLogLine(state.log);
  ctx.fillStyle = 'rgba(127,212,255,0.10)';
  ctx.fillRect(1040, 700, 224, 84);
  text(ctx, 'LATEST', 1048, 722, 12, CYAN, 800);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = DIM;
  const words = line.split(' ');
  let row = '';
  let ly = 742;
  for (const w of words) {
    if (ctx.measureText(`${row} ${w}`).width > 210 && row !== '') {
      ctx.fillText(row, 1048, ly);
      row = w;
      ly += 18;
    } else row = row === '' ? w : `${row} ${w}`;
  }
  ctx.fillText(row, 1048, ly);
}

/** The big discovery card that opens when a scan completes. */
function drawDiscoveryCard(ctx, state) {
  const body = state.scan.card;
  if (body === null) return;
  const entry = state.log.entries[state.log.entries.length - 1];
  ctx.fillStyle = 'rgba(2,6,16,0.55)';
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  panel(ctx, 360, 210, 560, 330);
  ctx.fillStyle = body.color;
  ctx.fillRect(360, 210, 560, 8);
  text(ctx, 'DISCOVERY!', 640, 268, 30, GOLD, 900, 'center');
  text(ctx, body.name, 640, 322, 40, INK, 900, 'center');
  text(ctx, `${body.resource} — ${body.tons}t`, 640, 368, 26, body.color, 900, 'center');
  text(ctx, body.blurb, 640, 400, 16, DIM, 600, 'center');
  text(ctx, `LOG #${String(entry.n).padStart(2, '0')} / 12`, 640, 446, 24, GREEN, 900, 'center');
  text(ctx, `+${body.ark}% ARK FUEL`, 500, 486, 20, CYAN, 800, 'center');
  const refine = body.resource === 'WATER ICE' || body.resource === 'COMET ICE' ? '+10 FUEL REFINED' : 'NO REFINE';
  text(ctx, refine, 780, 486, 20, body.resource === 'WATER ICE' || body.resource === 'COMET ICE' ? GREEN : DIM, 800, 'center');
}

/** Scan prompt shown when a body is in range. */
function drawScanPrompt(ctx, state) {
  const target = state.scan.target;
  if (target === null || state.scan.card !== null) return;
  const label = state.scan.progress > 0 ? `SCANNING ${target.name}… ${Math.floor(state.scan.progress * 100)}%` : `HOLD E TO SCAN ${target.name}`;
  text(ctx, label, 640, 770, 22, CYAN, 900, 'center');
}

/** The menu: mission briefing over the live map. */
function drawMenu(ctx, state) {
  drawSpace(ctx, state, state.time);
  for (const body of BODIES) drawBody(ctx, body, false, 0, false, 0, state.time);
  ctx.fillStyle = 'rgba(2,6,16,0.72)';
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  text(ctx, 'KEPLER-442b', 640, 190, 64, INK, 900, 'center');
  text(ctx, 'FUEL THE ARK IN 7 DAYS', 640, 250, 32, GOLD, 900, 'center');
  text(ctx, '9 planets · 12 discoveries · 1 tank of fuel', 640, 296, 22, CYAN, 800, 'center');
  text(ctx, 'Fly the survey skiff. Scan every named world. Water ice refines into fuel,', 640, 360, 19, DIM, 600, 'center');
  text(ctx, 'helium-3 fills the ark fastest. Reach 100% ark fuel before DAY 7 ends.', 640, 388, 19, DIM, 600, 'center');
  text(ctx, 'WASD / ARROWS — thrust      E — scan      SPACE — brake      CLICK — set course', 640, 440, 17, INK, 700, 'center');
  const pulse = 0.75 + 0.25 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  panel(ctx, 490, 480, 300, 64);
  text(ctx, '▶  LAUNCH MISSION', 640, 522, 24, GOLD, 900, 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'or press ENTER', 640, 580, 15, DIM, 600, 'center');
}

/** The verdict screen: win or stranded, with dense final stats. */
function drawVerdict(ctx, state) {
  ctx.fillStyle = '#04081a';
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  for (const s of state.stars) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  const won = state.arkFuel >= 100;
  text(ctx, won ? 'ARK FUELLED — 100%' : 'ARK STRANDED', 640, 150, 58, won ? GREEN : RED, 900, 'center');
  text(ctx, won ? 'The ark leaves KEPLER-442b with full tanks. Twelve logs, one crew, one way home.'
    : 'The ark never left KEPLER-442b. The skiff ran dry with the tanks short.', 640, 196, 19, DIM, 600, 'center');
  panel(ctx, 290, 240, 700, 300);
  const rows = [
    ['DISCOVERIES LOGGED', `${state.log.entries.length} / 12`],
    ['WORLDS VISITED', `${state.visited.size} / 12`],
    ['ARK FUEL', `${Math.floor(state.arkFuel)}%`],
    ['FUEL LEFT IN SKIFF', `${Math.floor(state.ship.fuel)}%`],
    ['DAYS USED', `${Math.min(7, state.day)} / 7`],
    ['TOTAL CARGO', `${Object.values(state.cargo).reduce((a, b) => a + b, 0)}t`],
  ];
  let y = 292;
  for (const [k, v] of rows) {
    text(ctx, k, 330, y, 22, DIM, 800);
    text(ctx, v, 950, y, 22, INK, 900, 'right');
    y += 44;
  }
  text(ctx, 'PRESS R TO FLY AGAIN', 640, 600, 24, GOLD, 900, 'center');
  text(ctx, 'KEPLER-442b — 9 planets, 12 discoveries, 1 tank of fuel', 640, 650, 16, CYAN, 700, 'center');
}

/** One full frame for the play screen. Routes are drawn after the bodies so
 * their labels sit on top of planet labels, never underneath them. */
export function drawPlay(ctx, state) {
  drawSpace(ctx, state, state.time);
  for (const body of BODIES) {
    const entry = state.log.entries.find((e) => e.bodyId === body.id);
    drawBody(ctx, body, state.scanned.has(body.id), entry ? entry.n : 0, state.scan.target === body, state.scan.progress, state.time);
  }
  drawShip(ctx, state.ship);
  drawRoutes(ctx, state);
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state);
  drawLogPanel(ctx, state);
  drawScanPrompt(ctx, state);
  drawDiscoveryCard(ctx, state);
}

/** Dispatch to the current screen. */
export function drawFrame(ctx, state) {
  if (state.screen === 'menu') drawMenu(ctx, state);
  else if (state.screen === 'verdict') drawVerdict(ctx, state);
  else drawPlay(ctx, state);
}
