// What the finger and the notes do to the sand of mmmooojjjiii. Plain
// arithmetic, no browser parts; the starting file (src/mmmooojjjiii-main.js)
// calls `step` once for every frame.
//
// Every note has two emoji: one for the three columns left of the egg's
// middle line, one for the three right of it. A finger that plays a note
// calls that emoji from where it is, and the call spreads for as long as
// the note sounds. How far the finger's column is from the middle line
// says how lively the sand of the called emoji is meanwhile: beside the
// line it lies still, one column out it streams slowly, at the egg's edge
// quickly. Once the emoji fills the egg and its note is held a while
// longer, it does its gesture until the finger lifts or plays another
// emoji. While any note sounds the sand trembles. A note kept by the drone
// button alone only keeps the sand trembling.
//
// A finger that slides sideways makes a surge, a slow drag already the
// full one: the dust shakes hard, the coarse grains of eyes and mouths
// less, so that the emoji stays readable; and the rim lends its dust to
// the pictures (src/mmmooojjjiii/sand.js). The surge lasts while the
// finger turns round and calms after it stops or lifts.
//
// Two fingers tune and call nothing. They seldom land in the same moment,
// and the first of them plays its note until the second is down; so a call
// is made only once its note has sounded for a moment, or has ended with
// no second finger on the screen.

const clamp01 = (value) => Math.min(1, Math.max(0, value));
// A value on its way to a goal: the share of the way it covers in dt
// seconds, when it is to be all but there after `seconds`.
const toward = (dt, seconds) => 1 - Math.exp((-3 * dt) / seconds);

// release: the release's settings. sand: src/mmmooojjjiii/sand.js.
export function createPlay(release, sand) {
  const settings = release.play;
  // The picture for each note's left and right half.
  const places = {};
  for (const [note, pair] of Object.entries(settings.places)) {
    places[note] = pair.map((name) => {
      const p = sand.names.indexOf(name);
      if (p < 0) throw new Error(`no picture is named ${name}`);
      return p;
    });
  }

  let wasPlayed = false;
  let playing = -1; // the picture of the note a finger plays, or -1
  let heldSeconds = 0; // how long that note has been held
  let wholeSeconds = 0; //   and for how much of that its emoji has filled the egg
  let lively = 0; // how lively the finger's column is: 0 still, 1 slow, 2 quick
  let waiting = null; // a call not made yet: its picture, where its note began, and how long ago
  let lastX = null; // where the playing finger was a frame ago, across the egg
  let slideSpeed = 0; // how fast it slides sideways, in millimetres a second, evened out
  let surge = 0; // how strong the surge is, 0 to 1

  // Let dt seconds pass. `note`: what sounds, or null when nothing does:
  //   played           a finger plays it (false: only the drone button keeps it)
  //   note             the note's name in the scale
  //   column, columns  its column, counted from the left, and how many there are
  //   x, height        where that finger is on the egg, in millimetres
  //   press            how hard it is pressed, 0 to 1
  // `fingers`: how many fingers are on the screen.
  // Returns whether the sand is still moving.
  function step(dt, note, { fingers = 1 } = {}) {
    const played = Boolean(note && note.played);
    const make = () => {
      sand.call(waiting.picture, waiting.x, waiting.height, waiting.seconds);
      waiting = null;
    };
    let stream = 0;
    let gesture = false;
    if (played) {
      const right = note.column >= note.columns / 2;
      const picture = places[note.note][right ? 1 : 0];
      if (!wasPlayed || picture !== playing) {
        // A finger that has moved on to another emoji did call the one before.
        if (waiting) make();
        waiting = { picture, x: note.x, height: note.height, seconds: 0 };
        playing = picture;
        heldSeconds = 0;
        wholeSeconds = 0;
      }
      heldSeconds += dt;
      // How many columns the finger is from the middle line: 0, 1 or 2.
      lively = right ? note.column - note.columns / 2 : note.columns / 2 - 1 - note.column;
      if (waiting) {
        waiting.seconds += dt;
        if (waiting.seconds >= settings.callAfterSeconds) make();
      }
      if (!waiting) {
        stream = (right ? -1 : 1) * settings.streamMmPerSecond[Math.min(lively, settings.streamMmPerSecond.length - 1)];
        if (sand.whole() === picture) wholeSeconds += dt;
        else wholeSeconds = 0;
        gesture = wholeSeconds >= settings.longHoldSeconds && (sand.settled() || sand.gesturing() === picture);
      }
    } else {
      // The note has ended before its call was made: a short tap calls,
      // the first of two fingers that tune does not.
      if (waiting && fingers < 2) make();
      waiting = null;
      playing = -1;
      heldSeconds = 0;
      wholeSeconds = 0;
    }
    wasPlayed = played;

    // The surge of a sideways slide.
    const slide = settings.slide;
    const sideways = played && lastX !== null && dt > 0 ? Math.abs(note.x - lastX) / dt : 0;
    lastX = played ? note.x : null;
    slideSpeed += (sideways - slideSpeed) * toward(dt, slide.evenSeconds);
    const goal = clamp01((slideSpeed - slide.fromMmPerSecond) / (slide.fullMmPerSecond - slide.fromMmPerSecond));
    surge += (goal - surge) * toward(dt, goal > surge ? slide.riseSeconds : slide.calmSeconds);
    if (goal === 0 && surge < 0.004) surge = 0;

    const [light, hard] = settings.trembleMm;
    const usual = note ? light + (hard - light) * clamp01(note.press || 0) : 0;
    const trembleMm = usual + Math.max(0, slide.dustMm - usual) * surge;
    const coarseTrembleMm = usual + Math.max(0, slide.coarseMm - usual) * surge;
    return sand.step(dt, { held: played && !waiting, stream, trembleMm, coarseTrembleMm, gesture, surge });
  }

  return {
    step,
    sweep: () => sand.sweep(),
    playing: () => playing,
    heldSeconds: () => heldSeconds,
    wholeSeconds: () => wholeSeconds,
    lively: () => lively,
    surge: () => surge,
    places,
  };
}
