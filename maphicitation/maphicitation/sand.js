// The sand of maphicitation: the same grains lie in sixteen pictures over
// the whole board, and two fingers may call pictures at once. Plain
// arithmetic, no browser parts; the look (src/maphicitation/look.js) reads
// `x`, `height`, `shakeX`, `shakeY`, `shade`, `coarse` and `count`.
//
// It follows the sand of mmmooojjjiii (src/mmmooojjjiii/sand.js), without
// the egg's rim. Every grain has a place in each picture and at any time
// belongs to one of them. A finger's call starts where the called picture's
// sand lies nearest the finger and spreads outward while its note sounds;
// every grain whose place it reaches flows there. A call that stops on its
// way leaves the board in several pictures at once. No grain is made or lost.
//
// Two calls at once share the board: of two that are both going on, each
// has the places nearer to where its own finger called. So they spread until
// they meet, and the later finger takes its share from a picture that was
// already whole. When one of them ends, the other goes on into its share.
// A call goes on for as long as its note sounds, and at least until it has
// spread `call.leastMm`.
//
// While a picture streams, the dust of its head travels along rings round
// the head's middle, from the place of one grain to the place of the next,
// so that the picture stays while its dust moves.
import { createGesture } from '../mmmooojjjiii/gestures.js';

const NO_RING = 255;
const BIN_MM = 0.1; // a call keeps its grains sorted into steps of this distance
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

