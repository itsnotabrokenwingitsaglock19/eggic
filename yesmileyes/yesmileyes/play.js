// What the notes do to the faces of yesmileyes. Plain arithmetic, no
// browser parts; the starting file (src/yesmileyes-main.js) calls `step`
// once for every frame.
//
// The first touch wakes the loose sand into the one face and divides
// nothing. After that every new note (a finger landing on the egg, or
// sliding onto another spot) crosses the egg from the finger, and each face
// it reaches divides once; a face that is still dividing or merging lets
// the note pass. A cell of the last division breaks into loose sand
// instead, and on loose sand a note changes nothing. When the note of one
// spot has been held long, the gathering spreads from the finger: loose
// sand becomes its cells again and pairs of halves merge, for as long as
// the finger stays; at the lift the mergings under way finish and no new
// one begins. When the one face is whole and the hold goes on, it nods, and
// the streaks beside it take their places; at the lift it comes to rest
// with its streaks, until the next note divides it. While any note sounds
// the sand trembles. A note kept by the drone button alone does none of
// this but the trembling.
import { CELL, PARTED, SAND, seeded } from './cells.js';

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const ease = (value) => {
  const v = clamp01(value);
  return v * v * (3 - 2 * v);
};
// When a note has come this far from the finger it has passed the whole egg.
const WHOLE_EGG_MM = 80;

