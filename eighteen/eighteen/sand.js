// The sand of eighteen: a fixed number of grains that lie loose on the egg
// or belong to a heap of the figure (src/eighteen/figure.js). Plain
// arithmetic, no browser parts.
//
// The amount of sand never changes. A heap that wants less sand than it has
// lets grains go, and they lie where they are; a heap that wants more takes
// the nearest loose grains. A grain that belongs to a heap moves to its own
// place in it. While a note sounds the sand trembles.
//
// Positions are millimetres on the egg: x from its axis, height from its
// base.

// A random-number maker that gives the same numbers every time, so that
// the sand starts the same on every visit and the tests can rely on it.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// settings: the release's `sand` settings. places: how many heaps and
// echoes the figure has. egg: { heightMm, halfWidthMm, isInside(x, height) }.
export function createSand(settings, places, egg) {
  const random = seededRandom(settings.seed);
  const count = settings.grains;
  const x = new Float32Array(count);
  const height = new Float32Array(count);
  const place = new Int32Array(count).fill(-1); // the heap a grain belongs to; -1 for a loose grain
  const offsetX = new Float32Array(count); // a grain's own place in its heap, as a share of the heap's radius
  const offsetY = new Float32Array(count);
  const rate = new Float32Array(count); // how quickly it goes there
  const shade = new Uint8Array(count);
  const shakeX = new Float32Array(count); // how far it is drawn from where it lies, while it trembles
  const shakeY = new Float32Array(count);
  const homeX = new Float32Array(count); // where it lay at the start, for the reset
  const homeY = new Float32Array(count);
  const has = new Int32Array(places);
  const needs = new Int32Array(places);
  const dither = new Float32Array(places);
  for (let i = 0; i < places; i += 1) dither[i] = random();
  let homing = 0; // seconds of the reset still to run

  for (let g = 0; g < count; g += 1) {
    do {
      homeX[g] = (random() * 2 - 1) * egg.halfWidthMm;
      homeY[g] = random() * egg.heightMm;
    } while (!egg.isInside(homeX[g], homeY[g]));
    x[g] = homeX[g];
    height[g] = homeY[g];
    const far = Math.sqrt(random());
    const turn = random() * 2 * Math.PI;
    offsetX[g] = far * Math.cos(turn);
    offsetY[g] = far * Math.sin(turn);
    rate[g] = settings.slowestPerSecond + (settings.quickestPerSecond - settings.slowestPerSecond) * random();
    shade[g] = Math.floor(random() * settings.shades);
  }

  // ---- finding the nearest loose grain ----------------------------------

  // The loose grains are sorted into a net of squares, so that the nearest
  // one to a place is found by looking in the squares round it.
  const SQUARE = settings.netMm;
  const netLeft = -egg.halfWidthMm - SQUARE;
  const netBottom = -SQUARE;
  const across = Math.ceil((2 * egg.halfWidthMm + 2 * SQUARE) / SQUARE);
  const up = Math.ceil((egg.heightMm + 2 * SQUARE) / SQUARE);
  const firstIn = new Int32Array(across * up + 1);
  const inNet = new Int32Array(count);
  const squareOf = (px, py) =>
    Math.min(up - 1, Math.max(0, Math.floor((py - netBottom) / SQUARE))) * across +
    Math.min(across - 1, Math.max(0, Math.floor((px - netLeft) / SQUARE)));

  function sortLoose() {
    firstIn.fill(0);
    for (let g = 0; g < count; g += 1) if (place[g] < 0) firstIn[squareOf(x[g], height[g]) + 1] += 1;
    for (let s = 0; s < across * up; s += 1) firstIn[s + 1] += firstIn[s];
    const next = firstIn.slice(0, across * up);
    for (let g = 0; g < count; g += 1) {
      if (place[g] < 0) {
        const s = squareOf(x[g], height[g]);
        inNet[next[s]] = g;
        next[s] += 1;
      }
    }
  }

  // The nearest loose grain to a point, or -1 when none is left. A grain
  // that has just been taken stays in the net with its `place` set, and is
  // passed over.
  function nearestLoose(px, py) {
    const column = Math.min(across - 1, Math.max(0, Math.floor((px - netLeft) / SQUARE)));
    const row = Math.min(up - 1, Math.max(0, Math.floor((py - netBottom) / SQUARE)));
    let best = -1;
    let bestSquared = Infinity;
    const furthest = Math.max(across, up);
    for (let ring = 0; ring <= furthest; ring += 1) {
      // Nothing in this ring or beyond can be nearer than what is found.
      if (best >= 0 && (ring - 1) * SQUARE > Math.sqrt(bestSquared)) break;
      for (let r = row - ring; r <= row + ring; r += 1) {
        if (r < 0 || r >= up) continue;
        const onEdge = r === row - ring || r === row + ring;
        for (let c = column - ring; c <= column + ring; c += onEdge ? 1 : 2 * ring || 1) {
          if (c < 0 || c >= across) continue;
          const s = r * across + c;
          for (let k = firstIn[s]; k < firstIn[s + 1]; k += 1) {
            const g = inNet[k];
            if (place[g] >= 0) continue;
            const dx = x[g] - px;
            const dy = height[g] - py;
            const squared = dx * dx + dy * dy;
            if (squared < bestSquared) {
              bestSquared = squared;
              best = g;
            }
          }
        }
      }
    }
    return best;
  }

  // ---- sharing the sand out ----------------------------------------------

  // Bring the heaps towards what the figure wants of them. dt: the seconds
  // since the last time.
  function share(figure, dt) {
    homing = 0;
    let total = 0;
    for (let i = 0; i < places; i += 1) total += figure.wants[i];
    // There is only so much sand: if the figure wants more, every heap gets
    // the same share of what it wants.
    const most = count * settings.mostInHeaps;
    const scale = total > most ? most / total : 1;
    has.fill(0);
    for (let g = 0; g < count; g += 1) if (place[g] >= 0) has[place[g]] += 1;
    let needy = 0;
    for (let i = 0; i < places; i += 1) {
      needs[i] = Math.floor(figure.wants[i] * scale + dither[i]) - has[i];
      if (needs[i] > 0) needy += 1;
    }
    // Heaps with too much let grains go, a share of the surplus each time.
    const letGo = 1 - Math.exp(-settings.letGoPerSecond * dt);
    for (let g = 0; g < count; g += 1) {
      const at = place[g];
      if (at >= 0 && needs[at] < 0 && random() < letGo) {
        place[g] = -1;
        needs[at] += 1;
      }
    }
    if (needy === 0) return;
    // Heaps with too little take the nearest loose grains: only so many in
    // all each time, and only so many each, so that the sand is seen to
    // gather. The heaps are served from a different one each time round.
    sortLoose();
    let left = Math.max(1, Math.round(settings.takenPerSecond * dt));
    const each = Math.max(1, Math.round(settings.takenPerHeapPerSecond * dt));
    const from = Math.floor(random() * places);
    for (let n = 0; n < places && left > 0; n += 1) {
      const i = (from + n * settings.stride) % places;
      let take = Math.min(needs[i], each);
      while (take > 0 && left > 0) {
        const g = nearestLoose(figure.x[i], figure.height[i]);
        if (g < 0) return;
        place[g] = i;
        take -= 1;
        left -= 1;
      }
    }
  }

  // ---- moving the grains -------------------------------------------------

  // Move every grain for dt seconds.
  //   sounding  a note sounds: the loose sand wanders a very little
  //   size      the heaps are this many times their usual width
  //   shakeMm   how far a grain of a heap is thrown about as it trembles
  // Answers whether any grain is still on its way.
  function move(figure, dt, { sounding, size, shakeMm }) {
    let moving = false;
    const wander = settings.looseWanderMm * Math.sqrt(dt * 30);
    const goHome = homing > 0 ? 1 - Math.exp(-settings.reset.perSecond * dt) : 0;
    for (let g = 0; g < count; g += 1) {
      const at = place[g];
      if (at < 0) {
        shakeX[g] = 0;
        shakeY[g] = 0;
        if (goHome > 0) {
          x[g] += (homeX[g] - x[g]) * goHome;
          height[g] += (homeY[g] - height[g]) * goHome;
          shakeX[g] = (random() - 0.5) * 2 * settings.reset.shakeMm * (homing / settings.reset.seconds);
          shakeY[g] = (random() - 0.5) * 2 * settings.reset.shakeMm * (homing / settings.reset.seconds);
        } else if (sounding) {
          const nx = x[g] + (random() - 0.5) * wander;
          const ny = height[g] + (random() - 0.5) * wander;
          if (egg.isInside(nx, ny)) {
            x[g] = nx;
            height[g] = ny;
          }
        }
        continue;
      }
      const dx = figure.x[at] + offsetX[g] * figure.radius[at] * size - x[g];
      const dy = figure.height[at] + offsetY[g] * figure.radius[at] * size - height[g];
      if (Math.abs(dx) + Math.abs(dy) > settings.stillMm) {
        const eased = 1 - Math.exp(-rate[g] * dt);
        x[g] += dx * eased;
        height[g] += dy * eased;
        moving = true;
      } else {
        // It has arrived: it lies exactly in its place, and stays.
        x[g] += dx;
        height[g] += dy;
      }
      shakeX[g] = shakeMm > 0 ? (random() - 0.5) * 2 * shakeMm : 0;
      shakeY[g] = shakeMm > 0 ? (random() - 0.5) * 2 * shakeMm : 0;
    }
    if (homing > 0) {
      homing = Math.max(0, homing - dt);
      moving = true;
      if (homing === 0) {
        // The reset is over: every loose grain is where it lay at the start.
        for (let g = 0; g < count; g += 1) {
          if (place[g] >= 0) continue;
          x[g] = homeX[g];
          height[g] = homeY[g];
          shakeX[g] = 0;
          shakeY[g] = 0;
        }
      }
    }
    return moving;
  }

  // The broom: every grain is let go and goes back to where it lay at the
  // start, trembling as it goes.
  function reset() {
    place.fill(-1);
    homing = settings.reset.seconds;
  }

  function looseCount() {
    let loose = 0;
    for (let g = 0; g < count; g += 1) if (place[g] < 0) loose += 1;
    return loose;
  }

  return {
    count,
    x,
    height,
    place,
    shade,
    shakeX,
    shakeY,
    share,
    move,
    reset,
    looseCount,
    isResetting: () => homing > 0,
  };
}
