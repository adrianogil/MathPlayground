"use strict";

function svgNode(name, attributes) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

// A family of cubic curves shares two crossings. Varying the control points
// fans the lines out between crossings without distorting the end points.
function drawWave(svg) {
  const hues = ["#7150ef", "#4d82fa", "#16baa3", "#edb12c", "#ff755f", "#de5eae", "#7652eb"];
  const lines = svgNode("g", { fill: "none", "stroke-width": 1.7, "stroke-linecap": "round" });
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const hue = hues[Math.floor(i * hues.length / 31)];
    const path = svgNode("path", {
      d: `M0 ${60 + 18*t} C80 ${45 + 20*t} 86 ${2 + 150*t} 162 72
         S253 ${144 - 138*t} 326 72 S410 ${-8 + 150*t} 480 ${80 + 10*t}`,
      stroke: hue, "stroke-opacity": 0.86, pathLength: 1
    });
    path.style.setProperty("--i", i);
    lines.append(path);
  }
  svg.append(lines);
  for (const [cx, cy, r, fill] of [[64, 111, 5, hues[2]], [162, 72, 6, hues[0]], [205, 14, 4, hues[3]], [326, 72, 6, hues[4]], [439, 39, 5, hues[1]]]) {
    svg.append(svgNode("circle", { cx, cy, r, fill, stroke: "var(--paper)", "stroke-width": 2 }));
  }
}

// Each equal arc is one factor, clockwise from 12 o'clock. The inner loops
// inherit the arc's ink, including separate arcs for repeated factors.
function drawFlower(svg, inks) {
  const drawing = svgNode("g", { fill: "none" });
  drawing.append(svgNode("circle", { r: 41, stroke: "#ffffff66", "stroke-dasharray": "1 5" }));
  const count = inks.length;
  if (!count) {
    drawing.append(svgNode("circle", { r: 88, stroke: "#ffffff33", "stroke-dasharray": "3 6" }));
    svg.replaceChildren(drawing);
    return;
  }
  const loops = Math.ceil(84 / count);
  inks.forEach((color, index) => {
    const sector = svgNode("g", { transform: `rotate(${index * 360 / count - 90})` });
    const arc = svgNode("circle", {
      r: 102, stroke: color, "stroke-width": 5, pathLength: 360,
      "stroke-dasharray": count === 1 ? "none" : `${360 / count - 7} 360`,
      transform: "rotate(3.5)", "stroke-linecap": "round"
    });
    sector.append(arc);
    const petals = svgNode("g", { class: "petals", stroke: color, "stroke-width": 1.15 });
    petals.style.setProperty("--i", index);
    // Lift the darkest palette colors for contrast against the ink background.
    petals.style.stroke = `color-mix(in srgb, ${color} 74%, white)`;
    arc.style.stroke = `color-mix(in srgb, ${color} 90%, white)`;
    for (let i = 0; i < loops; i++) {
      // One lobe per factor, widest in the middle of its sector.
      const fraction = (i + .5) / loops;
      const angle = fraction * 360 / count;
      const spread = count === 1 ? 1 : Math.sin(Math.PI * fraction);
      petals.append(svgNode("ellipse", {
        cx: 69, cy: 0, rx: 9 + 12 * spread, ry: 21 + 18 * spread,
        transform: `rotate(${angle}) rotate(${18 * spread} 69 0)`
      }));
    }
    sector.append(petals);
    drawing.append(sector);
  });
  // Mark the first arc so even a single-color prime has a visible rotation.
  drawing.append(svgNode("circle", {
    cx: 0, cy: -102, r: 4, transform: "rotate(3.5)",
    fill: "white", stroke: "#ffffff55", "stroke-width": 5
  }));
  svg.replaceChildren(drawing);
}
