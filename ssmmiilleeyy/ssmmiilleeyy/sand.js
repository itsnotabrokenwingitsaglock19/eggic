// The sand of ssmmiilleeyy: the grains of the traced face, of the streaks
// beside it and of the egg's rim, which a finger pushes about and a held
// note calls back. Plain arithmetic, no browser parts; the picture
// (src/look/ssmmiilleeyy-look.js) reads `x`, `height`, `shakeX`, `shakeY`,
// `shade`, `coarse` and `count`.
//
// Every grain has a place of its own in the picture, and lies some way off
// it: by nothing as long as no finger has pushed it.
//   Its place. A grain of the face has a place in the face, measured in
//   face radii from the face's middle, which travels while the sand
//   streams: the dust along the currents (src/yesmileeeyes/stream.js), the
//   coarse grains of the eyes and the mouth round their tracks
//   (src/yesmileeeyes/tracks.js). When the face nods it is taken for a ball
//   seen from the front: what is in its middle moves furthest and its edge
//   not at all. The grains of the streaks stay where they were traced. A
//   grain of the rim keeps its depth inside the egg's outline and can go
//   round the egg along it.
//   Its way off. A finger pushes every grain within its reach out to the
//   edge of its groove and a little beyond, away from the finger's path:
//   so the sand lies heaped along the groove, and what is ahead of the
//   finger slips round it to the sides. A grain that is called home goes
//   back in hops by the straight way and is then exactly on its place
//   again.
//
// The grains are kept in this order: the coarse grains of the face, the
// dust of the face and its streaks, the dust of the rim.
import { seeded } from '../yesmileyes/cells.js';
import { createStream } from '../yesmileeeyes/stream.js';
import { createTracks } from '../yesmileeeyes/tracks.js';

