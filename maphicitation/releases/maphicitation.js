// Settings of the release named maphicitation: maphic's board, played by
// two fingers and set by the same hidden words, with sand on it that lies in
// sixteen traced pictures (src/maphicitation/pictures-data.js). Every note
// has two pictures, one left of the board's middle line and one right of it.
// A finger that plays a note calls that picture: the sand takes it, spreading
// slowly from the finger for as long as the note sounds, so that playing
// leaves the board in several pictures at once and only a long hold brings
// one whole. Two fingers call two pictures, which share the board. A picture
// held long does a gesture of its own. The light of the cells lies behind
// the sand.
// The board, the sound, the drone button, the settings and the light are
// maphic's (src/releases/maphic.js, where they are explained); only what is
// different is set here.
// Nothing here is shown to a user except `title` and the settings' words.
// Values marked "stand-in" are starting points to be set by eye and ear on
// the phone.
import maphic from './maphic.js';

export default {
  ...maphic,
  id: 'maphicitation',
  entry: 'maphicitation-main.js', // this release starts from its own file

  // It opens in the major scale, where every row's note is there and so
  // every picture can be called.
  tuning: { ...maphic.tuning, start: { ...maphic.tuning.start, scale: 'major' } },

  // The grains (src/maphicitation/sand.js).
  sand: {
    seed: 7,
    shades: 4, // each grain has one of this many shades of the sand's colours
    opensOn: '16', // the picture every visit opens on
    call: {
      mmPerSecond: 12, // stand-in: how fast a picture spreads while its note sounds
      leastMm: 7, // stand-in: after the shortest tap it still spreads this far
    },
    // A grain that a call has reached flows to its new place.
    flow: {
      seconds: 0.8, // stand-in: how long it takes,
      uneven: 0.25, //   for each grain this share more or less
      coarseLaterSeconds: 0.3, // stand-in: the coarse grains set out this much later
    },
    // The sand that stays where a picture breaks up.
    stay: {
      share: 0.25, // this share of a picture's sand (S's choice)
      withinSeconds: 0.8, // stand-in: they come and go one by one within this time
    },
    // The stream: the dust of the called picture's head travels along rings
    // round the head's middle.
    stream: {
      bandMm: 0.4, // how wide a ring is
      turnAt: 0.55, // the rings nearer than this go one way round, the outer ones the other; in head radii
      calmWithinMm: 3, // nearer the middle than this the rings turn no faster than here
      hopMm: 1.2, // over bare ground wider than this a grain hops instead of crossing it
      easeSeconds: 0.5, // how the stream rises and falls
    },
    // The long-hold gesture.
    gesture: {
      inSeconds: 0.5, // how it begins,
      outSeconds: 0.4, //   and comes to rest at the lift
    },
    trembleEverySeconds: 1 / 30, // the trembling is drawn anew this often
  },

  // What the fingers and the notes do (src/maphicitation/play.js).
  play: {
    // The two pictures of every note: left of the middle line, right of it.
    places: {
      c: ['01', '06'],
      d: ['04', '09'],
      e: ['05', '10'],
      f: ['07', '13'],
      g: ['02', '12'],
      a: ['03', '16'],
      b: ['11', '08'],
      c2: ['14', '15'],
    },
    // How fast the dust of the called picture's head streams, in millimetres
    // a second: beside the middle line, one column out, at the edge. Stand-ins.
    streamMmPerSecond: [0, 3, 9],
    longHoldSeconds: 2, // stand-in: once its picture fills the board, a note held this much longer begins the gesture
    trembleMm: [0.02, 0.07], // while a note sounds the sand trembles: for the lightest and the hardest press
    // The shaking from a finger that slides sideways. All stand-ins.
    slide: {
      fromMmPerSecond: 6, // slower than this is no slide,
      fullMmPerSecond: 60, //   this fast shakes fully
      evenSeconds: 0.1, // the finger's speed is evened out over about this long
      riseSeconds: 0.12, // how the shaking rises,
      calmSeconds: 0.5, //   and calms after the finger stops or lifts
      dustMm: 0.35, // the dust shakes this far at most,
      coarseMm: 0.1, //   the coarse grains only this far
    },
  },

  // The gestures (the kinds are those of src/mmmooojjjiii/gestures.js), one
  // for every picture. Here lengths are millimetres on the board: across
  // from its middle line, up from its base. All of them are stand-ins.
  gestures: {
    // Its long ear flaps and its raised foot kicks.
    '01': [
      { kind: 'swing', where: { box: [-27, -8, 36, 53], soft: 3 }, pivot: [-9, 47], degrees: 8, seconds: 0.6 },
      { kind: 'swing', where: { box: [8, 27, 7, 28], soft: 3 }, pivot: [10, 23], degrees: 9, seconds: 0.6 },
    ],
    // Its ears wag, in turn.
    '02': [
      { kind: 'swing', where: { box: [-17, 5, 44.5, 60], soft: 2 }, pivot: [-6, 45], degrees: 7, seconds: 0.5, every: 1, oneWay: true },
      { kind: 'swing', where: { box: [8, 27, 37, 52], soft: 2.5 }, pivot: [10, 41], degrees: -9, seconds: 0.5, every: 1, delay: 0.5, oneWay: true },
    ],
    // It sniffs, and its ear flops.
    '03': [
      { kind: 'bob', where: { box: [-27, -2, 24, 60], soft: 5 }, by: [0, 1], seconds: 0.5, every: 1.6 },
      { kind: 'swing', where: { box: [1, 12, 36, 52], soft: 3 }, pivot: [0, 46], degrees: -12, seconds: 0.5, every: 1.6, delay: 0.4, oneWay: true },
    ],
    // Its ears bounce and its front leg swings.
    '04': [
      { kind: 'swing', where: { box: [-16, 4, 40, 60], soft: 3 }, pivot: [-3, 41], degrees: -6, seconds: 0.8 },
      { kind: 'swing', where: { box: [-12, 9, -2, 14], soft: 3 }, pivot: [9, 13], degrees: 6, seconds: 0.8 },
    ],
    // It thrusts its head forward, and its ears twitch.
    '05': [
      { kind: 'bob', where: { box: [-27, 11, 26, 60], soft: 4 }, by: [-0.7, -1.1], seconds: 0.9, every: 1.8, oneWay: true },
      { kind: 'swing', where: { box: [-25, -7, 43, 60], soft: 2 }, pivot: [-13, 44], degrees: 5, seconds: 0.3, every: 1.8, delay: 1, oneWay: true },
      { kind: 'swing', where: { box: [-1, 13, 43, 60], soft: 2 }, pivot: [4, 44], degrees: -5, seconds: 0.3, every: 1.8, delay: 1.3, oneWay: true },
    ],
    // Its tail swings.
    '06': [
      { kind: 'swing', where: { box: [4, 27, -3, 18], soft: 2 }, pivot: [5, 14], degrees: 6, seconds: 1.3 },
    ],
    // It waves its hand.
    '07': [
      { kind: 'swing', where: { box: [7, 27, 22, 36.8], soft: 2.5 }, pivot: [7, 29], degrees: 7, seconds: 0.6 },
    ],
    // It nods along, and its hanging hand swings.
    '08': [
      { kind: 'bob', where: { box: [-30, 30, 30, 62], soft: 6 }, by: [0.5, -1.4], seconds: 0.6, oneWay: true },
      { kind: 'swing', where: { box: [-27, -14.5, 12, 29], soft: 2.5 }, pivot: [-19, 28], degrees: 6, seconds: 1.2 },
    ],
    // It wiggles the hand at its nose, and its tail flicks.
    '09': [
      { kind: 'swing', where: { box: [-27, -8, 41.5, 54], soft: 2.5 }, pivot: [-9, 44], degrees: 6, seconds: 0.4 },
      { kind: 'swing', where: { box: [13, 27, 14, 33], soft: 2 }, pivot: [14, 18], degrees: 8, seconds: 1.2 },
    ],
    // It swings its arms, and its tail waves.
    '10': [
      { kind: 'swing', where: { box: [-27, 1, 12, 32], soft: 3 }, pivot: [1, 29], degrees: 6, seconds: 1 },
      { kind: 'swing', where: { box: [14.5, 27, 7, 30], soft: 2 }, pivot: [15, 25], degrees: -7, seconds: 1.4, oneWay: true },
    ],
    // Its hands flutter.
    '11': [
      { kind: 'swing', where: { box: [-18, -4, 27, 49], soft: 2.5 }, pivot: [-6, 46], degrees: 7, seconds: 0.35 },
      { kind: 'swing', where: { box: [12.5, 27, 24, 44], soft: 2.5 }, pivot: [15, 42], degrees: -6, seconds: 0.35 },
    ],
    // It nods its long nose, and its tail flicks.
    '12': [
      { kind: 'swing', where: { box: [7, 27, 24, 50], soft: 4 }, pivot: [9, 43], degrees: -6, seconds: 1.2, oneWay: true },
      { kind: 'swing', where: { box: [-27, -11, 4, 23], soft: 2 }, pivot: [-12, 21], degrees: 7, seconds: 0.9 },
    ],
    // It lifts its hat, and its arm steers.
    '13': [
      { kind: 'swing', where: { box: [6, 21, 44.5, 60], soft: 2.5 }, pivot: [8, 45], degrees: -9, seconds: 0.7, every: 1.6, oneWay: true },
      { kind: 'swing', where: { box: [-27, 1, 24, 33], soft: 2 }, pivot: [1, 29], degrees: 4, seconds: 1.6 },
    ],
    // It waves its raised hand, and its foot taps.
    '14': [
      { kind: 'swing', where: { box: [-27, -6, 44, 60], soft: 2.5 }, pivot: [-19.5, 45.5], degrees: 9, seconds: 0.7 },
      { kind: 'swing', where: { box: [-1, 18, -2, 10], soft: 3 }, pivot: [-2, 5], degrees: 9, seconds: 0.35, every: 0.7, oneWay: true },
    ],
    // It swings its fist, and its other hand waves.
    '15': [
      { kind: 'swing', where: { box: [2, 27, 31, 48], soft: 3 }, pivot: [2, 40], degrees: 5, seconds: 1 },
      { kind: 'swing', where: { box: [-27, -14.5, 16, 43], soft: 2 }, pivot: [-17, 28], degrees: 4, seconds: 0.5 },
    ],
    // It draws its bow along itself, and its foot taps.
    '16': [
      { kind: 'bob', where: { box: [-27, -6.5, 18, 48], soft: 3 }, by: [0.6, 2.1], seconds: 1 },
      { kind: 'bob', where: { box: [-27, 1, 45, 66], soft: 3 }, by: [0.6, 2.1], seconds: 1 },
      { kind: 'swing', where: { box: [7.5, 24, -2, 7.5], soft: 2 }, pivot: [7, 2], degrees: 9, seconds: 0.4, every: 1, oneWay: true },
    ],
  },

  look: {
    ...maphic.look,
    grainMm: 0.144, // a coarse grain's radius
    dustMm: 0.075, // a grain of dust's radius
    sheetRoomMm: 1.5, // the sheet the grains are drawn on reaches this far beyond the board
    sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'], // the coarse grains, one for each shade
    dust: ['#4C4843', '#56524C', '#605C55', '#6A655E'], // the dust, one for each shade
  },
};
