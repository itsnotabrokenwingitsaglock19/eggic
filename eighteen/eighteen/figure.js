// The figure of eighteen: where every heap of sand, every echo of a heap and
// every link between two heaps lies for a spot on the egg, and how much sand
// each one wants. Plain arithmetic, no browser parts.
//
// The 240 points of E8 are two nested shapes (src/eighteen/e8.js). The note
// of the row tilts one shape, which keeps ten-fold order; the added note
// of the column tilts the other, which keeps six-fold order. A point that
// lies nearly in the picture is "near" and makes a large heap; one far
// behind the picture makes a small one. Each heap is repeated outward as
// "echoes", finer each time, wherever the ground is open.
//
// The sand has two sizes (src/eighteen/sand.js). The heaps are made of the
// coarse grains. The fine dust lies round each heap as its "skirt", makes
// the echoes, and in a long hold creeps along E8's own links from a heap
// to its neighbours.
//
// Positions are millimetres on the egg: x from its axis, height from its
// base.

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
// egg's outline points. Answers:
//   count, places        how many heaps; how many heaps and echoes together
//   x, height, radius    where each heap and echo lies and how large it is
//   wants                how much sand each wants: coarse grains for a heap,
//                        grains of dust for an echo
//   present              how fully each heap is there, 0 to 1
//   skirts               how much dust each heap's skirt wants
//   links                the links (see below)
//   reach                how far the outline is from the figure's middle in
//                        a direction (createReach)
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
  // The skirts: how much dust each heap wants round it.
  const skirt = settings.skirt;
  const skirts = new Float32Array(count);
  // The links: for each, the two heaps it joins; then, worked out for the
  // figure as it is now, how much dust it wants, how far the dust has crept
  // along it (0 to 1), and where it runs: from the heap `from` (startX,
  // startY) in a direction (alongX, alongY), with the dust lying between
  // `nearMm` and `farMm` along it, clear of the two heaps and their skirts.
  const joins = settings.links;
  const linkCount = e8.links.length;
  const links = {
    count: linkCount,
    from: Int16Array.from(e8.links, (pair) => pair[0]),
    to: Int16Array.from(e8.links, (pair) => pair[1]),
    wants: new Float32Array(linkCount),
    grown: new Float32Array(linkCount),
    startX: new Float32Array(linkCount),
    startY: new Float32Array(linkCount),
    alongX: new Float32Array(linkCount),
    alongY: new Float32Array(linkCount),
    nearMm: new Float32Array(linkCount),
    farMm: new Float32Array(linkCount),
    middleX: new Float32Array(linkCount),
    middleY: new Float32Array(linkCount),
  };
  const stretches = new Set(); // the stretches of ground that already have a link
  // When the note has been held this long, every echo has arrived and every
  // link is complete.
  const complete = Math.max(
    echoes.startSeconds + echoes.everySeconds * steps + echoes.fadeSeconds,
    joins.startSeconds + joins.laterPerMm * joins.longestMm + joins.growSeconds,
  );
  let last = {}; // what the figure was last worked out for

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
  //                     one step at a time, and later the links grow
  //   more              heaps want this many times their usual sand
  function at({ tiltTen, tiltSix, depth, heldSeconds, more }) {
    // Once everything has arrived, holding longer changes nothing: if
    // nothing else has changed either, the figure is as it was.
    const heldFor = Math.min(heldSeconds, complete);
    if (tiltTen === last.tiltTen && tiltSix === last.tiltSix && depth === last.depth && heldFor === last.heldFor && more === last.more) return;
    last = { tiltTen, tiltSix, depth, heldFor, more };
    // Each shape's tilted view: cos(tilt) of its first picture plus
    // sin(tilt) of its second (as tiltedView in src/eighteen/e8.js).
    const tenCos = Math.cos(tiltTen);
    const tenSin = Math.sin(tiltTen);
    const sixCos = Math.cos(tiltSix);
    const sixSin = Math.sin(tiltSix);
    const farthestSeen = 1 - depth; // points nearer than this are seen
    let bigCount = 0;
    for (let i = 0; i < count; i += 1) {
      const isTen = e8.inner[i] === tenIsInner;
      const first = isTen ? e8.ten.first[i] : e8.six.first[i];
      const second = isTen ? e8.ten.second[i] : e8.six.second[i];
      const c = isTen ? tenCos : sixCos;
      const s = isTen ? tenSin : sixSin;
      const viewX = c * first[0] + s * second[0];
      const viewY = c * first[1] + s * second[1];
      const flat = viewX * viewX + viewY * viewY;
      const near = 1 - Math.sqrt(Math.max(e8.size[i] - flat, 0) / e8.largest);
      const r = heap.smallestMm + heap.growMm * near ** heap.power;
      const here = clamp01((near - farthestSeen * settings.gather.fromNear) / settings.gather.softNear);
      const toEdge = (Math.sqrt(flat) / widest) * settings.fill;
      const direction = Math.atan2(viewX, viewY);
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
          const dx = ex - x[j];
          const dy = eh - height[j];
          const gap = Math.sqrt(dx * dx + dy * dy) - radius[j] * present[j] - echoes.clearMm - er;
          if (gap < clear) {
            clear = gap;
            if (gap <= 0) break;
          }
        }
        const arrived = clamp01((heldSeconds - (echoes.startSeconds + echoes.everySeconds * (k + 1))) / echoes.fadeSeconds);
        x[place] = ex;
        height[place] = eh;
        radius[place] = er;
        wants[place] = echoes.dustPerMm2 * Math.PI * er * er * source * clamp01(clear / echoes.softClearMm) * arrived;
      }
    }
    // The skirts: only round heaps that are large enough to be seen as heaps.
    const ring = (1 + skirt.reach) ** 2 - 1; // the skirt's ground, against the heap's own
    for (let i = 0; i < count; i += 1) {
      const large = clamp01((radius[i] - skirt.fromHeapMm) / skirt.softHeapMm);
      skirts[i] = skirt.dustPerMm2 * Math.PI * radius[i] * radius[i] * ring * present[i] * large;
    }
    // The links: only between heaps that are there and large enough, not
    // too far apart, with open ground between them; and each stretch of
    // ground once, where two links lie on top of each other.
    stretches.clear();
    for (let n = 0; n < linkCount; n += 1) {
      const i = links.from[n];
      const j = links.to[n];
      const dx = x[j] - x[i];
      const dy = height[j] - height[i];
      const length = Math.sqrt(dx * dx + dy * dy);
      const clearI = radius[i] * (1 + skirt.reach / 2);
      const clearJ = radius[j] * (1 + skirt.reach / 2);
      const free = length - clearI - clearJ;
      links.startX[n] = x[i];
      links.startY[n] = height[i];
      links.alongX[n] = length > 0 ? dx / length : 1;
      links.alongY[n] = length > 0 ? dy / length : 0;
      links.nearMm[n] = clearI;
      links.farMm[n] = length - clearJ;
      links.middleX[n] = (x[i] + x[j]) / 2;
      links.middleY[n] = (height[i] + height[j]) / 2;
      links.wants[n] = 0;
      links.grown[n] = 0;
      const there =
        Math.min(present[i], present[j]) * clamp01((Math.min(radius[i], radius[j]) - joins.fromHeapMm) / joins.softHeapMm);
      if (there <= 0 || length > joins.longestMm || free < joins.shortestFreeMm) continue;
      const a = Math.round(x[i] * 4) * 4096 + Math.round(height[i] * 4);
      const b = Math.round(x[j] * 4) * 4096 + Math.round(height[j] * 4);
      const stretch = a < b ? a * 16777216 + b : b * 16777216 + a;
      if (stretches.has(stretch)) continue;
      stretches.add(stretch);
      links.grown[n] = clamp01((heldSeconds - joins.startSeconds - joins.laterPerMm * length) / joins.growSeconds) * there;
      links.wants[n] = joins.dustPerMm * free * links.grown[n];
    }
  }

  return { count, places, x, height, radius, wants, present, skirts, links, reach, at, tiltsFor };
}
