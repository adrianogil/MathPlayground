'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('./math.js');
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) < tolerance, `${a} ≠ ${b}`);

test('all nine reference knots close and lie on the claimed torus', () => {
  const expected = [3, 5, 7, 8, 9, 10, 14, 15, 24];
  M.PRESETS.forEach(({ p, q }, index) => {
    assert.equal(M.gcd(p, q), 1);
    assert.equal(M.crossingNumber(p, q), expected[index]);
    const start = M.knotPoint(p, q, 0), end = M.knotPoint(p, q, M.TAU);
    for (const coordinate of ['x', 'y', 'z']) close(start[coordinate], end[coordinate]);
    for (let i = 0; i < 101; i++) {
      const point = M.knotPoint(p, q, M.TAU * i / 101);
      close((Math.hypot(point.x, point.y) - 1) ** 2 + point.z ** 2, M.RHO ** 2);
    }
  });
});

test('axis projection has exactly the advertised crossings, with distinct strand heights', () => {
  // Same polar direction requires t2 = t1 + 2πk/p. Equal radii then
  // require t1 = πn/q − πk/p. Enumerate independently of the formula.
  for (const { p, q } of M.PRESETS) {
    const pairs = new Map(), locations = [];
    for (let k = 1; k < p; k++) {
      for (let n = 0; n < 2 * q; n++) {
        const t1 = M.wrap(n / (2 * q) - k / (2 * p)) * M.TAU;
        const t2 = M.wrap(t1 / M.TAU + k / p) * M.TAU;
        const key = [t1, t2].sort((a, b) => a - b).map(t => t.toFixed(7)).join(',');
        if (pairs.has(key)) continue;
        const a = M.knotPoint(p, q, t1), b = M.knotPoint(p, q, t2);
        close(a.x, b.x); close(a.y, b.y);
        assert.ok(Math.abs(a.z - b.z) > 0.01, 'a projected crossing must not be a self-intersection');
        pairs.set(key, true); locations.push(a);
      }
    }
    assert.equal(pairs.size, M.crossingNumber(p, q));
    for (let i = 0; i < locations.length; i++) {
      for (let j = i + 1; j < locations.length; j++) {
        assert.ok(Math.hypot(locations[i].x - locations[j].x, locations[i].y - locations[j].y) > 1e-6, 'no triple crossings');
      }
    }
  }
});

test('tilt preserves distances and places the higher axis-view strand in front', () => {
  for (const angle of [0, 0.3, 0.8, 70 * Math.PI / 180]) {
    for (let i = 0; i < 40; i++) {
      const point = M.knotPoint(5, 6, i / 40 * M.TAU);
      const projected = M.project(point, angle);
      close(projected.x ** 2 + projected.y ** 2 + projected.depth ** 2, point.x ** 2 + point.y ** 2 + point.z ** 2);
      if (angle === 0) close(projected.depth, point.z);
    }
  }
});

test('sampled tracer and its trailing endpoint remain continuous across the seam', () => {
  for (const { p, q } of M.PRESETS) {
    const points = M.sampleKnot(p, q);
    for (const phase of [-0.045, -0.000001, 0, 0.12345, 0.999999, 1, 2.25]) {
      const actual = M.interpolate(points, phase);
      const exact = M.project(M.knotPoint(p, q, phase * M.TAU));
      for (const key of ['x', 'y', 'depth']) close(actual[key], exact[key], 0.00015);
    }
    const before = M.interpolate(points, 1 - 1e-9), after = M.interpolate(points, 1 + 1e-9);
    assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 1e-6);
  }
});

test('every guide line is closed and remains on the same torus', () => {
  for (const line of M.meshLines(0)) {
    for (const key of ['x', 'y', 'depth']) close(line[0][key], line.at(-1)[key]);
    for (const point of line) close((Math.hypot(point.x, point.y) - 1) ** 2 + point.depth ** 2, M.RHO ** 2);
  }
});

test('crossing counts exclude links, unknots, and non-integer winding numbers', () => {
  for (const pair of [[2, 4], [3, 6], [1, 5], [0, 3], [2.5, 3], [NaN, 3], [2, Infinity]]) {
    assert.throws(() => M.crossingNumber(...pair), RangeError);
  }
  assert.equal(M.crossingNumber(6, 5), 24);
});