// release: the release's settings (`sand`, `gestures`). pictures: as
// src/maphicitation/pictures.js reads them.
export function createSand(release, pictures) {
  const settings = release.sand;
  const names = pictures.map((picture) => picture.name);
  const coarse = pictures[0].grains.length / 2;
  const dustCount = pictures[0].dust.length / 2;
  const count = coarse + dustCount;
  const home = names.indexOf(settings.opensOn);
  if (home < 0) throw new Error(`no picture is named ${settings.opensOn}`);
  const random = seeded(settings.seed);

  const x = new Float32Array(count);
  const height = new Float32Array(count);
  const shakeX = new Float32Array(count);
  const shakeY = new Float32Array(count);
  const shade = new Uint8Array(count);
  for (let g = 0; g < count; g += 1) shade[g] = Math.floor(random() * settings.shades);

  // Every grain's place in every picture: x, height, x, height, ...
  const seats = pictures.map((picture) => {
    const all = new Float32Array(2 * count);
    all.set(picture.grains, 0);
    all.set(picture.dust, 2 * coarse);
    return all;
  });

  // ---- the grains ---------------------------------------------------------
  const pic = new Uint8Array(count).fill(home); // the picture each grain belongs to
  const inPicture = new Int32Array(pictures.length); // how many grains each picture has
  inPicture[home] = count;
  const stamp = new Int32Array(count); // the number of the call that last had the grain
  // A grain on its way to its place: where it set out from, when, and how
  // long it takes. Each grain has its own pace.
  const flowing = new Uint8Array(count);
  const fromX = new Float32Array(count);
  const fromH = new Float32Array(count);
  const flowAt = new Float64Array(count);
  const flowFor = new Float32Array(count);
  const pace = new Float32Array(count);
  for (let g = 0; g < count; g += 1) {
    pace[g] = 1 - settings.flow.uneven + 2 * settings.flow.uneven * random();
    x[g] = seats[home][2 * g];
    height[g] = seats[home][2 * g + 1];
  }
  let clock = 0; // seconds of play so far
  let flowsUntil = 0; // when the last grain on its way arrives
  let stale = false; // the places have to be worked out once more

  // ---- the rings a head's dust streams along ---------------------------------
  // For each picture, made when first needed: the dust inside the head in
  // bands round the head's middle, and in each band in order round it.
  const rings = pictures.map(() => null);
  const shift = new Float64Array(pictures.length); // how far each picture's dust has streamed, in millimetres
  const speed = new Float64Array(pictures.length); // how fast it streams now, in millimetres a second

  function ringsOf(p) {
    if (rings[p]) return rings[p];
    const { head } = pictures[p];
    const place = seats[p];
    const { bandMm, turnAt, calmWithinMm } = settings.stream;
    const bands = Math.min(NO_RING - 1, Math.ceil(head.radius / bandMm));
    const ringOf = new Uint8Array(dustCount).fill(NO_RING);
    const angle = new Float32Array(dustCount);
    const start = new Int32Array(bands + 1);
    for (let i = 0; i < dustCount; i += 1) {
      const du = place[2 * (coarse + i)] - head.x;
      const dv = place[2 * (coarse + i) + 1] - head.height;
      const away = Math.hypot(du, dv);
      if (away >= head.radius) continue;
      const band = Math.min(bands - 1, Math.floor(away / bandMm));
      ringOf[i] = band;
      angle[i] = Math.atan2(dv, du);
      start[band + 1] += 1;
    }
    for (let band = 0; band < bands; band += 1) start[band + 1] += start[band];
    const order = new Int32Array(start[bands]);
    const filled = start.slice(0, bands);
    for (let i = 0; i < dustCount; i += 1) {
      if (ringOf[i] !== NO_RING) {
        order[filled[ringOf[i]]] = i;
        filled[ringOf[i]] += 1;
      }
    }
    const rank = new Uint16Array(dustCount);
    // How many places a band's dust moves on for a millimetre of stream; the
    // inner bands go one way round, the outer bands the other.
    const perMm = new Float32Array(bands);
    for (let band = 0; band < bands; band += 1) {
      order.subarray(start[band], start[band + 1]).sort((a, b) => angle[a] - angle[b] || a - b);
      for (let n = start[band]; n < start[band + 1]; n += 1) rank[order[n]] = n - start[band];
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
        const a = 2 * (coarse + ring.order[first + n]);
        const b = 2 * (coarse + ring.order[first + (n + 1 === size ? 0 : n + 1)]);
        const t = Math.min(1, along - n);
        // Two neighbours in a ring may lie on two sides of bare ground (an
        // open mouth, the board beside the head): the grain hops over it.
        const step = Math.hypot(place[b] - place[a], place[b + 1] - place[a + 1]);
        const s = step > settings.stream.hopMm ? (t < 0.5 ? 0 : 1) : t;
        at[0] = place[a] + (place[b] - place[a]) * s;
        at[1] = place[a + 1] + (place[b + 1] - place[a + 1]) * s;
        return;
      }
    }
    at[0] = place[2 * g];
    at[1] = place[2 * g + 1];
  }

  // ---- the calls ------------------------------------------------------------
  const calls = []; // the calls going on, the oldest first
  const spare = []; // lists of ended calls, to be used again
  let callNumber = 0;
  let called = home; // the picture called last

  function flowTo(g, p, delay) {
    inPicture[pic[g]] -= 1;
    inPicture[p] += 1;
    pic[g] = p;
    fromX[g] = x[g];
    fromH[g] = height[g];
    flowAt[g] = clock + delay;
    flowFor[g] = settings.flow.seconds * pace[g];
    flowing[g] = 1;
    if (flowAt[g] + flowFor[g] > flowsUntil) flowsUntil = flowAt[g] + flowFor[g];
  }

  // Finger `id` calls picture p from the spot (fromXMm, fromHeightMm) of
  // the board. The finger's own earlier call no longer sounds.
  function call(id, p, fromXMm, fromHeightMm) {
    ringsOf(p);
    callNumber += 1;
    for (const one of calls) if (one.id === id) one.id = null;
    const lists = spare.pop() || { order: new Int32Array(count), far: new Float32Array(count), seatX: new Float32Array(count), seatH: new Float32Array(count) };
    const { order, far, seatX, seatH } = lists;
    let furthest = 0;
    let nearest = Infinity;
    for (let g = 0; g < count; g += 1) {
      placeIn(p, g);
      seatX[g] = at[0];
      seatH[g] = at[1];
      far[g] = Math.hypot(at[0] - fromXMm, at[1] - fromHeightMm);
      if (far[g] > furthest) furthest = far[g];
      if (far[g] < nearest) nearest = far[g];
    }
    const bins = Math.floor(furthest / BIN_MM) + 1;
    const start = new Int32Array(bins + 1);
    for (let g = 0; g < count; g += 1) start[Math.floor(far[g] / BIN_MM) + 1] += 1;
    for (let b = 0; b < bins; b += 1) start[b + 1] += start[b];
    const filled = start.slice(0, bins);
    for (let g = 0; g < count; g += 1) {
      const b = Math.floor(far[g] / BIN_MM);
      order[filled[b]] = g;
      filled[b] += 1;
    }
    calls.push({ id, picture: p, number: callNumber, x: fromXMm, height: fromHeightMm, nearest, radius: 0, reached: 0, bins, start, lists, sounding: true });
    called = p;
  }

  const spreadEnough = (one) => one.radius >= settings.call.leastMm;

  // Whether a grain's place in `one`'s picture is in the share of another
  // call that still sounds. A call that only finishes its least reach keeps
  // nothing from one that sounds.
  function isAnothers(one, g) {
    const { seatX, seatH, far } = one.lists;
    for (const other of calls) {
      if (other === one || !other.sounding || other.picture === one.picture) continue;
      const away = Math.hypot(seatX[g] - other.x, seatH[g] - other.height);
      if (away < far[g] || (away === far[g] && other.number > one.number)) return true;
    }
    return false;
  }

  // A call has ended: every call that still sounds goes on from the first
  // place that is not in its picture, at its usual speed.
  function resume() {
    for (const one of calls) {
      if (!one.sounding) continue;
      const { order, far } = one.lists;
      for (let i = 0; i < one.reached; i += 1) {
        if (pic[order[i]] !== one.picture) {
          const bin = Math.floor(far[order[i]] / BIN_MM);
          one.reached = one.start[bin];
          one.radius = Math.max(settings.call.leastMm, bin * BIN_MM - one.nearest);
          break;
        }
      }
    }
  }

  function spread(dt, holding) {
    let ended = false;
    for (const one of calls) one.sounding = one.id !== null && holding.includes(one.id);
    for (let n = 0; n < calls.length; n += 1) {
      const one = calls[n];
      const all = one.nearest + one.radius >= one.bins * BIN_MM;
      if (one.sounding) {
        if (!all) one.radius += settings.call.mmPerSecond * dt;
      } else one.radius = Math.min(settings.call.leastMm, one.radius + settings.call.mmPerSecond * dt);
      const upTo = one.start[Math.min(one.bins, Math.max(0, Math.floor((one.nearest + one.radius) / BIN_MM)))];
      const { order } = one.lists;
      for (let i = one.reached; i < upTo; i += 1) {
        const g = order[i];
        if (isAnothers(one, g)) continue;
        // A call that no longer sounds leaves the sand to a later one.
        if (!one.sounding && stamp[g] > one.number) continue;
        stamp[g] = one.number;
        if (pic[g] !== one.picture) flowTo(g, one.picture, g < coarse ? settings.flow.coarseLaterSeconds : 0);
      }
      if (upTo > one.reached) one.reached = upTo;
    }
    for (let n = calls.length - 1; n >= 0; n -= 1) {
      const one = calls[n];
      if (one.sounding || !(spreadEnough(one) || one.reached === count)) continue;
      spare.push(one.lists);
      calls.splice(n, 1);
      ended = true;
    }
    if (ended) resume();
  }

  // ---- the gesture ------------------------------------------------------------
  const gestures = pictures.map(() => null);
  let gesturing = -1; // the picture that does its gesture, or -1
  let gestureLevel = 0; // how fully, 0 to 1
  let gestureSeconds = 0; // for how long
  const moved = new Float32Array(2);

  // ---- the trembling ------------------------------------------------------------
  // Numbers from the bell curve, read from a different place every time
  // the trembling is drawn anew.
  const BELLS = 4096;
  const bells = new Float32Array(BELLS);
  for (let n = 0; n < BELLS; n += 1) bells[n] = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let trembling = false;
  let trembleDue = 0;

  // Let dt seconds pass.
  //   holding    the fingers whose notes sound: their calls spread on
  //   streams    how fast pictures are to stream: [{ picture, mmPerSecond }],
  //              the sign says which way round
  //   trembleMm  how far the dust trembles,
  //   coarseTrembleMm  and how far the coarse grains
  //   gesture    the picture that is to do its gesture, or -1
  // Returns whether anything is still moving.
  function step(dt, { holding = [], streams = [], trembleMm = 0, coarseTrembleMm = trembleMm, gesture = -1 } = {}) {
    clock += dt;
    spread(dt, holding);

    // The streams rise and fall gently.
    let streaming = false;
    for (let p = 0; p < speed.length; p += 1) {
      let goal = 0;
      for (const one of streams) if (one.picture === p) goal = one.mmPerSecond;
      if (goal === 0 && speed[p] === 0) continue;
      speed[p] += (goal - speed[p]) * toward(dt, settings.stream.easeSeconds);
      if (goal === 0 && Math.abs(speed[p]) < 0.02) speed[p] = 0;
      if (speed[p] !== 0) {
        ringsOf(p);
        shift[p] += speed[p] * dt;
        streaming = true;
      }
    }

    // The gesture comes in and goes out gently; it belongs to the picture
    // that began it.
    if (gesture >= 0 && gesturing < 0) {
      gesturing = gesture;
      gestureSeconds = 0;
      if (!gestures[gesture]) gestures[gesture] = createGesture(release.gestures[names[gesture]]);
    }
    if (gesturing >= 0) {
      const wanted = gesture === gesturing ? 1 : 0;
      gestureSeconds += dt;
      gestureLevel += (wanted - gestureLevel) * toward(dt, wanted ? settings.gesture.inSeconds : settings.gesture.outSeconds);
      if (!wanted && gestureLevel < 0.004) {
        gestureLevel = 0;
        gesturing = -1;
      }
    }

    // Where every grain lies now.
    const active = clock < flowsUntil || streaming || gesturing >= 0;
    if (active || stale) {
      stale = active;
      const doer = gesturing >= 0 ? gestures[gesturing] : null;
      if (doer) doer.set(gestureSeconds);
      for (let g = 0; g < count; g += 1) {
        const p = pic[g];
        placeIn(p, g);
        let px = at[0];
        let ph = at[1];
        if (p === gesturing) {
          doer.move(px, ph, moved);
          px += moved[0] * gestureLevel;
          ph += moved[1] * gestureLevel;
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

    // The trembling, drawn anew every so often while a note sounds.
    if (trembleMm > 0 || coarseTrembleMm > 0) {
      trembleDue -= dt;
      if (trembleDue <= 0 || !trembling) {
        trembleDue = settings.trembleEverySeconds;
        const a = Math.floor(random() * BELLS);
        const b = Math.floor(random() * BELLS);
        for (let g = 0; g < count; g += 1) {
          const far = g < coarse ? coarseTrembleMm : trembleMm;
          shakeX[g] = far * bells[(a + g) & (BELLS - 1)];
          shakeY[g] = far * bells[(b + 3 * g) & (BELLS - 1)];
        }
      }
      trembling = true;
    } else if (trembling) {
      shakeX.fill(0);
      shakeY.fill(0);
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
    names,
    call,
    step,
    prepare,
    // The picture every grain belongs to, or -1 while the board is in more
    // than one.
    whole: () => inPicture.indexOf(count),
    // No grain is on its way.
    settled: () => clock >= flowsUntil,
    called: () => called,
    share: (p) => inPicture[p],
    pictureOf: (g) => pic[g],
    calls: () => calls.length,
    streamSpeed: (p) => speed[p],
    gesturing: () => gesturing,
    gestureLevel: () => gestureLevel,
    isTrembling: () => trembling,
  };
}
