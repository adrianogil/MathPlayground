"use strict";

// The spiral uses the same numbers and colors as the 10×10 edition.
const gridSize = document.body.dataset.gridSize === "20" ? 20 : 10;
const maximum = gridSize * gridSize;
const spiral = document.body.dataset.layout === "spiral" ? numberSpiral(maximum) : null;

let language = "pt-BR";
function t(key, values = {}) {
  const parameters = { max: maximum, ...values };
  return translations[language][key].replace(/\{(\w+)\}/g, (_, name) => parameters[name]);
}

// Fixed colors spaced across OKLab hue, lightness, and saturation so distinct
// primes do not merely get near-identical pastel hex values. Repeated factors
// repeat their bands. The first 25 colors match the original 1–100 page;
// the additional 53 colors extend the palette to the primes through 400.
const palette = [
  "#8fb8ec", "#f1a38e", "#e6c563", "#a8c88d", "#b6a0da",
  "#79c7c8", "#e69dbb", "#005500", "#5500bb", "#bb0011",
  "#0077aa", "#bb33bb", "#339900", "#663355", "#aa7733",
  "#ff3377", "#7766ff", "#88ee22", "#ff66ee", "#004488",
  "#995577", "#ff6600", "#559988", "#775500", "#0099ff",
  "#00ffdd", "#00cc66", "#eeccff", "#880099", "#117755",
  "#0044dd", "#553300", "#bb77ff", "#99aa00", "#8877bb",
  "#550077", "#aa0066", "#0000bb", "#cc7788", "#880000",
  "#dd9900", "#6655aa", "#ee1100", "#115555", "#8833dd",
  "#bbee99", "#ee99ff", "#cc4488", "#00aacc", "#99ddff",
  "#bb9977", "#ffccbb", "#777700", "#22bb99", "#dd66bb",
  "#1166ff", "#aacc22", "#bb5544", "#ffdd00", "#44ddaa",
  "#ff7788", "#00ff99", "#8899ff", "#663388", "#00ccff",
  "#770066", "#332288", "#884444", "#dd44dd", "#007700",
  "#88aa77", "#dd0055", "#9955aa", "#5544ee", "#445577",
  "#aa55ee", "#4488cc", "#3366cc"
];

const numbers = Array.from({ length: maximum }, (_, index) => factorize(index + 1));
const primes = numbers.filter(number => number.prime);
const inks = new Map(primes.map(({ value }, index) => {
  const color = palette[index];
  const [r, g, b] = color.slice(1).match(/../g).map(hex => parseInt(hex, 16));
  const light = .299 * r + .587 * g + .114 * b > 145;
  return [value, { color, texture: index % 8, contrast: light ? "#10133188" : "#ffffffcf" }];
}));
const grid = document.querySelector("#number-grid");
const primeGrid = document.querySelector("#prime-grid");
const legend = document.querySelector("#prime-legend");
const inspector = document.querySelector(".inspector");
const play = document.querySelector("#play");
const clear = document.querySelector("#clear-filter");
const modes = ["colors-only", "patterns"];
const versions = document.querySelectorAll(".grid-versions a");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const updateCountChart = createCountChart(numbers, reducedMotion);
const factorMode = document.querySelector("#factor-mode");
const updateFactorChart = createFactorChart(numbers, factorMode, reducedMotion);
const tiles = [];
const intervalMs = 2400;
play.style.setProperty("--interval", `${intervalMs}ms`);
let selected = null;
let playback = null;
// A worked example keeps all the colors visible on the first visit.
let example = numbers[59];

// Colors occupy the same positions in all layouts. Textures repeat, so the
// numerical labels and full factorization remain available independently.
function mark(className, prime) {
  const { color, contrast, texture } = inks.get(prime);
  const element = document.createElement("span");
  element.className = className;
  element.style.setProperty("--color", color);
  element.style.setProperty("--texture-ink", contrast);
  element.dataset.texture = texture;
  element.setAttribute("aria-hidden", "true");
  return element;
}

function describe(number) {
  if (number.value === 1) return t("oneLabel");
  if (number.prime) return t("primeLabel", { value: number.value });
  return `${number.value} = ${number.factors.join(" × ")}`;
}

