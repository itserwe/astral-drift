// Astral Drift — world: the whole simulation, no rendering here.
// Pure state + step function, so the same code runs in the browser and in a
// headless probe. All randomness comes from the seeded generator.
import { CONFIG, SITES, SUN } from './config.js';
import { mulberry32, range } from './random.js';

export const SECTOR_RADIUS = 300;

function dist3(a, b) {
  const dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function createWorld(seed = CONFIG.seed) {
  const rng = mulberry32(seed);
  const ship = {
    pos: [0, 6, 150], vel: [0, 0, 0], angle: Math.PI, // nose toward the sector
    fuel: CONFIG.ship.fuel, hull: CONFIG.ship.hull,
  };
  const sites = SITES.map((s) => ({ ...s, charted: false, scan: 0 }));
  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroidCount; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 60, SECTOR_RADIUS);
    asteroids.push({
      pos: [Math.cos(a) * r, range(rng, -25, 25), Math.sin(a) * r],
      vel: [range(rng, -1.5, 1.5), range(rng, -0.4, 0.4), range(rng, -1.5, 1.5)],
      spin: range(rng, -0.6, 0.6),
      size: range(rng, 2, 6),
      rot: range(rng, 0, Math.PI * 2),
      hitCooldown: 0,
    });
  }
  const crystals = [];
  for (let i = 0; i < CONFIG.crystalCount; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 40, 260);
    crystals.push({ pos: [Math.cos(a) * r, range(rng, -20, 20), Math.sin(a) * r], taken: false, phase: range(rng, 0, 6) });
  }
  const canisters = [];
  for (let i = 0; i < CONFIG.canisterCount; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 50, 240);
    canisters.push({ pos: [Math.cos(a) * r, range(rng, -15, 15), Math.sin(a) * r], taken: false, phase: range(rng, 0, 6) });
  }
  return {
    seed, rng,
    state: 'title', // title | playing | paused | won | lost
    time: 0, timeLeft: CONFIG.missionSeconds,
    ship, sites, asteroids, crystals, canisters,
    data: 0, crystalCount: 0,
    log: ['Survey ship Kestrel launched. Chart all six sites before the clock runs out.'],
    message: '',
    messageUntil: 0,
    loseReason: '',
    scanTarget: null,
    thrusting: false,
  };
}

export function nearestSite(world) {
  let best = null, bestD = Infinity;
  for (const s of world.sites) {
    if (s.charted) continue;
    const d = dist3(world.ship.pos, s.pos) - s.radius;
    if (d < bestD) { bestD = d; best = s; }
  }
  return best ? { site: best, gap: bestD } : null;
}

function addLog(world, text) {
  world.log.push(text);
  if (world.log.length > 6) world.log.shift();
}

function say(world, text, seconds = 3) {
  world.message = text;
  world.messageUntil = world.time + seconds;
}

export function startGame(world) {
  world.state = 'playing';
  world.timeLeft = CONFIG.missionSeconds;
  addLog(world, 'Mission clock running — 6:00 to chart the Reach.');
}

