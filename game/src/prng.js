// Twin Atlas — deterministic randomness.
//
// Every scene in the atlas is grown from a seed, never from Math.random, so
// the 144 scenes are identical on every machine, the daily challenge is the
// same puzzle for everyone who opens it that day, and the test suite can
// census the whole atlas and demand exact totals. A string seed is hashed
// with FNV-1a into 32 bits, then a mulberry32 generator does the drawing.
// Subsystems split their own streams (seed ^ constant) so that adding a
// decorative draw in one place never reshuffles the puzzle somewhere else.

/** Hash any string to an unsigned 32-bit integer (FNV-1a). */
export function hashSeed(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A small, fast, seedable generator. One instance per subsystem stream. */
export class Rng {
  constructor(seed) {
    this.state = (typeof seed === 'string' ? hashSeed(seed) : seed >>> 0) || 0x9e3779b9;
  }

  /** Next float in [0, 1). */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Float in [min, max). */
  range(min, max) {
    return min + this.next() * (max - min);
  }

  /** Integer in [min, max], both ends included. */
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** True with probability p. */
  chance(p) {
    return this.next() < p;
  }

  /** One element of a non-empty array. */
  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  /** A shuffled copy; the input is left alone. */
  shuffled(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /** Weighted choice: weights[i] is the relative weight of list[i]. */
  weighted(list, weights) {
    let total = 0;
    for (const w of weights) total += w;
    let roll = this.next() * total;
    for (let i = 0; i < list.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  /** A child stream that draws independently of this one. */
  fork(tag) {
    return new Rng((this.state ^ hashSeed(tag)) >>> 0);
  }
}

/** The seed that names one atlas scene: world w, scene s within it. */
export function sceneSeed(world, scene) {
  return hashSeed(`twin-atlas/world-${world}/scene-${scene}`);
}

/** The seed for a calendar day's challenge, e.g. dailySeed('2026-12-16'). */
export function dailySeed(dayText) {
  return hashSeed(`twin-atlas/daily/${dayText}`);
}

/**
 * A stable fingerprint of generated data, used by the tests to prove that
 * the same seed regrows the same scene and different seeds do not collide.
 */
export function fingerprint(value) {
  return hashSeed(JSON.stringify(value)).toString(16).padStart(8, '0');
}
