/* Convex geometry shared by the offline page and Node's built-in test runner. */
(function (root) {
  'use strict';
  const EPS = 1e-7;
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const scale = (a, s) => a.map(v => v * s);
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => scale(a, 1 / Math.hypot(...a));
  const mean = points => scale(points.reduce(add, [0, 0, 0]), 1 / points.length);

  function unique(points) {
    const result = [];
    for (const p of points) if (!result.some(q => Math.hypot(...sub(p, q)) < EPS)) result.push(p);
    return result;
  }

  function orderFace(indices, vertices, normal) {
    const center = mean(indices.map(i => vertices[i]));
    const u = unit(sub(vertices[indices[0]], center));
    const v = cross(normal, u);
    return indices.slice().sort((a, b) => {
      const pa = sub(vertices[a], center), pb = sub(vertices[b], center);
      return Math.atan2(dot(pa, v), dot(pa, u)) - Math.atan2(dot(pb, v), dot(pb, u));
    });
  }

  // Supporting planes recover polygonal faces without triangulation diagonals.
  function convexHull(points) {
    const vertices = unique(points);
    const faces = [], seen = new Set();
    for (let i = 0; i < vertices.length - 2; i++) {
      for (let j = i + 1; j < vertices.length - 1; j++) {
        for (let k = j + 1; k < vertices.length; k++) {
          const n = cross(sub(vertices[j], vertices[i]), sub(vertices[k], vertices[i]));
          if (Math.hypot(...n) < EPS) continue;
          let normal = unit(n);
          let distances = vertices.map(p => dot(normal, sub(p, vertices[i])));
          if (distances.some(d => d > EPS) && distances.some(d => d < -EPS)) continue;
          if (distances.some(d => d > EPS)) { normal = scale(normal, -1); distances = distances.map(d => -d); }
          const indices = distances.flatMap((d, index) => Math.abs(d) < EPS ? [index] : []);
          const key = indices.join(',');
          if (seen.has(key)) continue;
          seen.add(key);
          faces.push({ indices: orderFace(indices, vertices, normal), normal });
        }
      }
    }
    const edgeMap = new Map();
    faces.forEach((face, faceIndex) => face.indices.forEach((a, i) => {
      const b = face.indices[(i + 1) % face.indices.length];
      const pair = [Math.min(a, b), Math.max(a, b)], key = pair.join(',');
      if (!edgeMap.has(key)) edgeMap.set(key, { a: pair[0], b: pair[1], faces: [] });
      edgeMap.get(key).faces.push(faceIndex);
    }));
    return { vertices, faces, edges: [...edgeMap.values()] };
  }

  function normalize(points) {
    const center = mean(points), centered = points.map(p => sub(p, center));
    const radius = Math.max(...centered.map(p => Math.hypot(...p)));
    return centered.map(p => scale(p, 1 / radius));
  }

  function rectify(mesh) { return mesh.edges.map(({ a, b }) => scale(add(mesh.vertices[a], mesh.vertices[b]), .5)); }
  function truncate(mesh) {
    return mesh.edges.flatMap(({ a, b }) => [add(scale(mesh.vertices[a], 2 / 3), scale(mesh.vertices[b], 1 / 3)), add(scale(mesh.vertices[a], 1 / 3), scale(mesh.vertices[b], 2 / 3))]);
  }

  function createSolids() {
    const phi = (1 + Math.sqrt(5)) / 2;
    const tetra = convexHull([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]);
    const cube = convexHull([-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z]))));
    const octa = convexHull([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]);
    const ico = convexHull([-1, 1].flatMap(a => [-1, 1].flatMap(b => [[0, a, b * phi], [a, b * phi, 0], [b * phi, 0, a]])));
    const definitions = [
      ['Tetrahedron', '{3, 3}', '#ec998a', tetra.vertices],
      ['Cube', '{4, 3}', '#edbf70', cube.vertices],
      ['Octahedron', '{3, 4}', '#cbd078', octa.vertices],
      ['Dodecahedron', '{5, 3}', '#92c9a6', ico.faces.map(f => mean(f.indices.map(i => ico.vertices[i])))],
      ['Icosahedron', '{3, 5}', '#6fc9ce', ico.vertices],
      ['Cuboctahedron', '(3.4)<sup>2</sup>', '#79b9e8', rectify(cube)],
      ['Truncated octahedron', '4.6<sup>2</sup>', '#a4a6e9', truncate(octa)],
      ['Icosidodecahedron', '(3.5)<sup>2</sup>', '#c4a0df', rectify(ico)],
      ['Truncated tetrahedron', '3.6<sup>2</sup>', '#e5a0bc', truncate(tetra)]
    ];
    return definitions.map(([name, symbol, color, points]) => ({ name, symbol, color, ...convexHull(normalize(points)) }));
  }

  function rotate(point, x, y, z) {
    const [px, py, pz] = point;
    const y1 = py * Math.cos(x) - pz * Math.sin(x), z1 = py * Math.sin(x) + pz * Math.cos(x);
    const x2 = px * Math.cos(y) + z1 * Math.sin(y), z2 = -px * Math.sin(y) + z1 * Math.cos(y);
    return [x2 * Math.cos(z) - y1 * Math.sin(z), x2 * Math.sin(z) + y1 * Math.cos(z), z2];
  }

  function slice(vertices, edges, height) {
    const points = [];
    for (const { a, b } of edges) {
      const p = vertices[a], q = vertices[b], da = p[1] - height, db = q[1] - height;
      if (Math.abs(da) < EPS) points.push([p[0], height, p[2]]);
      if (Math.abs(db) < EPS) points.push([q[0], height, q[2]]);
      if ((da < -EPS && db > EPS) || (db < -EPS && da > EPS)) {
        const t = da / (da - db);
        points.push([p[0] + t * (q[0] - p[0]), height, p[2] + t * (q[2] - p[2])]);
      }
    }
    const polygon = unique(points);
    if (polygon.length < 3) return polygon;
    const center = mean(polygon);
    polygon.sort((a, b) => Math.atan2(a[2] - center[2], a[0] - center[0]) - Math.atan2(b[2] - center[2], b[0] - center[0]));
    // If a plane contains an edge/face, retain only actual polygon corners.
    return polygon.filter((p, i) => {
      const prev = polygon[(i + polygon.length - 1) % polygon.length], next = polygon[(i + 1) % polygon.length];
      return Math.hypot(...cross(sub(p, prev), sub(next, p))) > EPS;
    });
  }

  function sectionArea(points) {
    if (points.length < 3) return 0;
    return Math.abs(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p[0] * q[2] - q[0] * p[2]; }, 0)) / 2;
  }
  const sweepHeight = phase => -1.1 + 2.2 * Math.max(0, Math.min(1, phase));
  const api = { EPS, add, sub, scale, dot, cross, mean, convexHull, normalize, createSolids, rotate, slice, sectionArea, sweepHeight };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SliceGeometry = api;
})(typeof window !== 'undefined' ? window : globalThis);
