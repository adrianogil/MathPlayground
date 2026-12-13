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

if (typeof module !== "undefined") module.exports = { factorize, powerProduct, relatedTo };
