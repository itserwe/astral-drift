// Astral Drift — render: the whole Three.js scene. Planets, sun, rocks,
// ship and sky are all built here from primitives and procedural canvas
// textures — no image or model files ship with the game.
import * as THREE from 'three';
import { CONFIG, SITES, SUN } from './config.js';
import { mulberry32, range } from './random.js';

function canvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function planetTexture(base, dark, rng) {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = rng() < 0.5 ? dark : base;
      g.globalAlpha = 0.16 + rng() * 0.3;
      const y = rng() * s, h = 4 + rng() * 22;
      g.fillRect(0, y, s, h);
    }
    g.globalAlpha = 0.5;
    for (let i = 0; i < 40; i++) {
      g.fillStyle = dark;
      g.beginPath();
      g.arc(rng() * s, rng() * s, 1 + rng() * 7, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  });
}

function glowTexture(inner, outer) {
  return canvasTexture(128, (g, s) => {
    const grad = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.35, outer);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.fillRect(0, 0, s, s);
  });
}

function nebulaTexture(rng) {
  return canvasTexture(1024, (g, s) => {
    const grad = g.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#0a0e24');
    grad.addColorStop(0.5, '#120a26');
    grad.addColorStop(1, '#03101e');
    g.fillStyle = grad; g.fillRect(0, 0, s, s);
    const hues = ['rgba(90,40,160,0.20)', 'rgba(20,90,140,0.18)', 'rgba(180,60,40,0.12)', 'rgba(40,140,120,0.12)'];
    for (let i = 0; i < 26; i++) {
      const x = rng() * s, y = rng() * s, r = 80 + rng() * 260;
      const rg = g.createRadialGradient(x, y, 4, x, y, r);
      rg.addColorStop(0, hues[i % hues.length]);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
}

function buildShip() {
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, metalness: 0.7, roughness: 0.35, flatShading: true });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xff8c2f, metalness: 0.5, roughness: 0.4, flatShading: true });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x66d9ff, metalness: 0.2, roughness: 0.1, emissive: 0x0a3a55 });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 6), hullMat);
  nose.rotation.x = Math.PI / 2; nose.position.z = 1.6;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.7, 3.4, 6), hullMat);
  body.rotation.x = Math.PI / 2; body.position.z = -1.2;
  const wingGeo = new THREE.BoxGeometry(4.6, 0.18, 1.6);
  const wing = new THREE.Mesh(wingGeo, accentMat);
  wing.position.z = -1.4;
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.6, 1.4), accentMat);
  fin.position.set(0, 0.9, -1.8);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), glassMat);
  cockpit.scale.set(1, 0.55, 1.6); cockpit.position.set(0, 0.75, 0.9);
  const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x333944, metalness: 0.8, roughness: 0.3 }));
  engine.rotation.x = Math.PI / 2; engine.position.z = -3.2;
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('rgba(180,220,255,1)', 'rgba(80,140,255,0.55)'),
    transparent: true, depthWrite: false,
  }));
  flame.scale.set(2.2, 2.2, 1); flame.position.z = -4.2;
  ship.add(nose, body, wing, fin, cockpit, engine, flame);
  ship.userData.flame = flame;
  return ship;
}

