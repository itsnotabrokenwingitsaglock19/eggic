// The sand of mmmooojjjiii: the same grains lie in sixteen pictures, and
// the dust of the egg's rim round them. Plain arithmetic, no browser
// parts; the picture (src/look/eighteen-look.js) reads `x`, `height`,
// `shakeX`, `shakeY`, `shade`, `coarse` and `count`.
//
// Every grain has a place in each of the sixteen pictures
// (src/mmmooojjjiii/pictures.js), and at any time belongs to one of them.
// A call brings a picture: it starts at a spot of the egg and spreads
// outward from it, and every grain whose place in the called picture it
// reaches leaves the picture it was in and flows to that place. A call
// that stops on its way leaves the egg in two pictures at once. Nothing
// brings a grain back by itself.
//
// While a picture streams, its dust travels along rings round the middle
// of its head, from the place of one grain to the place of the next, so
// that the picture stays while every grain of dust moves; the rings near
// the middle go one way round and the outer rings the other. While a
// picture does its gesture (src/mmmooojjjiii/gestures.js) its grains are
// moved with it, and the rim's dust goes round the egg.
//
// The grains are kept in this order: the coarse grains, the dust, the
// dust of the rim.
import { createGesture } from './gestures.js';

const NO_RING = 255;
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// A value on its way to a goal: the share of the way it covers in dt
// seconds, when it is to be all but there after `seconds`.
const toward = (dt, seconds) => 1 - Math.exp((-3 * dt) / seconds);

