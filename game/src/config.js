// Tuning, palette, names and economy tables for Salt & Ledger.
// One job: every number the rest of the game reads, in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 5200;
export const WORLD_H = 3600;

export const PALETTE = {
  seaDeep: '#0b3d52',
  seaMid: '#11586e',
  seaShallow: '#2e8a94',
  sand: '#e8d39a',
  sandEdge: '#c9b078',
  grass: '#4d8a4a',
  palm: '#2f6b34',
  rock: '#7a6a58',
  parchment: '#f2e3b3',
  parchmentDark: '#d9c48c',
  ink: '#2b1d12',
  inkSoft: '#5a4632',
  sailCream: '#f7efdc',
  sailShade: '#ddd0ae',
  enemySail: '#26262e',
  enemySailShade: '#17171d',
  flagRed: '#c23b2e',
  flagTeal: '#1f7a6d',
  gold: '#e8b93b',
  hullWood: '#6b4a2c',
  hullWoodDark: '#4a3220',
  arc: '#ffd76a',
  danger: '#e05244',
  ok: '#3f9e57',
};

export const SHIP_TUNING = {
  maxSpeed: 150, // px/s at full sail, beam reach, empty hold
  turnRate: 1.7, // rad/s at speed, before load and crew modifiers
  accel: 90, // px/s^2 toward target speed
  drag: 0.55, // 1/s velocity damping when sails are down
  sailSteps: [0, 0.35, 0.7, 1.0], // bare poles, half, full, crowding on
  loadSpeedPenalty: 0.011, // per unit of cargo weight
  gunSpeedPenalty: 0.045, // per cannon
  loadTurnPenalty: 0.008, // per unit of cargo weight
  ramDamage: 18,
  collideDamagePerSec: 6,
};

export const WIND_TUNING = {
  minKnots: 4,
  maxKnots: 15,
  driftPerSec: 0.012, // slow veer of the wind direction
  gustPeriodSec: 17,
  gustStrength: 2.5,
};

export const CREW_TUNING = {
  startCrew: 8,
  maxCrew: 24,
  hireCost: 12,
  wagePerDay: 2,
  foodPerDay: 1, // provisions per crew per day
  reloadBaseSec: 3.4,
  reloadPerCrewSec: 0.11,
  reloadMinSec: 1.1,
  sailHandlingPerCrew: 0.012, // turn-rate bonus per hand
};

export const GOODS = [
  { id: 'spice', name: 'Spices', weight: 2, base: 26 },
  { id: 'rum', name: 'Rum', weight: 2, base: 14 },
  { id: 'timber', name: 'Timber', weight: 4, base: 9 },
  { id: 'silk', name: 'Silk', weight: 1, base: 38 },
  { id: 'provisions', name: 'Provisions', weight: 1, base: 4 },
];

export const PORT_NAMES = ['Port Salina', 'Tortuga Cay', 'Isla Verde', 'Fort Marrow', 'Cove of Bells'];
export const SHIP_NAMES = ['Kestrel', 'Mourning Dove', 'Salt Wren', 'Gull Chaser'];
export const ENEMY_NAMES = ['Black Anemone', 'Widow\'s Grin', 'Salt Vulture', 'Hollow Tide'];

export const START_GOLD = 120;
export const WIN_GOLD = 1500;
export const HOLD_CAPACITY = 40; // weight units
export const CANNON_COST = 45;
export const CANNON_MAX = 6;
export const REPAIR_COST_PER_HULL = 2;
export const ENEMY_COUNT = 4;
export const DAY_LENGTH_SEC = 75;
