// What the fingers and the notes do to the sand of maphicitation. Plain
// arithmetic, no browser parts; the starting file calls `step` once for
// every frame.
//
// Every note has two pictures: one for the three columns left of the
// board's middle line, one for the three right of it. A finger that plays a
// note calls that picture from where it is, and the call spreads for as
// long as the note sounds; two fingers call two pictures, which share the
// board (src/maphicitation/sand.js). How far a finger's column is from the
// middle line says how lively the called picture's head is meanwhile:
// beside the line it lies still, one column out its dust streams slowly, at
// the board's edge quickly. Once a picture fills the board and its note is
// held a while longer, it does its gesture until the finger lifts or
// another picture is called. While any note sounds the sand trembles, and a
// finger that slides sideways makes the dust shake hard. A note kept by the
// drone button alone only keeps the sand trembling.
//
// Which two pictures a note has is a table, the release's `places`. A
// release with several such tables, its layouts, changes the one in use
// with `use`: the sand stays as it lies, and the next note calls its
// picture of the new table. A picture the release gives no gesture lies
// still when it is held whole.

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const toward = (dt, seconds) => 1 - Math.exp((-3 * dt) / seconds);

// release: the release's settings. sand: src/maphicitation/sand.js.
export function createPlay(release, sand) {
  const settings = release.play;
  // A table of places by the pictures' numbers in the sand.
  const placesOf = (table) => {
    const found = {};
    for (const [note, pair] of Object.entries(table)) {
      found[note] = pair.map((name) => {
        const p = sand.names.indexOf(name);
        if (p < 0) throw new Error(`no picture is named ${name}`);
        return p;
      });
    }
    return found;
  };
  let places = placesOf(settings.places);
  // Whether each picture has a gesture.
  const gestures = release.gestures || {};
  const hasGesture = sand.names.map((name) => !!gestures[name]);

  const fingers = new Map(); // finger id -> { picture, x, speed }: what it calls, where it was, how fast it slides
  let wholeSeconds = 0; // how long the picture of a finger has filled the board under it
  let surge = 0; // how strongly the sand shakes from sliding, 0 to 1

  // Let dt seconds pass. notes: one for every finger that sounds a cell now:
  //   id               the finger
  //   note             the row's note by its name in the scale
  //   column, columns  its column, counted from the left, and how many there are
  //   x, height        where the finger is on the board, in millimetres
  //   press            how hard it is pressed, 0 to 1
  // kept: the drone button keeps a note going.
  // Returns whether the sand is still moving.
  function step(dt, notes, kept = false) {
    const slide = settings.slide;
    const streams = [];
    let press = 0;
    let fastest = 0;
    let holdsWhole = -1;
    for (const id of fingers.keys()) if (!notes.some((note) => note.id === id)) fingers.delete(id);
    for (const note of notes) {
      const half = note.columns / 2;
      const right = note.column >= half;
      const picture = places[note.note][right ? 1 : 0];
      let finger = fingers.get(note.id);
      if (!finger) {
        finger = { picture: -1, x: note.x, speed: 0 };
        fingers.set(note.id, finger);
      }
      if (finger.picture !== picture) {
        sand.call(note.id, picture, note.x, note.height);
        finger.picture = picture;
        wholeSeconds = 0;
      }
      const sideways = dt > 0 ? Math.abs(note.x - finger.x) / dt : 0;
      finger.x = note.x;
      finger.speed += (sideways - finger.speed) * toward(dt, slide.evenSeconds);
      fastest = Math.max(fastest, finger.speed);
      press = Math.max(press, clamp01(note.press || 0));
      const out = right ? note.column - half : half - 1 - note.column;
      const mmPerSecond = (right ? -1 : 1) * settings.streamMmPerSecond[Math.min(out, settings.streamMmPerSecond.length - 1)];
      streams.push({ picture, mmPerSecond });
      if (sand.whole() === picture) holdsWhole = picture;
    }
    wholeSeconds = holdsWhole >= 0 ? wholeSeconds + dt : 0;
    const gesture =
      holdsWhole >= 0 && hasGesture[holdsWhole] && wholeSeconds >= settings.longHoldSeconds && (sand.settled() || sand.gesturing() === holdsWhole)
        ? holdsWhole
        : -1;

    const goal = clamp01((fastest - slide.fromMmPerSecond) / (slide.fullMmPerSecond - slide.fromMmPerSecond));
    surge += (goal - surge) * toward(dt, goal > surge ? slide.riseSeconds : slide.calmSeconds);
    if (goal === 0 && surge < 0.004) surge = 0;

    const [light, hard] = settings.trembleMm;
    const usual = notes.length > 0 || kept ? light + (hard - light) * press : 0;
    return sand.step(dt, {
      holding: notes.map((note) => note.id),
      streams,
      trembleMm: usual + Math.max(0, slide.dustMm - usual) * surge,
      coarseTrembleMm: usual + Math.max(0, slide.coarseMm - usual) * surge,
      gesture,
    });
  }

  return {
    step,
    wholeSeconds: () => wholeSeconds,
    surge: () => surge,
    get places() {
      return places;
    },
    // From now on the notes have the pictures of this table. Nothing is
    // called by it: the sand stays as it lies. A finger that is playing
    // calls its picture of the new table at the next step.
    use(table) {
      places = placesOf(table);
      fingers.clear();
      wholeSeconds = 0;
    },
  };
}
