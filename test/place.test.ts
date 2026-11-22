// Where the Run buttons go (src/client/place.ts): on a step's top-left
// corner, sized by the zoom, hidden behind a window in front and when
// zoomed far out.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CanvasWindow } from '@hyperpane/sdk/client';
import { place, SIZE } from '../src/client/place.ts';

const win = (id: number, x: number, y: number, z: number): CanvasWindow => ({
  id,
  plugin: 'widgets',
  kind: 'panel',
  title: `w${id}`,
  frame: { x, y, width: 400, height: 300 },
  z,
  server: null,
  focused: false,
  selected: false,
});
const identity = (p: { x: number; y: number }) => p;

test('a step gets a button over its top-left corner; other windows none', () => {
  const spots = place([win(1, 100, 100, 1), win(2, 600, 100, 2)], new Set([1]), 1, identity);
  assert.deepEqual(spots, [{ window: 1, x: 100 - Math.round(SIZE * 0.6), y: 100 - Math.round(SIZE * 0.6), size: SIZE }]);
});

test('hidden where a window in front covers the corner, and when zoomed far out', () => {
  const windows = [win(1, 100, 100, 1), win(2, 50, 50, 2)];
  assert.deepEqual(place(windows, new Set([1]), 1, identity), []);
  assert.equal(place(windows, new Set([2]), 1, identity).length, 1);
  assert.deepEqual(place([win(1, 0, 0, 1)], new Set([1]), 0.2, identity), []);
});

test('it grows and shrinks with the zoom, within bounds', () => {
  assert.equal(place([win(1, 0, 0, 1)], new Set([1]), 4, identity)[0].size, Math.round(SIZE * 1.25));
  assert.equal(place([win(1, 0, 0, 1)], new Set([1]), 0.4, identity)[0].size, Math.round(SIZE * 0.7));
});
