// The tracks of yesmileeeyes: how the coarse grains of the eyes and the
// mouth go round while a note sounds, without their shapes changing. Plain
// arithmetic, no browser parts.
//
// The grains of each shape are sorted into rings, one inside the other like
// the rings of an onion: a ring is the grains that lie equally deep inside
// the shape. Round its ring every grain moves on to the place of the grain
// before it, all in step. So after every step each place of the traced
// picture holds a grain again, and between two steps every grain is on its
// way between two neighbouring places: the shape stays exactly as traced
// while all its sand travels.
//
// Places are in face radii from the face's middle: u across, v up.

// settings: the release's `tracks` (lengths in millimetres). u, v: where
// each grain lies in the traced face; the grains `from` to `to - 1` are the
// coarse ones. radiusMm: the face's radius.
export function createTracks(settings, u, v, from, to, radiusMm) {
  const mm = (g, list) => list[g] * radiusMm;

  // ---- the shapes: grains that lie close together ------------------------
  const shapeOf = new Int32Array(to - from).fill(-1);
  const shapes = [];
  for (let g = from; g < to; g += 1) {
    if (shapeOf[g - from] >= 0) continue;
    const members = [g];
    shapeOf[g - from] = shapes.length;
    for (let k = 0; k < members.length; k += 1) {
      const a = members[k];
      for (let b = from; b < to; b += 1) {
        if (shapeOf[b - from] >= 0) continue;
        if (Math.hypot(mm(a, u) - mm(b, u), mm(a, v) - mm(b, v)) <= settings.togetherMm) {
          shapeOf[b - from] = shapes.length;
          members.push(b);
        }
      }
    }
    shapes.push(members);
  }

  // ---- the rings of each shape -----------------------------------------------
  // A ring: { grains, u, v, stepMm }: its grains in order round it, against
  // the clock; the places they start from; and how far it is on average
  // from one place to the next.
  const rings = [];
  for (const members of shapes) {
    if (members.length < settings.fewest) continue; // a few stray grains: they stay where they are
    // How deep inside the shape each grain lies: the shape is drawn on a
    // fine net of squares, and for every square the way to the nearest
    // square outside the shape is measured.
    const fine = settings.netMm;
    const pad = 3;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const g of members) {
      minX = Math.min(minX, mm(g, u));
      maxX = Math.max(maxX, mm(g, u));
      minY = Math.min(minY, mm(g, v));
      maxY = Math.max(maxY, mm(g, v));
    }
    const reach = Math.ceil(settings.blotMm / fine);
    const wide = Math.ceil((maxX - minX) / fine) + 2 * (pad + reach) + 1;
    const high = Math.ceil((maxY - minY) / fine) + 2 * (pad + reach) + 1;
    const column = (x) => Math.round((x - minX) / fine) + pad + reach;
    const row = (y) => Math.round((y - minY) / fine) + pad + reach;
    const deep = new Float32Array(wide * high); // 0 outside the shape
    for (const g of members) {
      const ci = column(mm(g, u));
      const cj = row(mm(g, v));
      for (let dj = -reach; dj <= reach; dj += 1) {
        for (let di = -reach; di <= reach; di += 1) {
          if (di * di + dj * dj <= reach * reach) deep[(cj + dj) * wide + ci + di] = Infinity;
        }
      }
    }
    // Two passes over the net, forwards and backwards, each square taking
    // the shortest way out that its neighbours know.
    const side = 1;
    const corner = Math.SQRT2;
    for (let pass = 0; pass < 2; pass += 1) {
      const step = pass === 0 ? 1 : -1;
      for (let j = pass === 0 ? 1 : high - 2; j >= 1 && j <= high - 2; j += step) {
        for (let i = pass === 0 ? 1 : wide - 2; i >= 1 && i <= wide - 2; i += step) {
          const c = j * wide + i;
          if (deep[c] === 0) continue;
          deep[c] = Math.min(
            deep[c],
            deep[c - step] + side,
            deep[c - step * wide] + side,
            deep[c - step * wide - step] + corner,
            deep[c - step * wide + step] + corner,
          );
        }
      }
    }
    const depthOf = (g) => deep[row(mm(g, v)) * wide + column(mm(g, u))] * fine;
    // The rings: the grains by depth, a band at a time.
    const bands = [];
    for (const g of members) {
      const band = Math.floor(depthOf(g) / settings.ringMm);
      (bands[band] || (bands[band] = [])).push(g);
    }
    // A band with too few grains joins the one outside it.
    for (let k = bands.length - 1; k > 0; k -= 1) {
      if (!bands[k]) continue;
      if (bands[k].length < settings.fewestInRing) {
        let outer = k - 1;
        while (outer > 0 && !bands[outer]) outer -= 1;
        bands[outer] = (bands[outer] || []).concat(bands[k]);
        bands[k] = null;
      }
    }
    for (const band of bands) {
      if (!band || band.length < 3) continue;
      // The grains in order round the ring. The shapes are bows lying
      // across the face, so a first order is: a curve is laid through the
      // ring's grains, those above it are taken from right to left and
      // those below it from left to right. That order is then straightened
      // out: wherever the way round would be shorter with a stretch of it
      // walked the other way, that stretch is turned, until nothing helps.
      const curve = bowThrough(band.map((g) => [mm(g, u), mm(g, v)]));
      const upper = band.filter((g) => mm(g, v) >= curve(mm(g, u))).sort((a, b) => u[b] - u[a]);
      const lower = band.filter((g) => mm(g, v) < curve(mm(g, u))).sort((a, b) => u[a] - u[b]);
      const grains = upper.concat(lower);
      const count = grains.length;
      const far = (a, b) => Math.hypot(mm(a, u) - mm(b, u), mm(a, v) - mm(b, v));
      for (let round = 0, better = true; better && round < 40; round += 1) {
        better = false;
        for (let i = 0; i < count - 1; i += 1) {
          for (let j = i + 2; j < count; j += 1) {
            if (i === 0 && j === count - 1) continue;
            const a = grains[i];
            const b = grains[i + 1];
            const c = grains[j];
            const d = grains[(j + 1) % count];
            if (far(a, c) + far(b, d) < far(a, b) + far(c, d) - 1e-6) {
              for (let lo = i + 1, hi = j; lo < hi; lo += 1, hi -= 1) {
                const keep = grains[lo];
                grains[lo] = grains[hi];
                grains[hi] = keep;
              }
              better = true;
            }
          }
        }
      }
      // Against the clock: the area the ring encloses must come out positive.
      let area = 0;
      for (let k = 0; k < count; k += 1) {
        const a = grains[k];
        const b = grains[(k + 1) % count];
        area += u[a] * v[b] - u[b] * v[a];
      }
      if (area < 0) grains.reverse();
      let length = 0;
      for (let k = 0; k < grains.length; k += 1) {
        const a = grains[k];
        const b = grains[(k + 1) % grains.length];
        length += Math.hypot(mm(a, u) - mm(b, u), mm(a, v) - mm(b, v));
      }
      rings.push({
        grains: Int32Array.from(grains),
        u: Float32Array.from(grains, (g) => u[g]),
        v: Float32Array.from(grains, (g) => v[g]),
        stepMm: length / grains.length,
      });
    }
  }

  // The bow y = a + b x + c x x that lies nearest to some points.
  function bowThrough(points) {
    const mean = points.reduce((sum, p) => sum + p[0], 0) / points.length;
    let s0 = 0;
    let s1 = 0;
    let s2 = 0;
    let s3 = 0;
    let s4 = 0;
    let t0 = 0;
    let t1 = 0;
    let t2 = 0;
    for (const [px, y] of points) {
      const x = px - mean;
      s0 += 1;
      s1 += x;
      s2 += x * x;
      s3 += x * x * x;
      s4 += x * x * x * x;
      t0 += y;
      t1 += x * y;
      t2 += x * x * y;
    }
    // Three equations in a, b and c, solved by Cramer's rule.
    const det = (m) =>
      m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
    const whole = det([s0, s1, s2, s1, s2, s3, s2, s3, s4]);
    if (Math.abs(whole) < 1e-9) return () => t0 / s0;
    const a = det([t0, s1, s2, t1, s2, s3, t2, s3, s4]) / whole;
    const b = det([s0, t0, s2, s1, t1, s3, s2, t2, s4]) / whole;
    const c = det([s0, s1, t0, s1, s2, t1, s2, s3, t2]) / whole;
    return (px) => a + b * (px - mean) + c * (px - mean) * (px - mean);
  }

  let gone = 0; // how far the rings have gone round, in millimetres

  return {
    rings,
    shapes: shapes.length,
    gone: () => gone,
    reset() {
      gone = 0;
    },
    // Move the grains on by some millimetres round their rings (negative:
    // the other way round), setting their places in `us` and `vs`.
    carry(millimetres, us, vs) {
      gone += millimetres;
      for (const ring of rings) {
        const count = ring.grains.length;
        const steps = gone / ring.stepMm;
        const whole = Math.floor(steps);
        const part = steps - whole;
        const shift = ((whole % count) + count) % count;
        for (let k = 0; k < count; k += 1) {
          let at = k + shift;
          if (at >= count) at -= count;
          const next = at + 1 === count ? 0 : at + 1;
          const g = ring.grains[k];
          us[g] = ring.u[at] + (ring.u[next] - ring.u[at]) * part;
          vs[g] = ring.v[at] + (ring.v[next] - ring.v[at]) * part;
        }
      }
    },
  };
}
