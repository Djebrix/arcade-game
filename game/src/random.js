// Seeded random numbers: deterministic so a screenshot preset renders identically every run.
export function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

export function randomPick(random, items) {
  return items[Math.floor(random() * items.length)];
}

// Irregular polygon outline for an asteroid: radii jittered around 1 so every rock looks different.
export function makeRockOutline(random, points, radius) {
  const outline = [];
  for (let i = 0; i < points; i++) {
    outline.push(0.72 + random() * 0.45);
  }
  return { points, radius, outline };
}
