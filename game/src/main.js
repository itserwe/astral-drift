// Astral Drift — main: boot, loop, state machine and HUD.
// The HUD is DOM over the canvas; the 3D world is render.js, the rules world.js.
import { CONFIG, SITES } from './config.js';
import { createWorld, startGame, step, nearestSite, score } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { parseShot, applyShot, cameraForShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const shot = parseShot();
const frozen = shot.name !== '';
const audio = createAudio();
const input = createInput(canvas);
const renderer = createRenderer(canvas, { shot: frozen });

let world = createWorld(shot.seed);
if (frozen) applyShot(world, shot.name);

function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}

function bar(el, pct, good) {
  el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  el.className = 'fill' + (pct < 25 ? ' low' : good ? ' good' : '');
}

function updateHud() {
  $('stat-data').textContent = `${world.data}`;
  $('stat-crystal').textContent = `${world.crystalCount}`;
  $('stat-score').textContent = `${score(world)}`;
  bar($('fuel-fill'), world.ship.fuel, false);
  $('fuel-num').textContent = `${Math.round(world.ship.fuel)}%`;
  bar($('hull-fill'), world.ship.hull, true);
  $('hull-num').textContent = `${Math.round(world.ship.hull)}%`;
  $('stat-time').textContent = fmtTime(world.timeLeft);
  $('stat-time').classList.toggle('low', world.timeLeft < 60 && world.state === 'playing');

  const obj = $('objectives-list');
  const done = world.sites.filter((s) => s.charted).length;
  document.querySelector('#objectives h2').textContent = `SURVEY SITES — ${done}/6`;
  const near = nearestSite(world);
  obj.innerHTML = SITES.map((s) => {
    const w = world.sites.find((x) => x.id === s.id);
    const d = Math.max(0, Math.round(Math.hypot(world.ship.pos[0] - s.pos[0], world.ship.pos[1] - s.pos[1], world.ship.pos[2] - s.pos[2]) - s.radius));
    const mark = w.charted ? '✓' : (near && near.site.id === s.id ? '▸' : '·');
    return `<div class="obj ${w.charted ? 'done' : ''}"><span>${mark} ${s.name}</span><span>${w.charted ? 'charted' : d + ' u'}</span></div>`;
  }).join('');

  $('log').innerHTML = world.log.map((l) => `<div>${l}</div>`).join('');
  $('log').scrollTop = $('log').scrollHeight;

  const msg = world.time < world.messageUntil ? world.message : '';
  $('message').textContent = msg;
  $('message').style.opacity = msg ? 1 : 0;

  const sc = $('scan');
  if (world.scanTarget && world.state === 'playing') {
    sc.style.opacity = 1;
    $('scan-name').textContent = `Scanning ${world.scanTarget.name}…`;
    $('scan-fill').style.width = `${Math.round(world.scanTarget.scan * 100)}%`;
  } else {
    sc.style.opacity = 0;
  }

  const hint = $('hint');
  if (world.state === 'playing') {
    const n = nearestSite(world);
    hint.textContent = n
      ? (n.gap <= 26 ? 'Hold SPACE to scan ' + n.site.name : `Nearest site: ${n.site.name} — ${Math.round(n.gap)} u`)
      : 'All sites charted!';
  } else hint.textContent = '';

  $('title-screen').style.display = world.state === 'title' ? 'flex' : 'none';
  $('pause-screen').style.display = world.state === 'paused' ? 'flex' : 'none';
  const end = $('end-screen');
  if (world.state === 'won' || world.state === 'lost') {
    end.style.display = 'flex';
    $('end-title').textContent = world.state === 'won' ? 'REACH CHARTED' : 'MISSION LOST';
    $('end-title').className = world.state === 'won' ? 'win' : 'lose';
    $('end-reason').textContent = world.state === 'won'
      ? 'All six sites mapped. The Kestrel flies home a legend.'
      : world.loseReason;
    $('end-stats').textContent = `Data ${world.data} · Crystals ${world.crystalCount} · Score ${score(world)} · Sites ${world.sites.filter((s) => s.charted).length}/6`;
  } else {
    end.style.display = 'none';
  }
  $('mute-btn').textContent = audio.muted ? '🔇 muted' : '🔊 sound';
}

function restart() {
  const keepSeed = world.seed;
  world = createWorld(keepSeed);
  if (frozen) applyShot(world, shot.name);
  else startGame(world);
  updateHud();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;

  if (input.mute) audio.toggleMute();
  if (input.anyKey) audio.unlock();

  if (!frozen) {
    if (world.state === 'title' && input.confirm) {
      audio.unlock();
      startGame(world);
    } else if ((world.state === 'won' || world.state === 'lost') && input.confirm) {
      restart();
    } else if (world.state === 'playing' && input.pause) {
      world.state = 'paused';
    } else if (world.state === 'paused' && (input.pause || input.confirm)) {
      world.state = 'playing';
    }
    if (input.restart) restart();

    if (world.state === 'playing' || world.state === 'title') {
      const ctl = { turn: input.turn, thrust: input.thrusting, scan: input.scanHeld };
      // Mouse held: steer the nose toward the pointer.
      if (input.pointerDown && world.state === 'playing') {
        const want = input.pointerAngle;
        const cur = Math.atan2(Math.sin(world.ship.angle), Math.cos(world.ship.angle));
        let diff = want - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ctl.turn = Math.max(-1, Math.min(1, diff * 2));
      }
      const before = world.state;
      step(world, ctl, dt);
      if (world.state === 'won') audio.win();
      else if (world.state === 'lost' && before === 'playing') audio.lose();
      else if (world.pickupFlash) { audio.pickup(); world.pickupFlash = null; }
      else if (world.scannedFlash) { audio.scanned(); world.scannedFlash = null; }
      else if (world.ship.hull < 30 && Math.floor(world.time) !== Math.floor(world.time - dt)) audio.alarm();
      audio.setThrust(world.thrusting && world.state === 'playing');
    }
  }

  const mode = frozen ? cameraForShot(shot.name) : (world.state === 'title' || world.state === 'won' ? 'orbit' : 'chase');
  renderer.update(world, frozen ? 0 : dt, mode);
  if (now - lastHud > 100 || world.state !== 'playing') { updateHud(); lastHud = now; }
  input.consume();
}

function resize() {
  renderer.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let lastHud = 0;
updateHud();
requestAnimationFrame(frame);

// Touch buttons: pointerdown/up set the shared flags input.js reads.
for (const [id, key] of [['btn-thrust', 'thrust'], ['btn-left', 'left'], ['btn-right', 'right'], ['btn-scan', 'scan']]) {
  const el = $(id);
  if (!el) continue;
  const on = (e) => { e.preventDefault(); window.__driftTouch[key] = true; audio.unlock(); };
  const off = (e) => { e.preventDefault(); window.__driftTouch[key] = false; };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointercancel', off);
}
$('mute-btn').addEventListener('click', () => { audio.unlock(); audio.toggleMute(); updateHud(); });
$('start-btn').addEventListener('click', () => { audio.unlock(); startGame(world); });
$('again-btn').addEventListener('click', () => restart());
$('resume-btn').addEventListener('click', () => { world.state = 'playing'; });