// release: the release's settings. sand: src/yesmileyes/sand.js, with its
// cells.
export function createPlay(release, sand) {
  const settings = release.play;
  const nod = settings.nod;
  const cells = sand.cells;
  const firstOfLast = 2 ** cells.last;
  const random = seeded(release.cells.seed + 1);

  // Each cell of the family tree answers a note a little late, and rests a
  // little before it merges: its own amounts, the same at every start.
  const late = new Float32Array(cells.size);
  const rest = new Float32Array(cells.size);
  for (let n = 1; n < cells.size; n += 1) {
    late[n] = settings.lateSeconds * random();
    rest[n] = settings.restSeconds[0] + (settings.restSeconds[1] - settings.restSeconds[0]) * random();
  }
  const heard = new Int32Array(cells.size); // the last note each cell has met

  let notes = []; // the notes still crossing the egg: { id, x, height, seconds }
  let lastNote = 0;
  let wasPlayed = false;
  let spot = null; // the spot whose note a finger plays
  let spotSeconds = 0; // how long the note of that one spot has been held
  let fingerX = 0;
  let fingerH = 0;
  let wholeSeconds = 0; // how long the one face has been whole under a long hold
  let nodding = false;
  let nodSeconds = 0; // how long the nod has gone on
  let endSeconds = 0; // how long since the lift that ends it
  let streaks = false; // the streaks lie in their places beside the face

  // A new note begins at the finger.
  function begin() {
    if (sand.mode() === 'asleep') {
      sand.wake(fingerX, fingerH);
      return;
    }
    if (sand.mode() === 'waking') return; // the face is still gathering: the note passes
    lastNote += 1;
    notes.push({ id: lastNote, x: fingerX, height: fingerH, seconds: 0 });
  }

  // The notes cross the egg; the faces they reach divide.
  function cross(dt) {
    for (const note of notes) {
      note.seconds += dt;
      const reach = note.seconds * settings.noteMmPerSecond;
      for (const n of cells.live().slice()) {
        if (heard[n] >= note.id) continue;
        const away = Math.hypot(cells.x[n] - note.x, cells.height[n] - note.height);
        if (away + late[n] * settings.noteMmPerSecond > reach) continue;
        heard[n] = note.id;
        if (!cells.isIdle(n)) {
          heard[n >> 1] = note.id; // two halves that are merging: the cell they become has met the note too
        } else if (cells.depth[n] < cells.last) {
          cells.split(n);
          heard[2 * n] = heard[2 * n + 1] = note.id;
          if (n === 1) {
            // The one face divides: its nod ends and the streaks fall loose.
            streaks = false;
            nodding = false;
          }
        } else {
          cells.shatter(n);
        }
      }
    }
    notes = notes.filter((note) => (note.seconds - settings.lateSeconds) * settings.noteMmPerSecond < WHOLE_EGG_MM);
  }

  // The long hold: from the finger outward, loose sand becomes its cells
  // again, and two halves that have rested merge.
  function gather() {
    const reach = (spotSeconds - settings.longHoldSeconds) * settings.gatherMmPerSecond;
    const now = cells.clock();
    const away = (n) => Math.hypot(cells.x[n] - fingerX, cells.height[n] - fingerH);
    for (let n = firstOfLast; n < cells.size; n += 1) {
      if (cells.state[n] === SAND && away(n) <= reach) cells.form(n);
    }
    for (let n = firstOfLast - 1; n >= 1; n -= 1) {
      if (cells.state[n] !== PARTED || cells.isMerging(n)) continue;
      const a = 2 * n;
      const b = a + 1;
      if (!cells.isIdle(a) || !cells.isIdle(b)) continue;
      const far = Math.min(away(a), away(b));
      if (far > reach) continue;
      const rested = now - Math.max(cells.since[a], cells.since[b]);
      if (rested >= rest[n] + settings.restPerMm * far) cells.merge(n);
    }
  }

  // Let dt seconds pass. `note`: what sounds, or null when nothing does:
  //   played     a finger plays it (false: only the drone button keeps it)
  //   spot       a name for the spot of the egg the finger is on
  //   x, height  where that finger is on the egg, in millimetres
  //   press      how hard the finger presses, 0 to 1
  // Answers whether the sand has to be drawn again after this.
  function step(dt, note) {
    const played = !!note && note.played;
    const begins = played && (!wasPlayed || note.spot !== spot);
    wasPlayed = played;
    if (played) {
      fingerX = note.x;
      fingerH = note.height;
      if (begins) {
        spot = note.spot;
        spotSeconds = 0;
        begin();
      }
      spotSeconds += dt;
    } else {
      spot = null;
      spotSeconds = 0;
    }
    cross(dt);
    const awake = sand.mode() === 'awake';
    const longHeld = played && awake && spotSeconds >= settings.longHoldSeconds;
    if (longHeld) gather();

    // The nod.
    const whole = awake && cells.state[1] === CELL;
    wholeSeconds = whole && longHeld ? wholeSeconds + dt : 0;
    if (wholeSeconds >= nod.waitSeconds && !nodding) {
      nodding = true;
      streaks = true;
      nodSeconds = 0;
      endSeconds = 0;
    }
    let wave = 0;
    if (nodding) {
      nodSeconds += dt;
      endSeconds = longHeld ? 0 : endSeconds + dt;
      if (!whole || endSeconds >= nod.outSeconds) {
        nodding = false;
      } else {
        wave = ease(nodSeconds / nod.inSeconds) * (1 - ease(endSeconds / nod.outSeconds)) * Math.sin((2 * Math.PI * nodSeconds) / nod.seconds);
      }
    }

    const [light, hard] = release.sand.trembleMm;
    const moving = sand.move(dt, {
      trembleMm: note ? light + (hard - light) * clamp01(note.press || 0) : 0,
      turn: ((nod.degrees * Math.PI) / 180) * wave,
      streaks,
      streakUp: -nod.streakSwing * wave,
    });
    return moving || notes.length > 0 || nodding || !!note;
  }

  // The broom: the sand is spread loose again, and the next touch wakes the
  // face. A note that still sounds does nothing more.
  function sweep() {
    sand.sweep();
    notes = [];
    heard.fill(0);
    lastNote = 0;
    nodding = false;
    streaks = false;
    wholeSeconds = 0;
  }

  return {
    step,
    sweep,
    heldSeconds: () => spotSeconds,
    isNodding: () => nodding,
    hasStreaks: () => streaks,
    crossing: () => notes.length,
  };
}
