// Astral Drift — shots: deterministic staged states for the 4 screenshots.
// ?shot=start|play|vista|end&seed=N puts the game in a fixed mid-game state;
// with the render loop frozen, the same URL always shows the same frame.
import { SITES } from './config.js';

function chart(world, id, data) {
  const s = world.sites.find((x) => x.id === id);
  s.charted = true;
  s.scan = 1;
  world.data += data;
}

function logLines(world, lines) {
  world.log = lines.slice(-6);
}

export function parseShot() {
  const q = new URLSearchParams(location.search);
  return {
    name: q.get('shot') || '',
    seed: Number(q.get('seed') || 7),
  };
}

// Camera mode the shot wants: orbit (title/end), vista (wide sector), chase (play).
export function cameraForShot(name) {
  if (name === 'vista') return 'vista';
  if (name === 'start' || name === 'end') return 'orbit';
  return 'chase';
}

export function applyShot(world, name) {
  const ship = world.ship;
  if (name === 'start') {
    world.state = 'title';
    world.time = 40; // attract orbit part-way round: ship in frame, sun behind the title
    ship.pos = [-85, 18, 15];
    ship.angle = 0.83;
    return;
  }
  if (name === 'play') {
    // Mid-flight: burning toward Ember Prime, scan half done, two sites charted.
    chart(world, 'veyra', 120);
    chart(world, 'kessho', 140);
    world.crystalCount = 3;
    world.data += 30;
    ship.fuel = 62;
    ship.hull = 88;
    ship.pos = [28, 7, 148];
    ship.vel = [9, 0, 12];
    ship.angle = Math.atan2(60 - 28, 190 - 148);
    world.timeLeft = 212;
    world.time = 148;
    const ember = world.sites.find((x) => x.id === 'ember');
    ember.scan = 0.6;
    world.scanTarget = ember;
    world.thrusting = true;
    world.state = 'playing';
    logLines(world, [
      'Charted Veyra — ice world. +120 data.',
      'Glacier canyons hide liquid water under the ice.',
      'Charted Kessho — crystal world. +140 data.',
      'Star crystal secured (+10 data). Crystals: 3.',
      'Closing on Ember Prime — hold SPACE to scan.',
    ]);
    return;
  }
  if (name === 'vista') {
    // Wide sector view: the whole Reach in one frame, HUD live.
    chart(world, 'veyra', 120);
    world.crystalCount = 1;
    world.data += 10;
    ship.fuel = 81;
    ship.pos = [-40, 26, 240];
    ship.vel = [2, 0, -3];
    ship.angle = Math.PI * 0.15;
    world.timeLeft = 301;
    world.time = 59;
    world.state = 'playing';
    logLines(world, [
      'Charted Veyra — ice world. +120 data.',
      'Star crystal secured (+10 data). Crystals: 1.',
      'Five sites left. Ember Prime is closest — 98 units.',
    ]);
    return;
  }
  if (name === 'end') {
    // Mission complete: every site charted, log full, ship parked by Thalassa.
    for (const s of SITES) chart(world, s.id, s.data);
    world.crystalCount = 7;
    world.data += 70;
    ship.fuel = 24;
    ship.hull = 76;
    ship.pos = [-176, 2, 96];
    ship.vel = [0, 0, 0];
    ship.angle = Math.PI * 1.25;
    world.timeLeft = 96;
    world.time = 264;
    world.state = 'won';
    logLines(world, [
      'Charted Rook — ringed rock. +150 data.',
      'Charted The Hollow — derelict ark. +200 data.',
      'A silent colony ship, adrift for a century. Its logs are intact.',
      'All six sites charted. The Ember Reach is mapped — mission complete.',
    ]);
  }
}
