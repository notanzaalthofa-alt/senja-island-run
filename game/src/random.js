// Seeded random numbers so the island chain is the same every run,
// while still feeling hand-placed. Mulberry32, tiny and deterministic.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Range helper: rng in [0,1) -> value in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one item from an array with the seeded rng.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Smooth 1D value noise for the sea and the wind: interpolate between
// random control points so waves and gusts never jump.
export function makeNoise1D(rng, points, span) {
  const vals = [];
  for (let i = 0; i < points; i++) vals.push(rng() * 2 - 1);
  return function noise(x) {
    const t = ((x / span) % points + points) % points;
    const i = Math.floor(t);
    const f = t - i;
    const a = vals[i];
    const b = vals[(i + 1) % points];
    const s = f * f * (3 - 2 * f); // smoothstep
    return a + (b - a) * s;
  };
}
