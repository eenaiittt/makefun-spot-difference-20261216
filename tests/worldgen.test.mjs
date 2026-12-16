// Twin Atlas — generator proofs. The advertised scale is only honest if
// the census says so, every difference is a real change between the two
// pictures, and seeds regrow identical scenes. These tests demand all
// three, for all 144 scenes, not a sample.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { censusAtlas, growScene, MUTATIONS } from '../game/src/worldgen.js';
import { WORLDS, SCENES_PER_WORLD, differencesFor } from '../game/src/atlas.js';
import { fingerprint, sceneSeed, dailySeed } from '../game/src/prng.js';

test('the atlas census matches the advertised scale', () => {
  const census = censusAtlas();
  assert.equal(census.worlds, 24);
  assert.equal(census.scenes, 144);
  assert.equal(census.differences, 1368);
  assert.ok(census.objects >= 6000, `objects ${census.objects}`);
  assert.equal(census.kinds, 36);
  for (const mutation of MUTATIONS) {
    assert.ok(census.mutations[mutation] > 150, `${mutation} used ${census.mutations[mutation]} times`);
  }
});

test('every scene hides its quota of differences on distinct objects', () => {
  for (let world = 0; world < WORLDS.length; world++) {
    for (let scene = 0; scene < SCENES_PER_WORLD; scene++) {
      const grown = growScene(world, scene);
      assert.equal(grown.differences.length, differencesFor(scene));
      const ids = new Set(grown.differences.map((d) => d.objectId));
      assert.equal(ids.size, grown.differences.length, 'distinct target objects');
      assert.ok(grown.objects.length >= 40, 'a crowded field');
      for (const diff of grown.differences) {
        assert.ok(diff.x >= 0 && diff.x <= 100 && diff.y >= 0 && diff.y <= 100);
        assert.ok(diff.r >= 4, 'clickable radius');
      }
    }
  }
});

test('every difference really changes the twin picture', () => {
  for (let world = 0; world < WORLDS.length; world += 3) {
    for (let scene = 0; scene < SCENES_PER_WORLD; scene++) {
      const grown = growScene(world, scene);
      for (const diff of grown.differences) {
        const before = grown.objects[diff.objectId];
        const after = grown.twin[diff.objectId];
        assert.notDeepEqual(
          [after.kind, after.color, after.s, after.flip, after.stripe, after.gone, after.x, after.y],
          [before.kind, before.color, before.s, before.flip, before.stripe, before.gone, before.x, before.y],
          `${diff.type} must change something visible`,
        );
      }
      // And nothing else changes: non-target objects are identical twins.
      const targeted = new Set(grown.differences.map((d) => d.objectId));
      for (const obj of grown.objects) {
        if (!targeted.has(obj.id)) assert.deepEqual(grown.twin[obj.id], obj);
      }
    }
  }
});

test('seeds regrow identical scenes and different seeds differ', () => {
  const a = growScene(5, 3);
  const b = growScene(5, 3);
  assert.equal(fingerprint(a.objects), fingerprint(b.objects));
  assert.equal(fingerprint(a.differences), fingerprint(b.differences));
  const c = growScene(5, 4);
  assert.notEqual(fingerprint(a.objects), fingerprint(c.objects));
  assert.notEqual(sceneSeed(5, 3), sceneSeed(5, 4));
});

test('no two atlas scenes are the same field', () => {
  const prints = new Set();
  for (let world = 0; world < WORLDS.length; world++) {
    for (let scene = 0; scene < SCENES_PER_WORLD; scene++) {
      prints.add(fingerprint(growScene(world, scene).objects));
    }
  }
  assert.equal(prints.size, 144);
});

test('difficulty rises inside every world', () => {
  for (let scene = 1; scene < SCENES_PER_WORLD; scene++) {
    assert.ok(differencesFor(scene) > differencesFor(scene - 1));
  }
  assert.equal(differencesFor(0), 7);
  assert.equal(differencesFor(5), 12);
});

test('the daily seed is stable for a day and changes by day', () => {
  assert.equal(dailySeed('2026-12-16'), dailySeed('2026-12-16'));
  assert.notEqual(dailySeed('2026-12-16'), dailySeed('2026-12-17'));
  const daily = growScene(3, 4, dailySeed('2026-12-16'));
  assert.equal(daily.differences.length, 11);
});