function populateGrid(container, entries) {
  const winding = spiral && container === grid;
  entries.forEach((number, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = number.prime ? "number-tile is-prime" : "number-tile";
    button.dataset.number = number.value;
    const row = Math.floor(index / gridSize);
    const column = index % gridSize;
    button.style.setProperty("--wave", winding ? index / (maximum - 1) : (row + column) / (gridSize * 2 - 2));
    if (winding) {
      const { x, y } = spiral.points[index];
      button.style.left = x + "%";
      button.style.top = y + "%";
    }
    const bands = document.createElement("span");
    bands.className = "bands";
    number.factors.forEach(prime => bands.append(mark("band", prime)));
    const label = document.createElement("span");
    label.className = "number-label";
    label.textContent = number.value;
    button.append(bands, label);
    button.addEventListener("click", () => selectNumber(number));
    button.addEventListener("keydown", event => {
      const stride = winding ? 1 : gridSize;
      const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -stride, ArrowDown: stride }[event.key];
      if (offset === undefined) return;
      event.preventDefault();
      const target = Math.max(0, Math.min(entries.length - 1, index + offset));
      container.children[target].focus();
    });
    container.append(button);
    tiles.push({ button, number, row, column, winding });
  });
}

function explain(number) {
  if (!number) return t("pickExplanation");
  const { value, factors, powers, prime } = number;
  if (value === 1) return t("oneExplanation");
  if (prime) return t("primeExplanation", { value });
  return t("compositeExplanation", {
    count: factors.length,
    colors: t(powers.size === 1 ? "colorOne" : "colorMany", { count: powers.size })
  });
}

function filterStatus() {
  if (!selected) return t("showAll");
  const { value, powers, prime } = selected;
  if (value === 1) return t("allPrimes", { count: primes.length });
  if (prime) {
    const count = Math.floor(maximum / value);
    return t(count === 1 ? "multiplesOne" : "multiplesMany", { value, count });
  }
  return t("factorsStatus", { value, factors: [...powers.keys()].join(", ") });
}

function renderInspector() {
  const number = selected || example;
  const value = number?.value;
  const factors = number?.factors || [];
  const repeated = number && factors.length > number.powers.size;
  const equation = document.querySelector("#equation");
  document.querySelector("#selected-value").textContent = value ?? "–";
  document.querySelector("#number-kind").textContent = t(!number ? "noSelection"
    : value === 1 ? "unit" : number.prime ? "prime" : "composite");
  drawFlower(document.querySelector("#flower"), factors.map(factor => inks.get(factor).color));
  if (!number) equation.textContent = t("pick");
  else if (value === 1) equation.textContent = t("oneEquation");
  else if (number.prime) equation.textContent = t("primeEquation", { value });
  else equation.textContent = `${value} = ${powerProduct(number.powers)}`;
  document.querySelector("#expanded").textContent = repeated ? describe(number) : "";
  const chips = document.querySelector("#factor-chips");
  chips.replaceChildren();
  for (const [prime, count] of number?.powers || []) {
    const chip = document.createElement("span");
    chip.className = "factor-chip";
    for (let i = 0; i < count; i++) chip.append(mark("swatch", prime));
    chip.append(String(prime));
    chip.title = t(count === 1 ? "bandOne" : "bandMany", { factor: prime, count });
    chips.append(chip);
  }
  document.querySelector("#explanation").textContent = explain(number);
  document.querySelector("#filter-status").textContent = filterStatus();
  clear.disabled = !number;
}

function renderSelection(animate = true) {
  const origin = selected ? selected.value - 1 : 0;
  if (spiral) {
    document.querySelector("#spiral-progress").style.strokeDashoffset = 1 - origin / (maximum - 1);
  }
  const row = Math.floor(origin / gridSize);
  const column = origin % gridSize;
  for (const tile of tiles) {
    const { button, number } = tile;
    const related = relatedTo(selected, number);
    button.setAttribute("aria-pressed", String(number === selected));
    button.classList.toggle("is-related", related);
    button.classList.toggle("is-muted", Boolean(selected && !related && number !== selected));
    if (!animate || reducedMotion.matches) continue;
    tile.pulse?.cancel();
    if (!selected || related || number === selected) {
      const delay = tile.winding
        ? Math.abs(number.value - 1 - origin) * 500 / maximum
        : Math.hypot(tile.column - column, tile.row - row) * 400 / gridSize;
      tile.pulse = button.animate([
        { scale: "1" }, { scale: ".89", offset: .24 }, { scale: "1.07", offset: .58 }, { scale: "1" }
      ], { duration: 460, delay, easing: "ease-in-out" });
    }
  }
  for (const button of legend.children) {
    const number = numbers[button.dataset.prime - 1];
    button.setAttribute("aria-pressed", String(number === selected));
    button.classList.toggle("is-factor", Boolean(!selected?.prime && relatedTo(selected, number)));
  }
  renderInspector();
  updateCountChart(selected, animate);
  updateFactorChart(selected || example, animate);
  updateVersionLinks();
}

function selectNumber(number) {
  setPlaying(false);
  example = null;
  selected = number === selected ? null : number;
  renderSelection();
}

