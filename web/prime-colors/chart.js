"use strict";

// The range input shares the plot's x-axis, so touch, hover and arrow keys
// can all read the exact integer counts without changing the grid selection.
function createCountChart(entries, reducedMotion) {
  const svg = document.querySelector("#count-plot");
  const position = document.querySelector("#chart-position");
  const count = document.querySelector("#chart-count");
  const limit = document.querySelector("#chart-limit");
  const series = document.querySelector("#chart-series");
  const max = entries.length;
  const gradient = svgNode("linearGradient", { id: "count-fill", x2: 0, y2: 1 });
  for (const [offset, opacity] of [[0, .24], [1, .02]]) {
    gradient.append(svgNode("stop", { offset, "stop-color": "currentColor", "stop-opacity": opacity }));
  }
  const axes = svgNode("g", { class: "chart-axes" });
  const curve = svgNode("g", {});
  const guide = svgNode("line", { stroke: "currentColor", "stroke-dasharray": "3 3" });
  const point = svgNode("circle", { r: 5, fill: "currentColor", stroke: "white", "stroke-width": 2 });
  svg.append(gradient, axes, curve, guide, point);

  let counts = [];
  let points = [];
  let baseline = 0;

  function inspect(value) {
    const [x, y] = points[value - 1];
    const total = counts[value - 1];
    position.value = value;
    position.setAttribute("aria-valuetext", t("chartReadout", { limit: value, count: total }));
    count.textContent = total;
    limit.textContent = " / " + value;
    point.setAttribute("cx", x);
    point.setAttribute("cy", y);
    guide.setAttribute("x1", x);
    guide.setAttribute("x2", x);
    guide.setAttribute("y1", y);
    guide.setAttribute("y2", baseline);
  }

  function label(x, y, value, anchor) {
    const text = svgNode("text", { x, y, "text-anchor": anchor });
    text.textContent = value;
    axes.append(text);
  }

  function draw(animate) {
    const { width, height } = svg.getBoundingClientRect();
    const left = 30, right = width - 15, top = 8;
    baseline = height - 22;
    const total = counts.at(-1);
    const ceiling = [1, 2, 4, 6, 10, 20, 30, 50, 100, 200, 400].find(n => n >= total);
    const y = n => baseline - (baseline - top) * n / ceiling;
    points = counts.map((n, i) => [left + (right - left) * i / (max - 1), y(n)]);
    axes.replaceChildren();
    for (const tick of ceiling === 1 ? [0, 1] : [0, ceiling / 2, ceiling]) {
      axes.append(svgNode("line", { x1: left, x2: right, y1: y(tick), y2: y(tick) }));
      label(left - 7, y(tick) + 4, tick, "end");
    }
    label(left, height - 3, 1, "middle");
    const interval = max / (width < 480 ? 5 : 10);
    for (let i = interval; i <= max; i += interval) {
      label(points[i - 1][0], height - 3, i, "middle");
    }

    // A step rises exactly at a matching integer. Skip redundant horizontal
    // segments and use a straight diagonal when every integer matches.
    let d = `M${left} ${points[0][1]}`;
    if (total === max) d += `L${right} ${top}`;
    else {
      points.forEach(([x, py], i) => {
        if (i && counts[i] !== counts[i - 1]) d += `H${x}V${py}`;
      });
      d += `H${right}`;
    }
    curve.replaceChildren(
      svgNode("path", { d: `${d}V${baseline}H${left}Z`, fill: "url(#count-fill)" }),
      svgNode("path", { d, stroke: "currentColor", "stroke-width": 2.5, "stroke-linejoin": "round", fill: "none" })
    );
    if (total <= 30) {
      points.forEach(([cx, cy], i) => {
        if (counts[i] !== (counts[i - 1] ?? 0)) {
          curve.append(svgNode("circle", { cx, cy, r: 3, fill: "currentColor" }));
        }
      });
    }
    inspect(Number(position.value));
    // Replace an unfinished reveal immediately on rapid selections.
    for (const animation of svg.getAnimations({ subtree: true })) animation.cancel();
    if (animate && !reducedMotion.matches) {
      curve.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
        { duration: 680, easing: "cubic-bezier(.25,.65,.35,1)" });
      point.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 480, duration: 220, fill: "backwards" });
      guide.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 480, duration: 220, fill: "backwards" });
    }
  }

  position.addEventListener("input", () => inspect(Number(position.value)));
  position.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || event.buttons) return;
    const rect = position.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    inspect(1 + Math.round(ratio * (max - 1)));
  });
  position.addEventListener("pointerleave", () => inspect(max));
  position.addEventListener("blur", () => inspect(max));
  new ResizeObserver(() => draw(false)).observe(svg);

  return (selection, animate) => {
    counts = cumulativeCounts(selection, entries);
    const key = !selection ? "chartAll" : selection.value === 1 ? "chartPrimes"
      : selection.prime ? "chartMultiples" : "chartFactors";
    series.textContent = t(key, { value: selection?.value });
    position.value = max;
    draw(animate);
  };
}
