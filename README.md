# MathPlayground
Python implementation to play with math

## Multiplicar em partes

Open [`web/distributive-property/index.html`](web/distributive-property/index.html)
directly in a modern browser, or serve the repository with
`python3 -m http.server 8000` and visit
<http://127.0.0.1:8000/web/distributive-property/>. This Brazilian Portuguese
exploration works offline without dependencies or a build step.

Enter factors A and B, choose which one to decompose, and move the colored
decomposition slider. Splitting B shows `A × (B₁ + B₂)`; splitting A shows
`(A₁ + A₂) × B`. Four visible steps show the decomposition, distribution,
both partial products, and their final sum. A proportional diagram connects
the two parts with the calculation, while the original product stays visible.

Inputs accept values from −10,000 to 10,000 with up to two decimal places,
using either a decimal comma or point without thousands separators. Integer
arithmetic preserves exact partial products with up to four decimal places.
The first part can also be typed; presets split by place value or into halves.
Parts retain the selected factor's sign, including zero endpoints. If exact
halves need a third decimal place, the two parts differ by 0.01 with an explicit
explanation. Invalid factors hide results until corrected. Keyboard arrows,
labelled controls, status announcements, and a responsive layout support
keyboard, screen-reader, and mobile use.

Run the arithmetic checks:

```bash
node --test web/distributive-property/math.test.js
```

## Torus knots

Open [`web/torus-knots/index.html`](web/torus-knots/index.html) directly in a
modern browser, or serve the repository with `python3 -m http.server 8000` and
visit <http://127.0.0.1:8000/web/torus-knots/>. It works offline without
dependencies or a build step.

The supplied screenshot becomes an animated gallery of nine colored torus knots:
trefoil, cinquefoil, septafoil, T(3,4), nonafoil, T(3,5), T(3,7), T(4,5), and
T(5,6). White points and short trails follow the closed paths on faint torus
meshes. Strands are drawn in depth order, with gaps and shading at overpasses.
Each label shows its winding numbers and minimal crossing count.

Pause or resume, change speed, scrub the loop position, hide the torus mesh, or
tilt all nine tori to inspect the over/under crossings. One circuit takes 16
seconds at 1× speed. Reset restores the initial phase, speed, mesh, and axis
view. Reduced-motion preferences start playback paused. The grid adapts from
three columns to two on phones; controls support keyboard and touch input.

Run the geometry checks, including the torus equation, closure, independently
enumerated projection crossings, depth ordering, and tracer continuity:

```bash
node --test web/torus-knots/math.test.js
```

## Solids, sliced

Open [`web/polyhedron-slices/index.html`](web/polyhedron-slices/index.html)
directly in a modern browser, or serve the repository with
`python3 -m http.server 8000` and visit
<http://127.0.0.1:8000/web/polyhedron-slices/>. The page works offline without
dependencies or a build step.

Inspired by the supplied reference image, nine colored wireframe polyhedra rotate
while a horizontal plane sweeps from bottom to top every 14 seconds at 1× speed.
White polygons and dots show the actual plane–edge intersections. The gallery
includes the five Platonic solids, cuboctahedron, truncated octahedron,
icosidodecahedron, and truncated tetrahedron, with their symbols and topology
counts. Rear edges are dimmed to make the three-dimensional shapes readable.

Pause or resume, choose a speed, freeze solid rotation, or move the shared height
slider to pause at a particular slice. Drag a solid to rotate it independently;
keyboard users can focus a solid and use the arrow keys. Reset restores the
initial view and controls. Reduced-motion preferences start the animation paused.
The layout adapts from three columns to two on narrow screens.

Run the geometry checks, including face/edge topology, exact cube sections,
convexity, and recovering each solid's volume by integrating its slices:

```bash
node --test web/polyhedron-slices/geometry.test.js
```

## Scale Lab

Open [`web/scale-lab/index.html`](web/scale-lab/index.html) directly in a modern
browser. This offline HTML/CSS/JavaScript lab connects decimals, metric length
units, and scientific notation. It starts with the comparison `0.6 > 0.38`.

- **Decimal microscope:** build values from 0 to 1 with a slider or decimal
  input; inspect a hundred-square grid, place values, and three number-line zooms.
- **Compare numbers:** compare nonnegative decimals up to 1,000 on a shared
  scale; align decimal places and see the exact distance between the numbers.
- **Switch units:** convert metric lengths from kilometres through millimetres.
  Changing the output unit relabels the ruler without resizing the ribbon.
- **Powers of ten:** move between a positive decimal and normalized scientific
  notation with exponents from −6 to 6 and up to three significant digits.

Each tab has **Explore** and **Practice** modes. Practice offers ten exercises
per topic, cycling after the tenth, with untimed retries, visual explanations,
and a solved count. Each tab retains its current exercise and Explore values
while switching modes or languages; exercise progress lasts for the current
page session. Hints and retries are allowed, so the solved count is not a test score.

