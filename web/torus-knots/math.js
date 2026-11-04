/* Pure geometry, shared by the offline page and Node's test runner. */
(function (root) {
  'use strict';
  const TAU = 2 * Math.PI;
  const RHO = 0.48;
  const PRESETS = Object.freeze([
    { p: 2, q: 3, name: 'Trefoil', color: '#e39791', offset: 0.14 },
    { p: 2, q: 5, name: 'Cinquefoil', color: '#edbd6c', offset: 0.33 },
    { p: 2, q: 7, name: 'Septafoil', color: '#cbd378', offset: 0.48 },
    { p: 3, q: 4, name: '(3,4) torus knot', color: '#9dd0a8', offset: 0.23 },
    { p: 2, q: 9, name: 'Nonafoil', color: '#79cbd0', offset: 0.39 },
    { p: 3, q: 5, name: '(3,5) torus knot', color: '#81b9ed', offset: 0.61 },
    { p: 3, q: 7, name: '(3,7) torus knot', color: '#b1a9ed', offset: 0.28 },
    { p: 4, q: 5, name: '(4,5) torus knot', color: '#c3a2df', offset: 0.43 },
    { p: 5, q: 6, name: '(5,6) torus knot', color: '#e5a2bc', offset: 0.57 }
  ].map(Object.freeze));

  function gcd(a, b) {
    while (b) [a, b] = [b, a % b];
    return a;
  }
  function crossingNumber(p, q) {
    if (!Number.isInteger(p) || !Number.isInteger(q) || p < 2 || q < 2 || gcd(p, q) !== 1) {
      throw new RangeError('A torus knot needs coprime whole numbers p and q, both at least 2.');
    }
    return Math.min(p * (q - 1), q * (p - 1));
  }
  function torusPoint(u, v, rho = RHO) {
    const r = 1 + rho * Math.cos(v);
    return { x: r * Math.cos(u), y: r * Math.sin(u), z: rho * Math.sin(v) };
  }
  function knotPoint(p, q, t) { return torusPoint(p * t, q * t); }
  // Rotate within the image, then tilt around the horizontal axis. Increasing
  // depth comes toward the viewer, so painter's order preserves over/under.
  function project(point, tilt = 0, rotation = -Math.PI / 2) {
    const c = Math.cos(rotation), s = Math.sin(rotation);
    const x = c * point.x - s * point.y;
    const y = s * point.x + c * point.y;
    return {
      x,
      y: y * Math.cos(tilt) - point.z * Math.sin(tilt),
      depth: y * Math.sin(tilt) + point.z * Math.cos(tilt)
    };
  }
  function sampleKnot(p, q, count = 1440, tilt = 0) {
    return Array.from({ length: count + 1 }, (_, i) => project(knotPoint(p, q, TAU * i / count), tilt));
  }
  function meshLines(tilt = 0) {
    const lines = [];
    for (let j = 0; j < 28; j++) {
      lines.push(Array.from({ length: 65 }, (_, i) => project(torusPoint(TAU * j / 28, TAU * i / 64), tilt)));
    }
    for (let j = 0; j < 12; j++) {
      lines.push(Array.from({ length: 129 }, (_, i) => project(torusPoint(TAU * i / 128, TAU * j / 12), tilt)));
    }
    return lines;
  }
  function wrap(value) { return ((value % 1) + 1) % 1; }
  function interpolate(points, phase) {
    const count = points.length - 1;
    const position = wrap(phase) * count;
    const index = Math.min(count - 1, Math.floor(position));
    const f = position - index;
    const a = points[index], b = points[index + 1];
    return { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y), depth: a.depth + f * (b.depth - a.depth) };
  }
  const api = { TAU, RHO, PRESETS, gcd, crossingNumber, torusPoint, knotPoint, project, sampleKnot, meshLines, wrap, interpolate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TorusMath = api;
})(typeof window !== 'undefined' ? window : globalThis);
