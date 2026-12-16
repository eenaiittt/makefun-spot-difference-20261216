// Twin Atlas — scene generation.
//
// A scene is a field of procedurally placed objects in a 100x100 panel
// space, plus a list of differences. The left picture draws the field as
// generated; the right picture draws the same field with each difference
// applied as a mutation to one object (recoloured, vanished, resized,
// mirrored, swapped for another kind, striped, or nudged). Because both
// pictures come from one field, every difference is guaranteed to be a
// real, findable change at a known position — the puzzle is solvable by
// construction, and the census below can count the whole atlas exactly.

import { Rng, sceneSeed } from './prng.js';
import { WORLDS, SCENES_PER_WORLD, differencesFor } from './atlas.js';

/** Kinds that belong in the sky band rather than on the ground. */
const SKY_KINDS = new Set(['cloud', 'bird', 'kite', 'balloon', 'star', 'moon', 'sun', 'planet', 'rocket', 'butterfly']);

/** The seven ways the right picture can disagree with the left. */
export const MUTATIONS = ['recolor', 'vanish', 'resize', 'mirror', 'swap', 'stripe', 'nudge'];

const COLS = 8;
const ROWS = 6;

/**
 * Grow one scene. `world` indexes WORLDS, `scene` is 0..5 within the world;
 * `seedOverride` lets the daily and endless modes grow off-atlas scenes in
 * a chosen world. Returns plain data; painting lives in paint.js.
 */
export function growScene(world, scene, seedOverride) {
  const theme = WORLDS[world % WORLDS.length];
  const seed = seedOverride ?? sceneSeed(world, scene);
  const place = new Rng(seed).fork('placement');
  const paint = new Rng(seed).fork('paintwork');
  const mutate = new Rng(seed).fork('mutations');

  // Placement: one jittered slot per grid cell, a few cells left empty so
  // the field breathes. Lower rows are nearer the viewer, so objects grow.
  const cells = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) cells.push({ col, row });
  }
  const emptyCount = place.int(3, 6);
  const empties = new Set(place.shuffled(cells).slice(0, emptyCount).map((c) => c.row * COLS + c.col));

  const objects = [];
  for (const { col, row } of cells) {
    if (empties.has(row * COLS + col)) continue;
    const skyBand = row < 2;
    const pool = theme.kinds.filter((k) => SKY_KINDS.has(k) === skyBand);
    const kind = place.pick(pool.length ? pool : theme.kinds);
    const depth = row / (ROWS - 1);
    objects.push({
      id: objects.length,
      kind,
      x: (col + 0.5) * (100 / COLS) + place.range(-2.6, 2.6),
      y: 13 + row * 15.4 + place.range(-2.2, 2.2),
      s: (0.62 + depth * 0.75) * place.range(0.85, 1.18),
      color: paint.pick(theme.palette),
      accent: paint.pick(theme.palette),
      flip: paint.chance(0.5),
      variant: paint.int(0, 2),
      stripe: false,
    });
  }

  // Differences: distinct objects, mutation kinds dealt round-robin from a
  // shuffled deck so a scene shows variety instead of seven recolors.
  const wanted = differencesFor(scene);
  const targets = mutate.shuffled(objects).slice(0, wanted);
  const deck = mutate.shuffled(MUTATIONS);
  const differences = targets.map((obj, i) => {
    const type = deck[i % deck.length];
    return {
      id: i,
      objectId: obj.id,
      kind: obj.kind,
      type,
      x: obj.x,
      y: obj.y,
      r: Math.max(4.2, obj.s * 5.4),
      found: false,
    };
  });

  // The right picture: the same field with every mutation applied.
  const twin = objects.map((obj) => ({ ...obj }));
  for (const diff of differences) {
    const obj = twin[diff.objectId];
    const other = theme.palette.filter((c) => c !== obj.color);
    if (diff.type === 'recolor') obj.color = mutate.pick(other);
    else if (diff.type === 'vanish') obj.gone = true;
    else if (diff.type === 'resize') obj.s *= mutate.chance(0.5) ? 1.45 : 0.62;
    else if (diff.type === 'mirror') { obj.flip = !obj.flip; obj.color = mutate.pick(other); }
    else if (diff.type === 'swap') obj.kind = mutate.pick(theme.kinds.filter((k) => k !== obj.kind));
    else if (diff.type === 'stripe') obj.stripe = true;
    else if (diff.type === 'nudge') { obj.x += mutate.chance(0.5) ? 4.6 : -4.6; obj.y -= 2.4; }
  }

  return { world, scene, seed, theme, objects, twin, differences };
}

/**
 * Census the entire atlas: grow all 144 scenes and count what is really
 * there. The cover, the README and the tests all quote these numbers, so
 * the advertised scale can never drift from the generated truth.
 */
export function censusAtlas() {
  let scenes = 0;
  let differences = 0;
  let objects = 0;
  const kinds = new Set();
  const mutations = {};
  for (let world = 0; world < WORLDS.length; world++) {
    for (let scene = 0; scene < SCENES_PER_WORLD; scene++) {
      const grown = growScene(world, scene);
      scenes++;
      differences += grown.differences.length;
      objects += grown.objects.length;
      for (const obj of grown.objects) kinds.add(obj.kind);
      for (const diff of grown.differences) mutations[diff.type] = (mutations[diff.type] || 0) + 1;
    }
  }
  return { worlds: WORLDS.length, scenes, differences, objects, kinds: kinds.size, mutations };
}

/** The densest scene in the atlas, for the frame-budget benchmark. */
export function densestScene() {
  let best = null;
  for (let world = 0; world < WORLDS.length; world++) {
    for (let scene = 0; scene < SCENES_PER_WORLD; scene++) {
      const grown = growScene(world, scene);
      if (!best || grown.objects.length > best.objects.length) best = grown;
    }
  }
  return best;
}
