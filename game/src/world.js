// The island chain: islands, rings, sailors, fuel pontoons and the lagoon.
// Built once from the seed in config.js; pure data, no drawing here.
import { WORLD, MISSIONS } from './config.js';
import { mulberry32, range, pick } from './random.js';

function islandTopAt(island, x) {
  // Smooth hill profile: 1 at the centre, 0 at the edges.
  const t = (x - island.x) / (island.w / 2);
  if (t < -1 || t > 1) return WORLD.waterY;
  return WORLD.waterY - island.h * (1 - t * t);
}

export function buildWorld(missionId) {
  const rng = mulberry32(WORLD.seed + missionId * 7919);
  const islands = [];
  const kinds = ['sand', 'palms', 'village', 'rock'];
  // A chain of islands from x=1400 to just before the lagoon.
  let x = 1300;
  let i = 0;
  while (x < WORLD.length - 2600) {
    const w = range(rng, 420, 760);
    const h = range(rng, 90, 210);
    const kind = kinds[i % kinds.length];
    const palms = [];
    const palmCount = kind === 'palms' ? 5 : kind === 'village' ? 2 : kind === 'sand' ? 2 : 0;
    for (let p = 0; p < palmCount; p++) {
      palms.push({ dx: range(rng, -w * 0.32, w * 0.32), h: range(rng, 34, 58), lean: range(rng, -0.35, 0.35) });
    }
    islands.push({ x, w, h, kind, palms, cx: x + w / 2, huts: kind === 'village' ? Math.floor(range(rng, 2, 4)) : 0 });
    x += w + range(rng, 620, 1050);
    i++;
  }
  // The clinic island for mission 2 sits mid-chain, marked with a red cross hut.
  const clinic = islands[Math.floor(islands.length / 2)] || islands[0];
  if (clinic) clinic.kind = 'clinic';

  // Rings: a gentle sine path across the whole chain, heights vary.
  const rings = [];
  const ringCount = missionId === 3 ? 14 : MISSIONS[missionId - 1].rings;
  for (let r = 0; r < ringCount; r++) {
    const rx = 1500 + r * ((WORLD.length - 3400) / ringCount);
    const ry = 330 + Math.sin(r * 1.15) * 130 + range(rng, -40, 40);
    rings.push({ x: rx, y: Math.max(150, Math.min(500, ry)), r: 48, taken: false, near: false, phase: rng() * Math.PI * 2 });
  }

  // Sailors for mission 2: stranded on small rocks between islands.
  const sailors = [];
  if (missionId === 2) {
    const spots = [2600, 5600, 8800];
    for (const sx of spots) {
      sailors.push({ x: sx, y: WORLD.waterY, picked: false, wave: rng() * Math.PI * 2 });
    }
  }

  // Fuel pontoons floating on the water between islands.
  const pontoons = [];
  for (const px of [3400, 6800, 10200, 12600]) {
    pontoons.push({ x: px, y: WORLD.waterY, taken: false });
  }

  // Home lagoon: the finish, ringed by buoys near the end of the world.
  const lagoon = { x0: WORLD.length - 1900, x1: WORLD.length - 700 };

  // Birds: flocks that drift across the sky.
  const birds = [];
  for (let b = 0; b < 9; b++) {
    birds.push({ x: range(rng, 0, WORLD.length), y: range(rng, 120, 300), speed: range(rng, 14, 30), size: range(rng, 7, 13), phase: rng() * Math.PI * 2 });
  }

  // Far parallax silhouettes: big soft island shapes behind the play field.
  const farIslands = [];
  for (let f = 0; f < 12; f++) {
    farIslands.push({ x: f * 1350 + range(rng, -200, 200), w: range(rng, 500, 1100), h: range(rng, 60, 150) });
  }

  return { islands, rings, sailors, pontoons, lagoon, birds, farIslands, clinic, islandTopAt };
}