English, French, Japanese, Korean, and Brazilian Portuguese include translated
controls, explanations, feedback, and accessible labels. English is the initial
language; the last selection is remembered locally when browser storage is
available. Decimal inputs accept either a dot or comma, without thousands
separators. Keyboard users can switch tabs with arrow keys, Home, and End.

No dependencies, build step, network requests, or account are required. Exact
decimal arithmetic (integer digits plus a decimal scale) handles conversions
and answer grading; only visual positioning uses floating-point arithmetic.

Run arithmetic, exercise-bank, and translation checks:

```bash
node --test web/scale-lab/math.test.js
```

## 67 — use every piece

Open `web/67/index.html` directly in a browser, or serve the repository with
`python3 -m http.server 8000` and visit <http://127.0.0.1:8000/web/67/>.
This colorful, responsive HTML/CSS/JavaScript game works offline without a build
step or external dependencies.

The first round starts with **two numbers and one operation** (40 + 27).
Solve **five puzzles per level** before unlocking another number and operation:
three numbers/two operations, then four/three, then five/four. After five wins,
choose the next level or **More practice here** for another set at the same level. Level 4 uses all four operations (`+`, `−`, `×`, `÷`).
New pieces without a win stay at the same level; undo and restart do not advance
it. Each new page session starts at level 1, independently of saved stars.
The workspace keeps all remaining number and operation tiles together. Select
two number tiles and an operation: the calculation happens immediately when
the third choice completes the selection, in any selection order. There is no
confirmation button. The selected tiles pulse and merge into the retained slot
in about half a second, followed by a brief result highlight. Controls pause
during the merge to prevent duplicate moves. Reduced-motion settings skip the
movement and show the result immediately. Use Undo to reverse a move. Selecting a third number
never silently replaces the second; swap and clear-selection controls make
changes explicit. The result becomes
a highlighted result tile in the leftmost selected slot; the selected operation
is consumed. Tiles keep their positions, colors, and sizes; empty slots show a
subtle checkmark, and narrow screens wrap larger boards into three columns.
Selections appear directly on the tiles without a separate two-slot composer.
Full expressions remain in accessible labels and the final summary; calculation
steps stay in the history rather than stretching the number tiles.
Original-number checkmarks, operation counts, and an always-visible
calculation history make it clear how all pieces are used. The final result and
full expression stay visible when the round ends. Win by using every
number and operation exactly once and finishing with **67**. Selection order
matters for subtraction and division. Fractions and negative intermediate results
use exact rational arithmetic; division by zero is rejected.

The bank contains 24 puzzles per level, each exhaustively verified to have
**exactly one solution** using all supplied pieces. Swapping the operands of
addition/multiplication, swapping identical number tiles, or computing independent
branches in a different order counts as the same solution. Different calculation
trees are rejected, even when they happen to have the same final value. Negative
and fractional intermediate values are included in the uniqueness check.
`node web/67/build-puzzles.js` reproducibly rebuilds the checked bank. Choosing new
pieces samples this bank without immediately repeating the same puzzle.

Undo, restart, a calculation history, and hints based on the current board support experimentation without a timer.
Completed rounds earn stars, saved locally when browser storage is available.
Brazilian Portuguese is the default; English, French, Japanese, and Korean are
available from the language menu. The chosen language is remembered locally,
and changing it preserves the current round. Controls support keyboard operation,
status announcements, touch screens, and reduced-motion preferences.

Run arithmetic, generator, solver, and translation checks with:

```bash
node --test web/67/*.test.js
```

## Star polygon waves

Open `web/star-polygon-waves/index.html` directly in a browser, or serve the
repository with `python3 -m http.server 8000` and visit
<http://127.0.0.1:8000/web/star-polygon-waves/>. No dependencies or build step
are required.

Inspired by the supplied matharium tweet screenshot, this experiment animates
five star polygons ({7/5}, {9/4}, {20/13}, {25/12}, and {29/17}) alongside their
piecewise-linear height traces. Each dot moves at constant speed along its
polygon's edges; each graph shows two circuits of history, present at the left.
Pause, restart, change speed, or scrub the circuit position. Toggle guide circles,
sample points, and the {25/12} aliasing envelope. Reduced-motion preferences
start playback paused.

Polygon edges start invisible and appear behind the moving dot. The completed
path stays visible on later circuits. Restart clears it; scrubbing reveals only
the portion up to the selected circuit position.

The custom explorer accepts 3–80 vertices and a step from 1 to n−1. For
non-coprime pairs, it traces one closed component and leaves unvisited paths
invisible, explaining its shorter period. Invalid input keeps the last valid drawing.

Run the geometry and sampling checks with:

```bash
node --test web/star-polygon-waves/math.test.js
```

## Prime colors

