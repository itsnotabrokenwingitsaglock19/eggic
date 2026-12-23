// The figure of eighteen: where every heap of sand and every echo of a heap
// lies for a spot on the egg, and how much sand each one wants. Plain
// arithmetic, no browser parts.
//
// The 240 points of E8 are two nested shapes (src/eighteen/e8.js). The note
// of the row tilts one shape, which keeps ten-fold order; the added note
// of the column tilts the other, which keeps six-fold order. A point that
// lies nearly in the picture is "near" and makes a large heap; one far
// behind the picture makes fine dust. Each heap is repeated outward as
// "echoes", finer each time, wherever the ground is open.
//
// Positions are millimetres on the egg: x from its axis, height from its
// base.
import { tiltedView } from './e8.js';

// How far each note of a scale is above the first, in semitones.
const SEMITONES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11, c2: 12 };

const clamp01 = (value) => Math.min(1, Math.max(0, value));

// How far the egg's outline is from the egg's middle in each direction, so
// that a round figure can be laid into the egg. `outline` is the egg's
// outline as { x, height } points; the direction is measured from straight
// up, in radians, positive to the right.
export function createReach(outline, centreHeightMm) {
  const edge = outline
    .map((point) => ({
      angle: Math.atan2(point.x, point.height - centreHeightMm),
      far: Math.hypot(point.x, point.height - centreHeightMm),
    }))
    .sort((a, b) => a.angle - b.angle);
  const SAMPLES = 1440;
  const table = new Float32Array(SAMPLES + 1);
  let k = 0;
  for (let i = 0; i <= SAMPLES; i += 1) {
    const angle = -Math.PI + (2 * Math.PI * i) / SAMPLES;
    while (k < edge.length && edge[k].angle < angle) k += 1;
    const after = edge[k % edge.length];
    const before = edge[(k - 1 + edge.length) % edge.length];
    const afterAngle = k < edge.length ? after.angle : after.angle + 2 * Math.PI;
    const beforeAngle = k > 0 ? before.angle : before.angle - 2 * Math.PI;
    const t = afterAngle === beforeAngle ? 0 : (angle - beforeAngle) / (afterAngle - beforeAngle);
    table[i] = before.far + (after.far - before.far) * t;
  }
  return (angle) => {
    const at = ((angle + Math.PI) / (2 * Math.PI)) * SAMPLES;
    const low = Math.min(SAMPLES - 1, Math.max(0, Math.floor(at)));
    return table[low] + (table[low + 1] - table[low]) * (at - low);
  };
}

// settings: the release's `figure` settings. e8: createE8(). outline: the
// egg's outline points.
export function createFigure(settings, e8, outline) {
  const count = e8.count;
  const steps = settings.echoes.steps;
  const places = count * (1 + steps); // every heap, then every heap's echoes
  const x = new Float32Array(places);
  const height = new Float32Array(places);
  const radius = new Float32Array(places);
  const wants = new Float32Array(places);
  // Kept for the echoes: each heap's place as a share of the way to the
  // outline and a direction, and how fully it is there.
  const share = new Float32Array(count);
  const angle = new Float32Array(count);
  const present = new Float32Array(count);
  const reach = createReach(outline, settings.centreHeightMm);
  const widest = Math.sqrt(e8.largest);
  const tenIsInner = settings.tenFold === 'inner';
  const heap = settings.heap;
  const echoes = settings.echoes;
  const stepRatio = [];
  const stepFine = [];
  for (let k = 1; k <= steps; k += 1) {
    stepRatio.push(echoes.ratio ** k);
    stepFine.push(echoes.first * echoes.each ** k);
  }
  const big = new Int32Array(count);

  // The tilts of a cell: the row's note tilts the ten-fold shape, the
  // column the six-fold one. `note` is the note's name in its scale.
  function tiltsFor(note, column) {
    const semitones = SEMITONES[note];
    if (semitones === undefined) throw new Error(`eighteen: no such note: ${note}`);
    return {
      ten: (((settings.octaveDeg / 2) * semitones) / 12) * (Math.PI / 180),
      six: settings.columnDeg * column * (Math.PI / 180),
    };
  }

  // Work the figure out.
  //   tiltTen, tiltSix  the two tilts, in radians
  //   depth             how deep the eye goes: 1 sees every point, 0 only
  //                     the very nearest
  //   heldSeconds       how long the note has been held: the echoes arrive
  //                     one step at a time
  //   more              heaps want this many times their usual sand
  function at({ tiltTen, tiltSix, depth, heldSeconds, more }) {
    const tenView = tiltedView(e8.ten.first, e8.ten.second, tiltTen);
    const sixView = tiltedView(e8.six.first, e8.six.second, tiltSix);
    const farthestSeen = 1 - depth; // points nearer than this are seen
    let bigCount = 0;
    for (let i = 0; i < count; i += 1) {
      const view = e8.inner[i] === tenIsInner ? tenView[i] : sixView[i];
      const flat = view[0] * view[0] + view[1] * view[1];
      const near = 1 - Math.sqrt(Math.max(e8.size[i] - flat, 0) / e8.largest);
      const r = heap.smallestMm + heap.growMm * near ** heap.power;
      const here = clamp01((near - farthestSeen * settings.gather.fromNear) / settings.gather.softNear);
      const toEdge = (Math.sqrt(flat) / widest) * settings.fill;
      const direction = Math.atan2(view[0], view[1]);
      const far = toEdge * reach(direction);
      x[i] = far * Math.sin(direction);
      height[i] = settings.centreHeightMm + far * Math.cos(direction);
      radius[i] = r;
      wants[i] = heap.grainsPerMm2 * Math.PI * r * r * here * more;
      share[i] = toEdge;
      angle[i] = direction;
      present[i] = here;
      if (r * here >= echoes.groundHeapMm) {
        big[bigCount] = i;
        bigCount += 1;
      }
    }
    // The echoes: each heap repeated outward along its own direction, finer
    // each time, and only where the ground is open: clear of every heap of
    // any size.
    for (let i = 0; i < count; i += 1) {
      const source = clamp01((radius[i] - echoes.fromHeapMm) / echoes.softHeapMm) * present[i];
      const edge = reach(angle[i]);
      const sin = Math.sin(angle[i]);
      const cos = Math.cos(angle[i]);
      for (let k = 0; k < steps; k += 1) {
        const place = count + i * steps + k;
        const toEdge = share[i] * stepRatio[k];
        if (source <= 0 || toEdge > echoes.outermost) {
          wants[place] = 0;
          continue;
        }
        const ex = toEdge * edge * sin;
        const eh = settings.centreHeightMm + toEdge * edge * cos;
        const er = Math.max(radius[i] * stepFine[k], echoes.smallestMm);
        let clear = Infinity;
        for (let b = 0; b < bigCount; b += 1) {
          const j = big[b];
          const gap = Math.hypot(ex - x[j], eh - height[j]) - radius[j] * present[j] - echoes.clearMm - er;
          if (gap < clear) {
            clear = gap;
            if (gap <= 0) break;
          }
        }
        const arrived = clamp01((heldSeconds - (echoes.startSeconds + echoes.everySeconds * (k + 1))) / echoes.fadeSeconds);
        x[place] = ex;
        height[place] = eh;
        radius[place] = er;
        wants[place] = heap.grainsPerMm2 * Math.PI * er * er * source * clamp01(clear / echoes.softClearMm) * arrived * more;
      }
    }
  }

  return { count, places, x, height, radius, wants, at, tiltsFor };
}
