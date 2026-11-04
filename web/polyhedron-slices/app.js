(function () {
  'use strict';
  const G = window.SliceGeometry;
  const $ = id => document.getElementById(id);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = { playing: !motion.matches, phase: .26, angle: 0, speed: 1, rotating: true };
  const yaw = .55, pitch = .38;
  const view = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  let dirty = true, lastTime = null, dragging = null;

  const panels = G.createSolids().map((solid, index) => {
    const article = document.createElement('article');
    article.className = 'solid';
    article.style.setProperty('--solid-color', solid.color);
    article.setAttribute('aria-labelledby', `solid-${index}`);
    article.innerHTML = `<span class="solid-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><div class="solid-heading"><h2 id="solid-${index}">${solid.name}</h2></div><canvas tabindex="0" role="img" aria-label="${solid.name}: rotating wireframe with a horizontal cross-section. Drag or use arrow keys to rotate."></canvas><div class="solid-footer"><span class="symbol" aria-label="${solid.symbol.replace(/<sup>/g, ' to the power ').replace(/<\/sup>/g, '')}">${solid.symbol}</span><div class="topology"><span><b>${solid.vertices.length}</b> V · <b>${solid.edges.length}</b> E · <b>${solid.faces.length}</b> F</span><span class="slice-label">Cross-section</span></div></div>`;
    $('gallery').append(article);
    const canvas = article.querySelector('canvas');
    const panel = { solid, index, article, canvas, context: canvas.getContext('2d'), label: article.querySelector('.slice-label'), turnX: 0, turnY: 0, width: 0, height: 0, count: -1 };

    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      dragging = { panel, id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (!dragging || dragging.panel !== panel || dragging.id !== event.pointerId) return;
      panel.turnY += (event.clientX - dragging.x) * .012;
      panel.turnX += (event.clientY - dragging.y) * .012;
      dragging.x = event.clientX; dragging.y = event.clientY;
      dirty = true;
    });
    const release = () => { if (dragging?.panel === panel) dragging = null; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);
    canvas.addEventListener('keydown', event => {
      const steps = { ArrowLeft: [0, -.12], ArrowRight: [0, .12], ArrowUp: [-.12, 0], ArrowDown: [.12, 0] };
      if (!steps[event.key]) return;
      event.preventDefault();
      panel.turnX += steps[event.key][0]; panel.turnY += steps[event.key][1]; dirty = true;
    });
    return panel;
  });

  function syncControls() {
    $('play-icon').textContent = state.playing ? 'Ⅱ' : '▶';
    $('play-label').textContent = state.playing ? 'Pause' : 'Play';
    $('play').setAttribute('aria-label', state.playing ? 'Pause animation' : 'Play animation');
    $('status').textContent = state.playing ? 'Sweeping upward' : 'Paused · explore a slice';
    $('status-dot').classList.toggle('paused', !state.playing);
    syncHeight();
  }

  function syncHeight() {
    const height = G.sweepHeight(state.phase);
    $('height').value = Math.round(state.phase * 1000);
    $('height-value').value = `${height < 0 ? '−' : '+'}${Math.abs(height).toFixed(2)}`;
    $('height').setAttribute('aria-valuetext', `y = ${height.toFixed(2)}, ${Math.round(state.phase * 100)} percent from bottom to top`);
  }

  function resize(panel) {
    const rect = panel.canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (panel.width !== rect.width || panel.height !== rect.height || panel.dpr !== dpr) {
      panel.width = rect.width; panel.height = rect.height; panel.dpr = dpr;
      panel.canvas.width = Math.round(rect.width * dpr); panel.canvas.height = Math.round(rect.height * dpr);
    }
    panel.context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function render(panel) {
    resize(panel);
    const { context: ctx, width, height, solid, index } = panel;
    ctx.clearRect(0, 0, width, height);
    const size = Math.min(width * .34, height * .30);
    const project = ([x, y, z]) => [width * .5 + size * (Math.cos(yaw) * x - Math.sin(yaw) * z), height * .50 + size * (Math.sin(pitch) * (Math.sin(yaw) * x + Math.cos(yaw) * z) - Math.cos(pitch) * y)];
    const ax = .3 + .16 * Math.sin(state.angle * .6 + index) + panel.turnX;
    const ay = state.angle + index * .67 + panel.turnY;
    const az = .16 + .17 * Math.cos(state.angle * .4 + index * .8);
    const rotated = p => G.rotate(p, ax, ay, az);
    const vertices = solid.vertices.map(rotated);
    const front = solid.faces.map(face => G.dot(rotated(face.normal), view) > 0);
    const screen = vertices.map(project);
    const sliceHeight = G.sweepHeight(state.phase);
    const polygon = G.slice(vertices, solid.edges, sliceHeight);
    const path = points => {
      ctx.beginPath(); points.forEach((point, i) => { const [x, y] = project(point); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      if (points.length > 2) ctx.closePath();
    };
    const edge = ({ a, b }) => { ctx.beginPath(); ctx.moveTo(...screen[a]); ctx.lineTo(...screen[b]); ctx.stroke(); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = solid.color; ctx.lineWidth = 1.25; ctx.globalAlpha = .27;
    solid.edges.filter(e => !e.faces.some(i => front[i])).forEach(edge);
    ctx.globalAlpha = 1;

    // The plane is fixed in world space; only the solid rotates.
    const extent = 1.2;
    path([[-extent, sliceHeight, -extent], [extent, sliceHeight, -extent], [extent, sliceHeight, extent], [-extent, sliceHeight, extent]]);
    ctx.fillStyle = 'rgba(229, 226, 216, 0.055)'; ctx.fill();
    ctx.strokeStyle = 'rgba(207, 206, 191, 0.24)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = solid.color; ctx.lineWidth = 1.65; ctx.globalAlpha = .9;
    solid.edges.filter(e => e.faces.some(i => front[i])).forEach(edge);
    ctx.globalAlpha = 1;

    if (polygon.length) {
      path(polygon);
      if (polygon.length > 2) { ctx.fillStyle = 'rgba(255,255,244,0.075)'; ctx.fill(); }
      ctx.strokeStyle = '#fffff6'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#fffff6';
      for (const point of polygon) { const [x, y] = project(point); ctx.beginPath(); ctx.arc(x, y, 2.8, 0, Math.PI * 2); ctx.fill(); }
    }
    if (panel.count !== polygon.length) {
      panel.count = polygon.length;
      panel.label.textContent = polygon.length >= 3 ? `${polygon.length}-sided slice` : polygon.length === 2 ? 'Line segment' : polygon.length === 1 ? 'Single point' : 'Outside solid';
      panel.canvas.setAttribute('aria-label', `${solid.name}. ${panel.label.textContent}. Drag or use arrow keys to rotate.`);
    }
  }

  $('play').addEventListener('click', () => { state.playing = !state.playing; syncControls(); dirty = true; });
  $('reset').addEventListener('click', () => {
    state.phase = .26; state.angle = 0; state.speed = 1; state.rotating = true; state.playing = !motion.matches;
    $('speed').value = '1'; $('rotation').checked = true;
    panels.forEach(panel => { panel.turnX = 0; panel.turnY = 0; });
    syncControls(); dirty = true;
  });
  $('rotation').addEventListener('change', event => { state.rotating = event.target.checked; dirty = true; });
  $('speed').addEventListener('change', event => { state.speed = Number(event.target.value); });
  $('height').addEventListener('input', event => { state.phase = Number(event.target.value) / 1000; state.playing = false; syncControls(); dirty = true; });
  motion.addEventListener('change', event => { if (event.matches) { state.playing = false; syncControls(); dirty = true; } });
  const observer = new ResizeObserver(() => { dirty = true; });
  panels.forEach(panel => observer.observe(panel.canvas));
  window.addEventListener('resize', () => { dirty = true; });
  document.addEventListener('visibilitychange', () => { lastTime = null; });

  function frame(time) {
    const delta = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, .1);
    lastTime = time;
    if (!document.hidden && state.playing) {
      state.phase = (state.phase + delta * state.speed / 14) % 1;
      if (state.rotating) state.angle = (state.angle + delta * state.speed * Math.PI * 2 / 36) % (Math.PI * 20);
      syncHeight(); dirty = true;
    }
    if (dirty && !document.hidden) { panels.forEach(render); dirty = false; }
    requestAnimationFrame(frame);
  }
  syncControls();
  requestAnimationFrame(frame);
})();
