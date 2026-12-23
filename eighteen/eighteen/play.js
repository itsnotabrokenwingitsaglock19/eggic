// What the sand of eighteen does with the note that sounds: which figure it
// gathers into, how deep the eye sees, how the heaps tighten, breathe and
// tremble while the note is held. Plain arithmetic, no browser parts; the
// starting file (src/eighteen-main.js) calls `step` once for every frame.
//
// A touch that begins a note sees only the nearest points of the figure;
// holding sees deeper, the heaps draw in, the echoes arrive, and the sand
// trembles more. Sliding to another spot turns the figure towards that
// spot's. When nothing sounds, nothing changes: the sand stays as it lies.

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smooth = (value) => value * value * (3 - 2 * value);
const between = (pair, share) => pair[0] + (pair[1] - pair[0]) * share;

// release: the release's settings. figure, sand: src/eighteen/figure.js and
// sand.js. vibratoHz: how many times a second the sound's vibrato goes
// round.
export function createPlay(release, figure, sand, vibratoHz) {
  const held = release.sand.held;
  const gather = release.figure.gather;
  let tiltTen = 0;
  let tiltSix = 0;
  let loose = true; // the sand lies loose: no figure has been gathered since the start or the broom
  let swept = false; // the broom was used while a note sounded: that note gathers nothing more
  let wasPlayed = false;
  let seconds = 0; // how long the note has been held
  let size = 1; // the heaps' width, against their usual width
  let press = 0.5;

  // Let dt seconds pass. `clock`: the time now, in seconds. `note`: what
  // sounds, or null when nothing does:
  //   note, column  the row's note by its name in the scale, and the column
  //   played        a finger plays it (false: only the drone button keeps it)
  //   press         how hard the finger presses, 0 to 1
  //   vibrato       how far the vibrato has come up, 0 to 1
  // Answers whether the sand has to be drawn again after this.
  function step(dt, clock, note) {
    const begins = !!note && note.played && !wasPlayed;
    wasPlayed = !!note && note.played;
    if (begins) {
      seconds = 0;
      swept = false;
    }
    const gathers = !!note && !swept;
    let shakeMm = 0;
    if (gathers) {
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
        more: 1 + held.more * eased,
      });
      sand.share(figure, dt);
      shakeMm = between(held.shakeMm, share) * between(held.press, press);
    }
    const moving = sand.move(figure, dt, { sounding: gathers, size, shakeMm });
    return moving || gathers;
  }

  // The broom: the sand is spread loose again. A note that still sounds
  // gathers nothing more; the next touch does.
  function sweep() {
    sand.reset();
    loose = true;
    swept = true;
    size = 1;
  }

  return {
    step,
    sweep,
    tilts: () => ({ ten: tiltTen, six: tiltSix }),
    heldSeconds: () => seconds,
    size: () => size,
  };
}
