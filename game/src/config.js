// Astral Drift — config: one place for every number the game balances on.
// The Ember Reach: six survey sites around one ember sun. Chart them all
// before the mission clock runs out; fuel is the route decision.
export const CONFIG = {
  title: 'ASTRAL DRIFT',
  subtitle: 'Chart the Ember Reach',
  missionSeconds: 360,
  ship: {
    thrust: 26,          // acceleration while thrusting
    turnRate: 2.4,       // radians per second
    drag: 0.35,          // velocity damping per second
    maxSpeed: 46,
    radius: 2.2,
    hull: 100,
    fuel: 100,
    fuelBurn: 1.6,       // fuel per second of thrust
    scanRange: 26,       // must be this close to scan a site
    scanSeconds: 3,
  },
  asteroidCount: 46,
  crystalCount: 14,
  canisterCount: 8,
  seed: 7,
};

// Each site: a place worth reaching. data = survey points on charting.
export const SITES = [
  { id: 'veyra',   name: 'Veyra',       kind: 'Ice world',     color: 0xbfe3ff, emissive: 0x1a3a55, radius: 14, pos: [-150, 8, -90],  data: 120, blurb: 'Glacier canyons hide liquid water under the ice.' },
  { id: 'kessho',  name: 'Kessho',      kind: 'Crystal world',  color: 0xc9a7ff, emissive: 0x3a1a66, radius: 11, pos: [170, -6, -140], data: 140, blurb: 'Singing crystal spires focus starlight into beams.' },
  { id: 'ember',   name: 'Ember Prime', kind: 'Lava world',    color: 0xff7a33, emissive: 0x661505, radius: 16, pos: [60, 4, 190],   data: 160, blurb: 'Rivers of molten rock — rich ore, hotter than the sun looks.' },
  { id: 'thalassa',name: 'Thalassa',    kind: 'Ocean world',   color: 0x2fd4c4, emissive: 0x06383a, radius: 13, pos: [-210, -10, 120], data: 130, blurb: 'One endless sea. Something vast moves under the waves.' },
  { id: 'rook',    name: 'Rook',        kind: 'Ringed rock',   color: 0xd9a05b, emissive: 0x3a2408, radius: 12, pos: [230, 10, 60],  data: 150, blurb: 'A shepherd moon keeps its dusty ring in line.', ring: true },
  { id: 'hollow',  name: 'The Hollow',  kind: 'Derelict ark',  color: 0x9aa7b5, emissive: 0x11161c, radius: 9,  pos: [-40, -4, -210], data: 200, blurb: 'A silent colony ship, adrift for a century. Its logs are intact.' },
];

export const SUN = { radius: 20, color: 0xffb347, pos: [0, 0, 0] };

// Short palette for HUD / log text, kept in fiction.
export const COLORS = {
  ink: '#e8f1ff',
  dim: '#8fa8c8',
  gold: '#ffc857',
  danger: '#ff5d5d',
  good: '#5dff9d',
};
