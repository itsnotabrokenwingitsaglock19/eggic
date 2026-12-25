// What the finger and the notes do to the face of yesmileeeyes. Plain
// arithmetic, no browser parts; the starting file
// (src/yesmileeeyes-main.js) calls `step` once for every frame.
//
// The first touch wakes the loose sand into the face. After that, while a
// finger is on the egg, the face looks at it: it turns towards the finger,
// further the further the finger is from the face's middle, and a finger
// on the middle straightens it. When the finger lifts, the face stays
// looking where it was left. While a note sounds, the sand streams: in the
// current of the note's row (a low note broad and slow, a high note in
// small quick whirls), round the way the finger's side of the face says,
// rising while the finger rests and calming while the face turns quickly.
// In every column but the left one the face also nods by itself round the
// place it looks at, wider and quicker with every column. The streaks
// beside the face are drawn out while it moves quickly, behind the way it
// moves, and while it nods; otherwise their sand lies loose. A note of one
// spot held long brings the rim's dust round the egg. A note kept by the
// drone button alone keeps the stream going and leaves the face as it is.

const clamp01 = (value) => Math.min(1, Math.max(0, value));
// A value on its way to a goal: the share of the way it covers in dt
// seconds, when it is to be all but there after `seconds`.
const toward = (dt, seconds) => 1 - Math.exp((-3 * dt) / seconds);
const sine = (degrees) => Math.sin((degrees * Math.PI) / 180);

