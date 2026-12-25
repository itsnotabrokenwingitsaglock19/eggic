// The currents of yesmileeeyes: how the sand of the face streams while a
// note sounds, without the picture changing. Plain arithmetic, no browser
// parts.
//
// The model is water circling in a lake whose depth is the picture: where
// the picture has much sand the lake is deep, where it has none there is
// land. Water in such a lake goes round along lines that keep to one depth
// and round the land, slowly where it is deep and quickly where it is
// shallow, and so the same amount of water is at every place all the time.
// Sand that moves like that keeps the picture's tones while every grain
// travels.
//
// What stirs the lake is the picture itself, seen more or less sharply: a
// low note sees only the face as a whole, and the sand goes round the whole
// face in one broad current; a high note sees the eyes, the mouth and the
// edge, and the sand goes round each of them in small whirls. There are
// `levels` such currents, from broad to fine.
//
// Only the fine dust streams like this. The coarse grains (the eyes and
// the mouth) are too few and their shapes too fine for it; they go round on
// tracks of their own (src/yesmileeeyes/tracks.js), but they count in the
// picture that stirs the lake.
//
// Places are in face radii from the face's middle: u across, v up.

// A field blurred by a bell curve `sigma` cells wide: across, then up.
function blur(field, n, sigma) {
  const reach = Math.max(1, Math.ceil(3 * sigma));
  const bell = new Float32Array(reach + 1);
  let sum = 0;
  for (let k = 0; k <= reach; k += 1) {
    bell[k] = Math.exp((-0.5 * k * k) / (sigma * sigma));
    sum += k === 0 ? bell[k] : 2 * bell[k];
  }
  for (let k = 0; k <= reach; k += 1) bell[k] /= sum;
  const across = new Float32Array(n * n);
  const out = new Float32Array(n * n);
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      let total = bell[0] * field[j * n + i];
      for (let k = 1; k <= reach; k += 1) {
        if (i - k >= 0) total += bell[k] * field[j * n + i - k];
        if (i + k < n) total += bell[k] * field[j * n + i + k];
      }
      across[j * n + i] = total;
    }
  }
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      let total = bell[0] * across[j * n + i];
      for (let k = 1; k <= reach; k += 1) {
        if (j - k >= 0) total += bell[k] * across[(j - k) * n + i];
        if (j + k < n) total += bell[k] * across[(j + k) * n + i];
      }
      out[j * n + i] = total;
    }
  }
  return out;
}

