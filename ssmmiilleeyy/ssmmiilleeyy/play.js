// What the finger and the notes do to the sand of ssmmiilleeyy. Plain
// arithmetic, no browser parts; the starting file
// (src/ssmmiilleeyy-main.js) calls `step` once for every frame, `push` for
// every stretch of a finger's way and `lifted` when a finger lifts.
//
// A finger that moves pushes the sand aside. While a note sounds, the sand
// trembles where the current of the note's row runs (a low note one broad
// current, a high note small whirls), harder with a harder press; and in
// every column but the left one it drifts along that current, further
// with every column, round the way the finger's side of the face says. A
// finger that rests on one spot of the egg calls the sand home after a
// moment. When it has rested long enough and the face is whole, the face
// nods, its sand streams in full and the dust of the egg's rim goes round
// the egg, for as long as the finger stays. A finger that lifts or moves
// on ends all of that: the sand that was on its way stays where it is. A
// note kept by the drone button alone keeps the trembling and the drift
// going and calls nothing home.

const clamp01 = (value) => Math.min(1, Math.max(0, value));
// A value on its way to a goal: the share of the way it covers in dt
// seconds, when it is to be all but there after `seconds`.
const toward = (dt, seconds) => 1 - Math.exp((-3 * dt) / seconds);
const sine = (degrees) => Math.sin((degrees * Math.PI) / 180);