// One fixed step. `ctl` = { turn: -1..1, thrust: bool, scan: bool }.
export function step(world, ctl, dt) {
  world.time += dt;
  const ship = world.ship;
  const S = CONFIG.ship;

  // Ambient drift: asteroids and pickups always move, even on the title screen.
  for (const a of world.asteroids) {
    a.pos[0] += a.vel[0] * dt; a.pos[1] += a.vel[1] * dt; a.pos[2] += a.vel[2] * dt;
    a.rot += a.spin * dt;
    if (a.hitCooldown > 0) a.hitCooldown -= dt;
    const r = Math.hypot(a.pos[0], a.pos[2]);
    if (r > SECTOR_RADIUS + 20) { a.pos[0] *= -0.95; a.pos[2] *= -0.95; }
  }
  for (const c of world.crystals) c.phase += dt;
  for (const c of world.canisters) c.phase += dt;

  if (world.state === 'title') {
    // Attract mode: the ship drifts in a slow circle on its own.
    ship.angle += 0.12 * dt;
    ship.pos[0] = Math.cos(world.time * 0.05) * 120;
    ship.pos[2] = Math.sin(world.time * 0.05) * 120 - 40;
    ship.pos[1] = 10 + Math.sin(world.time * 0.3) * 3;
    return;
  }
  if (world.state !== 'playing') return;

  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.state = 'lost';
    world.loseReason = 'The mission clock ran out with sites still uncharted.';
    addLog(world, 'Mission clock expired. The Reach keeps its secrets.');
    return;
  }

  // Steering + thrust (Newtonian drift: velocity persists, drag bleeds it).
  ship.angle += ctl.turn * S.turnRate * dt;
  world.thrusting = ctl.thrust && ship.fuel > 0;
  if (world.thrusting) {
    const fx = Math.sin(ship.angle), fz = Math.cos(ship.angle);
    ship.vel[0] += fx * S.thrust * dt;
    ship.vel[2] += fz * S.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - S.fuelBurn * dt);
  }
  const drag = Math.max(0, 1 - S.drag * dt);
  ship.vel[0] *= drag; ship.vel[1] *= drag; ship.vel[2] *= drag;
  const speed = Math.hypot(ship.vel[0], ship.vel[1], ship.vel[2]);
  if (speed > S.maxSpeed) {
    const k = S.maxSpeed / speed;
    ship.vel[0] *= k; ship.vel[1] *= k; ship.vel[2] *= k;
  }
  ship.pos[0] += ship.vel[0] * dt;
  ship.pos[1] += ship.vel[1] * dt;
  ship.pos[2] += ship.vel[2] * dt;
  ship.pos[1] = Math.max(-40, Math.min(40, ship.pos[1]));
  // Sector edge: bounce back, gently.
  const rr = Math.hypot(ship.pos[0], ship.pos[2]);
  if (rr > SECTOR_RADIUS) {
    const k = SECTOR_RADIUS / rr;
    ship.pos[0] *= k; ship.pos[2] *= k;
    ship.vel[0] *= -0.4; ship.vel[2] *= -0.4;
    say(world, 'Sector edge — turning back.', 2);
  }

  // Sun: too close burns the hull.
  const sunD = dist3(ship.pos, SUN.pos);
  if (sunD < SUN.radius + 14) {
    ship.hull -= 14 * dt;
    if (Math.floor(world.time * 2) !== Math.floor((world.time - dt) * 2)) say(world, 'WARNING — solar flare heat!', 1);
  }

  // Asteroid hits: lose hull, bounce off.
  for (const a of world.asteroids) {
    if (a.hitCooldown > 0) continue;
    const d = dist3(ship.pos, a.pos);
    if (d < a.size + S.radius) {
      a.hitCooldown = 1;
      ship.hull -= 10;
      ship.vel[0] = -ship.vel[0] * 0.6 + a.vel[0];
      ship.vel[2] = -ship.vel[2] * 0.6 + a.vel[2];
      addLog(world, `Hull strike — asteroid impact, hull ${Math.max(0, Math.round(ship.hull))}%.`);
      world.shake = 1;
    }
  }
  if (ship.hull <= 0) {
    ship.hull = 0;
    world.state = 'lost';
    world.loseReason = 'The Kestrel broke apart on the rocks of the Reach.';
    addLog(world, 'Hull failure. The Kestrel is lost.');
    return;
  }

  // Pickups.
  for (const c of world.crystals) {
    if (!c.taken && dist3(ship.pos, c.pos) < 6) {
      c.taken = true;
      world.crystalCount += 1;
      world.data += 10;
      addLog(world, `Star crystal secured (+10 data). Crystals: ${world.crystalCount}.`);
      world.pickupFlash = 'crystal';
    }
  }
  for (const c of world.canisters) {
    if (!c.taken && dist3(ship.pos, c.pos) < 6) {
      c.taken = true;
      ship.fuel = Math.min(100, ship.fuel + 35);
      addLog(world, `Fuel canister secured (+35 fuel). Fuel: ${Math.round(ship.fuel)}%.`);
      world.pickupFlash = 'fuel';
    }
  }

  // Scanning: hold scan near an uncharted site.
  const near = nearestSite(world);
  world.scanTarget = near && near.gap <= S.scanRange ? near.site : null;
  if (world.scanTarget && ctl.scan) {
    world.scanTarget.scan += dt / S.scanSeconds;
    if (world.scanTarget.scan >= 1) {
      const s = world.scanTarget;
      s.charted = true;
      s.scan = 1;
      world.data += s.data;
      addLog(world, `Charted ${s.name} — ${s.kind.toLowerCase()}. +${s.data} data.`);
      addLog(world, s.blurb);
      world.scanTarget = null;
      world.scannedFlash = world.time;
      const left = world.sites.filter((x) => !x.charted).length;
      if (left === 0) {
        world.state = 'won';
        addLog(world, 'All six sites charted. The Ember Reach is mapped — mission complete.');
      } else {
        say(world, `${s.name} charted! ${left} site${left === 1 ? '' : 's'} left.`, 3);
      }
    }
  } else if (world.scanTarget) {
    world.scanTarget.scan = Math.max(0, world.scanTarget.scan - dt / (S.scanSeconds * 2));
  }

  // Fuel out while far from everything: stranded.
  if (ship.fuel <= 0 && speed < 1 && !world.scanTarget) {
    world.state = 'lost';
    world.loseReason = 'Fuel exhausted, adrift with nowhere in reach.';
    addLog(world, 'Fuel exhausted. The Kestrel drifts dark.');
  }
}

export function score(world) {
  return world.data + world.crystalCount * 5;
}
