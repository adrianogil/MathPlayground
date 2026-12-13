"use strict";

// Both plots use an integer range control over their x-axis. Pointer and
// keyboard inspection are temporary and never change the board selection.
function createPlot(svg, position, reducedMotion, stepped, readout) {
  const min = Number(position.min);
  const max = Number(position.max);
  const gradient = svgNode("linearGradient", { id: svg.id + "-fill", x2: 0, y2: 1 });
  for (const [offset, opacity] of [[0, .24], [1, .02]]) {
    gradient.append(svgNode("stop", { offset, "stop-color": "currentColor", "stop-opacity": opacity }));
  }
  const axes = svgNode("g", { class: "chart-axes" });
  const curve = svgNode("g", {});
  const cursor = svgNode("g", {});
  const guide = svgNode("line", { stroke: "currentColor", "stroke-dasharray": "3 3" });
  const point = svgNode("circle", { r: 5, fill: "currentColor", stroke: "white", "stroke-width": 2 });
  cursor.append(guide, point);
  svg.append(gradient, axes, curve, cursor);

  let counts = [];
  let points = [];
  let baseline = 0;
  let home = null;

  function inspect(value) {
    position.value = value ?? min;
    const total = value === null ? null : counts[value - min];
    position.setAttribute("aria-valuetext", readout(value, total));
    cursor.setAttribute("visibility", value === null ? "hidden" : "visible");
    if (value === null) return;
    const [x, y] = points[value - min];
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
    const peak = Math.max(...counts);
    const ceiling = [1, 2, 4, 6, 8, 10, 12, 20, 24, 30, 50, 100, 200, 400].find(n => n >= peak);
    const y = n => baseline - (baseline - top) * n / ceiling;
    points = counts.map((n, i) => [left + (right - left) * i / (max - min), y(n)]);
    axes.replaceChildren();
    for (const tick of ceiling === 1 ? [0, 1] : [0, ceiling / 2, ceiling]) {
      axes.append(svgNode("line", { x1: left, x2: right, y1: y(tick), y2: y(tick) }));
      label(left - 7, y(tick) + 4, tick, "end");
    }
    label(left, height - 3, min, "middle");
    const interval = max / (width < 480 ? 5 : 10);
    for (let i = interval; i <= max; i += interval) {
      label(points[i - min][0], height - 3, i, "middle");
    }

    let d = `M${left} ${points[0][1]}`;
    if (!stepped) {
      // Every integer has its own count, including dips back down at primes.
      for (const [x, py] of points.slice(1)) d += `L${x} ${py}`;
    } else if (peak === max) {
      d += `L${right} ${top}`;
    } else {
      points.forEach(([x, py], i) => {
        if (i && counts[i] !== counts[i - 1]) d += `H${x}V${py}`;
      });
      d += `H${right}`;
    }
    curve.replaceChildren(
      svgNode("path", { d: `${d}V${baseline}H${left}Z`, fill: `url(#${gradient.id})` }),
      svgNode("path", { d, stroke: "currentColor", "stroke-width": stepped ? 2.5 : Math.min(2, width / max),
        "stroke-linejoin": "round", fill: "none" })
    );
    if (stepped && peak <= 30) {
      points.forEach(([cx, cy], i) => {
        if (counts[i] !== (counts[i - 1] ?? 0)) {
          curve.append(svgNode("circle", { cx, cy, r: 3, fill: "currentColor" }));
        }
      });
    }
    inspect(home);
    for (const animation of svg.getAnimations({ subtree: true })) animation.cancel();
    if (animate && !reducedMotion.matches) {
      curve.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }],
        { duration: 680, easing: "cubic-bezier(.25,.65,.35,1)" });
      cursor.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 480, duration: 220, fill: "backwards" });
    }
  }

  position.addEventListener("input", () => inspect(Number(position.value)));
  position.addEventListener("focus", () => inspect(Number(position.value)));
  position.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || event.buttons) return;
    const rect = position.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    inspect(min + Math.round(ratio * (max - min)));
  });
  position.addEventListener("pointerleave", () => inspect(home));
  position.addEventListener("blur", () => inspect(home));
  new ResizeObserver(() => draw(false)).observe(svg);

  return (values, value, animate) => {
    home = value;
    if (counts !== values) {
      counts = values;
      draw(animate);
    } else {
      // The factor curve stays fixed. Only its marker follows playback.
      inspect(home);
      if (animate && home !== null && !reducedMotion.matches) {
        point.animate([{ r: "9px" }, { r: "5px" }], { duration: 360, easing: "ease-out" });
      }
    }
  };
}

function createCountChart(entries, reducedMotion) {
  const count = document.querySelector("#chart-count");
  const limit = document.querySelector("#chart-limit");
  const series = document.querySelector("#chart-series");
  const plot = createPlot(document.querySelector("#count-plot"), document.querySelector("#chart-position"),
    reducedMotion, true, (value, total) => {
      count.textContent = total;
      limit.textContent = " / " + value;
      return t("chartReadout", { limit: value, count: total });
    });
  return (selection, animate) => {
    const key = !selection ? "chartAll" : selection.value === 1 ? "chartPrimes"
      : selection.prime ? "chartMultiples" : "chartFactors";
    series.textContent = t(key, { value: selection?.value });
    plot(cumulativeCounts(selection, entries), entries.length, animate);
  };
}

function createFactorChart(entries, mode, reducedMotion) {
  const number = document.querySelector("#factor-value");
  const count = document.querySelector("#factor-count");
  const position = document.querySelector("#factor-position");
  const plot = createPlot(document.querySelector("#factor-plot"), position, reducedMotion, false, (value, total) => {
    if (value === null) {
      count.textContent = "";
      number.textContent = `${position.min} – ${position.max}`;
      return number.textContent;
    }
    number.textContent = `${value} → `;
    count.textContent = total;
    return t("factorReadout", { value, count: total });
  });

  const values = entries.slice(1);
  const series = new Map(Array.from(mode.options, ({ value }) =>
    [value, values.map(entry => factorCount(entry, value))]));
  return (selection, animate) => {
    const value = selection?.value;
    plot(series.get(mode.value), value >= 2 ? value : null, animate);
  };
}
