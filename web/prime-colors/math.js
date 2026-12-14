"use strict";

function factorize(value) {
  const factors = [];
  const powers = new Map();
  let remaining = value;
  for (let divisor = 2; divisor * divisor <= remaining; divisor += 1) {
    while (remaining % divisor === 0) {
      factors.push(divisor);
      powers.set(divisor, (powers.get(divisor) || 0) + 1);
      remaining /= divisor;
    }
  }
  if (remaining > 1) {
    factors.push(remaining);
    powers.set(remaining, 1);
  }
  return { value, factors, powers, prime: factors.length === 1 };
}

function powerProduct(powers) {
  return Array.from(powers, ([prime, count]) => {
    const exponent = count === 1 ? "" : String(count).split("").map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("");
    return prime + exponent;
  }).join(" × ");
}

function relatedTo(selection, candidate) {
  if (!selection) return false;
  if (selection.value === 1) return candidate.prime;
  return selection.prime
    ? candidate.value % selection.value === 0
    : selection.powers.has(candidate.value);
}

// The unfiltered board includes every number. Count each matching tile once,
// even when it is a repeated factor or also appears in the prime-only grid.
function cumulativeCounts(selection, entries) {
  let count = 0;
  return entries.map(number => {
    if (!selection || relatedTo(selection, number)) count++;
    return count;
  });
}

function factorCount({ factors, powers }, mode) {
  if (mode === "prime") return factors.length;
  if (mode === "distinct") return powers.size;
  if (mode !== "divisors") throw new RangeError("Unknown factor count mode");
  // A divisor can use each prime anywhere from zero times to its full exponent.
  let count = 1;
  for (const exponent of powers.values()) count *= exponent + 1;
  return count;
}

// Archimedean spiral with dimensions in circle diameters. As the radius
// grows, decrease the angle between neighbors to keep the spacing uniform.
function numberSpiral(count) {
  const spacing = 1.16;
  const slope = 1.26 / (2 * Math.PI);
  const centers = [{ x: 0, y: 0 }];
  let radius = 0;
  let angle = 0;
  for (let i = 1; i < count; i++) {
    // Leave room for the two adjoining rings when 1 highlights the primes.
    radius = 1.22 + slope * angle;
    centers.push({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
    angle += spacing / Math.hypot(radius, slope);
  }
  // Use the same percentage scale on both axes, with space for focus rings.
  const diameter = 50 / (radius + .65);
  return {
    diameter,
    points: centers.map(({ x, y }) => ({ x: 50 + x * diameter, y: 50 + y * diameter }))
  };
}

if (typeof module !== "undefined") module.exports = { factorize, powerProduct, relatedTo, cumulativeCounts, factorCount, numberSpiral };