export function createRenderer(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, preserveDrawingBuffer: !!opts.shot,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070f, 0.0011);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 3000);
  const rng = mulberry32(CONFIG.seed);

  scene.add(new THREE.HemisphereLight(0x8fb8ff, 0x1a0f2e, 0.9));
  const sunLight = new THREE.PointLight(0xffc27a, 90000, 0, 1.6);
  sunLight.position.set(...SUN.pos);
  scene.add(sunLight);
  const fill = new THREE.DirectionalLight(0x88aaff, 0.5);
  fill.position.set(-80, 120, 60);
  scene.add(fill);

  // Sky: nebula sphere + star points.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 24, 16),
    new THREE.MeshBasicMaterial({ map: nebulaTexture(mulberry32(99)), side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(3200 * 3);
  for (let i = 0; i < 3200; i++) {
    const a = rng() * Math.PI * 2, b = Math.acos(range(rng, -1, 1));
    const r = range(rng, 700, 1300);
    starPos[i * 3] = r * Math.sin(b) * Math.cos(a);
    starPos[i * 3 + 1] = r * Math.cos(b);
    starPos[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })));

  // Sun: burning sphere + glow sprite.
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(SUN.radius, 32, 24),
    new THREE.MeshBasicMaterial({ color: SUN.color, fog: false }),
  );
  sun.position.set(...SUN.pos);
  scene.add(sun);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('rgba(255,200,110,0.9)', 'rgba(255,120,30,0.35)'),
    transparent: true, depthWrite: false, fog: false,
  }));
  sunGlow.scale.set(150, 150, 1);
  sunGlow.position.set(...SUN.pos);
  scene.add(sunGlow);

  // Planets: procedural texture, slow spin; Rook gets a ring, Hollow is a station.
  const planetMeshes = new Map();
  const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;
  for (const site of SITES) {
    if (site.id === 'hollow') {
      const station = new THREE.Group();
      const metal = new THREE.MeshStandardMaterial({ color: 0x8b98a8, metalness: 0.85, roughness: 0.35, flatShading: true });
      const dark = new THREE.MeshStandardMaterial({ color: 0x2c3644, metalness: 0.7, roughness: 0.5, flatShading: true });
      const core = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 12, 8), metal);
      core.rotation.z = Math.PI / 2.4;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 5), dark);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3, 8), metal);
      dish.position.set(5, 4, 0); dish.rotation.z = -0.9;
      const beacon = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture('rgba(255,80,80,1)', 'rgba(255,80,80,0.4)'), transparent: true, depthWrite: false,
      }));
      beacon.scale.set(6, 6, 1); beacon.position.set(-6, 3, 0);
      station.add(core, panel, dish, beacon);
      station.position.set(...site.pos);
      station.userData.beacon = beacon;
      scene.add(station);
      planetMeshes.set(site.id, station);
      continue;
    }
    const tex = planetTexture(css(site.color), '#0a0f1e', mulberry32(site.radius * 131 + 7));
    const mat = new THREE.MeshStandardMaterial({
      map: tex, emissive: site.emissive, emissiveIntensity: 0.55,
      roughness: 0.9, metalness: 0.05, flatShading: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(site.radius, 40, 28), mat);
    mesh.position.set(...site.pos);
    scene.add(mesh);
    // Atmosphere rim.
    const atmo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture('rgba(140,200,255,0.55)', 'rgba(80,140,255,0.18)'),
      transparent: true, depthWrite: false, opacity: 0.8,
    }));
    const as = site.radius * 3.1;
    atmo.scale.set(as, as, 1);
    atmo.position.set(...site.pos);
    scene.add(atmo);
    if (site.ring) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(site.radius * 1.5, site.radius * 2.4, 48),
        new THREE.MeshStandardMaterial({ color: 0xd9b380, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
      );
      ring.rotation.x = Math.PI / 2.5;
      ring.position.set(...site.pos);
      scene.add(ring);
      mesh.userData.ring = ring;
    }
    planetMeshes.set(site.id, mesh);
  }

  // Asteroids: one instanced mesh.
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b5d4f, roughness: 1, metalness: 0.1, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, CONFIG.asteroidCount);
  scene.add(rocks);

  // Pickups: crystals (cyan octahedra) and fuel canisters (orange cylinders).
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0x35e0ff, emissive: 0x0a6a80, roughness: 0.2, metalness: 0.3, flatShading: true });
  const crystalMeshes = [];
  for (let i = 0; i < CONFIG.crystalCount; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), crystalMat);
    scene.add(m); crystalMeshes.push(m);
  }
  const canMat = new THREE.MeshStandardMaterial({ color: 0xff8c2f, emissive: 0x7a2d00, roughness: 0.4, metalness: 0.6, flatShading: true });
  const canMeshes = [];
  for (let i = 0; i < CONFIG.canisterCount; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 8), canMat);
    scene.add(m); canMeshes.push(m);
  }

  const ship = buildShip();
  scene.add(ship);

  // Engine trail: a fading line of recent ship positions.
  const TRAIL = 42;
  const trailPos = new Float32Array(TRAIL * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0x7fc4ff, transparent: true, opacity: 0.7 }));
  trail.frustumCulled = false;
  scene.add(trail);
  const trailPoints = [];

  const camPos = new THREE.Vector3(0, 30, 220);
  const camTarget = new THREE.Vector3(0, 0, 0);

  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  return {
    renderer, scene, camera, resize,
    update(world, dt, mode) {
      // Planets turn slowly; the station beacon pulses.
      for (const site of SITES) {
        const m = planetMeshes.get(site.id);
        if (!m) continue;
        if (site.id === 'hollow') {
          m.rotation.y += dt * 0.08;
          const b = m.userData.beacon;
          const s = 5 + Math.sin(world.time * 3) * 1.6;
          b.scale.set(s, s, 1);
        } else {
          m.rotation.y += dt * 0.03;
          if (m.userData.ring) m.userData.ring.rotation.z += dt * 0.01;
        }
      }
      // Asteroids follow the simulation exactly.
      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const v = new THREE.Vector3();
      const sc = new THREE.Vector3();
      world.asteroids.forEach((a, i) => {
        e.set(a.rot, a.rot * 0.7, 0);
        q.setFromEuler(e);
        v.set(...a.pos);
        sc.setScalar(a.size);
        m4.compose(v, q, sc);
        rocks.setMatrixAt(i, m4);
      });
      rocks.instanceMatrix.needsUpdate = true;

      world.crystals.forEach((c, i) => {
        const m = crystalMeshes[i];
        m.visible = !c.taken;
        if (m.visible) {
          m.position.set(c.pos[0], c.pos[1] + Math.sin(c.phase * 2) * 1.2, c.pos[2]);
          m.rotation.y += dt * 1.4;
        }
      });
      world.canisters.forEach((c, i) => {
        const m = canMeshes[i];
        m.visible = !c.taken;
        if (m.visible) {
          m.position.set(c.pos[0], c.pos[1] + Math.sin(c.phase * 1.6) * 1, c.pos[2]);
          m.rotation.y += dt * 0.8;
        }
      });

      // Ship + trail + flame.
      const s = world.ship;
      ship.position.set(...s.pos);
      ship.rotation.set(0, s.angle, 0);
      ship.userData.flame.material.opacity = world.thrusting ? 0.95 : 0.15;
      const fs = world.thrusting ? 2.6 + Math.sin(world.time * 31) * 0.35 : 1.4;
      ship.userData.flame.scale.set(fs, fs, 1);
      trailPoints.unshift([s.pos[0], s.pos[1], s.pos[2]]);
      if (trailPoints.length > TRAIL) trailPoints.pop();
      for (let i = 0; i < TRAIL; i++) {
        const p = trailPoints[Math.min(i, trailPoints.length - 1)] || [0, 0, 0];
        trailPos[i * 3] = p[0]; trailPos[i * 3 + 1] = p[1]; trailPos[i * 3 + 2] = p[2];
      }
      trailGeo.attributes.position.needsUpdate = true;

      // Camera.
      const shake = world.shake ? (world.shake = Math.max(0, world.shake - dt * 2), (Math.random() - 0.5) * world.shake * 1.6) : 0;
      if (mode === 'orbit') {
        const t = world.time * 0.06;
        camPos.set(Math.cos(t) * 190, 55 + Math.sin(t * 0.7) * 14, Math.sin(t) * 190);
        camTarget.set(0, 0, 0);
      } else if (mode === 'vista') {
        camPos.set(-260, 150, 300);
        camTarget.set(20, 0, -20);
      } else {
        // Chase: behind and above the ship, looking along its nose.
        const bx = Math.sin(s.angle), bz = Math.cos(s.angle);
        const want = new THREE.Vector3(s.pos[0] - bx * 26, s.pos[1] + 11, s.pos[2] - bz * 26);
        camPos.lerp(want, 1 - Math.pow(0.001, dt));
        camTarget.lerp(new THREE.Vector3(s.pos[0] + bx * 30, s.pos[1], s.pos[2] + bz * 30), 1 - Math.pow(0.0005, dt));
      }
      camera.position.set(camPos.x + shake, camPos.y + shake, camPos.z);
      camera.lookAt(camTarget);
      renderer.render(scene, camera);
    },
  };
}
