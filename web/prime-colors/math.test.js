"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { factorize, powerProduct, relatedTo, cumulativeCounts, factorCount, numberSpiral } = require("./math.js");
const translations = require("./i18n.js");

const entries = Array.from({ length: 400 }, (_, index) => factorize(index + 1));

test("the grid and ring have one band per factor, including repeated primes", () => {
  assert.deepEqual(factorize(1).factors, []);
  assert.deepEqual(factorize(60).factors, [2, 2, 3, 5]);
  assert.deepEqual(factorize(256).factors, Array(8).fill(2));
  for (const { value, factors, powers } of entries) {
    assert.equal(factors.reduce((a, b) => a * b, 1), value);
    assert.deepEqual([...powers].flatMap(([p, n]) => Array(n).fill(p)), factors);
    for (const prime of factors) {
      for (let d = 2; d * d <= prime; d++) assert.notEqual(prime % d, 0);
    }
  }
});

test("exponents group only repeated factors", () => {
  for (const [n, expected] of [
    [6, "2 × 3"], [36, "2² × 3²"], [60, "2² × 3 × 5"],
    [256, "2⁸"], [384, "2⁷ × 3"], [400, "2⁴ × 5²"]
  ]) assert.equal(powerProduct(factorize(n).powers), expected);
});

test("the same selection drives the main grid, prime grid and palette", () => {
  const matches = (value, max) => {
    const selected = value === null ? null : factorize(value);
    return entries.slice(0, max).filter(n => relatedTo(selected, n)).map(n => n.value);
  };
  for (const [max, count] of [[100, 25], [400, 78]]) {
    assert.deepEqual(matches(null, max), []);
    assert.equal(matches(1, max).length, count);
    assert.ok(!matches(1, max).includes(1));
    assert.deepEqual(matches(36, max), [2, 3]);
    assert.deepEqual(matches(7, max), Array.from({ length: Math.floor(max / 7) }, (_, i) => 7 * (i + 1)));
  }
  assert.deepEqual(matches(256, 400), [2]);
  assert.deepEqual(matches(397, 400), [397]);
});

test("cumulative counts include the current position and only distinct matching tiles", () => {
  const board = entries.slice(0, 100);
  assert.deepEqual(cumulativeCounts(null, board), board.map(n => n.value));
  assert.deepEqual(cumulativeCounts(factorize(7), board), board.map(n => Math.floor(n.value / 7)));
  const primes = cumulativeCounts(factorize(1), board);
  assert.deepEqual(primes.slice(0, 10), [0, 1, 2, 2, 3, 3, 4, 4, 4, 4]);
  assert.equal(primes.at(-1), 25);
  const factors = cumulativeCounts(factorize(36), board);
  assert.deepEqual(factors.slice(0, 5), [0, 1, 2, 2, 2]);
  assert.equal(factors.at(-1), 2);
  assert.equal(cumulativeCounts(factorize(1), entries).at(-1), 78);
  assert.equal(cumulativeCounts(factorize(2), entries).at(-1), 200);
  assert.equal(cumulativeCounts(factorize(256), entries).at(-1), 1);
});

test("factor counts are per number and distinguish repeated primes, distinct primes and divisors", () => {
  const modes = ["prime", "distinct", "divisors"];
  for (const [value, expected] of [
    [2, [1, 1, 2]], [12, [3, 2, 6]], [60, [4, 3, 12]], [64, [6, 1, 7]],
    [97, [1, 1, 2]], [100, [4, 2, 9]], [256, [8, 1, 9]], [400, [6, 2, 15]]
  ]) {
    assert.deepEqual(modes.map(mode => factorCount(factorize(value), mode)), expected);
  }
  for (const entry of entries.slice(1)) {
    const divisors = entries.filter(n => entry.value % n.value === 0);
    assert.equal(factorCount(entry, "divisors"), divisors.length);
    assert.equal(factorCount(entry, "distinct"), divisors.filter(n => n.prime).length);
    assert.equal(factorCount(entry, "prime"), entry.factors.length);
  }
});

test("the spiral starts at the center and winds clockwise without overlapping or clipping", () => {
  const { points, diameter } = numberSpiral(100);
  assert.equal(points.length, 100);
  assert.deepEqual(points[0], { x: 50, y: 50 });
  assert.equal(points[1].y, 50);
  // The selected and related outlines extend .72 and .49 units beyond the circles.
  assert.ok(points[1].x - 50 > diameter + .72 + .49);
  let radius = 0;
  for (const [i, { x, y }] of points.entries()) {
    const r = Math.hypot(x - 50, y - 50);
    assert.ok(r + diameter / 2 <= 50);
    if (i) assert.ok(r > radius);
    radius = r;
    if (i > 1) {
      const prev = points[i - 1];
      assert.ok((prev.x - 50) * (y - 50) - (prev.y - 50) * (x - 50) > 0);
    }
    for (const other of points.slice(i + 1)) {
      assert.ok(Math.hypot(x - other.x, y - other.y) > diameter + 2 * .49);
    }
  }
});

test("all five languages cover the same controls and substitution names", () => {
  assert.deepEqual(Object.keys(translations).sort(), ["en", "fr", "ja", "ko", "pt-BR"]);
  const placeholders = value => [...new Set(value.match(/\{\w+\}/g))].sort();
  for (const [language, messages] of Object.entries(translations)) {
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(translations.en).sort(), language);
    for (const [key, value] of Object.entries(messages)) {
      assert.ok(value.trim(), language + " " + key);
      assert.deepEqual(placeholders(value), placeholders(translations.en[key]), language + " " + key);
    }
  }
});