function step(direction) {
  const current = selected || example;
  const index = current ? current.value - 1 : direction > 0 ? -1 : 0;
  selected = numbers[(index + direction + maximum) % maximum];
  example = null;
  renderSelection();
  // Only scroll when the next number would be out of view.
  const viewport = grid.parentElement;
  const tile = grid.children[selected.value - 1];
  const rect = tile.getBoundingClientRect();
  const bounds = viewport.getBoundingClientRect();
  const top = parseFloat(getComputedStyle(tile).scrollMarginTop);
  if (rect.top < top || rect.bottom > innerHeight - 8 || rect.left < bounds.left || rect.right > bounds.right) {
    tile.scrollIntoView({
      block: "nearest", inline: "nearest", behavior: reducedMotion.matches ? "instant" : "smooth"
    });
  }
}

// Relative links with a fragment work directly from disk, without cookies
// or browser storage. Never resume playback just because a page opened.
function updateVersionLinks() {
  const params = new URLSearchParams();
  if (language !== "pt-BR") params.set("lang", language);
  if (factorMode.value !== "prime") params.set("factors", factorMode.value);
  if (!example) params.set("n", selected?.value ?? 0);
  for (const id of modes) {
    if (document.body.classList.contains(id)) params.set(id, "1");
  }
  for (const link of versions) link.hash = params.toString();
}

function setPlaying(active) {
  clearInterval(playback);
  playback = active ? setInterval(() => step(1), intervalMs) : null;
  play.classList.toggle("playing", active);
  const label = play.querySelector("span");
  label.dataset.i18n = active ? "pause" : "play";
  label.textContent = t(label.dataset.i18n);
}

if (spiral) {
  grid.style.setProperty("--diameter", spiral.diameter + "%");
  const points = spiral.points.map(({ x, y }) => x + "," + y).join(" ");
  document.querySelector("#spiral-track").setAttribute("points", points);
  document.querySelector("#spiral-progress").setAttribute("points", points);
} else {
  drawWave(document.querySelector("#wave"));
}
populateGrid(grid, numbers);
populateGrid(primeGrid, primes);
for (const number of primes) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "prime-key";
  button.dataset.prime = number.value;
  button.append(mark("swatch", number.value), String(number.value));
  button.addEventListener("click", () => selectNumber(number));
  legend.append(button);
}

clear.addEventListener("click", () => selectNumber(null));
play.addEventListener("click", () => {
  setPlaying(!playback);
  if (playback) {
    example = null;
    step(1);
  }
});
for (const [id, direction] of [["previous", -1], ["next", 1]]) {
  document.getElementById(id).addEventListener("click", () => {
    setPlaying(false);
    step(direction);
  });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) setPlaying(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") setPlaying(false);
});
const settings = new URLSearchParams(location.hash.slice(1));
if (Array.from(factorMode.options).some(option => option.value === settings.get("factors"))) {
  factorMode.value = settings.get("factors");
}
factorMode.addEventListener("change", () => {
  updateFactorChart(selected || example, true);
  updateVersionLinks();
});
if (settings.has("n")) {
  example = null;
  selected = numbers[Number(settings.get("n")) - 1] ?? null;
}
for (const id of modes) {
  const button = document.getElementById(id);
  const enabled = settings.get(id) === "1";
  document.body.classList.toggle(id, enabled);
  button.setAttribute("aria-pressed", String(enabled));
  button.addEventListener("click", () => {
    const active = document.body.classList.toggle(id);
    button.setAttribute("aria-pressed", String(active));
    updateVersionLinks();
  });
}
document.querySelector("#details").addEventListener("click", event => {
  event.currentTarget.setAttribute("aria-expanded", String(inspector.classList.toggle("expanded")));
});

function setLanguage(locale) {
  language = Object.hasOwn(translations, locale) ? locale : "pt-BR";
  document.documentElement.lang = language;
  const layout = spiral ? t("spiral") : `${gridSize}×${gridSize}`;
  document.title = `${t("title")} · ${layout}`;
  document.querySelector('meta[name="description"]').content = t("description");
  document.querySelector("#language").value = language;
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const button of document.querySelectorAll("[data-label]")) {
    button.title = t(button.dataset.label);
    button.setAttribute("aria-label", button.title);
  }
  grid.setAttribute("aria-label", t("gridLabel"));
  for (const { button, number } of tiles) {
    button.title = describe(number);
    button.setAttribute("aria-label", button.title);
  }
  for (const button of legend.children) {
    button.setAttribute("aria-label", t("highlightPrime", { value: button.dataset.prime }));
  }
  renderSelection(false);
}

document.querySelector("#language").addEventListener("change", event => setLanguage(event.target.value));
setLanguage(settings.get("lang"));
