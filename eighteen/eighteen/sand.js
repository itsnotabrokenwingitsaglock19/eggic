// The sand of eighteen: a fixed number of grains in two sizes, coarse grains
// and far more fine dust. Each lies loose on the egg or belongs to a place
// of the figure (src/eighteen/figure.js). Plain arithmetic, no browser
// parts.
//
// A coarse grain's place is a heap. A grain of dust belongs to the skirt
// round a heap, to an echo, or to a link between two heaps.
//
// The amount of sand never changes. A place that wants less sand than it
// has lets grains go, and they rest where they lie; a place that wants more
// takes the nearest loose grains. A grain that has a place hops to it. In
// its place it trembles: little in the middle of a heap, more at its rim,
// and now and then a grain of the rim is thrown out and hops back.
//
// Loose sand dances, most where the ground is lively, far from the heaps.
// In a long hold, what no place has taken is swept outward until it lies
// along the egg's outline, in the rim. A part of the dust, the grains that
// start nearest the outline, is kept for the rim alone: it goes there as
// soon as the note reaches it and no place takes it, so that the egg's
// edge is always marked.
//
// In a very long hold the heaps pack into crowns: a dark core with grains
// in order round it (see "the crowns" below).
//
// All of this happens only where the note has reached: it spreads over the
// egg from the finger. When nothing sounds, nothing moves.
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

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const between = (pair, share) => pair[0] + (pair[1] - pair[0]) * share;

