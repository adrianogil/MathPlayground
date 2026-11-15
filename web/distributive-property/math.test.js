const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('./math.js');

test('Brazilian and dot decimal inputs become exact hundredths', () => {
  for (const [input, expected] of [
    ['12', 1200], ['  +18,25  ', 1825], ['-0.10', -10], [',5', 50],
    ['.01', 1], ['0002,30000', 230], ['10000.00', 1000000],
    ['-10000', -1000000], ['-0,00000', 0], ['1.', 100], [1.25, 125],
  ]) assert.equal(M.parse(input), expected, String(input));
});

test('rejects malformed, ambiguous, overprecise and out-of-range inputs', () => {
  for (const input of [
    '', ' ', '.', ',', '1e3', 'NaN', 'Infinity', '1.000,5', '1,000.5',
    '1 000', '1/2', '--2', '2,3,4', '0.001', '10000.01', '-10000.01',
    '9007199254740993', '<script>', '1'.repeat(65), null, undefined, {}, [], NaN, Infinity,
  ]) assert.equal(M.parse(input), null, String(input));
});

test('formats exact integers without floating-point artifacts', () => {
  assert.equal(M.format(1825), '18,25');
  assert.equal(M.format(-1), '−0,01');
  assert.equal(M.format(10, 4), '0,001');
  assert.equal(M.format(300, 4), '0,03');
  assert.equal(M.format(0, 4), '0');
  assert.equal(M.format(-0), '0');
  assert.equal(M.format(1000000000000, 4), '100.000.000');
  assert.equal(M.format(123456, 0), '123.456');
  assert.equal(M.format(12345678, 4), '1.234,5678');
  assert.throws(() => M.format(0.1), RangeError);
  assert.throws(() => M.format(100, -1), RangeError);
});

test('shows both directions of distributivity with known intermediate products', () => {
  assert.deepEqual(M.calculate(1200, 1800, 'B', 1000), {
    selected: 1800, other: 1200, first: 1000, second: 800,
    partial1: 1200000, partial2: 960000, total: 2160000,
    splitPercent: 1000 / 1800 * 100,
  });
  assert.deepEqual(M.calculate(1200, 1800, 'A', 1000), {
    selected: 1200, other: 1800, first: 1000, second: 200,
    partial1: 1800000, partial2: 360000, total: 2160000,
    splitPercent: 1000 / 1200 * 100,
  });
  const decimal = M.calculate(10, 30, 'B', 10);
  assert.equal(M.format(decimal.partial1, 4), '0,01');
  assert.equal(M.format(decimal.partial2, 4), '0,02');
  assert.equal(M.format(decimal.total, 4), '0,03');
});

test('signed factors preserve signs and make the sum equal the original product', () => {
  const mixed = M.calculate(250, -125, 'B', 100);
  assert.equal(mixed.first, -100);
  assert.equal(mixed.second, -25);
  assert.equal(mixed.partial1, -25000);
  assert.equal(mixed.partial2, -6250);
  assert.equal(M.format(mixed.total, 4), '−3,125');
  const both = M.calculate(-250, -125, 'A', 200);
  assert.equal(both.partial1, 25000);
  assert.equal(both.partial2, 6250);
  assert.equal(M.format(both.total, 4), '3,125');
});

test('all split endpoints, zero factors and supported limits satisfy the identity', () => {
  const values = [-1000000, -13500, -125, -1, 0, 1, 10, 275, 1800, 1000000];
  for (const a of values) for (const b of values) for (const factor of ['A', 'B']) {
    const magnitude = Math.abs(factor === 'A' ? a : b);
    for (const split of [0, 1, Math.floor(magnitude / 3), Math.floor(magnitude / 2), magnitude].filter(n => n <= magnitude)) {
      const result = M.calculate(a, b, factor, split);
      assert.equal(result.first + result.second, result.selected);
      assert.equal(result.partial1 + result.partial2, result.total);
      assert.ok(Number.isSafeInteger(result.total));
      assert.ok(result.splitPercent >= 0 && result.splitPercent <= 100);
      if (magnitude === 0) assert.equal(result.splitPercent, 0);
      if (split === 0) assert.equal(result.partial1, 0);
      if (split === magnitude) assert.equal(result.partial2, 0);
    }
  }
});

test('invalid API arguments fail before calculating misleading results', () => {
  for (const args of [
    [1000001, 1, 'A', 0], [1, Infinity, 'B', 0], [1.5, 1, 'A', 0],
    [100, 200, 'C', 0], [100, 200, 'A', -1], [100, 200, 'A', 101],
    [100, 200, 'B', 1.5], [0, 200, 'A', 1],
  ]) assert.throws(() => M.calculate(...args), RangeError);
});

test('suggested splits isolate place values or halve a round number', () => {
  for (const [value, expected] of [
    [1800, 1000], [2700, 2000], [13500, 10000], [150, 100],
    [-1800, 1000], [2000, 1000], [1, 0], [0, 0],
  ]) assert.equal(M.suggestedSplit(value), expected);
  assert.throws(() => M.suggestedSplit(NaN), RangeError);
});
