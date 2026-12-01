// Emberfall Vale — tuning numbers and colours in one place.
// A top-down survival game on a fixed 1280x720 logical field; the renderer
// scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One full day/night cycle, in seconds of play. */
export const DAY_SECONDS = 120;

/** Time-of-day fractions: 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight. */
export const NIGHT_START = 0.58;
export const NIGHT_END = 0.97;

export const PLAYER = {
  radius: 16,
  speed: 175,
  reach: 96,
  maxHealth: 100,
  maxHunger: 100,
  /** Seconds of play for a full hunger bar to empty. */
  hungerSeconds: 300,
  swingSeconds: 0.32,
  swingRange: 78,
  swingDamage: 12,
  hurtSeconds: 0.6,
};

export const COST = {
  campfire: { wood: 8, stone: 4 },
  shelter: { wood: 12, fiber: 6 },
};

export const FOOD = {
  berry: { hunger: 22, health: 0 },
  meat: { hunger: 35, health: 6 },
};

export const TREE = { hits: 3, wood: 2, fiber: 1 };
export const ROCK = { hits: 3, stone: 2 };
export const BUSH = { hits: 2, berry: 2, fiber: 1 };

export const WOLF = {
  radius: 15,
  speed: 118,
  hp: 30,
  biteDamage: 8,
  biteCooldown: 1.0,
  biteRange: 30,
  chaseRange: 430,
  /** Wolves keep this far from a lit campfire. */
  fireKeepOut: 150,
};

export const FIRE = { lightRadius: 170, healPerSecond: 2.0 };
export const SHELTER = { healPerSecond: 3.0, healRadius: 90 };

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall-vale.best-days';

export const PALETTE = {
  skyDawn: '#f2a65e',
  skyDay: '#7ec8e3',
  skyDusk: '#e2703a',
  skyNight: '#0d1526',
  grass: '#5d8a48',
  grassDark: '#4c7539',
  dirt: '#8a6b45',
  pond: '#3f7fa8',
  pondDeep: '#2f6488',
  pine: '#2e5d33',
  pineDark: '#24492a',
  oak: '#6f9e3f',
  trunk: '#6b4a2f',
  rock: '#8d9299',
  rockDark: '#6e7278',
  berry: '#c0392b',
  player: '#e8b04b',
  playerShirt: '#3f6fb5',
  wolf: '#7a7f87',
  wolfDark: '#5b6068',
  fire: '#ff9a2e',
  fireCore: '#ffd23f',
  tent: '#b5542e',
  tentDark: '#8e3f22',
  panel: 'rgba(12, 18, 28, 0.78)',
  text: '#f2f0e6',
  muted: '#c9c4b2',
  danger: '#e5534b',
  good: '#7bc96f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