// settings: the release's `sand` settings. figure: createFigure(), with
// `skirt` and `links` being the release's figure settings of those names.
// egg: { heightMm, halfWidthMm, isInside(x, height) }.
// centreHeightMm: the figure's middle, from which loose sand is swept
// outward.
export function createSand(settings, figure, egg, { skirt, links: joins, centreHeightMm }) {
  const random = seededRandom(settings.seed);
  const coarse = settings.grains; // grains 0 to coarse - 1 are the coarse ones, the rest is dust
  const count = coarse + settings.dust;
  const heaps = figure.count;
  const links = figure.links;
  // The places of the dust: every heap's skirt, then every echo, then every link.
  const dustPlaces = figure.places + links.count;

  const x = new Float32Array(count);
  const height = new Float32Array(count);
  const place = new Int32Array(count).fill(-1); // the place a grain belongs to; -1 for a loose grain
  const shade = new Uint8Array(count);
  const shakeX = new Float32Array(count); // how far it is drawn from where it lies, while it trembles
  const shakeY = new Float32Array(count);
  const homeX = new Float32Array(count); // where it lay at the start, for the reset
  const homeY = new Float32Array(count);
  // A grain's own spot in whatever place it has: how far out (`own`, 0 to
  // 1, and its square root), in which direction (turnX, turnY), and to
  // which side of a link (`side`, -1 to 1).
  const own = new Float32Array(count);
  const rootOwn = new Float32Array(count);
  const skirtOwn = new Float32Array(count); // in a skirt: how far from the heap's middle, in heap radii
  const turnX = new Float32Array(count);
  const turnY = new Float32Array(count);
  const side = new Float32Array(count);
  const deep = new Float32Array(count); // in the rim: how far inside the outline
  // A hop: how fast, and for how long still.
  const hopX = new Float32Array(count);
  const hopY = new Float32Array(count);
  const hopLeft = new Float32Array(count);
  const wait = new Float32Array(count); // seconds until its next hop
  const rest = new Float32Array(count); // let go by its place: seconds it still rests where it lies
  const atRim = new Uint8Array(count); // it has come to lie in the rim
  const forRim = new Uint8Array(count); // it is kept for the rim: no place takes it
  let homing = 0; // seconds of the reset still to run

  for (let g = 0; g < count; g += 1) {
    do {
      homeX[g] = (random() * 2 - 1) * egg.halfWidthMm;
      homeY[g] = random() * egg.heightMm;
    } while (!egg.isInside(homeX[g], homeY[g]));
    x[g] = homeX[g];
    height[g] = homeY[g];
    own[g] = random();
    rootOwn[g] = Math.sqrt(own[g]);
    skirtOwn[g] = 1 + skirt.reach * own[g] ** skirt.power;
    const turn = random() * 2 * Math.PI;
    turnX[g] = Math.cos(turn);
    turnY[g] = Math.sin(turn);
    side[g] = random() * 2 - 1;
    deep[g] = settings.rim.nearestMm + settings.rim.widthMm * random() ** settings.rim.power;
    shade[g] = Math.floor(random() * settings.shades);
    wait[g] = random() * settings.dance.waitSeconds[1];
  }
  // How far a loose grain is from its own spot in the rim, and the
  // direction outward (outX, outY), from the figure's middle.
  let outX = 0;
  let outY = 0;
  function farFromRim(g) {
    const fromMiddleX = x[g];
    const fromMiddleY = height[g] - centreHeightMm;
    const out = Math.sqrt(fromMiddleX * fromMiddleX + fromMiddleY * fromMiddleY);
    outX = out > 1e-6 ? fromMiddleX / out : 0;
    outY = out > 1e-6 ? fromMiddleY / out : 0;
    return figure.reach(Math.atan2(fromMiddleX, fromMiddleY)) - deep[g] - out;
  }
  // The dust kept for the rim: the grains that start nearest to it.
  const kept = Math.min(settings.rim.keptDust, settings.dust);
  Array.from({ length: settings.dust }, (_, n) => coarse + n)
    .map((g) => ({ g, far: farFromRim(g) }))
    .sort((a, b) => a.far - b.far)
    .slice(0, kept)
    .forEach((one) => {
      forRim[one.g] = 1;
    });

  // ---- sharing the sand out ----------------------------------------------

  // The loose grains of a size are sorted into a net of squares, so that
  // the nearest one to a place is found by looking in the squares round it.
  const SQUARE = settings.netMm;
  const netLeft = -egg.halfWidthMm - SQUARE;
  const netBottom = -SQUARE;
  const across = Math.ceil((2 * egg.halfWidthMm + 2 * SQUARE) / SQUARE);
  const up = Math.ceil((egg.heightMm + 2 * SQUARE) / SQUARE);
  const squareOf = (px, py) =>
    Math.min(up - 1, Math.max(0, Math.floor((py - netBottom) / SQUARE))) * across +
    Math.min(across - 1, Math.max(0, Math.floor((px - netLeft) / SQUARE)));

  // One size of sand: the grains `first` to `first + size - 1`, of which
  // `free` are not kept for the rim, and the places they can belong to.
  // wants: how much each place wants. atX, atY: where the nearest loose
  // grains are looked for.
  function createSharing(first, size, free, places, taken) {
    const wants = new Float32Array(places);
    const atX = new Float32Array(places);
    const atY = new Float32Array(places);
    const has = new Int32Array(places);
    const needs = new Int32Array(places);
    const dither = new Float32Array(places);
    for (let i = 0; i < places; i += 1) dither[i] = random();
    const firstIn = new Int32Array(across * up + 1);
    const inNet = new Int32Array(size);
    const end = first + size;

    function sortLoose() {
      firstIn.fill(0);
      for (let g = first; g < end; g += 1) if (place[g] < 0 && !forRim[g]) firstIn[squareOf(x[g], height[g]) + 1] += 1;
      for (let s = 0; s < across * up; s += 1) firstIn[s + 1] += firstIn[s];
      const next = firstIn.slice(0, across * up);
      for (let g = first; g < end; g += 1) {
        if (place[g] < 0 && !forRim[g]) {
          const s = squareOf(x[g], height[g]);
          inNet[next[s]] = g;
          next[s] += 1;
        }
      }
    }

    // The nearest loose grain to a point, or -1 when none is left. A grain
    // that has just been taken stays in the net with its `place` set, and
    // is passed over.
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

    // Bring the places towards what they want. dt: the seconds since the
    // last time.
    function share(dt) {
      let total = 0;
      for (let i = 0; i < places; i += 1) total += wants[i];
      // There is only so much sand: if the figure wants more, every place
      // gets the same share of what it wants.
      const most = free * settings.mostInPlaces;
      const scale = total > most ? most / total : 1;
      has.fill(0);
      for (let g = first; g < end; g += 1) if (place[g] >= 0) has[place[g]] += 1;
      let needy = 0;
      for (let i = 0; i < places; i += 1) {
        needs[i] = Math.floor(wants[i] * scale + dither[i]) - has[i];
        if (needs[i] > 0) needy += 1;
      }
      // Places with too much let grains go, a share of the surplus each
      // time. A grain that is let go rests where it lies for a while.
      const letGo = 1 - Math.exp(-settings.letGoPerSecond * dt);
      for (let g = first; g < end; g += 1) {
        const at = place[g];
        if (at >= 0 && needs[at] < 0 && random() < letGo) {
          place[g] = -1;
          needs[at] += 1;
          rest[g] = between(settings.restSeconds, random());
          atRim[g] = 0;
        }
      }
      if (needy === 0) return;
      // Places with too little take the nearest loose grains: only so many
      // in all each time, and only so many each, so that the sand is seen
      // to gather. The places are served from a different one each time.
      sortLoose();
      let left = Math.max(1, Math.round(taken.perSecond * dt));
      const each = Math.max(1, Math.round(taken.eachPerSecond * dt));
      const from = Math.floor(random() * places);
      for (let n = 0; n < places && left > 0; n += 1) {
        const i = (from + n * taken.stride) % places;
        let take = Math.min(needs[i], each);
        while (take > 0 && left > 0) {
          const g = nearestLoose(atX[i], atY[i]);
          if (g < 0) return;
          place[g] = i;
          rest[g] = 0;
          atRim[g] = 0;
          wait[g] = random() * settings.hop.firstWaitSeconds;
          take -= 1;
          left -= 1;
        }
      }
    }

    return { wants, atX, atY, share };
  }

  const ofGrains = createSharing(0, coarse, coarse, heaps, settings.taken.grains);
  const ofDust = createSharing(coarse, settings.dust, settings.dust - kept, dustPlaces, settings.taken.dust);

  // ---- how lively the ground is ---------------------------------------------

  // The ground rests at the heaps and shakes between them: for each square
  // of a net, 0 at a heap that is there, rising to 1 at `liveWithinMm`
  // from the nearest one.
  const dance = settings.dance;
  const CELL = dance.netMm;
  const liveLeft = -egg.halfWidthMm - CELL;
  const liveBottom = -CELL;
  const liveAcross = Math.ceil((2 * egg.halfWidthMm + 2 * CELL) / CELL);
  const liveUp = Math.ceil((egg.heightMm + 2 * CELL) / CELL);
  const live = new Float32Array(liveAcross * liveUp).fill(1);
  let liveTurn = 0;

  function findLive() {
    live.fill(1);
    for (let i = 0; i < heaps; i += 1) {
      if (figure.present[i] < 0.5) continue;
      const far = figure.radius[i] + dance.liveWithinMm;
      const c0 = Math.max(0, Math.floor((figure.x[i] - far - liveLeft) / CELL));
      const c1 = Math.min(liveAcross - 1, Math.floor((figure.x[i] + far - liveLeft) / CELL));
      const r0 = Math.max(0, Math.floor((figure.height[i] - far - liveBottom) / CELL));
      const r1 = Math.min(liveUp - 1, Math.floor((figure.height[i] + far - liveBottom) / CELL));
      for (let r = r0; r <= r1; r += 1) {
        const dy = liveBottom + (r + 0.5) * CELL - figure.height[i];
        for (let c = c0; c <= c1; c += 1) {
          const dx = liveLeft + (c + 0.5) * CELL - figure.x[i];
          const lively = (Math.sqrt(dx * dx + dy * dy) - figure.radius[i]) / dance.liveWithinMm;
          const at = r * liveAcross + c;
          if (lively < live[at]) live[at] = lively < 0 ? 0 : lively;
        }
      }
    }
  }

  const liveAt = (px, py) =>
    live[
      Math.min(liveUp - 1, Math.max(0, Math.floor((py - liveBottom) / CELL))) * liveAcross +
        Math.min(liveAcross - 1, Math.max(0, Math.floor((px - liveLeft) / CELL)))
    ];

  // Share the sand out for the figure as it is now.
  //   more              heaps want this many times their usual sand
  //   sourceX, sourceY  where the note spreads from: the finger
  //   frontMm           how far it has spread; places beyond it want nothing yet
  function share(dt, { more, sourceX, sourceY, frontMm }) {
    homing = 0;
    const soft = settings.spread.softMm;
    const reached = (px, py) =>
      frontMm === Infinity ? 1 : clamp01((frontMm - Math.sqrt((px - sourceX) ** 2 + (py - sourceY) ** 2)) / soft);
    for (let i = 0; i < heaps; i += 1) {
      const here = reached(figure.x[i], figure.height[i]);
      ofGrains.atX[i] = figure.x[i];
      ofGrains.atY[i] = figure.height[i];
      ofGrains.wants[i] = figure.wants[i] * more * here;
      ofDust.atX[i] = figure.x[i];
      ofDust.atY[i] = figure.height[i];
      ofDust.wants[i] = figure.skirts[i] * here;
    }
    for (let p = heaps; p < figure.places; p += 1) {
      ofDust.atX[p] = figure.x[p];
      ofDust.atY[p] = figure.height[p];
      ofDust.wants[p] = figure.wants[p] > 0 ? figure.wants[p] * reached(figure.x[p], figure.height[p]) : 0;
    }
    for (let n = 0; n < links.count; n += 1) {
      const p = figure.places + n;
      ofDust.atX[p] = links.middleX[n];
      ofDust.atY[p] = links.middleY[n];
      ofDust.wants[p] = links.wants[n] > 0 ? links.wants[n] * reached(links.middleX[n], links.middleY[n]) : 0;
    }
    ofGrains.share(dt);
    ofDust.share(dt);
    if (liveTurn % dance.everyFrames === 0) findLive();
    liveTurn += 1;
  }

  // ---- the crowns ----------------------------------------------------------

  // When the note of one spot has been held very long, the heaps pack into
  // crowns, the nearest to the finger first. A share of a heap's grains
  // stays in its middle as a core, drawn in a little. The others take sites
  // round it, laid out the way balls pack on a table, each with six round
  // it: one grain to a site, and two where the crown is small. The skirt of
  // dust makes room and lies round the crown. Heaps that lie almost on one
  // spot make one crown between them. A crown trembles less than a loose
  // heap and throws no grains. It stays when the note ends; the next note
  // lets it fall back into a heap.
  const crown = settings.crown;
  // The sites, measured in sites, the nearest to the middle first. u points
  // away from the figure's middle, v across.
  const sites = [];
  const rows = Math.ceil(crown.widestMm / crown.spacingMm);
  for (let a = -2 * rows; a <= 2 * rows; a += 1) {
    for (let b = -2 * rows; b <= 2 * rows; b += 1) {
      const u = a + b / 2;
      const v = (b * Math.sqrt(3)) / 2;
      const far = Math.sqrt(u * u + v * v);
      if (far * crown.spacingMm <= crown.widestMm) sites.push({ u, v, far, turn: Math.atan2(v, u) });
    }
  }
  sites.sort((p, q) => (Math.abs(p.far - q.far) > 1e-6 ? p.far - q.far : p.turn - q.turn));
  const siteU = Float32Array.from(sites, (site) => site.u * crown.spacingMm);
  const siteV = Float32Array.from(sites, (site) => site.v * crown.spacingMm);
  const siteFar = Float32Array.from(sites, (site) => site.far * crown.spacingMm);

  const order = new Float32Array(heaps); // how far each heap has turned into a crown, 0 to 1
  // `leader`: the heap whose crown a heap's grains belong to. What follows
  // is kept for each leader.
  const leader = Int32Array.from({ length: heaps }, (_, i) => i);
  const middleX = new Float32Array(heaps); // the middle of its crown: the middle of its heaps
  const middleY = new Float32Array(heaps);
  const awayX = new Float32Array(heaps); // the direction away from the figure's middle
  const awayY = new Float32Array(heaps);
  const members = new Int32Array(heaps); // how many heaps it leads, itself among them
  const inCrown = new Int32Array(heaps); // how many grains they have
  const coreOf = new Int32Array(heaps); // how many of those stay in the cores
  const firstSite = new Int32Array(heaps); // the first site outside the core,
  const siteCount = new Int32Array(heaps); //   and how many sites the crown has from there
  const crownMm = new Float32Array(heaps); // how far the crown reaches from its middle
  const slot = new Int32Array(coarse); // a grain's rank among the grains of its crown, the inmost first
  const listed = new Int32Array(coarse);
  const firstOf = new Int32Array(heaps + 1);
  let crownTurn = 0;
  const smooth = (value) => value * value * (3 - 2 * value);
  const isThere = (heap) => figure.present[heap] > 0.99;

  // Lay the crowns out for the figure and the sand as they are now.
  function layCrowns() {
    // Heaps on one spot share a crown.
    const oneSpotSquared = crown.oneSpotMm * crown.oneSpotMm;
    middleX.fill(0);
    middleY.fill(0);
    members.fill(0);
    for (let i = 0; i < heaps; i += 1) {
      leader[i] = i;
      if (isThere(i)) {
        for (let j = 0; j < i; j += 1) {
          const dx = figure.x[i] - figure.x[j];
          const dy = figure.height[i] - figure.height[j];
          if (isThere(j) && dx * dx + dy * dy < oneSpotSquared) {
            leader[i] = leader[j];
            break;
          }
        }
      }
      middleX[leader[i]] += figure.x[i];
      middleY[leader[i]] += figure.height[i];
      members[leader[i]] += 1;
    }
    // Every grain's rank in its crown: sort the grains by crown, and within
    // a crown by how far out their own spot in the heap is.
    inCrown.fill(0);
    for (let g = 0; g < coarse; g += 1) if (place[g] >= 0) inCrown[leader[place[g]]] += 1;
    firstOf[0] = 0;
    for (let i = 0; i < heaps; i += 1) firstOf[i + 1] = firstOf[i] + inCrown[i];
    inCrown.fill(0);
    for (let g = 0; g < coarse; g += 1) {
      if (place[g] < 0) continue;
      const lead = leader[place[g]];
      // Put it in among those already listed, the inmost first.
      let k = firstOf[lead] + inCrown[lead];
      while (k > firstOf[lead] && own[listed[k - 1]] > own[g]) {
        listed[k] = listed[k - 1];
        k -= 1;
      }
      listed[k] = g;
      inCrown[lead] += 1;
    }
    for (let i = 0; i < heaps; i += 1) {
      for (let k = firstOf[i]; k < firstOf[i + 1]; k += 1) slot[listed[k]] = k - firstOf[i];
    }
    for (let i = 0; i < heaps; i += 1) {
      if (leader[i] !== i) continue;
      middleX[i] /= members[i];
      middleY[i] /= members[i];
      const fromMiddleX = middleX[i];
      const fromMiddleY = middleY[i] - centreHeightMm;
      const out = Math.sqrt(fromMiddleX * fromMiddleX + fromMiddleY * fromMiddleY);
      awayX[i] = out > 1e-6 ? fromMiddleX / out : 0;
      awayY[i] = out > 1e-6 ? fromMiddleY / out : 1;
      // A crown is as wide as its heap with its skirt, and keeps clear of
      // the next heap.
      let widest = 0;
      let nearest = Infinity;
      for (let j = 0; j < heaps; j += 1) {
        if (leader[j] === i) {
          if (figure.radius[j] > widest) widest = figure.radius[j];
        } else if (figure.present[j] > 0.5 && figure.radius[j] >= crown.neighbourFromMm) {
          const dx = middleX[i] - figure.x[j];
          const dy = middleY[i] - figure.height[j];
          const far = Math.sqrt(dx * dx + dy * dy);
          if (far < nearest) nearest = far;
        }
      }
      const reachMm = Math.max(crown.leastMm, Math.min(widest * crown.reach, nearest / 2 - crown.gapMm, crown.widestMm));
      const coreMm = widest * crown.coreRadius + crown.coreGapMm;
      let first = 0;
      while (first < sites.length - 1 && siteFar[first] < coreMm) first += 1;
      let last = first;
      while (last < sites.length - 1 && siteFar[last + 1] <= reachMm) last += 1;
      firstSite[i] = first;
      siteCount[i] = last - first + 1;
      crownMm[i] = siteFar[last];
      // The crown takes one grain to a site, two at most; the rest is the core.
      coreOf[i] = Math.max(Math.round(inCrown[i] * crown.coreShare), inCrown[i] - 2 * siteCount[i]);
    }
  }

  // How far each heap has turned into a crown, when the note of this spot
  // has been held for `seconds` and spreads from (sourceX, sourceY).
  function findCrowns(seconds, sourceX, sourceY) {
    let any = false;
    for (let i = 0; i < heaps; i += 1) {
      const dx = figure.x[i] - sourceX;
      const dy = figure.height[i] - sourceY;
      const begun = seconds - crown.fromSeconds - Math.sqrt(dx * dx + dy * dy) / crown.mmPerSecond;
      order[i] = begun > 0 && isThere(i) ? smooth(clamp01(begun / crown.growSeconds)) : 0;
      if (order[i] > 0) any = true;
    }
    if (!any) {
      crownTurn = 0;
      return;
    }
    // Sand still comes and goes, so the crowns are laid out anew now and then.
    if (crownTurn % crown.everyFrames === 0) layCrowns();
    crownTurn += 1;
  }

  // ---- moving the grains -------------------------------------------------

  // How strongly each place trembles just now (see `ringAt` below).
  const grainRing = new Float32Array(heaps);
  const dustRing = new Float32Array(dustPlaces);

  // Start a hop of grain g by (byX, byY) millimetres, taking `seconds`.
  function hop(g, byX, byY, seconds) {
    hopLeft[g] = seconds;
    hopX[g] = byX / seconds;
    hopY[g] = byY / seconds;
  }

  // Move every grain for dt seconds.
  //   level             1 while a note sounds; after it, falling to 0 as the
  //                     sand lands: every movement is this much of its size
  //   size              the heaps are this many times their usual width
  //   shakeMm           how far a grain in its place is thrown about as it trembles
  //   hard              how hard the finger presses, 0 to 1
  //   heldShare         how far the holding has come, 0 to 1
  //   spotSeconds       how long the note of this one spot has been held
  //   sweep             how strongly loose sand is swept outward, 0 to 1
  //   sourceX, sourceY  where the note spreads from
  //   frontMm           how far it has spread; sand beyond it lies still
  //   ringAt(mm)        how strongly the sand trembles at a distance from
  //                     the source: the trembling passes outward in rings
  // Answers whether any grain is still on its way.
  function move(dt, { level, size, shakeMm, hard, heldShare, spotSeconds, sweep, sourceX, sourceY, frontMm, ringAt }) {
    let moving = false;
    // The crowns change only while a note sounds; after it they stay.
    if (level === 1 && homing === 0) findCrowns(spotSeconds, sourceX, sourceY);

    if (homing > 0) {
      // The broom: every grain goes back to where it lay at the start,
      // trembling as it goes.
      const goHome = 1 - Math.exp(-settings.reset.perSecond * dt);
      const shake = 2 * settings.reset.shakeMm * (homing / settings.reset.seconds);
      for (let g = 0; g < count; g += 1) {
        x[g] += (homeX[g] - x[g]) * goHome;
        height[g] += (homeY[g] - height[g]) * goHome;
        shakeX[g] = (random() - 0.5) * shake;
        shakeY[g] = (random() - 0.5) * shake;
      }
      homing = Math.max(0, homing - dt);
      if (homing === 0) {
        // The reset is over: every grain is where it lay at the start.
        x.set(homeX);
        height.set(homeY);
        shakeX.fill(0);
        shakeY.fill(0);
      }
      return true;
    }

    const awake = level > 0;
    const frontSquared = frontMm === Infinity ? Infinity : frontMm * frontMm;
    const trembles = awake && shakeMm > 0;
    if (trembles) {
      const fromSource = (px, py) => Math.sqrt((px - sourceX) * (px - sourceX) + (py - sourceY) * (py - sourceY));
      for (let p = 0; p < figure.places; p += 1) dustRing[p] = ringAt(fromSource(figure.x[p], figure.height[p]));
      for (let i = 0; i < heaps; i += 1) grainRing[i] = dustRing[i]; // a heap and its skirt lie in one spot
      for (let n = 0; n < links.count; n += 1) {
        // A link that has no dust needs no reckoning.
        if (links.wants[n] > 0) dustRing[figure.places + n] = ringAt(fromSource(links.middleX[n], links.middleY[n]));
      }
    }
    const pile = settings.pile;
    const hops = settings.hop;
    const rim = settings.rim;
    const settle = 1 - Math.exp(-settings.settlePerSecond * dt);
    // Grains are thrown out of the heaps only by a press harder than `hardFrom`.
    const thrown = clamp01((hard - pile.hardFrom) / (1 - pile.hardFrom));
    const throwRate = between(pile.throwPerSecond, thrown * thrown) * (pile.throwAtTouch + (1 - pile.throwAtTouch) * heldShare) * level * dt;
    const danceMore = (dance.atTouch + (1 - dance.atTouch) * heldShare) * level;

    for (let g = 0; g < count; g += 1) {
      if (hopLeft[g] > 0) {
        // In a hop: it finishes, whatever else happens.
        const part = Math.min(dt, hopLeft[g]);
        x[g] += hopX[g] * part;
        height[g] += hopY[g] * part;
        hopLeft[g] -= dt;
        shakeX[g] = 0;
        shakeY[g] = 0;
        moving = true;
        continue;
      }
      shakeX[g] = 0;
      shakeY[g] = 0;
      if (!awake) continue; // silence: the sand stays as it lies
      if (frontSquared !== Infinity) {
        // The note has not reached it yet.
        const dx = x[g] - sourceX;
        const dy = height[g] - sourceY;
        if (dx * dx + dy * dy > frontSquared) continue;
      }
      const isCoarse = g < coarse;
      const at = place[g];

      if (at < 0) {
        // ---- a loose grain
        if (rest[g] > 0) {
          rest[g] -= dt; // let go a moment ago: it rests where it lies
          continue;
        }
        if (atRim[g]) continue;
        if (wait[g] > 0) {
          wait[g] -= dt;
          continue;
        }
        // It dances, more where the ground is lively. Dust kept for the
        // rim goes straight to its own spot there; other loose sand is
        // swept that way in a long hold.
        const mine = forRim[g];
        const toRim = mine || sweep > 0 ? farFromRim(g) : Infinity;
        if (toRim <= rim.arrivedMm) {
          atRim[g] = 1;
          continue;
        }
        const lively = liveAt(x[g], height[g]);
        const length = mine ? 0 : (dance.calmMm + (isCoarse ? dance.grainsMm : dance.dustMm) * lively) * (0.4 + random()) * danceMore;
        const turn = random() * 2 * Math.PI;
        const outward =
          toRim === Infinity
            ? 0
            : Math.min(toRim, rim.sweepMm * (mine ? 1 : sweep * (rim.calmShare + (1 - rim.calmShare) * lively)) * (0.5 + random()) * level);
        const sweepX = outX * outward;
        const sweepY = outY * outward;
        const byX = Math.cos(turn) * length + sweepX;
        const byY = Math.sin(turn) * length + sweepY;
        if (egg.isInside(x[g] + byX, height[g] + byY)) hop(g, byX, byY, dance.seconds);
        else if (outward > 0 && egg.isInside(x[g] + sweepX, height[g] + sweepY)) hop(g, sweepX, sweepY, dance.seconds);
        wait[g] = between(dance.waitSeconds, random());
        moving = true;
        continue;
      }

      // ---- a grain with a place: where its own spot in it is
      let toX;
      let toY;
      let ring;
      let edge; // 0 in the middle of a heap, 1 at its rim; dust is always on livelier ground
      let ordered = 0; // how far its heap is a crown
      if (isCoarse) {
        const lead = leader[at];
        ordered = order[lead];
        const inCore = ordered === 0 || slot[g] < coreOf[lead];
        // The core of a crown is drawn in a little.
        const r = figure.radius[at] * size * rootOwn[g] * (ordered > 0 && inCore ? 1 - (1 - crown.coreRadius) * ordered : 1);
        toX = figure.x[at] + turnX[g] * r;
        toY = figure.height[at] + turnY[g] * r;
        if (!inCore) {
          // Not of the core: it goes to its site in the crown. Where a
          // crown has fewer sites than grains, grains share.
          const site = firstSite[lead] + ((slot[g] - coreOf[lead]) % siteCount[lead]);
          const siteX = middleX[lead] + siteU[site] * awayX[lead] + siteV[site] * awayY[lead];
          const siteY = middleY[lead] + siteU[site] * awayY[lead] - siteV[site] * awayX[lead];
          toX += (siteX - toX) * ordered;
          toY += (siteY - toY) * ordered;
        }
        ring = grainRing[at];
        edge = own[g];
      } else if (at < heaps) {
        let r = figure.radius[at] * size * skirtOwn[g];
        const lead = leader[at];
        const turned = order[lead];
        toX = figure.x[at];
        toY = figure.height[at];
        if (turned > 0) {
          // The skirt makes room: it lies round the crown.
          const round = crownMm[lead] + crown.haloMm * (0.3 + own[g]);
          if (round > r) r += (round - r) * turned;
          toX += (middleX[lead] - toX) * turned;
          toY += (middleY[lead] - toY) * turned;
        }
        toX += turnX[g] * r;
        toY += turnY[g] * r;
        ring = dustRing[at];
        edge = 1;
      } else if (at < figure.places) {
        const r = figure.radius[at] * rootOwn[g];
        toX = figure.x[at] + turnX[g] * r;
        toY = figure.height[at] + turnY[g] * r;
        ring = dustRing[at];
        edge = 1;
      } else {
        // In a link: half of the dust creeps out from each end.
        const n = at - figure.places;
        const crept = own[g] * links.grown[n] * (links.farMm[n] - links.nearMm[n]) * 0.5;
        const along = turnX[g] > 0 ? links.nearMm[n] + crept : links.farMm[n] - crept;
        const aside = side[g] * joins.widthMm;
        toX = links.startX[n] + links.alongX[n] * along - links.alongY[n] * aside;
        toY = links.startY[n] + links.alongY[n] * along + links.alongX[n] * aside;
        ring = dustRing[at];
        edge = 1;
      }
      const dx = toX - x[g];
      const dy = toY - height[g];
      const far = Math.sqrt(dx * dx + dy * dy);

      if (far > hops.nearMm) {
        // On its way: it hops, not quite straight, and in longer hops
        // the further it has to go.
        moving = true;
        if (wait[g] > 0) {
          wait[g] -= dt;
          continue;
        }
        const kind = isCoarse ? hops.grains : hops.dust;
        const longer = Math.min(hops.longest, 1 + far * hops.longerPerMm);
        const length = Math.min(far, kind.lengthMm * longer * (0.6 + 0.8 * random()) * level);
        const off = (random() * 2 - 1) * kind.wander * clamp01(far / hops.wanderFromMm);
        const ux = dx / far;
        const uy = dy / far;
        const c = Math.cos(off);
        const s = Math.sin(off);
        let byX = (ux * c - uy * s) * length;
        let byY = (ux * s + uy * c) * length;
        if (!egg.isInside(x[g] + byX, height[g] + byY)) {
          byX = ux * length;
          byY = uy * length;
        }
        hop(g, byX, byY, kind.seconds * Math.sqrt(longer));
        wait[g] = between(kind.waitSeconds, random());
        continue;
      }

      // In its place: it settles, and trembles.
      if (far > settings.stillMm) {
        x[g] += dx * settle;
        height[g] += dy * settle;
      } else {
        x[g] = toX;
        height[g] = toY;
      }
      if (!trembles) continue;
      // A crown holds its grains: they tremble less, and none is thrown out.
      const tremble = 2 * shakeMm * ring * (pile.stillShare + (1 - pile.stillShare) * edge * edge) * (isCoarse ? 1 - crown.calm * ordered : pile.dustMore);
      shakeX[g] = (random() - 0.5) * tremble;
      shakeY[g] = (random() - 0.5) * tremble;
      if (isCoarse && ordered < crown.throwsBelow && random() < throwRate * ring * edge * edge * edge) {
        // Thrown out of the heap, the way it lies from the middle. It hops
        // back by itself.
        const length = pile.throwMm + figure.radius[at] * between(pile.throwRadii, thrown * random());
        const off = (random() * 2 - 1) * pile.throwSpread;
        const c = Math.cos(off);
        const s = Math.sin(off);
        const byX = (turnX[g] * c - turnY[g] * s) * length;
        const byY = (turnX[g] * s + turnY[g] * c) * length;
        if (egg.isInside(x[g] + byX, height[g] + byY)) {
          hop(g, byX, byY, pile.throwSeconds + pile.throwSecondsPerMm * length);
          wait[g] = between(pile.backWaitSeconds, random());
          moving = true;
        }
      }
    }
    return moving;
  }

  // The broom: every grain is let go and goes back to where it lay at the
  // start, trembling as it goes.
  function reset() {
    place.fill(-1);
    hopLeft.fill(0);
    rest.fill(0);
    atRim.fill(0);
    order.fill(0);
    crownTurn = 0;
    homing = settings.reset.seconds;
  }

  function looseCount() {
    let loose = 0;
    for (let g = 0; g < count; g += 1) if (place[g] < 0) loose += 1;
    return loose;
  }

  // Where the sand is: how many grains of each size lie loose, how much of
  // the loose sand lies in the rim, how many heaps, skirts, echoes and
  // links have sand, how many grains of dust each kind of place holds, how
  // many crowns there are (begun or complete), and how many grains lie on
  // the sites of crowns.
  function counts() {
    const seen = new Uint8Array(heaps + dustPlaces);
    const crowned = new Uint8Array(heaps);
    const tally = { looseGrains: 0, looseDust: 0, inRim: 0, heaps: 0, skirts: 0, echoes: 0, links: 0, dustInSkirts: 0, dustInEchoes: 0, dustInLinks: 0, crowns: 0, grainsInCrowns: 0 };
    for (let g = 0; g < count; g += 1) {
      const at = place[g];
      if (at < 0) {
        if (g < coarse) tally.looseGrains += 1;
        else tally.looseDust += 1;
        if (atRim[g]) tally.inRim += 1;
        continue;
      }
      const kind = g < coarse ? 'heaps' : at < heaps ? 'skirts' : at < figure.places ? 'echoes' : 'links';
      if (g < coarse && order[leader[at]] > 0) {
        if (!crowned[leader[at]]) {
          crowned[leader[at]] = 1;
          tally.crowns += 1;
        }
        if (slot[g] >= coreOf[leader[at]]) tally.grainsInCrowns += 1;
      }
      if (kind === 'skirts') tally.dustInSkirts += 1;
      else if (kind === 'echoes') tally.dustInEchoes += 1;
      else if (kind === 'links') tally.dustInLinks += 1;
      const mark = g < coarse ? at : heaps + at;
      if (!seen[mark]) {
        seen[mark] = 1;
        tally[kind] += 1;
      }
    }
    return tally;
  }

  return {
    count,
    coarse,
    x,
    height,
    place,
    shade,
    shakeX,
    shakeY,
    crowned: order, // how far each heap of the figure has turned into a crown, 0 to 1
    share,
    move,
    reset,
    looseCount,
    counts,
    isResetting: () => homing > 0,
  };
}