// release: the release's settings (`sand`, `stream`, `tracks`). trace: the
// settled picture (src/yesmileyes/trace.js). outline: the egg's outline as
// points { x, height } in order round it.
export function createSand(release, trace, outline) {
  const settings = release.sand;
  const head = trace.head;
  const radius = head.radius;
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

  // Each grain of the face: its place in the traced face (u across, v up,
  // in face radii), its place now, and whether it lies clear of the face's
  // circle: a streak.
  const tracedU = new Float32Array(moving);
  const tracedV = new Float32Array(moving);
  const u = new Float32Array(moving);
  const v = new Float32Array(moving);
  const streak = new Uint8Array(moving);
  let streaks = 0;
  for (let g = 0; g < moving; g += 1) {
    const from = g < coarse ? trace.grains : trace.dust;
    const i = 2 * (g < coarse ? g : g - coarse);
    tracedU[g] = (from[i] - head.x) / radius;
    tracedV[g] = (from[i + 1] - head.height) / radius;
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
    radius,
  );
  const tracks = createTracks(release.tracks, tracedU, tracedV, 0, coarse, radius);

  // When the face nods, each grain follows with its own delay.
  const lagStep = new Uint8Array(moving);
  for (let g = 0; g < moving; g += 1) lagStep[g] = Math.floor(random() * settings.lagSteps);
  const turnUp = new Float32Array(settings.lagSteps); // how far the face is turned upward for the grains of each delay (the sine of the angle)

  // How far each grain lies off its place, across and up, in millimetres.
  const offX = new Float32Array(count);
  const offH = new Float32Array(count);
  // How far beyond a groove's edge each grain lands when it is pushed
  // aside, as a share of the heap's width: most of them near the edge.
  const lands = new Float32Array(count);
  for (let g = 0; g < count; g += 1) lands[g] = random() ** settings.plough.heapPower;
  // How strongly each grain trembles where it lies, 0 to 1.
  const lively = new Float32Array(count);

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
  }
  // The outline again in steps of equal length, with the way inward at each:
  // where a grain of the rim has its place is read from this.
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

  // ---- the way home ---------------------------------------------------------
  // While the sand is called home (`home` is set), for each grain on its
  // way: where it lay off its place when it was called, when it sets out,
  // how long it takes and in how many hops.
  let home = null; // { seconds: how long it all takes, gone: how much of that has passed, broom: the broom called }
  const fromX = new Float32Array(count);
  const fromH = new Float32Array(count);
  const leaves = new Float32Array(count).fill(-1); // -1: not on its way
  const takes = new Float32Array(count);
  const hops = new Uint8Array(count);
  const flying = new Uint8Array(count); // in the air in this frame
  let onWay = 0; // how many grains are still on their way

  // The trembling: numbers from the bell curve, read from a different place
  // every time the trembling is drawn anew.
  const BELLS = 8192;
  const bells = new Float32Array(BELLS);
  for (let i = 0; i < BELLS; i += 1) bells[i] = bell();

  let page = null; // { minX, maxX, minH, maxH }: no grain is pushed beyond this
  let streakUpNow = 0; // how far the streaks are moved up, in face radii
  let turning = false; // whether the face was still turning in the last frame
  let trembleDue = 0;
  let trembling = false;
  let livelyLevel = -1; // the current the trembling was last looked up for,
  let livelyDue = 0; //   and when it is to be looked up again
  let awayCount = 0; // how many grains lie off their places,
  let awayKnown = true; //   if that is known

  // ---- laying the grains ------------------------------------------------------

  // How far off its place grain g lies now, into `offX` and `offH`, while
  // the sand is called home.
  function onItsWay(g) {
    const since = home.gone - leaves[g];
    if (since <= 0) return;
    const share = since / takes[g];
    if (share >= 1) {
      offX[g] = 0;
      offH[g] = 0;
      leaves[g] = -1;
      flying[g] = 0;
      onWay -= 1;
      return;
    }
    // In hops: each a quick move and a short pause.
    const n = hops[g];
    const at = share * n;
    const whole = Math.floor(at);
    const part = Math.min(1, (at - whole) / settings.home.hopShare);
    const done = (whole + part * part * (3 - 2 * part)) / n;
    offX[g] = fromX[g] * (1 - done);
    offH[g] = fromH[g] * (1 - done);
    flying[g] = part < 1 ? 1 : 0;
  }

  // Lay the grains of the face and its streaks: each at its place, as far
  // off it as it lies.
  function layFace() {
    for (let g = 0; g < moving; g += 1) {
      if (home && leaves[g] >= 0) onItsWay(g);
      if (streak[g]) {
        x[g] = head.x + radius * tracedU[g] + offX[g];
        height[g] = head.height + radius * (tracedV[g] + streakUpNow) + offH[g];
        continue;
      }
      // The face as a ball seen from the front: the nearer the middle a
      // grain lies, the more it stands out towards the eye (`bulge`), and
      // the more of the turn it makes.
      const gu = u[g];
      const gv = v[g];
      const bulge = 1 - gu * gu - gv * gv;
      x[g] = head.x + radius * gu + offX[g];
      height[g] = head.height + radius * (bulge > 0 ? gv + bulge * turnUp[lagStep[g]] : gv) + offH[g];
    }
  }

  // Lay the dust of the rim: each grain as deep inside the outline as it
  // was traced, as far round the egg as the rim has gone.
  function layRim() {
    const perStep = RIM_STEPS / around;
    for (let i = 0; i < rimCount; i += 1) {
      const g = moving + i;
      if (home && leaves[g] >= 0) onItsWay(g);
      let at = (rimAlong[i] + rimGone) * perStep;
      if (at >= RIM_STEPS) at -= RIM_STEPS;
      const s = Math.floor(at);
      const t = at - s;
      const deep = rimDeep[i];
      x[g] = lineX[s] + (lineX[s + 1] - lineX[s]) * t + (inX[s] + (inX[s + 1] - inX[s]) * t) * deep + offX[g];
      height[g] = lineH[s] + (lineH[s + 1] - lineH[s]) * t + (inH[s] + (inH[s + 1] - inH[s]) * t) * deep + offH[g];
    }
  }

  layFace();
  layRim();

  // ---- the finger -------------------------------------------------------------

  // A finger pushes the sand along its way from one place to another (the
  // same place twice: a press where it stands). radiusMm: how far round
  // itself it clears. stroke: a number for this finger's whole way from
  // landing to lifting: a few grains slip under the finger and stay in its
  // groove, the same few for all of one stroke. Nothing is pushed while
  // the sand is called home. Answers how many grains it moved.
  function plough(fromAtX, fromAtH, toX, toH, radiusMm, stroke = 0) {
    if (home || !(radiusMm > 0)) return 0;
    const heap = settings.plough.heapMm;
    const slips = Math.round(settings.plough.leftShare * 1024);
    const mix = Math.imul(stroke + 1, 40503);
    const ex = toX - fromAtX;
    const eh = toH - fromAtH;
    const long = ex * ex + eh * eh;
    const length = Math.sqrt(long);
    const left = Math.min(fromAtX, toX) - radiusMm;
    const right = Math.max(fromAtX, toX) + radiusMm;
    const low = Math.min(fromAtH, toH) - radiusMm;
    const high = Math.max(fromAtH, toH) + radiusMm;
    const edge = settings.plough.edgeMm;
    let moved = 0;
    for (let g = 0; g < count; g += 1) {
      const px = x[g];
      if (px < left || px > right) continue;
      const ph = height[g];
      if (ph < low || ph > high) continue;
      // The nearest place on the finger's way.
      let t = long > 0 ? ((px - fromAtX) * ex + (ph - fromAtH) * eh) / long : 0;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const cx = fromAtX + t * ex;
      const ch = fromAtH + t * eh;
      let dx = px - cx;
      let dh = ph - ch;
      const far = dx * dx + dh * dh;
      if (far >= radiusMm * radiusMm) continue;
      if (((Math.imul(g, 2654435761) ^ mix) >>> 8) % 1024 < slips) continue;
      let away = Math.sqrt(far);
      if (away < 1e-4) {
        // Right under the finger's way: to one side of it or the other; or,
        // under a finger that stands, any way.
        if (length > 0) {
          const side = g & 1 ? 1 : -1;
          dx = (-eh / length) * side;
          dh = (ex / length) * side;
        } else {
          const turn = 2.399963 * g;
          dx = Math.cos(turn);
          dh = Math.sin(turn);
        }
        away = 1;
      }
      const reach = radiusMm + heap * lands[g];
      let nx = cx + (dx / away) * reach;
      let nh = ch + (dh / away) * reach;
      if (page) {
        if (nx < page.minX + edge) nx = page.minX + edge;
        else if (nx > page.maxX - edge) nx = page.maxX - edge;
        if (nh < page.minH + edge) nh = page.minH + edge;
        else if (nh > page.maxH - edge) nh = page.maxH - edge;
      }
      offX[g] += nx - px;
      offH[g] += nh - ph;
      x[g] = nx;
      height[g] = nh;
      moved += 1;
    }
    if (moved > 0) awayKnown = false;
    return moved;
  }

  // How many grains lie off their places.
  function away() {
    if (!awayKnown) {
      const least = settings.awayMm * settings.awayMm;
      awayCount = 0;
      for (let g = 0; g < count; g += 1) {
        if (offX[g] * offX[g] + offH[g] * offH[g] > least) awayCount += 1;
      }
      awayKnown = true;
    }
    return awayCount;
  }

  // Send every grain that lies off its place on its way home, all of them
  // there after `seconds`. order(g): when grain g sets out, as a share of
  // the time in which grains set out. Answers how many set out.
  function sendHome(seconds, order, broom) {
    const way = settings.home;
    const least = broom ? 0 : settings.awayMm * settings.awayMm;
    onWay = 0;
    for (let g = 0; g < count; g += 1) {
      const far = offX[g] * offX[g] + offH[g] * offH[g];
      if (far <= least) {
        offX[g] = 0;
        offH[g] = 0;
        leaves[g] = -1;
        continue;
      }
      const mm = Math.sqrt(far);
      fromX[g] = offX[g];
      fromH[g] = offH[g];
      leaves[g] = order(g) * way.leaveShare * seconds;
      takes[g] = Math.min(Math.max(way.leastSeconds, mm / way.mmPerSecond), seconds - leaves[g]);
      hops[g] = Math.min(way.mostHops, Math.max(1, Math.round(mm / way.hopMm)));
      onWay += 1;
    }
    flying.fill(0);
    awayKnown = false;
    if (onWay > 0) home = { seconds, gone: 0, broom: !!broom };
    return onWay;
  }

  // A resting finger calls the sand home: every grain that lies off its
  // place goes back to it, all of them there after `seconds`. They set out
  // in order: the dust first where the current of `level` runs fastest at
  // its place, the coarse grains of the eyes and the mouth last. Answers
  // how many grains set out.
  function callHome(seconds, level) {
    if (home) return 0;
    const current = stream.current(0, level);
    const full = (current.fastest / release.stream.fastest) * settings.livelyAt;
    const least = settings.awayMm * settings.awayMm;
    // How still each grain's place is, in 256 steps, and how many of the
    // grains that are away share each step.
    const STEPS = 256;
    const still = new Uint8Array(count);
    const sharing = new Float64Array(STEPS);
    const at = { u: 0, v: 0 };
    let dust = 0;
    for (let g = coarse; g < count; g += 1) {
      if (offX[g] * offX[g] + offH[g] * offH[g] <= least) continue;
      let fast = 0;
      if (g < moving && !streak[g]) {
        stream.read(current, u[g], v[g], at);
        fast = Math.min(1, Math.hypot(at.u, at.v) / full);
      }
      still[g] = Math.min(STEPS - 1, Math.floor((1 - fast) * STEPS));
      sharing[still[g]] += 1;
      dust += 1;
    }
    const before = new Float64Array(STEPS);
    for (let s = 1; s < STEPS; s += 1) before[s] = before[s - 1] + sharing[s - 1];
    const coarseFrom = settings.home.coarseFrom;
    return sendHome(seconds, (g) =>
      g < coarse
        ? coarseFrom + (1 - coarseFrom) * random()
        : (coarseFrom * (before[still[g]] + random() * sharing[still[g]])) / Math.max(1, dust),
    );
  }

  // The sand is no longer called: every grain stays where it is now.
  function stay() {
    if (!home || home.broom) return;
    home = null;
    onWay = 0;
    leaves.fill(-1);
    flying.fill(0);
    awayKnown = false;
  }

  // The broom: every grain's place is the traced one again, the face looks
  // straight ahead, and every grain goes there from where it lies now.
  function sweep() {
    const wasX = Float32Array.from(x);
    const wasH = Float32Array.from(height);
    home = null;
    leaves.fill(-1);
    u.set(tracedU);
    v.set(tracedV);
    tracks.reset();
    rimGone = 0;
    turnUp.fill(0);
    streakUpNow = 0;
    offX.fill(0);
    offH.fill(0);
    layFace();
    layRim();
    for (let g = 0; g < count; g += 1) {
      offX[g] = wasX[g] - x[g];
      offH[g] = wasH[g] - height[g];
      x[g] = wasX[g];
      height[g] = wasH[g];
    }
    sendHome(settings.sweep.seconds, () => random(), true);
  }

  // Look up anew how strongly each grain trembles where it lies: by how
  // fast the current of `level` runs there.
  function lookUpLively(level) {
    const current = stream.current(0, level);
    const full = (current.fastest / release.stream.fastest) * settings.livelyAt;
    const at = { u: 0, v: 0 };
    lively.fill(settings.coarseShare, 0, coarse);
    for (let g = coarse; g < count; g += 1) {
      stream.read(current, (x[g] - head.x) / radius, (height[g] - head.height) / radius, at);
      lively[g] = Math.min(1, Math.hypot(at.u, at.v) / full);
    }
    livelyLevel = level;
    livelyDue = settings.livelyEverySeconds;
  }

  // Let dt seconds pass and move the grains.
  //   trembleMm    how far the sand trembles where the note's current is
  //                fastest; 0 when no note sounds
  //   up           how far the face is turned upward (the sine of the angle)
  //   level        which current the note has,
  //   streamFor    for how many seconds' worth the dust streams on along it
  //                in this frame (negative: the other way round),
  //   trackMm      and how far the coarse grains go round their tracks
  //   streakUp     how far the streaks are moved up, in face radii
  //   rimMm        how far the rim's dust goes round the egg in this frame
  // Answers whether the sand has to be drawn again after this.
  function move(dt, { trembleMm = 0, up = 0, level = 0, streamFor = 0, trackMm = 0, streakUp = 0, rimMm = 0 } = {}) {
    if (streamFor !== 0) stream.carry(level, streamFor, u, v);
    if (trackMm !== 0) tracks.carry(trackMm, u, v);

    // The face turns: no further than the sand can follow without folding
    // over itself, and for the grains of each delay a little later.
    const wantUp = Math.max(-settings.mostTurn, Math.min(settings.mostTurn, up));
    const [quick, slow] = settings.lagSeconds;
    turning = false;
    for (let k = 0; k < turnUp.length; k += 1) {
      const lag = quick + ((slow - quick) * (k + 0.5)) / turnUp.length;
      const off = wantUp - turnUp[k];
      if (Math.abs(off) > 1e-4) {
        turnUp[k] += off * (1 - Math.exp(-dt / lag));
        turning = true;
      } else {
        turnUp[k] = wantUp;
      }
    }
    const streaksMove = streakUp !== streakUpNow;
    streakUpNow = streakUp;

    const goingHome = home !== null;
    if (home) home.gone += dt;
    const faceMoves = goingHome || turning || streaksMove || streamFor !== 0 || trackMm !== 0;
    if (faceMoves) layFace();
    if (rimMm !== 0) rimGone = (((rimGone + rimMm) % around) + around) % around;
    const rimMoves = goingHome || rimMm !== 0;
    if (rimMoves) layRim();
    const broom = goingHome && home.broom;
    const sweptShare = broom ? Math.max(0, 1 - home.gone / home.seconds) : 0;
    if (home && (onWay <= 0 || home.gone >= home.seconds)) {
      // Every grain is home: exactly on its place.
      home = null;
      onWay = 0;
      offX.fill(0);
      offH.fill(0);
      leaves.fill(-1);
      flying.fill(0);
      awayCount = 0;
      awayKnown = true;
      layFace();
      layRim();
    } else if (goingHome) {
      awayKnown = false;
    }

    // The trembling, drawn anew every so often while a note sounds, while
    // grains are on their way home and while the broom sweeps: strongest
    // where the note's current runs fastest.
    const sweepShake = settings.sweep.shakeMm * sweptShare;
    if (trembleMm > 0) {
      livelyDue -= dt;
      if (level !== livelyLevel || livelyDue <= 0) lookUpLively(level);
    }
    if (trembleMm > 0 || sweepShake > 0 || goingHome) {
      trembleDue -= dt;
      if (trembleDue <= 0 || !trembling) {
        trembleDue = settings.trembleEverySeconds;
        const a = Math.floor(random() * BELLS);
        const b = Math.floor(random() * BELLS);
        const floor = settings.trembleFloor;
        const hop = settings.home.shakeMm;
        for (let g = 0; g < count; g += 1) {
          const shake = trembleMm * (floor + (1 - floor) * lively[g]) + sweepShake + (flying[g] ? hop : 0);
          shakeX[g] = shake * bells[(a + g) & (BELLS - 1)];
          shakeY[g] = shake * bells[(b + 3 * g) & (BELLS - 1)];
        }
      }
      trembling = true;
    } else if (trembling) {
      shakeX.fill(0);
      shakeY.fill(0);
      trembling = false;
    }
    return faceMoves || rimMoves || trembling;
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
    offX,
    offH,
    lively,
    stream,
    tracks,
    plough,
    away,
    callHome,
    stay,
    sweep,
    move,
    // The page, in the egg's own measure: no grain is pushed beyond it.
    setPage(bounds) {
      page = bounds ? { ...bounds } : null;
    },
    isStreak: (g) => g < moving && streak[g] === 1,
    isGoingHome: () => home !== null && !home.broom,
    isSweeping: () => home !== null && home.broom,
    isWhole: () => home === null && away() === 0,
    onWay: () => onWay,
    isTurning: () => turning,
    rimGone: () => rimGone,
    outlineLength: around,
    // Work out one of the currents ahead of its first use. Answers whether
    // any are left to do.
    prepare: () => stream.prepare(),
  };
}
