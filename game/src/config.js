// Senja Island Run — all tuning numbers and the sunset palette in one place.
// Nothing here reads the network or the clock; the world is built from a seed.
export const VIEW = { w: 1280, h: 800 };

export const WORLD = {
  length: 15000, // world width in px; the lagoon (finish) sits near the end
  waterY: 600, // sea level in world coords (y grows downwards)
  ceiling: 60, // highest the plane may fly
  seed: 20261127,
};

export const PLANE = {
  startX: 320,
  startFuel: 100,
  maxSpeed: 260, // px/s at full throttle
  minSpeed: 30,
  takeoffSpeed: 135, // need this much speed + nose up to leave the water
  maxPitch: 0.62, // radians
  pitchRate: 1.9, // rad/s while a pitch key is held
  fuelBurnFull: 1.05, // fuel %/s at full throttle
  fuelBurnIdle: 0.32,
  crashSink: 190, // |vertical speed| at water contact above this = crash
  crashPitch: 0.5, // nose-down steeper than this at contact = crash
  softSink: 55, // |vertical speed| at touchdown at or below this = soft
};

export const COLORS = {
  skyTop: '#2b1055',
  skyMid: '#7b2d8b',
  skyLow: '#ff7e3d',
  horizon: '#ffb347',
  sunCore: '#fff3b0',
  sunGlow: '#ff9a3d',
  seaDeep: '#0b3d66',
  seaShallow: '#1b7f8e',
  seaGlitter: '#ffd98a',
  sand: '#f2d38a',
  palm: '#1e7a4c',
  palmDark: '#14603c',
  rock: '#5c5470',
  planeCream: '#fff4d6',
  planeCoral: '#ff5a4e',
  planeTeal: '#0fa3a3',
  ringGold: '#ffd94d',
  ringCore: '#fffbe0',
  hudInk: '#fff7e6',
  hudDim: '#ffd9a0',
};

// Mission definitions: name, briefing, and the numbers the game logic uses.
export const MISSIONS = [
  {
    id: 1,
    key: '1',
    name: 'Island Hop',
    brief: 'Thread all 8 glowing rings across the islands, then water-land in the home lagoon.',
    rings: 8,
    fuel: 100,
    timeLimit: 0, // 0 = no timer
  },
  {
    id: 2,
    key: '2',
    name: 'Rescue Run',
    brief: 'Pick up 3 stranded sailors, then deliver them to the clinic island. Fuel is tight.',
    sailors: 3,
    fuel: 58,
    timeLimit: 240,
  },
  {
    id: 3,
    key: '3',
    name: 'Free Flight',
    brief: 'Chase rings for points and practise water landings. No pressure.',
    rings: 999,
    fuel: 100,
    timeLimit: 0,
  },
];

export const SCORE = {
  ring: 100,
  nearMiss: 25,
  sailor: 150,
  delivery: 300,
  softLanding: 200,
  timeBonusPerSec: 5,
};
