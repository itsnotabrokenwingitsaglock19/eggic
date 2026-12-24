// The sand of yesmileyes: the grains of the traced face, of the streaks
// beside it and of the egg's rim. Plain arithmetic, no browser parts; the
// picture (src/look/eighteen-look.js) reads `x`, `height`, `shakeX`,
// `shakeY`, `shade`, `coarse` and `count`.
//
// Every grain of the face has its own place in the face, measured in face
// radii from the face's middle. It belongs to one of the cells that are
// there (src/yesmileyes/cells.js) and lies at its own place in that cell:
// in a smaller cell nearer the middle, so every cell shows the face, as far
// as its share of the grains can. A grain whose cell has broken lies loose.
// The grains of the streaks belong to no cell: they lie loose, and take
// their places beside the face only while it nods and after. The rim never
// moves.
//
// The grains are kept in this order: the coarse grains of the face, the
// dust of the face and its streaks, the dust of the rim.
import { createCells, seeded, SAND } from './cells.js';

// release: the release's settings (`sand`, `cells`). trace: the settled
// picture (src/yesmileyes/trace.js). field: how far inside the egg a place
// is, and which way is inward (src/surface/egg-distance.js).
export function createSand(release, trace, field) {
  const settings = release.sand;
  const head = trace.head;
  const coarse = trace.grains.length / 2;
  const moving = coarse + trace.dust.length / 2; // the grains of the face and its streaks
  const count = moving + trace.rim.length / 2;
  const random = seeded(settings.seed);
  // A number from the bell curve round 0, of width 1.
  const bell = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

  const x = new Float32Array(count);
  const height = new Float32Array(count);
  const shakeX = new Float32Array(count);
  const shakeY = new Float32Array(count);
  const shade = new Uint8Array(count);
  for (let g = 0; g < count; g += 1) shade[g] = Math.floor(random() * settings.shades);

  // Each moving grain's place in the face (u across, v up, in face radii),
  // how far it stands out towards the eye if the face is taken for a ball
  // (bulge), and whether it lies clear of the face's circle: a streak.
  const u = new Float32Array(moving);
  const v = new Float32Array(moving);
  const bulge = new Float32Array(moving);
  const slot = new Int32Array(moving); // its number among the grains the cells share out; -1 for a streak
  let shared = 0;
  for (let g = 0; g < moving; g += 1) {
    const from = g < coarse ? trace.grains : trace.dust;
    const i = 2 * (g < coarse ? g : g - coarse);
    u[g] = (from[i] - head.x) / head.radius;
    v[g] = (from[i + 1] - head.height) / head.radius;
    const out = u[g] * u[g] + v[g] * v[g];
    bulge[g] = Math.sqrt(Math.max(0, 1 - out));
    const streak = out > settings.streakFrom * settings.streakFrom;
    slot[g] = streak ? -1 : shared;
    if (!streak) shared += 1;
  }
  const cells = createCells(release.cells, head, shared, field);
  // For each of the grains the cells share out: which grain it is.
  const bodyOf = new Int32Array(shared);
  for (let g = 0; g < moving; g += 1) if (slot[g] >= 0) bodyOf[slot[g]] = g;

  // Where each moving grain lies when it is loose. At the start: anywhere
  // in the egg, a little inside its outline.
  const startX = new Float32Array(moving);
  const startH = new Float32Array(moving);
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
    startX[g] = px;
    startH[g] = ph;
  }

  // Each grain follows its place with its own delay, and swings by its own
  // angle while its cell's features dissolve.
  const lagStep = new Uint8Array(moving);
  const swing = new Float32Array(moving);
  for (let g = 0; g < moving; g += 1) {
    lagStep[g] = Math.floor(random() * settings.lagSteps);
    swing[g] = settings.stirRad * bell();
  }
  const follow = new Float32Array(settings.lagSteps); // the share of its way a grain of each delay covers in this frame

  for (let i = 0; i < trace.rim.length / 2; i += 1) {
    x[moving + i] = trace.rim[2 * i];
    height[moving + i] = trace.rim[2 * i + 1];
  }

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

  function layLoose() {
    looseX.set(startX);
    looseH.set(startH);
  }
  layLoose();
  x.set(startX);
  height.set(startH);

  // Per cell, worked out once a frame: its middle, radius, tilt and how far
  // its features are dissolved.
  const cellR = new Float32Array(cells.size);
  const cellTilt = new Float32Array(cells.size);
  const cellStir = new Float32Array(cells.size);

  // The grains of cells that have just broken stray from where they lay,
  // and stay inside the egg.
  function scatter() {
    const broken = cells.takeBroken();
    if (broken.length === 0) return;
    for (const n of broken) {
      const r = cells.full[n];
      for (let i = cells.first[n], end = cells.first[n] + cells.count[n]; i < end; i += 1) {
        const g = bodyOf[cells.order[i]];
        let px = cells.x[n] + r * u[g] + settings.scatterMm * bell();
        let ph = cells.height[n] + r * v[g] + settings.scatterMm * bell();
        for (let k = 0; k < 8; k += 1) {
          const short = settings.insideMm - field.at(px, ph);
          if (short <= 0.01) break;
          const inward = field.inward(px, ph);
          px += inward.x * short;
          ph += inward.h * short;
        }
        looseX[g] = px;
        looseH[g] = ph;
      }
    }
  }
  // The first touch, at a place on the egg: the loose sand gathers into the
  // one face, from there outward.
  function wake(atX, atH) {
    if (mode !== 'asleep') return false;
    mode = 'waking';
    wakeX = atX;
    wakeH = atH;
    wakeFront = 0;
    wakeOver = 0;
    wakeFar = 0;
    for (let g = 0; g < moving; g += 1) {
      if (slot[g] < 0) continue;
      wakeFar = Math.max(wakeFar, Math.hypot(looseX[g] - atX, looseH[g] - atH));
    }
    slower = settings.wake.slower;
    slowFor = Infinity;
    return true;
  }

  // The broom: all sand is spread loose as at the start, and the next touch
  // wakes the face.
  function sweep() {
    cells.reset();
    cells.takeBroken();
    layLoose();
    mode = 'asleep';
    slower = settings.sweep.slower;
    slowFor = settings.sweep.seconds;
  }

  // Let dt seconds pass and move the grains.
  //   trembleMm  how far the sand trembles now; 0 when no note sounds
  //   turn       how far the one face is turned in its nod, in radians
  //   streaks    whether the streaks lie in their places beside the face
  //   streakUp   how far the streaks have swung up with the nod, in face radii
  // Answers whether the sand has to be drawn again after this.
  function move(dt, { trembleMm = 0, turn = 0, streaks = false, streakUp = 0 } = {}) {
    const cellsBusy = cells.step(dt);
    scatter();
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

    const [quick, slow] = settings.lagSeconds;
    for (let k = 0; k < follow.length; k += 1) {
      const lag = quick + ((slow - quick) * (k + 0.5)) / follow.length;
      follow[k] = 1 - Math.exp(-dt / (lag * slower));
    }
    const live = cells.live();
    for (let i = 0; i < live.length; i += 1) {
      const n = live[i];
      cellR[n] = cells.radius(n);
      cellTilt[n] = cells.tiltNow(n);
      cellStir[n] = cells.stirNow(n);
    }

    const { state, cellOf } = cells;
    const cx = cells.x;
    const ch = cells.height;
    const nodCos = Math.cos(turn);
    const nodSin = Math.sin(turn);
    const nods = turn !== 0 && cells.isWhole();
    const still = settings.stillMm;
    let far = false;
    loose = 0;
    for (let g = 0; g < moving; g += 1) {
      let gx;
      let gh;
      const k = slot[g];
      if (k < 0) {
        if (streaks && mode === 'awake') {
          gx = head.x + head.radius * u[g];
          gh = head.height + head.radius * (v[g] + streakUp);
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
        const n = cellOf[k];
        if (state[n] === SAND) {
          gx = looseX[g];
          gh = looseH[g];
          loose += 1;
        } else {
          const r = cellR[n];
          const angle = cellTilt[n] + swing[g] * cellStir[n];
          if (angle !== 0) {
            const c = Math.cos(angle);
            const s = Math.sin(angle);
            gx = cx[n] + r * (c * u[g] - s * v[g]);
            gh = ch[n] + r * (s * u[g] + c * v[g]);
          } else if (nods) {
            // The face turns like a ball: what is in front moves down.
            gx = cx[n] + r * u[g];
            gh = ch[n] + r * (v[g] * nodCos - bulge[g] * nodSin);
          } else {
            gx = cx[n] + r * u[g];
            gh = ch[n] + r * v[g];
          }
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
    return far || cellsBusy || trembling || mode === 'waking' || sweeping;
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
    shared,
    streaks: moving - shared,
    cells,
    wake,
    sweep,
    move,
    mode: () => mode,
    looseCount: () => loose,
    isStreak: (g) => g < moving && slot[g] < 0,
    isSweeping: () => mode === 'asleep' && slowFor > 0,
  };
}
