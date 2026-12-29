// The gestures of the emoji: what a picture does while its note is held
// long. A gesture is a list of parts (the release's `gestures`), each one
// kind of movement, of the whole head or of the sand that lies in a region
// of it. Everything is measured in the picture's own head: u across and v
// up from the head's middle, in head radii.
//
// A region (`where`):
//   { disc: [u, v, radius] }
//   { box: [uFrom, uTo, vFrom, vTo] }
//   { ring: [u, v, halfWidth, halfHeight, thick] }   the line of an oval and
//       what lies within `thick` of it, the oval's own size counting as 1
// with `soft`: how wide its edge fades, so that the sand at the edge moves
// only in part; and with `beyond`: only what lies further than this from
// the head's middle (the parts that stand out from the head).
//
// The kinds:
//   nod      the head turns down like a ball and comes back: { turn, seconds }
//   bounce   the whole picture up and down: { by, seconds }
//   tremble  the whole picture from side to side: { by, seconds }
//   tilt     the whole picture leans to one side and the other: { degrees, seconds }
//   melt     the picture sinks and spreads at its foot, and comes back: { by, spread, seconds }
//   turn     the region goes round its middle without end: { where: disc, perSecond }
//   swing    the region swings round a pivot: { where, pivot: [u, v], degrees, seconds }
//   bob      the region moves by a step and back: { where, by: [u, v], seconds }
//   beat     the region swells and shrinks as a heart beats: { where: disc, by, seconds }
//   swell    the region grows and shrinks evenly: { where: disc, by, seconds }
//   drip     the region stretches downward and lets go: { where: box, by, seconds }
//   blink    the region shuts towards its middle line for a moment: { where: disc, shut, seconds }
// A swing and a bob go to both sides, or with `oneWay` only to the one.
// A swing, a bob, a beat, a swell, a drip and a blink may come in bursts:
// `every` seconds one burst of `seconds`, begun `delay` seconds late.

const TURN = 2 * Math.PI;
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// How much of the sand at (u, v) belongs to a region, 0 to 1.
function share(where, u, v) {
  const soft = where.soft || 0;
  let outside; // how far outside the region, negative inside it
  if (where.disc) {
    outside = Math.hypot(u - where.disc[0], v - where.disc[1]) - where.disc[2];
  } else if (where.box) {
    const [u0, u1, v0, v1] = where.box;
    outside = Math.max(u0 - u, u - u1, v0 - v, v - v1);
  } else {
    const [cu, cv, halfWidth, halfHeight, thick] = where.ring;
    // Measured the way the oval is narrowest, so that `soft` is a length.
    outside = (Math.abs(Math.hypot((u - cu) / halfWidth, (v - cv) / halfHeight) - 1) - thick) * Math.min(halfWidth, halfHeight);
  }
  if (where.beyond) outside = Math.max(outside, where.beyond - Math.hypot(u, v));
  if (soft > 0) return 1 - smooth(outside / soft + 1);
  return outside <= 0 ? 1 : 0;
}

// Where a burst stands, 0 to 1, or -1 between two bursts.
function burst(part, seconds) {
  const every = part.every || part.seconds;
  let t = (seconds - (part.delay || 0)) % every;
  if (t < 0) t += every;
  return t < part.seconds ? t / part.seconds : -1;
}

// parts: the gesture's list. Returns { set(seconds), move(u, v, out) }:
// `set` takes the time since the gesture began; `move` writes into out[0]
// and out[1] how far the sand at (u, v) is moved, across and up.
export function createGesture(parts) {
  const now = parts.map(() => ({ a: 0, b: 0 }));

  function set(seconds) {
    parts.forEach((part, n) => {
      const at = now[n];
      const phase = burst(part, seconds);
      // To both sides and back, or to the one side and back.
      const wave = phase < 0 ? 0 : part.oneWay ? 0.5 - 0.5 * Math.cos(TURN * phase) : Math.sin(TURN * phase);
      if (part.kind === 'nod') at.a = -part.turn * (0.5 - 0.5 * Math.cos((TURN * seconds) / part.seconds));
      else if (part.kind === 'bounce' || part.kind === 'tremble') at.a = part.by * Math.sin((TURN * seconds) / part.seconds);
      else if (part.kind === 'tilt') at.a = ((part.degrees * Math.PI) / 180) * Math.sin((TURN * seconds) / part.seconds);
      else if (part.kind === 'melt') at.a = part.by * (0.5 - 0.5 * Math.cos((TURN * seconds) / part.seconds));
      else if (part.kind === 'turn') at.a = ((part.perSecond * Math.PI) / 180) * seconds;
      else if (part.kind === 'swing') at.a = ((part.degrees * Math.PI) / 180) * wave;
      else if (part.kind === 'bob') at.a = wave;
      else if (part.kind === 'swell') at.a = phase < 0 ? 0 : part.by * (0.5 - 0.5 * Math.cos(TURN * phase));
      else if (part.kind === 'beat') {
        // Two beats close together, then a rest.
        at.a = phase < 0 ? 0 : part.by * (Math.exp(-(((phase - 0.12) / 0.07) ** 2)) + 0.7 * Math.exp(-(((phase - 0.36) / 0.07) ** 2)));
      } else if (part.kind === 'drip') at.a = phase < 0 ? 0 : part.by * smooth(phase / 0.8) * (1 - smooth((phase - 0.8) / 0.2));
      else if (part.kind === 'blink') at.a = phase < 0 ? 0 : part.shut * Math.exp(-(((phase - 0.5) / 0.16) ** 2));
      if (part.kind === 'tilt' || part.kind === 'turn' || part.kind === 'swing') {
        at.b = Math.sin(at.a);
        at.a = Math.cos(at.a) - 1;
      }
    });
  }

  function move(u, v, out) {
    let du = 0;
    let dv = 0;
    for (let n = 0; n < parts.length; n += 1) {
      const part = parts[n];
      const { a, b } = now[n];
      const kind = part.kind;
      if (kind === 'nod') {
        const depth = 1 - u * u - v * v;
        if (depth > 0) dv += depth * a;
      } else if (kind === 'bounce') dv += a;
      else if (kind === 'tremble') du += a;
      else if (kind === 'melt') {
        // The top sinks most and the foot stays; below the middle the
        // picture also spreads.
        dv -= a * smooth((v + 1.05) / 2.05);
        if (v < 0) du += u * a * part.spread * smooth(-v);
      } else if (kind === 'tilt') {
        // a: cosine less one, b: sine of the lean.
        du += u * a - v * b;
        dv += u * b + v * a;
      } else {
        const w = share(part.where, u, v);
        if (w <= 0) continue;
        if (kind === 'turn' || kind === 'swing') {
          const pu = u - (kind === 'turn' ? part.where.disc[0] : part.pivot[0]);
          const pv = v - (kind === 'turn' ? part.where.disc[1] : part.pivot[1]);
          du += w * (pu * a - pv * b);
          dv += w * (pu * b + pv * a);
        } else if (kind === 'bob') {
          du += w * a * part.by[0];
          dv += w * a * part.by[1];
        } else if (kind === 'beat' || kind === 'swell') {
          du += w * a * (u - part.where.disc[0]);
          dv += w * a * (v - part.where.disc[1]);
        } else if (kind === 'drip') {
          const [, , v0, v1] = part.where.box;
          dv -= w * a * smooth((v1 - v) / (v1 - v0));
        } else if (kind === 'blink') {
          dv -= w * a * (v - part.where.disc[1]);
        }
      }
    }
    out[0] = du;
    out[1] = dv;
  }

  return { set, move };
}
