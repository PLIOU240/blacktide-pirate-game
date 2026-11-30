// Blacktide — Captain of the Coral Sea: tuning constants, one place for every number.
// Everything here is original: a top-down pirate sailing game on a charted sea.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 4200, height: 4200 };
export const STEP = 1 / 60;

export const SHIP = {
  length: 64,
  beam: 26,
  turnRate: 1.9, // radians per second at full speed
  baseSpeed: 150, // px per second at full sail, beam wind
  maxSail: 3,
  maxHull: 100,
  maxCrew: 16,
  startCrew: 12,
  startBalls: 30,
  reloadSeconds: 1.4, // scaled down by crew
  volleyCost: 2, // cannonballs per broadside
  cannonRange: 340,
  cannonBallSpeed: 520,
  ramDamage: 12,
};

export const ENEMY = {
  length: 58,
  beam: 24,
  speed: 118,
  turnRate: 1.5,
  hull: 3, // hits to sink
  fireRange: 380,
  reloadSeconds: 2.6,
  ballSpeed: 430,
  bounty: 50, // gold for sinking one
  spawnDistance: 950,
  maxAlive: 4,
};

export const WIND = {
  minStrength: 0.45,
  maxStrength: 1.0,
  // How fast the wind direction wanders (radians per second, random walk).
  wander: 0.05,
  // Sailing straight into the wind is slow, running before it is fast.
  headwindFactor: 0.35,
  tailwindFactor: 1.45,
};

export const PICKUP = {
  coinGold: 10,
  chestGold: 50,
  rumCrew: 3,
  crateBalls: 12,
  plankHull: 25,
  magnetRadius: 90,
  despawnSeconds: 45,
};

export const HAZARD = {
  rockDamage: 15,
  whirlpoolPull: 260,
  whirlpoolRadius: 170,
};

export const GOAL = {
  goldToWin: 500, // reach this much gold to become a Pirate Legend
  startGold: 0,
};

export const COLORS = {
  seaDeep: '#0d4a6b',
  seaShallow: '#17789b',
  seaFoam: '#bfe8ef',
  sand: '#e8d29a',
  palm: '#2e7d4f',
  rock: '#5d5a52',
  hull: '#6b4423',
  hullDark: '#4a2c14',
  sailWhite: '#f5edd6',
  sailRed: '#b03a2e',
  gold: '#ffd94a',
  hudPanel: 'rgba(12, 28, 38, 0.78)',
  hudInk: '#f2e6c9',
  danger: '#ff6b5e',
};