// release: the release's settings. sand: src/yesmileeeyes/sand.js.
export function createPlay(release, sand) {
  const settings = release.play;
  const head = sand.head;
  const levels = sand.stream.levels;

  let wasPlayed = false;
  let spot = null; // the spot whose note a finger plays
  let spotSeconds = 0; // how long the note of that one spot has been held
  let goalAcross = 0; // where the face is to look: the sines of the angles to the right
  let goalUp = 0; //   and upward
  let lookAcross = 0; // where it is taken to look now, for its speed
  let lookUp = 0;
  let speed = 0; // how fast it turns (sine of the angle a second)
  let goingAcross = 0; // the way it turns
  let goingUp = 0;
  let flowing = 0; // how strongly the sand streams, 0 to 1
  let way = 1; // which way round: 1 against the clock, -1 with it; in between while it turns round
  let wayGoal = 1;
  let level = 0; // the current of the last note's row
  let bobbing = 0; // how strongly the face nods by itself, 0 to 1
  let bobTurn = 0; // where in its nod it is, as an angle
  let bobSine = 0; // how far a full nod goes (sine of the angle)
  let bobSeconds = 1; // how long one nod takes
  let streaks = false; // the streaks are drawn out beside the face
  let sinceFast = Infinity; // seconds since the face last moved quickly or nodded
  let streakTurn = 0; // the angle the streaks are turned by round the face
  let rim = 0; // how strongly the rim's dust goes round, 0 to 1

  // Let dt seconds pass. `note`: what sounds, or null when nothing does:
  //   played           a finger plays it (false: only the drone button keeps it)
  //   spot             a name for the spot of the egg the finger is on
  //   row, rows        the note's row, counted from the lowest, and how many there are
  //   column, columns  its column, counted from the left, and how many there are
  //   x, height        where that finger is on the egg, in millimetres
  //   press            how hard the finger presses, 0 to 1
  // Answers whether the sand has to be drawn again after this.
  function step(dt, note) {
    const played = !!note && note.played;
    const begins = played && (!wasPlayed || note.spot !== spot);
    wasPlayed = played;
    if (played) {
      if (begins) {
        spot = note.spot;
        spotSeconds = 0;
        if (sand.mode() === 'asleep') sand.wake(note.x, note.height);
      }
      spotSeconds += dt;
    } else {
      spot = null;
      spotSeconds = 0;
    }
    const awake = sand.mode() === 'awake';

    // The look.
    if (played && sand.mode() !== 'asleep') {
      const dx = note.x - head.x;
      const dh = note.height - head.height;
      const away = Math.hypot(dx, dh);
      const look = settings.look;
      const share = clamp01((away - look.middleMm) / (look.reachMm - look.middleMm));
      const turn = (sine(look.degrees) * share) / Math.max(away, look.middleMm);
      goalAcross = share > 0 ? dx * turn : 0;
      goalUp = share > 0 ? dh * turn : 0;
      if (Math.abs(dx) >= settings.stream.sideMm) wayGoal = dx > 0 ? 1 : -1;
    }
    if (dt > 0) {
      const share = toward(dt, 3 * settings.look.followSeconds);
      const stepAcross = (goalAcross - lookAcross) * share;
      const stepUp = (goalUp - lookUp) * share;
      lookAcross += stepAcross;
      lookUp += stepUp;
      goingAcross = stepAcross / dt;
      goingUp = stepUp / dt;
      speed = Math.hypot(goingAcross, goingUp);
    }

    // The stream: it rises while a note sounds and the face is not turning
    // quickly, and slows to a stop otherwise.
    if (note && note.rows > 1) level = Math.round((note.row / (note.rows - 1)) * (levels - 1));
    const calm = 1 - clamp01((speed - settings.stream.calmFrom) / (settings.stream.calmAt - settings.stream.calmFrom));
    const flowGoal = note && awake ? calm : 0;
    flowing += (flowGoal - flowing) * toward(dt, flowGoal > flowing ? settings.stream.riseSeconds : settings.stream.fallSeconds);
    if (flowing < 0.002 && flowGoal === 0) flowing = 0;
    way += (wayGoal - way) * toward(dt, settings.stream.turnSeconds);
    if (Math.abs(wayGoal - way) < 0.002) way = wayGoal;
    const share = levels > 1 ? level / (levels - 1) : 0;
    const [slowTrack, quickTrack] = release.tracks.mmPerSecond;

    // The columns: the face nods by itself.
    const bob = settings.bob;
    const nods = played && awake && note.column > 0;
    if (nods) {
      const along = note.columns > 2 ? (note.column - 1) / (note.columns - 2) : 0;
      bobSine = sine(bob.degrees[0] + (bob.degrees[1] - bob.degrees[0]) * along);
      bobSeconds = bob.seconds[0] + (bob.seconds[1] - bob.seconds[0]) * along;
    }
    bobbing += ((nods ? 1 : 0) - bobbing) * toward(dt, nods ? bob.inSeconds : bob.outSeconds);
    if (bobbing < 0.002 && !nods) {
      bobbing = 0;
      bobTurn = 0;
    }
    if (bobbing > 0) bobTurn += (2 * Math.PI * dt) / bobSeconds;
    const nod = bobbing * bobSine * Math.sin(bobTurn);

    // The streaks: drawn out behind a quick turn, and beside a nodding
    // face where they were traced.
    const fast = awake && speed >= settings.streaks.fast;
    if (fast || (awake && bobbing > 0.5)) sinceFast = 0;
    else sinceFast += dt;
    const wasOut = streaks;
    streaks = awake && sinceFast < settings.streaks.staySeconds;
    if (streaks) {
      // The streaks were traced at the face's left: behind a turn to the right.
      const wanted = fast ? Math.atan2(goingUp, goingAcross) : bobbing > 0.5 ? 0 : streakTurn;
      if (!wasOut) {
        streakTurn = wanted;
      } else {
        let off = wanted - streakTurn;
        off -= 2 * Math.PI * Math.round(off / (2 * Math.PI));
        streakTurn += off * toward(dt, 3 * settings.streaks.turnSeconds);
      }
    }

    // The long hold: the rim's dust goes round the egg.
    const long = played && awake && spotSeconds >= settings.longHoldSeconds;
    rim += ((long ? 1 : 0) - rim) * toward(dt, long ? settings.rim.inSeconds : settings.rim.outSeconds);
    if (rim < 0.002 && !long) rim = 0;

    const [light, hard] = release.sand.trembleMm;
    const moving = sand.move(dt, {
      trembleMm: note ? light + (hard - light) * clamp01(note.press || 0) : 0,
      across: goalAcross,
      up: goalUp + nod,
      level,
      streamFor: dt * flowing * way,
      trackMm: dt * flowing * way * (slowTrack + (quickTrack - slowTrack) * share),
      streaks,
      streakTurn,
      streakUp: -bob.streakSwing * (nod / sine(bob.degrees[1])),
      rimMm: dt * rim * way * settings.rim.mmPerSecond,
    });
    return moving || !!note || flowing > 0 || bobbing > 0 || rim > 0 || streaks || speed > 1e-3;
  }

  // The broom: the sand is spread loose again, the face forgets where it
  // looked, and the next touch wakes it.
  function sweep() {
    sand.sweep();
    goalAcross = goalUp = lookAcross = lookUp = 0;
    speed = 0;
    flowing = 0;
    bobbing = 0;
    bobTurn = 0;
    rim = 0;
    streaks = false;
    sinceFast = Infinity;
  }

  return {
    step,
    sweep,
    heldSeconds: () => spotSeconds,
    look: () => ({ across: goalAcross, up: goalUp }),
    speed: () => speed,
    flowing: () => flowing,
    way: () => way,
    level: () => level,
    bobbing: () => bobbing,
    hasStreaks: () => streaks,
    streakTurn: () => streakTurn,
    rim: () => rim,
  };
}
