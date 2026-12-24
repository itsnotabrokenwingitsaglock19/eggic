// What the sand of eighteen does with the note that sounds: which figure it
// gathers into, how deep the eye sees, how the heaps tighten, breathe and
// tremble while the note is held. Plain arithmetic, no browser parts; the
// starting file (src/eighteen-main.js) calls `step` once for every frame.
//
// A touch that begins a note spreads over the egg from the finger: the sand
// wakes as it passes. At first it sees only the nearest points of the
// figure; holding sees deeper, the heaps draw in, the echoes arrive, the
// dust creeps along the links, and the sand trembles more. The trembling
// passes outward from the finger in slow rings. Sliding to another spot
// turns the figure towards that spot's. When the note of one spot has been
// held very long, the heaps pack into crowns (src/eighteen/sand.js). When
// the note ends the sand lands softly, and then nothing changes: it stays
// as it lies.

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smooth = (value) => value * value * (3 - 2 * value);
const between = (pair, share) => pair[0] + (pair[1] - pair[0]) * share;

// release: the release's settings. figure, sand: src/eighteen/figure.js and
// sand.js. vibratoHz: how many times a second the sound's vibrato goes
// round.
export function createPlay(release, figure, sand, vibratoHz) {
  const held = release.sand.held;
  const spread = release.sand.spread;
  const rings = release.sand.rings;
  const rim = release.sand.rim;
  const gather = release.figure.gather;
  let tiltTen = 0;
  let tiltSix = 0;
  let loose = true; // the sand lies loose: no figure has been gathered since the start or the broom
  let swept = false; // the broom was used while a note sounded: that note gathers nothing more
  let wasPlayed = false;
  let seconds = 0; // how long the note has been held
  let spot = null; // the spot whose note sounds: its note and column
  let spotSeconds = 0; // how long the note of that one spot has been held; the crowns go by this
  let size = 1; // the heaps' width, against their usual width
  let press = 0.5;
  let sourceX = 0; // where the note spreads from: the finger, or where it last was
  let sourceY = release.figure.centreHeightMm;
  let frontMm = Infinity; // how far the note has spread from there
  let level = 0; // 1 while a note sounds; after it, falling to 0 as the sand lands
  let shakeMm = 0;
  let ringTurn = 0;

  // How strongly the sand trembles at a distance from the source: the
  // rings are `everyMm` apart and pass outward, one every `seconds`.
  const ringAt = (mm) => rings.least + (rings.most - rings.least) * (0.5 + 0.5 * Math.cos(2 * Math.PI * (mm / rings.everyMm - ringTurn)));

  // Let dt seconds pass. `clock`: the time now, in seconds. `note`: what
  // sounds, or null when nothing does:
  //   note, column  the row's note by its name in the scale, and the column
  //   played        a finger plays it (false: only the drone button keeps it)
  //   x, height     where that finger is on the egg, in millimetres; left
  //                 out, the note spreads from where the last one did
  //   press         how hard the finger presses, 0 to 1
  //   vibrato       how far the vibrato has come up, 0 to 1
  // Answers whether the sand has to be drawn again after this.
  function step(dt, clock, note) {
    const begins = !!note && note.played && !wasPlayed;
    wasPlayed = !!note && note.played;
    if (begins) {
      seconds = 0;
      swept = false;
      frontMm = 0;
    }
    const gathers = !!note && !swept;
    if (gathers) {
      if (note.played && Number.isFinite(note.x) && Number.isFinite(note.height)) {
        sourceX = note.x;
        sourceY = note.height;
      }
      if (frontMm !== Infinity) {
        frontMm += spread.mmPerSecond * dt;
        if (frontMm > spread.wholeEggMm) frontMm = Infinity;
      }
      const here = `${note.note} ${note.column}`;
      if (begins || here !== spot) spotSeconds = 0; // a new touch or another spot: the crowns begin again
      spot = here;
      spotSeconds += dt;
      const goal = figure.tiltsFor(note.note, note.column);
      if (loose) {
        // Nothing to turn from: the figure is this spot's at once.
        tiltTen = goal.ten;
        tiltSix = goal.six;
        loose = false;
      } else {
        const eased = 1 - Math.exp(-release.turnPerSecond * dt);
        tiltTen += (goal.ten - tiltTen) * eased;
        tiltSix += (goal.six - tiltSix) * eased;
      }
      seconds += dt;
      if (note.played) press = clamp01(note.press);
      const share = clamp01(seconds / held.seconds);
      const eased = smooth(share);
      const breath = 1 + held.pulse * clamp01(note.vibrato || 0) * Math.sin(2 * Math.PI * vibratoHz * clock);
      size = (1 - held.tighten * eased) * breath;
      figure.at({
        tiltTen,
        tiltSix,
        depth: clamp01(seconds / gather.seconds),
        heldSeconds: seconds,
        more: 1,
      });
      sand.share(dt, { more: 1 + held.more * eased, sourceX, sourceY, frontMm });
      shakeMm = between(held.shakeMm, share) * between(held.press, press);
      level = 1;
    } else if (level > 0) {
      // The note has ended: the sand lands.
      level = Math.max(0, level - dt / release.sand.landSeconds);
    }
    ringTurn = clock / rings.seconds;
    const moving = sand.move(dt, {
      level,
      size,
      shakeMm: shakeMm * level,
      hard: press,
      heldShare: clamp01(seconds / held.seconds),
      spotSeconds,
      sweep: smooth(clamp01((seconds - rim.sweepFromSeconds) / rim.sweepOverSeconds)),
      sourceX,
      sourceY,
      frontMm,
      ringAt,
    });
    return moving || gathers || level > 0;
  }

  // The broom: the sand is spread loose again. A note that still sounds
  // gathers nothing more; the next touch does.
  function sweep() {
    sand.reset();
    loose = true;
    swept = true;
    size = 1;
    level = 0;
    frontMm = Infinity;
    spotSeconds = 0;
  }

  return {
    step,
    sweep,
    tilts: () => ({ ten: tiltTen, six: tiltSix }),
    heldSeconds: () => seconds,
    spotSeconds: () => spotSeconds,
    size: () => size,
    front: () => frontMm,
    level: () => level,
  };
}
