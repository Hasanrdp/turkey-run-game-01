// Gobble Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 622 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Metres the turkey must cover to reach the forest and escape. */
export const ESCAPE_METRES = 1500;

/** Pixels of world scrolled per metre of distance. */
export const PX_PER_METRE = 40;

export const TURKEY = {
  x: 330,
  width: 62,
  height: 76,
  duckHeight: 42,
  jumpSpeed: 1200,
  gravity: 2600,
  dashSpeed: 1.7,
  dashTime: 0.35,
  dashCooldown: 2.5,
  invulnerable: 1.2,
};

export const LIVES = 5;

export const FARMER = {
  width: 58,
  height: 92,
  /** Gap (px) behind the turkey the farmer starts at. */
  startGap: 240,
  /** Gap lost on every stumble; regained slowly while running clean. */
  hitGapLoss: 55,
  gapRecoverPerSecond: 9,
  /** A throw every few seconds, faster in later stages. */
  throwBase: 5.2,
  throwPerStage: 0.6,
  throwMin: 3.2,
  windup: 0.45,
};

export const KNIFE = {
  width: 46,
  height: 14,
  /** Screen speed of a thrown knife, right toward the turkey. */
  screenSpeed: 230,
  /** Height of the blade's centre above the ground: head height when standing. */
  flyHeight: 88,
};

export const CORN = {
  width: 26,
  height: 34,
  points: 10,
  goldenPoints: 25,
  /** One corn in this many is golden. */
  goldenChance: 0.12,
};

/** Stage boundaries, in metres: farmyard, barnyard, kitchen. */
export const STAGES = [
  { name: 'Farmyard', until: 400 },
  { name: 'Barnyard', until: 900 },
  { name: 'Kitchen', until: Infinity },
];

export const SPEED = {
  start: 360,
  perMetre: 0.09,
  max: 640,
};

/** Seconds between obstacle patterns, by stage index. */
export const SPAWN = { base: [1.6, 1.45, 1.3], jitter: 0.35, min: 0.6 };

export const PALETTE = {
  skyTop: ['#ffe7b8', '#ffc98a', '#f9c489'],
  skyBottom: ['#ffb26b', '#ff8f4d', '#f7b98a'],
  sun: '#fff3c4',
  hillFar: ['#c9a35c', '#b98a4a', '#8a6a44'],
  hillNear: ['#a8b45a', '#8f9a4a', '#6e5a3a'],
  ground: ['#b98d4f', '#a67c42', '#c9a06a'],
  grass: ['#7fae4e', '#6d9a42', '#4e7a3a'],
  turkeyBody: '#8a5a30',
  turkeyWing: '#6e4522',
  tail: ['#b4552d', '#d2691e', '#e8a33c', '#c9742c', '#a34a24'],
  head: '#e8e2d2',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#c94f38',
  farmerOveralls: '#3e5f8a',
  farmerSkin: '#e8b98a',
  farmerHat: '#e8c96a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#6e4522',
  ovenBody: '#4a4a52',
  ovenFire: '#ff7a2a',
  corn: '#f2c94c',
  cornHusk: '#5da244',
  panel: 'rgba(32, 20, 12, 0.72)',
  text: '#fff6e8',
  muted: '#ffd9a0',
  heart: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
