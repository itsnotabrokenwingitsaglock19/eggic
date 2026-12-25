// The sand of yesmileeeyes: the grains of the traced face, of the streaks
// beside it and of the egg's rim. Plain arithmetic, no browser parts; the
// picture (src/look/eighteen-look.js) reads `x`, `height`, `shakeX`,
// `shakeY`, `shade`, `coarse` and `count`.
//
// Every grain of the face has a place in the face, measured in face radii
// from the face's middle. While a note sounds that place travels: the dust
// along the currents (src/yesmileeeyes/stream.js), the coarse grains of
// the eyes and the mouth round their tracks (src/yesmileeeyes/tracks.js).
// Where a grain is drawn follows from its place and from the way the face
// looks: the face is taken for a ball seen from the front, and turning it
// moves what is in the middle furthest and what is at the edge not at all.
// The grains of the streaks lie loose, and are drawn out beside the face
// only while it moves. The dust of the rim keeps its depth inside the
// outline and can go round the egg along it.
//
// The grains are kept in this order: the coarse grains of the face, the
// dust of the face and its streaks, the dust of the rim.
import { seeded } from '../yesmileyes/cells.js';
import { createStream } from './stream.js';
import { createTracks } from './tracks.js';

// release: the release's settings (`sand`, `stream`, `tracks`). trace: the
// settled picture (src/yesmileyes/trace.js). field: how far inside the egg
// a place is (src/surface/egg-distance.js). outline: the egg's outline as
// points { x, height } in order round it.
export function createSand(release, trace, field, outline) {
  const settings = release.sand;
  const head = trace.head;
  const coarse = trace.grains.length / 2;
  const moving = coarse + trace.dust.length / 2; // the grains of the face and its streaks
  const rimCount = trace.rim.length / 2;
  const count = moving + rimCount;
  const random = seeded(settings.seed);
  // A number from the bell curve round 0, of width 1.
  const bell = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

  const x = new Float32Array(count);
  const height = new Float32Array(count);
  const shakeX = new Float32Array(count);
  const shakeY = new Float32Array(count);
  const shade = new Uint8Array(count);
  for (let g = 0; g < count; g += 1) shade[g] = Math.floor(random() * settings.shades);

  // Each moving grain's place in the traced face (u across, v up, in face
  // radii), its place now, and whether it lies clear of the face's circle:
  // a streak.
  const tracedU = new Float32Array(moving);
  const tracedV = new Float32Array(moving);
  const u = new Float32Array(moving);
  const v = new Float32Array(moving);
  const streak = new Uint8Array(moving);
  let streaks = 0;
  for (let g = 0; g < moving; g += 1) {
    const from = g < coarse ? trace.grains : trace.dust;
    const i = 2 * (g < coarse ? g : g - coarse);
    tracedU[g] = (from[i] - head.x) / head.radius;
    tracedV[g] = (from[i + 1] - head.height) / head.radius;
    if (tracedU[g] * tracedU[g] + tracedV[g] * tracedV[g] > settings.streakFrom * settings.streakFrom) {
      streak[g] = 1;
      streaks += 1;
    }
  }
  u.set(tracedU);
  v.set(tracedV);

  // A coarse grain counts for more in the picture's tone than a grain of
  // dust: by as much as it covers more.
  const heavier = (release.look.grainMm / release.look.dustMm) ** 2;
  const stream = createStream(
    release.stream,
    tracedU,
    tracedV,
    [
      { from: 0, to: coarse, weight: heavier, still: true },
      { from: coarse, to: moving, weight: 1, skip: (g) => streak[g] === 1 },
    ],
    head.radius,
  );
  const tracks = createTracks(release.tracks, tracedU, tracedV, 0, coarse, head.radius);

  // Where each moving grain lies when it is loose: anywhere in the egg, a
  // little inside its outline.
  const looseX = new Float32Array(moving);
  const looseH = new Float32Array(moving);
  const { minX, maxX, maxH } = field.bounds;
  for (let g = 0; g < moving; g += 1) {
    let px = 0;
    let ph = 0;
    do {
      px = minX + (maxX - minX) * random();
      ph = maxH * random();
    } while (field.at(px, ph) < settings.looseInsideMm);
    looseX[g] = px;
    looseH[g] = ph;
  }
  x.set(looseX);
  height.set(looseH);

  // Each grain follows with its own delay: on its way to a new place, and
  // when the face turns. A grain that has reached its place in the face
  // stays on it exactly (`there`), however that place travels.
  const lagStep = new Uint8Array(moving);
  for (let g = 0; g < moving; g += 1) lagStep[g] = Math.floor(random() * settings.lagSteps);
  const follow = new Float32Array(settings.lagSteps); // the share of its way a grain of each delay covers in this frame
  const quickFollow = new Float32Array(settings.lagSteps); // the same for the face's turning, which is never slowed
  const turnAcross = new Float32Array(settings.lagSteps); // how the face is turned for the grains of each delay:
  const turnUp = new Float32Array(settings.lagSteps); //   the sines of the angles to the right and upward
  const there = new Uint8Array(moving);

  // ---- the rim ------------------------------------------------------------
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
    const px = trace.rim[2 * i];
    const ph = trace.rim[2 * i + 1];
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
    const at = ((s % RIM_STEPS) / RIM_STEPS) * around;
    if (s === RIM_STEPS) k = 0;
    while (k < points - 1 && along[k + 1] <= at) k += 1;
    const a = outline[k];
    const b = outline[(k + 1) % points];
    const length = along[k + 1] - along[k] || 1;
    const t = (at - along[k]) / length;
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

  // The trembling: numbers from the bell curve, read from a different place
  // every time the trembling is drawn anew.
  const BELLS = 8192;
  const bells = new Float32Array(BELLS);
  for (let i = 0; i < BELLS; i += 1) bells[i] = bell();

  let mode = 'asleep'; // 'asleep': all sand lies loose as at the start; 'waking': the first touch gathers it; 'awake'
  let wakeX = 0; // where the first touch was,
  let wakeH = 0;
  let wakeFront = 0; //   and how far it has spread
  let wakeFar = 0; // the loose grain furthest from it
  let wakeOver = 0; // seconds since the touch passed the whole egg
  let slowFor = 0; // seconds for which the grains still follow slowly after the broom
  let slower = 1;
  let trembleDue = 0;
  let trembling = false;
  let loose = moving; // how many moving grains lie loose (a reading)
  let streaksOut = false; // whether the streaks were drawn out in the last frame
  let turning = false; // whether the face was still turning in the last frame

  // The first touch, at a place on the egg: the loose sand gathers into the
  // face, from there outward.
  function wake(atX, atH) {
    if (mode !== 'asleep') return false;
    mode = 'waking';
    wakeX = atX;
    wakeH = atH;
    wakeFront = 0;
    wakeOver = 0;
    wakeFar = 0;
    for (let g = 0; g < moving; g += 1) {
      if (!streak[g]) wakeFar = Math.max(wakeFar, Math.hypot(looseX[g] - atX, looseH[g] - atH));
    }
    slower = settings.wake.slower;
    slowFor = Infinity;
    return true;
  }

  // The broom: all sand is spread loose as at the start, every grain's
  // place in the face is the traced one again, the face looks straight
  // ahead, and the next touch wakes it.
  function sweep() {
    u.set(tracedU);
    v.set(tracedV);
    tracks.reset();
    there.fill(0);
    turnAcross.fill(0);
    turnUp.fill(0);
    mode = 'asleep';
    slower = settings.sweep.slower;
    slowFor = settings.sweep.seconds;
  }

  // Let dt seconds pass and move the grains.
  //   trembleMm    how far the sand trembles now; 0 when no note sounds
  //   across, up   the way the face looks: the sines of its angles to the
  //                right and upward
  //   level        which current the dust streams in,
  //   streamFor    for how many seconds' worth it streams on in this frame
  //                (negative: the other way round),
  //   trackMm      and how far the coarse grains go round their tracks
  //   streaks      whether the streaks are drawn out beside the face,
  //   streakTurn   turned round the face by this angle from where they
  //                were traced (at the left),
  //   streakUp     and moved up by this many face radii
  //   rimMm        how far the rim's dust goes round the egg in this frame
  // Answers whether the sand has to be drawn again after this.
  function move(
    dt,
    { trembleMm = 0, across = 0, up = 0, level = 0, streamFor = 0, trackMm = 0, streaks: out = false, streakTurn = 0, streakUp = 0, rimMm = 0 } = {},
  ) {
    if (mode === 'waking') {
      wakeFront += settings.wake.mmPerSecond * dt;
      if (wakeFront >= wakeFar) {
        wakeOver += dt;
        if (wakeOver >= settings.wake.settleSeconds) {
          mode = 'awake';
          slower = 1;
          slowFor = 0;
        }
      }
    }
    if (slowFor > 0 && slowFor !== Infinity) {
      slowFor -= dt;
      if (slowFor <= 0) slower = 1;
    }
    const sweeping = mode === 'asleep' && slowFor > 0;

    // The sand streams.
    if (mode === 'awake') {
      if (streamFor !== 0) stream.carry(level, streamFor, u, v);
      if (trackMm !== 0) tracks.carry(trackMm, u, v);
    }

    // The face turns: no further than the sand can follow without folding
    // over itself, and for the grains of each delay a little later.
    const far0 = Math.hypot(across, up);
    const less = far0 > settings.mostTurn ? settings.mostTurn / far0 : 1;
    const wantAcross = mode === 'asleep' ? 0 : across * less;
    const wantUp = mode === 'asleep' ? 0 : up * less;
    const [quick, slow] = settings.lagSeconds;
    turning = false;
    for (let k = 0; k < follow.length; k += 1) {
      const lag = quick + ((slow - quick) * (k + 0.5)) / follow.length;
      follow[k] = 1 - Math.exp(-dt / (lag * slower));
      quickFollow[k] = 1 - Math.exp(-dt / lag);
      const da = wantAcross - turnAcross[k];
      const db = wantUp - turnUp[k];
      if (Math.abs(da) > 1e-4 || Math.abs(db) > 1e-4) {
        turnAcross[k] += da * quickFollow[k];
        turnUp[k] += db * quickFollow[k];
        turning = true;
      } else {
        turnAcross[k] = wantAcross;
        turnUp[k] = wantUp;
      }
    }

    // The streaks fall loose or are drawn out: either way they are on
    // their way again.
    const drawnOut = out && mode === 'awake';
    if (drawnOut !== streaksOut) {
      for (let g = coarse; g < moving; g += 1) if (streak[g]) there[g] = 0;
      streaksOut = drawnOut;
    }
    const turnCos = Math.cos(streakTurn);
    const turnSin = Math.sin(streakTurn);

    const still = settings.stillMm;
    const radius = head.radius;
    let far = false;
    loose = 0;
    for (let g = 0; g < moving; g += 1) {
      let gx;
      let gh;
      if (streak[g]) {
        if (drawnOut) {
          gx = head.x + radius * (turnCos * tracedU[g] - turnSin * tracedV[g]);
          gh = head.height + radius * (turnSin * tracedU[g] + turnCos * tracedV[g] + streakUp);
        } else {
          gx = looseX[g];
          gh = looseH[g];
          loose += 1;
        }
      } else if (mode === 'asleep' || (mode === 'waking' && Math.hypot(looseX[g] - wakeX, looseH[g] - wakeH) > wakeFront)) {
        gx = looseX[g];
        gh = looseH[g];
        loose += 1;
      } else {
        // The face as a ball seen from the front: the nearer the middle
        // a grain lies, the more it stands out towards the eye (`bulge`),
        // and the more of the turn it makes.
        const gu = u[g];
        const gv = v[g];
        const bulge = 1 - gu * gu - gv * gv;
        const k = lagStep[g];
        if (bulge > 0) {
          gx = head.x + radius * (gu + bulge * turnAcross[k]);
          gh = head.height + radius * (gv + bulge * turnUp[k]);
        } else {
          gx = head.x + radius * gu;
          gh = head.height + radius * gv;
        }
        if (there[g]) {
          x[g] = gx;
          height[g] = gh;
          continue;
        }
      }
      const dx = gx - x[g];
      const dh = gh - height[g];
      if (dx > still || dx < -still || dh > still || dh < -still) {
        const share = follow[lagStep[g]];
        x[g] += dx * share;
        height[g] += dh * share;
        far = true;
      } else {
        x[g] = gx;
        height[g] = gh;
        there[g] = 1;
      }
    }

    // The rim's dust goes round the egg, each grain as deep inside the
    // outline as it was traced.
    if (rimMm !== 0) {
      rimGone = (((rimGone + rimMm) % around) + around) % around;
      const perStep = RIM_STEPS / around;
      for (let i = 0; i < rimCount; i += 1) {
        let at = (rimAlong[i] + rimGone) * perStep;
        if (at >= RIM_STEPS) at -= RIM_STEPS;
        const s = Math.floor(at);
        const t = at - s;
        const deep = rimDeep[i];
        x[moving + i] = lineX[s] + (lineX[s + 1] - lineX[s]) * t + (inX[s] + (inX[s + 1] - inX[s]) * t) * deep;
        height[moving + i] = lineH[s] + (lineH[s + 1] - lineH[s]) * t + (inH[s] + (inH[s + 1] - inH[s]) * t) * deep;
      }
    }

    // The trembling, drawn anew every so often while a note sounds or the
    // broom sweeps.
    const shake = Math.max(trembleMm, sweeping ? (settings.sweep.shakeMm * slowFor) / settings.sweep.seconds : 0);
    if (shake > 0) {
      trembleDue -= dt;
      if (trembleDue <= 0 || !trembling) {
        trembleDue = settings.trembleEverySeconds;
        const a = Math.floor(random() * BELLS);
        const b = Math.floor(random() * BELLS);
        for (let g = 0; g < moving; g += 1) {
          shakeX[g] = shake * bells[(a + g) & (BELLS - 1)];
          shakeY[g] = shake * bells[(b + 3 * g) & (BELLS - 1)];
        }
      }
      trembling = true;
    } else if (trembling) {
      shakeX.fill(0, 0, moving);
      shakeY.fill(0, 0, moving);
      trembling = false;
    }
    return far || turning || trembling || mode === 'waking' || sweeping || streamFor !== 0 || trackMm !== 0 || rimMm !== 0;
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
    streaks,
    head,
    u,
    v,
    tracedU,
    tracedV,
    stream,
    tracks,
    wake,
    sweep,
    move,
    mode: () => mode,
    looseCount: () => loose,
    isStreak: (g) => g < moving && streak[g] === 1,
    isSweeping: () => mode === 'asleep' && slowFor > 0,
    isTurning: () => turning,
    rimGone: () => rimGone,
    outlineLength: around,
    // Work out one of the currents ahead of its first use. Answers whether
    // any are left to do.
    prepare: () => stream.prepare(),
  };
}