// release: the release's settings. sand: src/ssmmiilleeyy/sand.js.
export function createPlay(release, sand) {
  const settings = release.play;
  const head = sand.head;
  const levels = sand.stream.levels;
  const nodSine = sine(settings.nod.degrees);

  let wasPlayed = false;
  let spot = null; // the spot whose note a finger plays
  let restX = 0; // where that finger came to rest,
  let restH = 0;
  let rested = 0; //   and for how long it has rested there, in seconds
  let whole = false; // the finger has rested long enough and the face is whole: it nods, and all its sand moves
  let flowing = 0; // how strongly the sand streams, 0 to 1
  let way = 1; // which way round: 1 against the clock, -1 with it; in between while it turns round
  let wayGoal = 1;
  let level = 0; // the current of the last note's row
  let nodding = 0; // how strongly the face nods, 0 to 1
  let nodTurn = 0; // where in its nod it is, as an angle
  let rim = 0; // how strongly the rim's dust goes round, 0 to 1

  // The finger is no longer resting where it was: the sand that was on its
  // way home stays where it is, and the face stops nodding.
  function restEnds() {
    rested = 0;
    whole = false;
    sand.stay();
  }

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
    if (note && note.rows > 1) level = Math.round((note.row / (note.rows - 1)) * (levels - 1));

    // The rest: the finger stays on one spot, near where it came to rest.
    const rest = settings.rest;
    if (played) {
      const moved = Math.hypot(note.x - restX, note.height - restH) > rest.stillMm;
      if (!wasPlayed || note.spot !== spot || moved) {
        if (wasPlayed) restEnds();
        spot = note.spot;
        restX = note.x;
        restH = note.height;
        rested = 0;
      }
      rested += dt;
      if (Math.abs(note.x - head.x) >= settings.drift.sideMm) wayGoal = note.x > head.x ? 1 : -1;
      if (!whole && !sand.isSweeping()) {
        if (rested >= rest.homeAfterSeconds && !sand.isGoingHome() && sand.away() > 0) {
          // What is left of the time is the sand's: a larger mess hops faster.
          sand.callHome(Math.max(rest.homeBySeconds - rested, rest.leastHomeSeconds), level);
        }
        if (rested >= rest.wholeSeconds && sand.isWhole()) whole = true;
      }
    } else if (wasPlayed) {
      restEnds();
      spot = null;
    }
    wasPlayed = played;

    // The stream: a drift by the column while a note sounds, in full once
    // the face is whole; it slows to a stop when nothing sounds.
    const drift = settings.drift;
    let flowGoal = 0;
    if (whole) flowGoal = 1;
    else if (note && note.columns > 1) flowGoal = drift.most * clamp01((note.column || 0) / (note.columns - 1));
    flowing += (flowGoal - flowing) * toward(dt, flowGoal > flowing ? drift.riseSeconds : drift.fallSeconds);
    if (flowing < 0.002 && flowGoal === 0) flowing = 0;
    way += (wayGoal - way) * toward(dt, drift.turnSeconds);
    if (Math.abs(wayGoal - way) < 0.002) way = wayGoal;
    const share = levels > 1 ? level / (levels - 1) : 0;
    const [slowTrack, quickTrack] = release.tracks.mmPerSecond;

    // The nod: down first, then up, for as long as the finger stays.
    const nod = settings.nod;
    nodding += ((whole ? 1 : 0) - nodding) * toward(dt, whole ? nod.inSeconds : nod.outSeconds);
    if (nodding < 0.002 && !whole) {
      nodding = 0;
      nodTurn = 0;
    }
    if (nodding > 0) nodTurn += (2 * Math.PI * dt) / nod.seconds;
    const up = -nodding * nodSine * Math.sin(nodTurn);

    // The rim's dust goes round the egg.
    rim += ((whole ? 1 : 0) - rim) * toward(dt, whole ? settings.rim.inSeconds : settings.rim.outSeconds);
    if (rim < 0.002 && !whole) rim = 0;

    const [light, hard] = release.sand.trembleMm;
    const moving = sand.move(dt, {
      trembleMm: note ? light + (hard - light) * clamp01(note.press || 0) : 0,
      up,
      level,
      streamFor: dt * flowing * way,
      trackMm: dt * flowing * way * (slowTrack + (quickTrack - slowTrack) * share),
      streakUp: -nod.streakSwing * (up / nodSine),
      rimMm: dt * rim * way * settings.rim.mmPerSecond,
    });
    return moving || !!note || flowing > 0 || nodding > 0 || rim > 0;
  }

  // How far each finger that pushes sand has travelled since it landed, by
  // its id: the groove widens from a dent to its full width on the way.
  const travelled = new Map();
  // A number for each such finger's way from landing to lifting.
  const strokes = new Map();
  let strokeCount = 0;

  // The way of finger `id` from one place on the page to another (the same
  // place twice: where it lands), in the egg's own measure. A resting
  // finger whose sand is on its way home, or whose face is whole, pushes
  // nothing until it leaves its place; then it pushes from there. Answers
  // how many grains it moved.
  function push(id, fromX, fromH, toX, toH) {
    const plough = release.sand.plough;
    const gone = (travelled.get(id) || 0) + Math.hypot(toX - fromX, toH - fromH);
    travelled.set(id, gone);
    if (!strokes.has(id)) strokes.set(id, (strokeCount += 1));
    const stroke = strokes.get(id);
    if (sand.isSweeping()) return 0;
    const radiusMm = plough.dentMm + (plough.radiusMm - plough.dentMm) * clamp01(gone / plough.growMm);
    if (wasPlayed && (whole || sand.isGoingHome())) {
      if (Math.hypot(toX - restX, toH - restH) <= settings.rest.stillMm) return 0;
      restEnds();
      const moved = sand.plough(restX, restH, toX, toH, radiusMm, stroke);
      restX = toX;
      restH = toH;
      return moved;
    }
    return sand.plough(fromX, fromH, toX, toH, radiusMm, stroke);
  }

  // Finger `id` has lifted.
  function lifted(id) {
    travelled.delete(id);
    strokes.delete(id);
  }

  // The broom: every grain goes back to its place in the traced picture.
  function sweep() {
    sand.sweep();
    rested = 0;
    whole = false;
    flowing = 0;
    nodding = 0;
    nodTurn = 0;
    rim = 0;
  }

  return {
    step,
    push,
    lifted,
    sweep,
    restedSeconds: () => rested,
    isWhole: () => whole,
    flowing: () => flowing,
    way: () => way,
    level: () => level,
    nodding: () => nodding,
    rim: () => rim,
  };
}
