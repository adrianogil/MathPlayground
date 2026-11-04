(function () {
  'use strict';
  const M = window.TorusMath;
  const $ = id => document.getElementById(id);
  const SIZE = 300, SCALE = 82, LAYERS = 48, LOOP_MS = 16000, TRAIL = 0.045;
  const PANEL = '#141310';
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [];
  let phase = 0, playing = !motionPreference.matches, tilt = 0;
  let frame = null, lastTime = null;

  function screen(point) { return { x: SIZE / 2 + SCALE * point.x, y: SIZE / 2 - SCALE * point.y }; }
  function line(path, a, b) {
    const start = screen(a), end = screen(b);
    path.moveTo(start.x, start.y); path.lineTo(end.x, end.y);
  }
  function depthLayer(depth, extent) {
    return Math.max(0, Math.min(LAYERS - 1, Math.floor((depth / extent + 1) * LAYERS / 2)));
  }
  function createCard(config) {
    const figure = document.createElement('figure');
    figure.className = 'knot'; figure.style.setProperty('--knot-color', config.color);
    const heading = document.createElement('h3'); heading.textContent = config.name;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${config.name}, T(${config.p}, ${config.q}), ${M.crossingNumber(config.p, config.q)} minimal crossings. A white point follows its single closed path on a torus.`);
    const caption = document.createElement('figcaption');
    caption.append(document.createTextNode(`T(${config.p}, ${config.q}),`));
    const crossings = document.createElement('span'); crossings.className = 'crossings'; crossings.textContent = `c = ${M.crossingNumber(config.p, config.q)}`;
    caption.append(crossings); figure.append(heading, canvas, caption); $('gallery').append(figure);
    return { ...config, canvas, ctx: canvas.getContext('2d'), background: document.createElement('canvas') };
  }
  function buildGeometry(card) {
    card.points = M.sampleKnot(card.p, card.q, 1440, tilt);
    card.extent = Math.max(...card.points.map(p => Math.abs(p.depth)), 0.001);
    card.paths = Array.from({ length: LAYERS }, () => new Path2D());
    card.segmentLayers = [];
    for (let i = 0; i < card.points.length - 1; i++) {
      const a = card.points[i], b = card.points[i + 1];
      const layer = depthLayer((a.depth + b.depth) / 2, card.extent);
      card.segmentLayers.push(layer); line(card.paths[layer], a, b);
    }
    const rgb = card.color.match(/[a-f\d]{2}/gi).map(v => parseInt(v, 16));
    card.colors = Array.from({ length: LAYERS }, (_, i) => {
      const brightness = 0.46 + 0.54 * i / (LAYERS - 1);
      return `rgb(${rgb.map(v => Math.round(v * brightness)).join(',')})`;
    });
  }
  function buildBackground(card) {
    const canvas = card.background;
    canvas.width = card.canvas.width; canvas.height = card.canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / SIZE, 0, 0, canvas.height / SIZE, 0, 0);
    ctx.fillStyle = PANEL; ctx.fillRect(0, 0, SIZE, SIZE);
    if (!$('mesh').checked) return;
    const back = new Path2D(), front = new Path2D();
    for (const points of M.meshLines(tilt)) {
      for (let i = 0; i < points.length - 1; i++) {
        line(points[i].depth + points[i + 1].depth > 0 ? front : back, points[i], points[i + 1]);
      }
    }
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = '#292a26'; ctx.stroke(back);
    ctx.strokeStyle = '#41413a'; ctx.stroke(front);
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const card of cards) {
      const size = Math.max(1, Math.round(card.canvas.getBoundingClientRect().width * dpr));
      if (card.canvas.width !== size || card.canvas.height !== size) {
        card.canvas.width = size; card.canvas.height = size; buildBackground(card);
      }
    }
    render();
  }
  function drawCard(card) {
    const ctx = card.ctx, count = card.points.length - 1;
    const position = M.wrap(phase + card.offset);
    const head = M.interpolate(card.points, position);
    // Place the small round marker on the strand's surface, so nearby pieces
    // of its own centerline cannot erase its leading edge.
    const headLayer = depthLayer(head.depth + 3.4 / SCALE, card.extent);
    const highlights = new Map();
    // Clip both ends of the short trail, including across t = 2π. Each piece
    // occupies its strand's depth layer, so a rear tracer can pass underneath.
    const start = (position - TRAIL) * count, end = position * count;
    for (let i = Math.floor(start); i < Math.ceil(end); i++) {
      const index = ((i % count) + count) % count;
      const layer = card.segmentLayers[index];
      if (!highlights.has(layer)) highlights.set(layer, new Path2D());
      const a = M.interpolate(card.points, Math.max(start, i) / count);
      const b = M.interpolate(card.points, Math.min(end, i + 1) / count);
      line(highlights.get(layer), a, b);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(card.background, 0, 0);
    ctx.setTransform(card.canvas.width / SIZE, 0, 0, card.canvas.height / SIZE, 0, 0);
    for (let layer = 0; layer < LAYERS; layer++) {
      // An opaque narrow halo separates overpasses from the strand below.
      // Butt caps keep the halo from erasing adjacent depth-layer endpoints.
      ctx.lineCap = 'butt'; ctx.lineWidth = 6.5; ctx.strokeStyle = PANEL; ctx.stroke(card.paths[layer]);
      ctx.lineCap = 'round'; ctx.lineWidth = 2.8; ctx.strokeStyle = card.colors[layer]; ctx.stroke(card.paths[layer]);
      if (highlights.has(layer)) { ctx.strokeStyle = '#fffdf5'; ctx.lineWidth = 3.1; ctx.stroke(highlights.get(layer)); }
      if (layer === headLayer) {
        const point = screen(head);
        ctx.beginPath(); ctx.arc(point.x, point.y, 3.4, 0, M.TAU); ctx.fillStyle = '#fffdf5'; ctx.fill();
      }
    }
  }
  function render() {
    cards.forEach(drawCard);
    $('phase').value = Math.round(phase * 1000);
    $('phase-value').value = `${Math.round(phase * 100)}%`;
  }
  function schedule() {
    if (playing && !document.hidden && frame === null) frame = requestAnimationFrame(tick);
  }
  function stopFrame() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null; lastTime = null;
  }
  function updatePlayback() {
    stopFrame();
    $('play-icon').textContent = playing ? 'Ⅱ' : '▶';
    $('play-label').textContent = playing ? 'Pause' : 'Play';
    $('play').setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
    $('status').textContent = playing ? 'Following the thread' : 'Paused';
    $('status-dot').classList.toggle('paused', !playing);
    schedule();
  }
  function tick(now) {
    frame = null;
    if (!playing || document.hidden) { lastTime = null; return; }
    if (lastTime !== null) phase = M.wrap(phase + (now - lastTime) / LOOP_MS * Number($('speed').value));
    lastTime = now; render(); schedule();
  }
  function updateTilt() {
    const degrees = Number($('tilt').value);
    tilt = degrees * Math.PI / 180;
    $('tilt-value').value = `${degrees}°`;
    $('view-label').textContent = degrees === 0 ? 'VIEW DOWN THE AXIS' : `TILTED VIEW · ${degrees}°`;
    cards.forEach(card => { buildGeometry(card); buildBackground(card); });
    lastTime = null; render();
  }
  M.PRESETS.forEach(config => { const card = createCard(config); buildGeometry(card); cards.push(card); });
  $('play').addEventListener('click', () => { playing = !playing; updatePlayback(); });
  $('reset').addEventListener('click', () => {
    phase = 0; $('speed').value = '1'; $('mesh').checked = true; $('tilt').value = '0';
    playing = !motionPreference.matches; updateTilt(); updatePlayback();
  });
  $('phase').addEventListener('input', () => {
    phase = Number($('phase').value) / 1000; playing = false; updatePlayback(); render();
  });
  $('speed').addEventListener('change', () => { lastTime = null; });
  $('mesh').addEventListener('change', () => { cards.forEach(buildBackground); render(); });
  $('tilt').addEventListener('input', updateTilt);
  motionPreference.addEventListener('change', event => { if (event.matches) { playing = false; updatePlayback(); } });
  document.addEventListener('visibilitychange', () => { stopFrame(); schedule(); });
  new ResizeObserver(resize).observe($('gallery'));
  resize(); updatePlayback();
})();
