const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('./geometry.js');
const solids = G.createSolids();
const near = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) < tolerance, `${a} ≈ ${b}`);

const expected = [
  [4, 6, { 3: 4 }], [8, 12, { 4: 6 }], [6, 12, { 3: 8 }],
  [20, 30, { 5: 12 }], [12, 30, { 3: 20 }], [12, 24, { 3: 8, 4: 6 }],
  [24, 36, { 4: 6, 6: 8 }], [30, 60, { 3: 20, 5: 12 }], [12, 18, { 3: 4, 6: 4 }]
];

solids.forEach((solid, index) => {
  test(`${solid.name}: closed uniform solid with the expected polygonal faces`, () => {
    const [vertices, edges, faces] = expected[index];
    assert.equal(solid.vertices.length, vertices);
    assert.equal(solid.edges.length, edges);
    const counts = {};
    solid.faces.forEach(f => { counts[f.indices.length] = (counts[f.indices.length] || 0) + 1; });
    assert.deepEqual(counts, faces);
    assert.equal(vertices - edges + solid.faces.length, 2);
    const edgeLength = Math.hypot(...G.sub(solid.vertices[solid.edges[0].a], solid.vertices[solid.edges[0].b]));
    for (const edge of solid.edges) {
      assert.equal(edge.faces.length, 2, 'Every edge joins exactly two faces');
      near(Math.hypot(...G.sub(solid.vertices[edge.a], solid.vertices[edge.b])), edgeLength);
    }
    solid.vertices.forEach(p => near(Math.hypot(...p), 1));
    for (const face of solid.faces) {
      const origin = solid.vertices[face.indices[0]];
      assert.ok(G.dot(face.normal, origin) > 0, 'Face normal points outward');
      solid.vertices.forEach(p => assert.ok(G.dot(face.normal, G.sub(p, origin)) < G.EPS));
    }
  });
});

test('Cube: known square areas, a coplanar face, and empty exterior slices', () => {
  const cube = solids[1], r = 1 / Math.sqrt(3);
  for (const h of [0, -.2, .4, r, -r]) {
    const polygon = G.slice(cube.vertices, cube.edges, h);
    assert.equal(polygon.length, 4);
    near(G.sectionArea(polygon), 4 / 3);
  }
  assert.deepEqual(G.slice(cube.vertices, cube.edges, r + .001), []);
  assert.deepEqual(G.slice(cube.vertices, cube.edges, -r - .001), []);
});

test('A cube viewed along its body diagonal yields a regular hexagon and triangular caps', () => {
  const cube = solids[1];
  const vertices = cube.vertices.map(p => G.rotate(p, -Math.PI / 4, 0, Math.atan(1 / Math.sqrt(2))));
  const hexagon = G.slice(vertices, cube.edges, 0);
  assert.equal(hexagon.length, 6);
  const lengths = hexagon.map((p, i) => Math.hypot(...G.sub(p, hexagon[(i + 1) % 6])));
  lengths.forEach(length => near(length, lengths[0]));
  assert.equal(G.slice(vertices, cube.edges, .8).length, 3);
  assert.equal(G.slice(vertices, cube.edges, -.8).length, 3);
  assert.equal(G.slice(vertices, cube.edges, 1).length, 1);
});

test('Octahedron: a plane containing edges returns four unique corners, and a tip is a point', () => {
  const octa = solids[2];
  assert.equal(G.slice(octa.vertices, octa.edges, 0).length, 4);
  near(G.sectionArea(G.slice(octa.vertices, octa.edges, 0)), 2);
  assert.equal(G.slice(octa.vertices, octa.edges, 1).length, 1);
});

test('Every sampled cross-section lies on its plane, within the solid, in convex order', () => {
  for (const solid of solids) {
    for (const angle of [0, .47, 1.9]) {
      const vertices = solid.vertices.map(p => G.rotate(p, .37, angle, -.22));
      const normals = solid.faces.map(face => G.rotate(face.normal, .37, angle, -.22));
      for (const phase of [.05, .18, .32, .5, .61, .79, .94]) {
        const height = G.sweepHeight(phase), polygon = G.slice(vertices, solid.edges, height);
        for (const point of polygon) {
          near(point[1], height);
          for (let i = 0; i < solid.faces.length; i++) {
            const origin = vertices[solid.faces[i].indices[0]];
            assert.ok(G.dot(normals[i], G.sub(point, origin)) < G.EPS, `${solid.name}: point inside supporting planes`);
          }
        }
        if (polygon.length >= 3) {
          assert.ok(G.sectionArea(polygon) > 0);
          polygon.forEach((p, i) => {
            const q = polygon[(i + 1) % polygon.length], r = polygon[(i + 2) % polygon.length];
            assert.ok((q[0] - p[0]) * (r[2] - q[2]) - (q[2] - p[2]) * (r[0] - q[0]) > 0, 'Convex, consistently ordered corners');
          });
        }
      }
    }
  }
});

test('Integrating the moving slices recovers each independently triangulated solid volume', () => {
  for (const solid of solids) {
    const vertices = solid.vertices.map(p => G.rotate(p, .37, .81, -.22));
    let volume = 0;
    for (const { indices } of solid.faces) {
      const a = vertices[indices[0]];
      for (let i = 1; i < indices.length - 1; i++) volume += G.dot(a, G.cross(vertices[indices[i]], vertices[indices[i + 1]])) / 6;
    }
    const steps = 1200, dy = 2.2 / steps;
    let integral = 0;
    for (let i = 0; i < steps; i++) integral += G.sectionArea(G.slice(vertices, solid.edges, -1.1 + (i + .5) * dy)) * dy;
    near(integral, volume, 2e-5);
  }
});

test('The sweep travels strictly upward and spans beyond every unit-radius solid', () => {
  assert.ok(G.sweepHeight(0) < -1);
  assert.ok(G.sweepHeight(1) > 1);
  for (let i = 1; i <= 100; i++) assert.ok(G.sweepHeight(i / 100) > G.sweepHeight((i - 1) / 100));
  near(G.sweepHeight(.5), 0);
});