Open `web/prime-colors/index.html` directly in a browser. This offline HTML/CSS/JS
exploration displays 1–100 in a rounded-square grid, with a unique color for each
prime and one colored band per prime factor (including repeated factors) for
composites. The number 1 is neutral because it has no prime factors.

The page starts in Brazilian Portuguese. The language selector at the top also
offers English, French, Japanese, and Korean, including translated explanations
and accessibility labels. Switching languages preserves selections and highlights.
Switching between the two grids and the spiral keeps the language, display
options and any selection that fits the new layout.

Selecting a prime in either grid or the palette shows its multiples and updates
the inspector. Select a composite to highlight its distinct prime factors, or
select 1 to reveal every prime. Select the same number again or use the reset
button to clear the selection. Arrow keys move through the grid. Enter and Space
select the focused number.

The animated cumulative chart counts matches from 1 through each position
on the current board. Select 1 to count primes, a prime to count its multiples,
or a composite to count its distinct prime factors. For example, selecting 7
gives 6 matches through 42 and 14 through 100. With no filter, every integer
counts. Hover, drag or focus the chart and use the arrow keys to inspect a
position without changing the selection.

The second line chart shows the factor count of each number from 2 to 100
(2 to 400 on the larger board). The marker follows the selected number during
playback. The default counts prime factors with repetition, one per colored
band. Use the menu to count distinct primes or all positive divisors instead.
For example, 12 has three prime factors with repetition (2 × 2 × 3), two
distinct primes (2 and 3) and six positive divisors (1, 2, 3, 4, 6 and 12).

The inspector opens with 60 as a worked example. The ring turns clockwise
around the stationary number. Each arc corresponds to one colored band,
starting at the white dot and proceeding clockwise. For repeated factors,
the equation appears in both exponential and expanded form. On small screens,
expand the compact inspector to see the full explanation.

- **Colors only** hides the labels and prime dots in both grids. Accessible
  names and the inspector still identify each number.
- **Textures** adds eight repeating patterns to the bands, palette and factor
  swatches. Both display options work independently.
- **Play sequence** starts at 1 or continues from your selection. It advances
  every 2.4 seconds, wrapping at the end.
  Pause with the button, Escape or a manual selection. Use the arrows beside
  the ring for individual steps. Playback is opt-in. The introduction, grid
  ripples and ring animations respect the system reduced-motion preference.

Run the factorization, highlighting, spiral geometry and translation checks with
`node --test web/prime-colors/math.test.js`.

### 20×20 edition

Open `web/prime-colors-20x20/index.html` for a separate grid of 1–400, with all
78 primes in the grid below it. All three layouts share scripts, translations
and styles from `web/prime-colors/`. They work offline without a build step.
The existing primes keep the same colors. The
extended palette assigns a unique color to each additional prime through 400.

The 20×20 edition keeps the same selection, deselection, factor highlighting,
and language controls. Selecting 1 highlights all 78 primes. Up/down arrow keys
move by 20 cells. On narrow screens, the grids scroll horizontally to preserve
20 columns and readable numbers.

### Number spiral

Open `web/prime-colors-spiral/index.html` or choose **Spiral** above either
grid. The circles start with 1 in the center and wind clockwise from 2 on the
right through 100. Select a circle or play the sequence to trace the path
from the center and update the two charts below. Related circles have lavender
outlines and bob in a wave that travels outward. Right and Down move focus
outward by one number. Left and Up move inward. Press Enter or Space to select.

## Interactive Trachtenberg walkthrough

Open `web/trachtenberg-gifted/index.html` directly, or serve the repository and
visit the example in a browser:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/web/trachtenberg-gifted/>. The page walks
through `135 × 57 = 7,695`, the multiplication shown in *Gifted*, using the
Trachtenberg direct method. It also accepts another positive multiplicand and
any two-digit multiplier.

Run the standalone arithmetic checks with:

```bash
node --test web/trachtenberg-gifted/trachtenberg.test.js
```

## Numble

Generate a repeatable Numble puzzle by passing a seed:

```
PYTHONPATH=src python -m mathgames.numble --seed daily --total-numbers 4 --operators '+-*'
```

## Graph-isomorphism laboratory

Run an educational comparison of a graph with a seeded relabeling, followed by
a 6-cycle and two disconnected triangles (non-isomorphic graphs whose degree
sequences are identical):

```
PYTHONPATH=src python -m mathexperiments.graph_isomorphism --seed classroom
```

The laboratory represents undirected simple graphs and computes a canonical
form by trying every ordering of the vertices, encoding the upper triangle of
the adjacency matrix, and selecting its lexicographically smallest encoding.
Two supported graphs are isomorphic exactly when these forms match. Degree and
edge counts are only early rejection checks; degree sequences alone do not
prove isomorphism.

This deliberately transparent algorithm takes `O(n! * n^2)` time and is capped
at 8 vertices. It is suitable for learning and tiny examples, not large graph
isomorphism problems, directed graphs, multigraphs, or graphs with self-loops.