// settings: the release's `stream`. u, v: where each grain lies in the
// traced face. kinds: the kinds of sand, each { from, to, weight, skip,
// still }: its grains are `from` to `to - 1`, each counts `weight` in the
// picture's tone, skip(g) leaves a grain out, and a kind that is `still`
// only counts in the tone and has no lake. radiusMm: the face's radius.
export function createStream(settings, u, v, kinds, radiusMm) {
  const n = settings.grid;
  const reach = settings.halfWidth; // the grid reaches this many face radii from the middle
  const cell = (2 * reach) / n;
  // A place as a position on the grid, counted in cells from the middle of
  // the first cell.
  const column = (x) => (x + reach) / cell - 0.5;

  // The sand of some grains spread on the grid: each grain shared between
  // the four cells round it.
  function spread(from, to, skip) {
    const field = new Float32Array(n * n);
    for (let g = from; g < to; g += 1) {
      if (skip && skip(g)) continue;
      const x = column(u[g]);
      const y = column(v[g]);
      const i = Math.floor(x);
      const j = Math.floor(y);
      if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) continue;
      const fx = x - i;
      const fy = y - j;
      field[j * n + i] += (1 - fx) * (1 - fy);
      field[j * n + i + 1] += fx * (1 - fy);
      field[(j + 1) * n + i] += (1 - fx) * fy;
      field[(j + 1) * n + i + 1] += fx * fy;
    }
    return field;
  }

  // Each kind's own picture (its depth), as a share of its usual depth,
  // and where its land is.
  const lakes = kinds.filter((kind) => !kind.still).map((kind) => {
    const depth = blur(spread(kind.from, kind.to, kind.skip), n, settings.depthBlurCells);
    let most = 0;
    for (const value of depth) if (value > most) most = value;
    let sum = 0;
    let wet = 0;
    for (const value of depth) {
      if (value > 0.1 * most) {
        sum += value;
        wet += 1;
      }
    }
    const usual = sum / Math.max(1, wet);
    for (let c = 0; c < depth.length; c += 1) depth[c] /= usual;
    // Land: where this kind has too little sand to stream. The land that
    // reaches the grid's edge is the shore; a patch of land inside the lake
    // is an island, and the water goes round it.
    const land = new Int32Array(n * n); // 0 water, -1 shore, 1.. the number of an island
    const fill = (start, mark) => {
      const cells = [];
      const queue = [start];
      while (queue.length > 0) {
        const c = queue.pop();
        if (land[c] !== 0 || depth[c] >= settings.landBelow) continue;
        land[c] = mark;
        cells.push(c);
        const i = c % n;
        const j = (c - i) / n;
        if (i > 0) queue.push(c - 1);
        if (i < n - 1) queue.push(c + 1);
        if (j > 0) queue.push(c - n);
        if (j < n - 1) queue.push(c + n);
      }
      return cells;
    };
    for (let k = 0; k < n; k += 1) {
      for (const c of [k, (n - 1) * n + k, k * n, k * n + n - 1]) {
        if (depth[c] >= settings.landBelow) depth[c] = 0; // nothing streams at the grid's very edge
        fill(c, -1);
      }
    }
    const islands = [];
    for (let c = 0; c < n * n; c += 1) {
      if (land[c] === 0 && depth[c] < settings.landBelow) islands.push(fill(c, islands.length + 1));
    }
    // How thin the sand lies, for the speed: 1 over (a cell's width times
    // the depth), the depth taken as no less than the land's.
    const thin = new Float32Array(n * n);
    for (let c = 0; c < n * n; c += 1) thin[c] = 1 / (cell * Math.max(settings.landBelow, depth[c]));
    return { kind, depth, thin, land, islands, currents: [] };
  });

  // The picture's tone: all the kinds together.
  const tone = new Float32Array(n * n);
  for (const kind of kinds) {
    const field = spread(kind.from, kind.to, kind.skip);
    for (let c = 0; c < tone.length; c += 1) tone[c] += kind.weight * field[c];
  }

  // What stirs the lakes at a level: the picture's features of one size,
  // from the whole face (level 0) to the eyes and the mouth (the last).
  const stirs = [];
  function stirAt(level) {
    if (!stirs[level]) {
      const share = settings.levels > 1 ? level / (settings.levels - 1) : 0;
      const sizeCells = (settings.broad * (settings.fine / settings.broad) ** share) / cell;
      const near = blur(tone, n, sizeCells);
      const wide = blur(tone, n, sizeCells * settings.surround);
      const stir = new Float32Array(n * n);
      for (let c = 0; c < stir.length; c += 1) stir[c] = near[c] - wide[c];
      stirs[level] = stir;
    }
    return stirs[level];
  }

  // The current of one lake at a level: a number for each cell, `flow`.
  // The sand goes round along the lines where it is equal, and as much
  // sand passes between two places as their numbers differ; so on land,
  // where nothing passes, it is the same everywhere.
  function currentOf(lake, level) {
    if (lake.currents[level]) return lake.currents[level];
    const { depth, thin, land, islands } = lake;
    const stir = stirAt(level);
    const flow = new Float32Array(n * n);
    const floor = settings.landBelow;
    const ease = (a, b) => 1 / Math.max(floor, 0.5 * (depth[a] + depth[b]));
    const east = new Float32Array(n * n);
    const north = new Float32Array(n * n);
    for (let j = 0; j < n; j += 1) {
      for (let i = 0; i < n; i += 1) {
        const c = j * n + i;
        if (i < n - 1) east[c] = ease(c, c + 1);
        if (j < n - 1) north[c] = ease(c, c + n);
      }
    }
    // It is found by going over the grid again and again, each cell of
    // water taking the value its neighbours and the stirring ask for, and
    // each island the one value the water round it asks for.
    for (let sweep = 0; sweep < settings.sweeps; sweep += 1) {
      for (let j = 1; j < n - 1; j += 1) {
        for (let i = 1; i < n - 1; i += 1) {
          const c = j * n + i;
          if (land[c] !== 0) continue;
          const e = east[c];
          const w = east[c - 1];
          const no = north[c];
          const so = north[c - n];
          const wanted = (e * flow[c + 1] + w * flow[c - 1] + no * flow[c + n] + so * flow[c - n] + stir[c]) / (e + w + no + so);
          flow[c] += settings.overshoot * (wanted - flow[c]);
        }
      }
      for (const island of islands) {
        let sum = 0;
        let weight = 0;
        for (const c of island) {
          if (land[c + 1] === 0) { sum += east[c] * flow[c + 1]; weight += east[c]; }
          if (land[c - 1] === 0) { sum += east[c - 1] * flow[c - 1]; weight += east[c - 1]; }
          if (land[c + n] === 0) { sum += north[c] * flow[c + n]; weight += north[c]; }
          if (land[c - n] === 0) { sum += north[c - n] * flow[c - n]; weight += north[c - n]; }
        }
        const value = weight > 0 ? sum / weight : 0;
        for (const c of island) flow[c] = value;
      }
    }
    // Set to its speed: most of this kind's grains go no faster than the
    // level's speed.
    const share = settings.levels > 1 ? level / (settings.levels - 1) : 0;
    const speed = (settings.mmPerSecond[0] + (settings.mmPerSecond[1] - settings.mmPerSecond[0]) * share) / radiusMm;
    const current = { flow, thin, fastest: Infinity };
    const speeds = [];
    const at = { u: 0, v: 0 };
    for (let g = lake.kind.from; g < lake.kind.to; g += lake.kind.to - lake.kind.from > 4000 ? 5 : 1) {
      if (lake.kind.skip && lake.kind.skip(g)) continue;
      read(current, u[g], v[g], at);
      speeds.push(Math.hypot(at.u, at.v));
    }
    speeds.sort((a, b) => a - b);
    const usual = speeds[Math.floor(settings.usualShare * (speeds.length - 1))] || 1;
    for (let c = 0; c < flow.length; c += 1) flow[c] *= speed / usual;
    current.fastest = settings.fastest * speed;
    lake.currents[level] = current;
    return current;
  }

  // How fast the sand goes at a place, across and up, in face radii a
  // second: read off the flow and the depth between the four cells round
  // it, so that a grain keeps to its line exactly.
  function read(current, x, y, out) {
    const gx = column(x);
    const gy = column(y);
    const i = Math.floor(gx);
    const j = Math.floor(gy);
    out.u = 0;
    out.v = 0;
    if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return;
    const fx = gx - i;
    const fy = gy - j;
    const c = j * n + i;
    const { flow, thin } = current;
    const a = flow[c];
    const b = flow[c + 1];
    const d = flow[c + n];
    const e = flow[c + n + 1];
    const upward = (d - a) * (1 - fx) + (e - b) * fx; // how the flow changes going up,
    const sideways = (b - a) * (1 - fy) + (e - d) * fy; //   and going across
    if (upward === 0 && sideways === 0) return;
    const t = (thin[c] * (1 - fx) + thin[c + 1] * fx) * (1 - fy) + (thin[c + n] * (1 - fx) + thin[c + n + 1] * fx) * fy;
    let goU = upward * t;
    let goV = -sideways * t;
    const fast = Math.hypot(goU, goV);
    if (fast > current.fastest) {
      goU *= current.fastest / fast;
      goV *= current.fastest / fast;
    }
    out.u = goU;
    out.v = goV;
  }

  return {
    levels: settings.levels,
    grid: n,
    cell,
    lakes,
    current: (kindIndex, level) => currentOf(lakes[kindIndex], level),
    read,
    // Work out one current that has not been worked out yet. Answers
    // whether any are left after it.
    prepare() {
      for (let level = 0; level < settings.levels; level += 1) {
        for (const lake of lakes) {
          if (!lake.currents[level]) {
            currentOf(lake, level);
            return true;
          }
        }
      }
      return false;
    },
    // Carry the grains of every kind along the current of a level for
    // `seconds` (negative: the other way round), changing `us` and `vs`.
    // Each grain takes half a step, looks at the current there, and takes
    // its whole step by that: so it stays on its line round and round.
    // This is `read` twice for every grain, written out here because it is
    // done for every grain in every frame.
    carry(level, seconds, us, vs) {
      for (const lake of lakes) {
        const { flow, thin, fastest } = currentOf(lake, level);
        const skip = lake.kind.skip;
        const cap = fastest * fastest;
        const last = n - 1;
        for (let g = lake.kind.from; g < lake.kind.to; g += 1) {
          if (skip && skip(g)) continue;
          let x = us[g];
          let y = vs[g];
          let goU = 0;
          let goV = 0;
          for (let half = 0; half < 2; half += 1) {
            const gx = (x + reach) / cell - 0.5;
            const gy = (y + reach) / cell - 0.5;
            const i = Math.floor(gx);
            const j = Math.floor(gy);
            goU = 0;
            goV = 0;
            if (i < 0 || j < 0 || i >= last || j >= last) break;
            const fx = gx - i;
            const fy = gy - j;
            const c = j * n + i;
            const a = flow[c];
            const b = flow[c + 1];
            const d = flow[c + n];
            const e = flow[c + n + 1];
            const upward = (d - a) * (1 - fx) + (e - b) * fx;
            const sideways = (b - a) * (1 - fy) + (e - d) * fy;
            if (upward === 0 && sideways === 0) break;
            const t = (thin[c] * (1 - fx) + thin[c + 1] * fx) * (1 - fy) + (thin[c + n] * (1 - fx) + thin[c + n + 1] * fx) * fy;
            goU = upward * t;
            goV = -sideways * t;
            const fast = goU * goU + goV * goV;
            if (fast > cap) {
              const less = Math.sqrt(cap / fast);
              goU *= less;
              goV *= less;
            }
            if (half === 0) {
              x += 0.5 * seconds * goU;
              y += 0.5 * seconds * goV;
            }
          }
          us[g] += seconds * goU;
          vs[g] += seconds * goV;
        }
      }
    },
  };
}
