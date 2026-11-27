// A small seeded random number generator: the same seed gives the same run,
// which is what makes the screenshot scenes repeatable. Mulberry-style,
// written here as a tiny counter hash.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `items` using the seeded stream. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** A value in [low, high) from the seeded stream. */
export function range(random, low, high) {
  return low + random() * (high - low);
}
