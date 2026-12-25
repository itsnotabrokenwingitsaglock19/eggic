// The faces and cells of yesmileyes: round, soft discs that press on each
// other and on the egg's outline, divide in two and merge again. The model
// is the cleavage of a fertilised egg: a cell divides without growing, so
// its two halves share its sand and are smaller, and a cell splits across
// the line where its halves have the most room. Plain arithmetic, no
// browser parts.
//
// Who can come from whom is fixed at the start: a family tree `last`
// divisions deep, with the one face at its root. Each cell of the tree has
// its share of the grains, the same at every start. The cells are numbered
// as a heap: the one face is 1, the two halves of cell n are 2n and 2n + 1.
// What changes while the egg is played is which cells of the tree are there
// now, and where they lie.
//
// Lengths are millimetres on the egg: x from its axis, height from its base.

export const NONE = 0; // not there: one of its forebears or its offspring is
export const CELL = 1; // there, as a face or cell
export const SAND = 2; // only a cell of the last division: broken into loose sand
export const PARTED = 3; // divided: its two halves, or their offspring, are there

const ease = (value) => {
  const v = Math.min(1, Math.max(0, value));
  return v * v * (3 - 2 * v);
};

// A small random number generator that gives the same numbers for the same
// seed (mulberry32): () => a number from 0 up to, not including, 1.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// settings: the release's `cells`. head: { x, height, radius } of the one
// face. grains: how many grains the face has to share out. field: how far
// inside the egg a place is, and which way is inward
// (src/surface/egg-distance.js).
export function createCells(settings, head, grains, field) {
  const last = settings.last;
  const size = 2 ** (last + 1); // cells are numbered 1 to size - 1
  const firstOfLast = 2 ** last;
  const press = settings.press * settings.room;
  const random = seeded(settings.seed);

  // ---- the family tree: fixed at the start -------------------------------

  const depth = new Uint8Array(size); // how many divisions lie behind a cell
  const first = new Int32Array(size); // a cell's grains are order[first] to order[first + count - 1]
  const count = new Int32Array(size);
  const full = new Float32Array(size); // a cell's radius when it is on its own
  const order = new Int32Array(grains); // the grains, sorted so that every cell's are together
  for (let g = 0; g < grains; g += 1) order[g] = g;
  count[1] = grains;
  full[1] = head.radius;
  for (let n = 1; n < firstOfLast; n += 1) {
    // The grains of n are shuffled, and cut in two unequal parts.
    const from = first[n];
    for (let i = count[n] - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const kept = order[from + i];
      order[from + i] = order[from + j];
      order[from + j] = kept;
    }
    const share = 0.5 + settings.uneven * (2 * random() - 1);
    const cut = Math.round(share * count[n]);
    const a = 2 * n;
    const b = a + 1;
    depth[a] = depth[b] = depth[n] + 1;
    first[a] = from;
    count[a] = cut;
    first[b] = from + cut;
    count[b] = count[n] - cut;
    full[a] = full[n] * Math.sqrt(count[a] / Math.max(1, count[n]));
    full[b] = full[n] * Math.sqrt(count[b] / Math.max(1, count[n]));
  }

  // ---- what is there now ---------------------------------------------------

  const state = new Uint8Array(size);
  const x = new Float32Array(size);
  const height = new Float32Array(size);
  const phase = new Float32Array(size); // of a parted cell: how far apart its halves are, 0 (one cell still) to 1 (two cells)
  const way = new Int8Array(size); // of a parted cell: 1 while it divides, -1 while its halves merge, 0 otherwise
  const tilt = new Float32Array(size); // how far a half is tipped at the middle of its parting, in radians
  const since = new Float64Array(size); // when a cell came to be there, or to rest after its parting
  const cellOf = new Int32Array(grains); // the cell each grain belongs to now
  const broken = []; // cells that broke into sand since they were last asked for
  let live = []; // the cells that are there (CELL), in no particular order
  let moving = 0; // how many cells are dividing or merging
  let clock = 0;
  let owed = 0; // time not yet worked out in steps
  let quiet = 0; // steps running in which no cell moved
  let restAt = 0; // when the cells are taken to be at rest
  let atRest = true;

  function reset() {
    state.fill(NONE);
    way.fill(0);
    phase.fill(0);
    state[1] = CELL;
    x[1] = head.x;
    height[1] = head.height;
    since[1] = clock;
    cellOf.fill(1);
    live = [1];
    moving = 0;
    broken.length = 0;
    atRest = true;
  }
  reset();

  function stir() {
    atRest = false;
    quiet = 0;
    restAt = clock + settings.restSeconds;
  }

  function own(n) {
    for (let i = first[n], end = first[n] + count[n]; i < end; i += 1) cellOf[order[i]] = n;
  }

  // A cell's radius now: a half is as large as the whole when the parting
  // begins, and its own size when it is over.
  function radius(n) {
    if (n === 1) return full[1];
    const parent = n >> 1;
    return full[parent] + (full[n] - full[parent]) * ease(phase[parent]);
  }

  const isBusy = (n) => n > 1 && way[n >> 1] !== 0;
  const isIdle = (n) => state[n] === CELL && !isBusy(n);

  // The line a cell splits along: of `axes` lines through its middle, the
  // one whose two halves would be least squeezed by the outline and by the
  // other cells.
  function axisFor(n) {
    const room = press * full[n];
    const reach = settings.axisReach * room;
    const need = settings.axisRoom * room;
    const turn = random() * Math.PI;
    let best = 0;
    let least = Infinity;
    for (let k = 0; k < settings.axes; k += 1) {
      const angle = turn + (k * Math.PI) / settings.axes;
      let tight = 1e-6 * random();
      for (const sign of [1, -1]) {
        const qx = x[n] + sign * reach * Math.cos(angle);
        const qh = height[n] + sign * reach * Math.sin(angle);
        const short = need - field.at(qx, qh);
        if (short > 0) tight += short * short;
        for (let i = 0; i < live.length; i += 1) {
          const other = live[i];
          if (other === n) continue;
          const dx = qx - x[other];
          if (dx > need + widest || -dx > need + widest) continue; // too far to the side to touch
          const over = need + press * radius(other) - Math.hypot(dx, qh - height[other]);
          if (over > 0) tight += over * over;
        }
      }
      if (tight < least) {
        least = tight;
        best = angle;
      }
    }
    return best;
  }

  // A cell begins to divide. Answers false if it cannot: it is not there,
  // is itself still parting, or is of the last division.
  function split(n) {
    if (!isIdle(n) || depth[n] >= last) return false;
    const angle = axisFor(n);
    const apart = settings.startApart * full[n];
    const tip = ((settings.tiltDeg[0] + (settings.tiltDeg[1] - settings.tiltDeg[0]) * random()) * Math.PI) / 180;
    const side = random() < 0.5 ? -1 : 1;
    const a = 2 * n;
    const b = a + 1;
    for (const [half, sign] of [[a, 1], [b, -1]]) {
      state[half] = CELL;
      x[half] = x[n] + sign * apart * Math.cos(angle);
      height[half] = height[n] + sign * apart * Math.sin(angle);
      tilt[half] = sign * side * tip;
      since[half] = clock;
      own(half);
    }
    state[n] = PARTED;
    phase[n] = 0;
    way[n] = 1;
    live[live.indexOf(n)] = a;
    live.push(b);
    moving += 1;
    stir();
    return true;
  }

  // The two halves of a cell begin to merge into it again. Answers false if
  // they cannot: one of them is not there or is still parting.
  function merge(n) {
    if (state[n] !== PARTED || way[n] !== 0) return false;
    if (!isIdle(2 * n) || !isIdle(2 * n + 1)) return false;
    way[n] = -1;
    moving += 1;
    stir();
    return true;
  }

  // A cell of the last division breaks into loose sand.
  function shatter(n) {
    if (!isIdle(n) || depth[n] < last) return false;
    state[n] = SAND;
    live.splice(live.indexOf(n), 1);
    broken.push(n);
    stir();
    return true;
  }

  // Loose sand becomes its cell again.
  function form(n) {
    if (state[n] !== SAND) return false;
    state[n] = CELL;
    since[n] = clock;
    live.push(n);
    stir();
    return true;
  }

  // One step of the pressing: cells that overlap part, the two halves of a
  // parting keep the distance their parting has come to, and a cell over
  // the outline moves in. Answers how far the cell that moved most moved.
  const moveX = new Float32Array(size);
  const moveH = new Float32Array(size);
  const reachOf = new Float32Array(size);
  let widest = 0; // the largest reach of a cell that is there
  function pressOnce() {
    const n = live.length;
    // The cells are kept sorted from left to right, so that each is
    // compared only with those near enough to touch it. They move little
    // between two steps, so sorting them again is quick.
    for (let i = 1; i < n; i += 1) {
      const cell = live[i];
      let j = i - 1;
      while (j >= 0 && x[live[j]] > x[cell]) {
        live[j + 1] = live[j];
        j -= 1;
      }
      live[j + 1] = cell;
    }
    widest = 0;
    for (let i = 0; i < n; i += 1) {
      const cell = live[i];
      reachOf[cell] = press * radius(cell);
      if (reachOf[cell] > widest) widest = reachOf[cell];
      moveX[cell] = 0;
      moveH[cell] = 0;
    }
    for (let i = 0; i < n; i += 1) {
      const a = live[i];
      const ax = x[a];
      const ah = height[a];
      const ar = reachOf[a];
      const parting = a > 1 && way[a >> 1] !== 0;
      for (let j = i + 1; j < n; j += 1) {
        const b = live[j];
        const dx = ax - x[b];
        if (-dx > ar + widest) break;
        if (parting && (a ^ b) === 1) continue; // its other half: see below
        const sum = ar + reachOf[b];
        const dh = ah - height[b];
        const d2 = dx * dx + dh * dh;
        if (d2 >= sum * sum) continue;
        const d = Math.sqrt(d2) || 1e-6;
        const push = (settings.pushShare * (sum - d)) / d;
        moveX[a] += push * dx;
        moveH[a] += push * dh;
        moveX[b] -= push * dx;
        moveH[b] -= push * dh;
      }
    }
    // The two halves of a parting are held at the distance the parting has
    // come to: pushed apart, and drawn together, as much as it takes.
    if (moving > 0) {
      for (let i = 0; i < n; i += 1) {
        const a = live[i];
        if ((a & 1) !== 0 || way[a >> 1] === 0) continue;
        const b = a + 1;
        const dx = x[a] - x[b];
        const dh = height[a] - height[b];
        const d = Math.hypot(dx, dh) || 1e-6;
        const push = (settings.pushShare * (ease(phase[a >> 1]) * press * (full[a] + full[b]) - d)) / d;
        moveX[a] += push * dx;
        moveH[a] += push * dh;
        moveX[b] -= push * dx;
        moveH[b] -= push * dh;
      }
    }
    let most = 0;
    for (let i = 0; i < n; i += 1) {
      const cell = live[i];
      if (cell === 1) continue; // the one face keeps its settled place
      let mx = moveX[cell];
      let mh = moveH[cell];
      const short = reachOf[cell] - field.at(x[cell], height[cell]);
      if (short > 0) {
        const inward = field.inward(x[cell], height[cell]);
        mx += settings.shellShare * short * inward.x;
        mh += settings.shellShare * short * inward.h;
      }
      x[cell] += mx;
      height[cell] += mh;
      const moved = Math.abs(mx) + Math.abs(mh);
      if (moved > most) most = moved;
    }
    return most;
  }

  // The partings move on by dt seconds; those that are over are settled.
  function partOn(dt) {
    if (moving === 0) return;
    for (let n = 1; n < firstOfLast; n += 1) {
      if (way[n] === 0) continue;
      const a = 2 * n;
      const b = a + 1;
      phase[n] += (way[n] * dt) / settings.splitSeconds[depth[a]];
      if (way[n] > 0 && phase[n] >= 1) {
        phase[n] = 1;
        way[n] = 0;
        since[a] = since[b] = clock;
        moving -= 1;
      } else if (way[n] < 0 && phase[n] <= 0) {
        phase[n] = 0;
        way[n] = 0;
        moving -= 1;
        // The two halves are one cell again, where they met. The one face
        // is always at its settled place.
        const total = count[a] + count[b] || 1;
        x[n] = n === 1 ? head.x : (x[a] * count[a] + x[b] * count[b]) / total;
        height[n] = n === 1 ? head.height : (height[a] * count[a] + height[b] * count[b]) / total;
        state[a] = state[b] = NONE;
        state[n] = CELL;
        since[n] = clock;
        own(n);
        live[live.indexOf(a)] = n;
        live.splice(live.indexOf(b), 1);
      } else if (n === 1 && way[n] < 0) {
        // The last two halves are drawn to the one face's place as they merge.
        const total = count[a] + count[b] || 1;
        const pull = 1 - Math.exp(-dt * 8 * (1 - phase[n]));
        const offX = head.x - (x[a] * count[a] + x[b] * count[b]) / total;
        const offH = head.height - (height[a] * count[a] + height[b] * count[b]) / total;
        x[a] += offX * pull;
        x[b] += offX * pull;
        height[a] += offH * pull;
        height[b] += offH * pull;
      }
    }
  }

  // Let dt seconds pass. Answers whether any cell is still moving.
  function step(dt) {
    clock += dt;
    if (atRest) return false;
    const each = 1 / settings.stepsPerSecond;
    owed += dt;
    while (owed >= each) {
      owed -= each;
      partOn(each);
      const most = live.length > 1 || live[0] !== 1 ? pressOnce() : 0;
      quiet = most < settings.restMm ? quiet + 1 : 0;
    }
    if (moving === 0 && (quiet >= settings.restSteps || clock >= restAt)) atRest = true;
    return !atRest;
  }

  return {
    last,
    size,
    depth,
    first,
    count,
    order,
    full,
    state,
    x,
    height,
    cellOf,
    since,
    step,
    split,
    merge,
    shatter,
    form,
    reset,
    radius,
    isBusy,
    isIdle,
    live: () => live,
    clock: () => clock,
    isMerging: (n) => way[n] < 0,
    // How far a cell is tipped now, and how far its features are dissolved
    // (0 to 1): both pass as it parts from, or merges with, its other half.
    tiltNow: (n) => (isBusy(n) ? tilt[n] * Math.sin(Math.PI * phase[n >> 1]) : 0),
    stirNow: (n) => (isBusy(n) ? Math.sin(Math.PI * phase[n >> 1]) ** 2 : 0),
    // The cells that broke into sand since this was last asked; the list is
    // emptied.
    takeBroken: () => broken.splice(0, broken.length),
    isWhole: () => state[1] === CELL,
    isAtRest: () => atRest,
    isAllSand: () => live.length === 0,
    // How many cells are there, how many of the last division lie as sand,
    // and how many are dividing or merging.
    counts() {
      let sand = 0;
      for (let n = firstOfLast; n < size; n += 1) if (state[n] === SAND) sand += 1;
      return { cells: live.length, sand, moving };
    },
  };
}