// The same chance on every visit.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// release: the release's settings (`sand`, `gestures`). traced: the
// pictures and the rim (src/mmmooojjjiii/pictures.js). outline: the egg's
// outline as points { x, height } in order round it.
export function createSand(release, traced, outline) {
  const settings = release.sand;
  const pictures = traced.pictures;
  const names = pictures.map((picture) => picture.name);
  const coarse = pictures[0].grains.length / 2;
  const dustCount = pictures[0].dust.length / 2;
  const moving = coarse + dustCount; // the grains of the pictures
  const rimCount = traced.rim.length / 2;
  const count = moving + rimCount;
  const home = names.indexOf(settings.opensOn);
  const random = seeded(settings.seed);

  const x = new Float32Array(count);
  const height = new Float32Array(count);
  const shakeX = new Float32Array(count);
  const shakeY = new Float32Array(count);
  const shade = new Uint8Array(count);
  for (let g = 0; g < count; g += 1) shade[g] = Math.floor(random() * settings.shades);

  // Every grain's place in every picture: x, height, x, height, ...
  const seats = pictures.map((picture) => {
    const all = new Float32Array(2 * moving);
    all.set(picture.grains, 0);
    all.set(picture.dust, 2 * coarse);
    return all;
  });

  // ---- the grains ---------------------------------------------------------
  const pic = new Uint8Array(moving).fill(home); // the picture each grain belongs to
  const inPicture = new Int32Array(pictures.length); // how many grains each picture has
  inPicture[home] = moving;
  const stamp = new Int32Array(moving); // the number of the call that last reached the grain
  // A grain on its way to its place: where it set out from, when, and how
  // long it takes. Each grain has its own pace.
  const flowing = new Uint8Array(moving);
  const fromX = new Float32Array(moving);
  const fromH = new Float32Array(moving);
  const flowAt = new Float32Array(moving);
  const flowFor = new Float32Array(moving);
  const pace = new Float32Array(moving);
  for (let g = 0; g < moving; g += 1) pace[g] = 1 - settings.flow.uneven + 2 * settings.flow.uneven * random();
  let clock = 0; // seconds of play so far
  let flowsUntil = 0; // when the last grain on its way arrives
  let stale = false; // the places have to be worked out once more
  for (let g = 0; g < moving; g += 1) {
    x[g] = seats[home][2 * g];
    height[g] = seats[home][2 * g + 1];
  }

  // ---- the rings a picture's dust streams along ------------------------------
  // For each picture, made when first needed: the dust inside the head in
  // bands round the head's middle, and in each band in order round it.
  const rings = pictures.map(() => null);
  const shift = new Float64Array(pictures.length); // how far each picture's dust has streamed, in millimetres

  function ringsOf(p) {
    if (rings[p]) return rings[p];
    const { head } = pictures[p];
    const place = seats[p];
    const { bandMm, within, turnAt, calmWithinMm } = settings.stream;
    const reach = within * head.radius;
    const bands = Math.min(NO_RING - 1, Math.ceil(reach / bandMm));
    const ringOf = new Uint8Array(dustCount).fill(NO_RING);
    const angle = new Float32Array(dustCount);
    const start = new Int32Array(bands + 1);
    for (let i = 0; i < dustCount; i += 1) {
      const du = place[2 * (coarse + i)] - head.x;
      const dv = place[2 * (coarse + i) + 1] - head.height;
      const away = Math.hypot(du, dv);
      if (away >= reach) continue;
      const band = Math.min(bands - 1, Math.floor(away / bandMm));
      ringOf[i] = band;
      angle[i] = Math.atan2(dv, du);
      start[band + 1] += 1;
    }
    for (let band = 0; band < bands; band += 1) start[band + 1] += start[band];
    // The dust of each band, in order round the middle.
    const order = new Int32Array(start[bands]);
    const filled = start.slice(0, bands);
    for (let i = 0; i < dustCount; i += 1) {
      if (ringOf[i] !== NO_RING) {
        order[filled[ringOf[i]]] = i;
        filled[ringOf[i]] += 1;
      }
    }
    for (let band = 0; band < bands; band += 1) {
      order.subarray(start[band], start[band + 1]).sort((a, b) => angle[a] - angle[b] || a - b);
    }
    const rank = new Uint16Array(dustCount);
    for (let band = 0; band < bands; band += 1) {
      for (let n = start[band]; n < start[band + 1]; n += 1) rank[order[n]] = n - start[band];
    }
    // How many places a band's dust moves on for a millimetre of stream:
    // the same length of way in every band, but near the middle no more
    // turns than at `calmWithinMm`; the inner bands one way round, the
    // outer bands the other.
    const perMm = new Float32Array(bands);
    for (let band = 0; band < bands; band += 1) {
      const radius = (band + 0.5) * bandMm;
      const size = start[band + 1] - start[band];
      perMm[band] = ((radius < turnAt * head.radius ? 1 : -1) * size) / (2 * Math.PI * Math.max(radius, calmWithinMm));
    }
    rings[p] = { ringOf, rank, order, start, perMm };
    return rings[p];
  }

  // Make the rings of one more picture; false when all are made. For the
  // time when nothing else is to be done.
  function prepare() {
    const p = rings.indexOf(null);
    if (p < 0) return false;
    ringsOf(p);
    return rings.includes(null);
  }

  const at = new Float32Array(2); // a place worked out: x, height

  // Where grain g lies in picture p, as far as that picture has streamed.
  function placeIn(p, g) {
    const place = seats[p];
    if (g >= coarse && shift[p] !== 0) {
      const ring = rings[p];
      const i = g - coarse;
      const band = ring.ringOf[i];
      if (band !== NO_RING) {
        const first = ring.start[band];
        const size = ring.start[band + 1] - first;
        let along = ring.rank[i] + shift[p] * ring.perMm[band];
        along -= Math.floor(along / size) * size;
        let n = Math.floor(along);
        if (n >= size) n = 0; // rounding at the very end of the band
        const t = along - n;
        const a = 2 * (coarse + ring.order[first + n]);
        const b = 2 * (coarse + ring.order[first + (n + 1 === size ? 0 : n + 1)]);
        at[0] = place[a] + (place[b] - place[a]) * t;
        at[1] = place[a + 1] + (place[b + 1] - place[a + 1]) * t;
        return;
      }
    }
    at[0] = place[2 * g];
    at[1] = place[2 * g + 1];
  }

  // ---- the calls ------------------------------------------------------------
  // A call keeps the grains in the order it will reach them: sorted into
  // steps of BIN_MM by how far their place in its picture is from its spot.
  const BIN_MM = 0.1;
  const calls = []; // the calls still spreading, the oldest first
  const spare = []; // lists of finished calls, to be used again
  let latest = null; // the call made last, while it spreads
  let called = home; // the picture called last
  let callNumber = 0;

  function reach(g, to, number, delay, seconds) {
    if (stamp[g] > number) return; // a later call has it
    stamp[g] = number;
    const was = pic[g];
    if (was === to) return;
    inPicture[was] -= 1;
    inPicture[to] += 1;
    pic[g] = to;
    fromX[g] = x[g];
    fromH[g] = height[g];
    flowAt[g] = clock + (g < coarse ? delay : 0);
    flowFor[g] = seconds * pace[g];
    flowing[g] = 1;
    if (flowAt[g] + flowFor[g] > flowsUntil) flowsUntil = flowAt[g] + flowFor[g];
  }

  // Call picture p from the spot (fromXMm, fromHeightMm) of the egg. The
  // call may be made a little late: `agoSeconds` after its note began.
  function call(p, fromXMm, fromHeightMm, agoSeconds = 0) {
    ringsOf(p);
    callNumber += 1;
    const lists = spare.pop() || { order: new Int32Array(moving), far: new Float32Array(moving) };
    const { order, far } = lists;
    let furthest = 0;
    for (let g = 0; g < moving; g += 1) {
      placeIn(p, g);
      far[g] = Math.hypot(at[0] - fromXMm, at[1] - fromHeightMm);
      if (far[g] > furthest) furthest = far[g];
    }
    const bins = Math.floor(furthest / BIN_MM) + 1;
    const start = new Int32Array(bins + 1);
    for (let g = 0; g < moving; g += 1) start[Math.floor(far[g] / BIN_MM) + 1] += 1;
    for (let b = 0; b < bins; b += 1) start[b + 1] += start[b];
    const filled = start.slice(0, bins);
    for (let g = 0; g < moving; g += 1) {
      const b = Math.floor(far[g] / BIN_MM);
      order[filled[b]] = g;
      filled[b] += 1;
    }
    latest = { picture: p, number: callNumber, radius: settings.call.mmPerSecond * agoSeconds, reached: 0, bins, start, lists };
    calls.push(latest);
    called = p;
  }

  // The broom: every grain flows back to its place in the picture the egg
  // opens on, as that picture was traced.
  function sweep() {
    for (const one of calls) spare.push(one.lists);
    calls.length = 0;
    latest = null;
    callNumber += 1;
    called = home;
    shift[home] = 0;
    streamSpeed = 0;
    for (let g = 0; g < moving; g += 1) {
      stamp[g] = callNumber;
      inPicture[pic[g]] -= 1;
      pic[g] = home;
      fromX[g] = x[g];
      fromH[g] = height[g];
      flowAt[g] = clock;
      flowFor[g] = settings.sweepSeconds * pace[g];
      flowing[g] = 1;
    }
    inPicture[home] = moving;
    flowsUntil = Math.max(flowsUntil, clock + settings.sweepSeconds * (1 + settings.flow.uneven));
  }

  // ---- the gesture ------------------------------------------------------------
  const gestures = pictures.map(() => null);
  let gesturing = -1; // the picture that does its gesture, or -1
  let gestureLevel = 0; // how fully, 0 to 1
  let gestureSeconds = 0; // for how long
  const moved = new Float32Array(2);

  // ---- the rim ----------------------------------------------------------------
  // The outline as a closed line with its length measured along it, and for
  // every grain of the rim: how far along that line the nearest point of the
  // outline is, and how deep inside it the grain lies.
  const points = outline.length;
  const along = new Float32Array(points + 1);
  for (let k = 0; k < points; k += 1) {
    const a = outline[k];
    const b = outline[(k + 1) % points];
    along[k + 1] = along[k] + Math.hypot(b.x - a.x, b.height - a.height);
  }
  const around = along[points]; // the outline's whole length
  // Whether the outline's points go round against the clock: then inward
  // is to the left of the way along it.
  let area = 0;
  for (let k = 0; k < points; k += 1) {
    const a = outline[k];
    const b = outline[(k + 1) % points];
    area += a.x * b.height - b.x * a.height;
  }
  const leftIsIn = area > 0 ? 1 : -1;
  const rimAlong = new Float32Array(rimCount);
  const rimDeep = new Float32Array(rimCount);
  for (let i = 0; i < rimCount; i += 1) {
    const px = traced.rim[2 * i];
    const ph = traced.rim[2 * i + 1];
    // First the nearest of every eighth point of the outline, then the
    // nearest place on the stretches of line round it.
    let near = 0;
    let nearest = Infinity;
    for (let k = 0; k < points; k += 8) {
      const away = (px - outline[k].x) ** 2 + (ph - outline[k].height) ** 2;
      if (away < nearest) {
        nearest = away;
        near = k;
      }
    }
    let best = Infinity;
    for (let step = -9; step <= 9; step += 1) {
      const k = (near + step + points) % points;
      const a = outline[k];
      const b = outline[(k + 1) % points];
      const ex = b.x - a.x;
      const eh = b.height - a.height;
      const length = along[k + 1] - along[k];
      if (length === 0) continue;
      const t = Math.min(1, Math.max(0, ((px - a.x) * ex + (ph - a.height) * eh) / (length * length)));
      const away = Math.hypot(px - a.x - t * ex, ph - a.height - t * eh);
      if (away < best) {
        best = away;
        rimAlong[i] = along[k] + t * length;
        // Deep inside counts positive; a grain just outside the line negative.
        const side = (ex * (ph - a.height) - eh * (px - a.x)) * leftIsIn;
        rimDeep[i] = side >= 0 ? away : -away;
      }
    }
    x[moving + i] = px;
    height[moving + i] = ph;
  }
  // The outline again in steps of equal length, with the way inward at each:
  // where a grain of the rim is drawn is read from this.
  const RIM_STEPS = 1024;
  const lineX = new Float32Array(RIM_STEPS + 1);
  const lineH = new Float32Array(RIM_STEPS + 1);
  const inX = new Float32Array(RIM_STEPS + 1);
  const inH = new Float32Array(RIM_STEPS + 1);
  for (let s = 0, k = 0; s <= RIM_STEPS; s += 1) {
    const where = ((s % RIM_STEPS) / RIM_STEPS) * around;
    if (s === RIM_STEPS) k = 0;
    while (k < points - 1 && along[k + 1] <= where) k += 1;
    const a = outline[k];
    const b = outline[(k + 1) % points];
    const length = along[k + 1] - along[k] || 1;
    const t = (where - along[k]) / length;
    lineX[s] = a.x + (b.x - a.x) * t;
    lineH[s] = a.height + (b.height - a.height) * t;
  }
  for (let s = 0; s <= RIM_STEPS; s += 1) {
    const before = (s - 1 + RIM_STEPS) % RIM_STEPS;
    const after = (s + 1) % RIM_STEPS;
    const ex = lineX[after] - lineX[before];
    const eh = lineH[after] - lineH[before];
    const length = Math.hypot(ex, eh) || 1;
    inX[s] = (-eh / length) * leftIsIn;
    inH[s] = (ex / length) * leftIsIn;
  }
  let rimGone = 0; // how far the rim's dust has gone round, in millimetres

  // ---- the trembling ------------------------------------------------------------
  // Numbers from the bell curve, read from a different place every time
  // the trembling is drawn anew.
  const BELLS = 4096;
  const bells = new Float32Array(BELLS);
  for (let n = 0; n < BELLS; n += 1) bells[n] = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let trembling = false;
  let trembleDue = 0;
  let streamSpeed = 0; // how fast the called picture streams now, in millimetres a second

  // Let dt seconds pass.
  //   held       the note of the last call still sounds: the call spreads on
  //   stream     how fast the called picture is to stream, in millimetres a
  //              second; the sign says which way round
  //   trembleMm  how far the sand trembles
  //   gesture    the called picture is to do its gesture
  // Returns whether anything is still moving.
  function step(dt, { held = false, stream = 0, trembleMm = 0, gesture = false } = {}) {
    clock += dt;

    // The calls spread; a call whose note has ended goes on to its least
    // reach and stops there.
    for (let n = 0; n < calls.length; n += 1) {
      const one = calls[n];
      const sounding = held && one === latest;
      if (sounding) one.radius += settings.call.mmPerSecond * dt;
      else if (one.radius < settings.call.leastMm) one.radius = Math.min(settings.call.leastMm, one.radius + settings.call.mmPerSecond * dt);
      const upTo = one.start[Math.min(one.bins, Math.floor(one.radius / BIN_MM))];
      const { order } = one.lists;
      for (let i = one.reached; i < upTo; i += 1) reach(order[i], one.picture, one.number, settings.flow.coarseLaterSeconds, settings.flow.seconds);
      one.reached = upTo;
      if (upTo === moving || (!sounding && one.radius >= settings.call.leastMm)) {
        spare.push(one.lists);
        calls.splice(n, 1);
        n -= 1;
        if (one === latest) latest = null;
      }
    }

    // The stream of the called picture rises and falls gently.
    streamSpeed += (stream - streamSpeed) * toward(dt, settings.stream.easeSeconds);
    if (stream === 0 && Math.abs(streamSpeed) < 0.02) streamSpeed = 0;
    if (streamSpeed !== 0) shift[called] += streamSpeed * dt;

    // The gesture comes in and goes out gently; it belongs to the picture
    // that began it.
    if (gesture && gesturing < 0) {
      gesturing = called;
      gestureSeconds = 0;
      if (!gestures[called]) gestures[called] = createGesture(release.gestures[names[called]]);
    }
    const wanted = gesture && gesturing === called ? 1 : 0;
    if (gesturing >= 0) {
      gestureSeconds += dt;
      gestureLevel += (wanted - gestureLevel) * toward(dt, wanted ? settings.gesture.inSeconds : settings.gesture.outSeconds);
      if (!wanted && gestureLevel < 0.004) {
        gestureLevel = 0;
        gesturing = -1;
      }
    }

    // Where every grain lies now.
    const flows = clock < flowsUntil;
    const active = flows || streamSpeed !== 0 || gesturing >= 0;
    if (active || stale) {
      stale = active;
      const doer = gesturing >= 0 ? gestures[gesturing] : null;
      const head = gesturing >= 0 ? pictures[gesturing].head : null;
      if (doer) doer.set(gestureSeconds);
      for (let g = 0; g < moving; g += 1) {
        const p = pic[g];
        placeIn(p, g);
        let px = at[0];
        let ph = at[1];
        if (p === gesturing) {
          doer.move((px - head.x) / head.radius, (ph - head.height) / head.radius, moved);
          px += moved[0] * head.radius * gestureLevel;
          ph += moved[1] * head.radius * gestureLevel;
        }
        if (flowing[g]) {
          const t = (clock - flowAt[g]) / flowFor[g];
          if (t >= 1) flowing[g] = 0;
          else {
            const done = smooth(t);
            px = fromX[g] + (px - fromX[g]) * done;
            ph = fromH[g] + (ph - fromH[g]) * done;
          }
        }
        x[g] = px;
        height[g] = ph;
      }
    }

    // The rim's dust goes round the egg during a gesture, each grain as
    // deep inside the outline as it was traced.
    const rimMm = settings.rim.mmPerSecond * gestureLevel * dt;
    if (rimMm !== 0) {
      rimGone = (rimGone + rimMm) % around;
      const perStep = RIM_STEPS / around;
      for (let i = 0; i < rimCount; i += 1) {
        let where = (rimAlong[i] + rimGone) * perStep;
        if (where >= RIM_STEPS) where -= RIM_STEPS;
        const s = Math.floor(where);
        const t = where - s;
        const deep = rimDeep[i];
        x[moving + i] = lineX[s] + (lineX[s + 1] - lineX[s]) * t + (inX[s] + (inX[s + 1] - inX[s]) * t) * deep;
        height[moving + i] = lineH[s] + (lineH[s + 1] - lineH[s]) * t + (inH[s] + (inH[s + 1] - inH[s]) * t) * deep;
      }
    }

    // The trembling, drawn anew every so often while a note sounds.
    if (trembleMm > 0) {
      trembleDue -= dt;
      if (trembleDue <= 0 || !trembling) {
        trembleDue = settings.trembleEverySeconds;
        const a = Math.floor(random() * BELLS);
        const b = Math.floor(random() * BELLS);
        for (let g = 0; g < moving; g += 1) {
          shakeX[g] = trembleMm * bells[(a + g) & (BELLS - 1)];
          shakeY[g] = trembleMm * bells[(b + 3 * g) & (BELLS - 1)];
        }
      }
      trembling = true;
    } else if (trembling) {
      shakeX.fill(0, 0, moving);
      shakeY.fill(0, 0, moving);
      trembling = false;
    }

    return active || stale || calls.length > 0 || trembling;
  }

  return {
    x,
    height,
    shakeX,
    shakeY,
    shade,
    coarse,
    count,
    moving,
    names,
    pictures,
    call,
    sweep,
    step,
    prepare,
    // The picture every grain belongs to, or -1 while the egg is in more
    // than one.
    whole: () => inPicture.indexOf(moving),
    // No grain is on its way.
    settled: () => clock >= flowsUntil && calls.length === 0,
    called: () => called,
    share: (p) => inPicture[p],
    pictureOf: (g) => pic[g],
    spreading: () => calls.length,
    reachMm: () => (latest ? latest.radius : 0),
    streamed: (p) => shift[p],
    streamSpeed: () => streamSpeed,
    gesturing: () => gesturing,
    gestureLevel: () => gestureLevel,
    rimGone: () => rimGone,
    isTrembling: () => trembling,
  };
}
