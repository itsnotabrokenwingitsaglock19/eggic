// Settings of the release named mmmooojjjiii: sixteen emoji traced in the
// same sand (src/mmmooojjjiii/pictures-data.js). Every note has two of
// them: one for the three columns left of the egg's middle line, one for
// the three right of it. A finger that plays a note calls that emoji: the
// sand takes its picture, beginning beside the finger and spreading outward
// slowly for as long as the note sounds, so that playing leaves the egg in
// several pictures at once and only a long hold brings one emoji whole. No sand is made or
// lost: every grain has a place in each of the sixteen pictures and flows
// from one to the next. How far the finger is from the middle line says
// how lively the sand is meanwhile, and a note held long makes the emoji
// do a gesture of its own while the rim's dust goes round the egg. A finger
// that slides sideways makes the sand shake hard inside the pictures and
// draws dust from the rim into their eyes and mouths.
// Nothing here is shown to a user except `title`. Values marked "stand-in"
// are starting points to be set by eye and ear on the phone.

export default {
  id: 'mmmooojjjiii',
  title: 'eggic',
  entry: 'mmmooojjjiii-main.js', // this release starts from its own file

  // The shop door is not built yet, and there is no shop address yet.
  shopLink: null,

  // The notes are where they are on the other eggs: the grid of the
  // gesture-tuned egg. The rows are the notes of the scale; the left column
  // plays the row's note alone, and each column to the right adds a second
  // note sounding with it, one scale step higher per column.
  surface: {
    kind: 'grid',
    columns: 6,
    across: 'harmony',
    centreAtFraction: 0.5,
  },

  voices: ['choir2', 'glass'],

  // One finger plays, two fingers tune, as on the gesture-tuned egg. This
  // egg opens in the major scale, where every row's note is there and so
  // every emoji can be called; a pinch brings the pentatonic, which has no
  // F and no B and so lacks their four emoji.
  tuning: {
    kind: 'gestures',
    scales: ['pentatonic', 'major'],
    registers: ['down one', 'normal'],
    start: { voice: 'choir2', scale: 'major', register: 'normal' },
    remember: true,
    slideMm: 6, // stand-in
    pinchMm: 7, // stand-in
  },

  // Which touches count (src/instrument.js). Two fingers tune only if both
  // began on the egg. One finger plays if it began on the egg, and also if
  // it began beside the egg and slid onto it.
  touch: { begins: 'egg', plays: 'anywhere' },

  // Nothing overridden: the instrument's own sound settings apply.
  sound: {},

  // The drone button (`hold` in the code): an unseen spot on the background,
  // to the lower left of the egg. A finger resting there catches the note
  // that is sounding, or the next one played, and keeps it going, a little
  // quieter, under whatever is played after. When the finger lifts, the
  // note fades out. Lengths are measured from the egg. As in lucasite.
  // While only the kept note sounds, the sand trembles; no emoji is called
  // and no gesture begins.
  hold: {
    kind: 'drone', // 'pedal' instead: every note that is left rings on and fades
    aboveBaseMm: 13, // the spot begins this far above the egg's base
    belowBaseMm: 7, // and ends this far below it, just above the icons
    edgeMm: 4, // a strip at the page's left edge is left free
    gapMm: 1.5, // it keeps this far from the egg's outline
    rightMm: 0, // it reaches right as far as the egg's axis
    level: 0.8, // how loud the kept note stays, as a share of how loud it was
    fadeSeconds: 1.5, // let go, it is all but gone after this long
    tails: 6, // for the pedal: how many notes may ring at once
  },

  // The grains (src/mmmooojjjiii/sand.js).
  sand: {
    seed: 7,
    shades: 4, // each grain has one of this many shades of its ground's colours
    opensOn: 'nodding', // the picture every visit opens on, and the broom brings back
    // A call: the picture spreads from the finger, beginning at the
    // picture's sand nearest the finger.
    call: {
      mmPerSecond: 12, // stand-in: how fast it spreads while its note sounds (the whole egg in three to four seconds)
      leastMm: 7, // stand-in: after the shortest tap it still spreads this far into the picture
    },
    // A grain that the call has reached flows to its new place.
    flow: {
      seconds: 0.8, // stand-in: how long it takes,
      uneven: 0.25, //   for each grain this share more or less
      coarseLaterSeconds: 0.3, // stand-in: the coarse grains (eyes and mouths) set out this much later
    },
    sweepSeconds: 1, // stand-in: the broom brings the opening picture back in about this long
    // The stream: the called picture's dust travels along rings round the
    // middle of its head.
    stream: {
      bandMm: 0.4, // how wide a ring is
      within: 0.97, // only the dust this near the head's middle streams, in head radii; ears, horns and the like lie still
      turnAt: 0.55, // the rings nearer than this go one way round, the outer ones the other; in head radii
      calmWithinMm: 3, // nearer the middle than this the rings turn no faster than here
      easeSeconds: 0.5, // how the stream rises and falls
    },
    // The long-hold gesture.
    gesture: {
      inSeconds: 0.5, // how it begins,
      outSeconds: 0.4, //   and comes to rest at the lift
    },
    rim: {
      mmPerSecond: 7, // stand-in: how fast the rim's dust goes round the egg during a gesture
    },
    trembleEverySeconds: 1 / 30, // the trembling is drawn anew this often
    // The rim lends its dust to the pictures during the surge of a
    // sideways slide: its grains fly in and settle beside the coarse
    // grains, so that eyes and mouths grow thicker, and fly back after.
    lend: {
      share: 0.4, // stand-in: at the full surge this share of the rim's dust is away
      riseSeconds: 0.4, // stand-in: how the call for it rises with the surge,
      fallSeconds: 0.7, //   and falls
      flightSeconds: 0.3, // stand-in: how long a grain flies, in and back
      besideMm: 0.3, // stand-in: how near its coarse grain it settles, usually
    },
  },

  // What the finger and the notes do (src/mmmooojjjiii/play.js).
  play: {
    // The two emoji of every note: left of the middle line, right of it.
    places: {
      c: ['melting', 'dizzy'],
      d: ['grin', 'tongue'],
      e: ['nodding', 'halo'],
      f: ['yum', 'sunglasses'],
      g: ['smirk', 'devil'],
      a: ['pleading', 'hearts'],
      b: ['drool', 'alien'],
      c2: ['rabbit', 'cat'],
    },
    // How fast the called emoji's sand streams, in millimetres a second:
    // beside the middle line, one column out, at the egg's edge. Stand-ins.
    streamMmPerSecond: [0, 3, 9],
    // A call is made once its note has sounded this long, or has ended with
    // no second finger down: the first of two fingers that tune calls nothing.
    callAfterSeconds: 0.05,
    longHoldSeconds: 2, // stand-in: once its emoji fills the egg, a note held this much longer begins the gesture
    trembleMm: [0.02, 0.07], // while a note sounds the sand trembles: for the lightest and the hardest press
    // The surge of a finger that slides sideways. All stand-ins.
    slide: {
      fromMmPerSecond: 6, // slower than this is no slide,
      fullMmPerSecond: 60, //   this fast is the full surge
      evenSeconds: 0.1, // the finger's speed is evened out over about this long
      riseSeconds: 0.12, // how the surge rises,
      calmSeconds: 0.5, //   and calms after the finger stops or lifts
      dustMm: 0.35, // at the full surge the dust shakes this far,
      coarseMm: 0.1, //   the coarse grains of eyes and mouths only this far
    },
  },

  // The gestures (src/mmmooojjjiii/gestures.js), one for every emoji.
  // Lengths are in head radii from the head's middle, u across and v up.
  // All of them are stand-ins. Where a part moves through sand that stays
  // (the glasses, the brows, the hearts), its edge fades over more than
  // one and a half times the way it moves, so that the sand does not pile
  // up in a line.
  gestures: {
    // It sinks into its puddle and rises again.
    melting: [{ kind: 'melt', by: 0.16, spread: 0.45, seconds: 3.2 }],
    // The spirals of its eyes go round, one each way.
    dizzy: [
      { kind: 'turn', where: { disc: [-0.38, 0.1, 0.34], soft: 0.05 }, perSecond: 170 },
      { kind: 'turn', where: { disc: [0.38, 0.1, 0.35], soft: 0.05 }, perSecond: -170 },
    ],
    // It shakes with laughter, its mouth opening wider.
    grin: [
      { kind: 'bounce', by: 0.04, seconds: 0.28 },
      { kind: 'swell', where: { disc: [0, -0.42, 0.74], soft: 0.1 }, by: 0.06, seconds: 0.56 },
    ],
    // Its tongue wags.
    tongue: [{ kind: 'swing', where: { box: [-0.3, 0.3, -1.12, -0.52], soft: 0.08 }, pivot: [0, -0.45], degrees: 16, seconds: 0.5 }],
    // It nods.
    nodding: [{ kind: 'nod', turn: 0.31, seconds: 1.5 }],
    // Its halo hovers and rocks.
    halo: [
      { kind: 'bob', where: { ring: [0, 0.8, 1, 0.26, 0.24], soft: 0.03 }, by: [0, 0.06], seconds: 1.8 },
      { kind: 'swing', where: { ring: [0, 0.8, 1, 0.26, 0.24], soft: 0.03 }, pivot: [0, 0.8], degrees: 5, seconds: 2.9 },
    ],
    // Its tongue licks along its lip and back.
    yum: [{ kind: 'swing', where: { disc: [0.62, -0.42, 0.25], soft: 0.06 }, pivot: [0, 0.02], degrees: -26, seconds: 1.3, oneWay: true }],
    // The glasses slide down its nose and are pushed back up.
    sunglasses: [{ kind: 'bob', where: { box: [-1.36, 1.36, -0.56, 0.82], soft: 0.36 }, by: [0, -0.11], seconds: 1.5, every: 2.4, oneWay: true }],
    // It leans to one side and the other, and its brows hop.
    smirk: [
      { kind: 'tilt', degrees: 5, seconds: 2.8 },
      { kind: 'bob', where: { box: [-1.05, -0.15, -0.02, 0.55], soft: 0.14 }, by: [0, 0.09], seconds: 0.4, every: 1.4, oneWay: true },
      { kind: 'bob', where: { box: [0.15, 1.05, -0.02, 0.55], soft: 0.14 }, by: [0, 0.09], seconds: 0.4, every: 1.4, oneWay: true },
    ],
    // Its horns wag, in turn.
    devil: [
      { kind: 'swing', where: { box: [-1.2, -0.6, 0.45, 1.2], beyond: 1, soft: 0.05 }, pivot: [-0.78, 0.68], degrees: -14, seconds: 0.45, every: 0.9, oneWay: true },
      { kind: 'swing', where: { box: [0.6, 1.2, 0.45, 1.2], beyond: 1, soft: 0.05 }, pivot: [0.78, 0.68], degrees: 14, seconds: 0.45, every: 0.9, delay: 0.45, oneWay: true },
    ],
    // It trembles, and its eyes well up.
    pleading: [
      { kind: 'tremble', by: 0.014, seconds: 0.13 },
      { kind: 'swell', where: { disc: [-0.32, 0, 0.3], soft: 0.08 }, by: 0.14, seconds: 2.2 },
      { kind: 'swell', where: { disc: [0.37, 0, 0.3], soft: 0.08 }, by: 0.14, seconds: 2.2 },
    ],
    // Its hearts beat.
    hearts: [
      { kind: 'beat', where: { disc: [-0.42, 0.12, 0.46], soft: 0.14 }, by: 0.2, seconds: 1 },
      { kind: 'beat', where: { disc: [0.42, 0.12, 0.46], soft: 0.14 }, by: 0.2, seconds: 1 },
    ],
    // The drool runs down and lets go.
    drool: [{ kind: 'drip', where: { box: [0.2, 0.5, -0.98, -0.5], soft: 0.05 }, by: 0.2, seconds: 1.7 }],
    // Its eyes blink.
    alien: [
      { kind: 'blink', where: { disc: [-0.45, -0.1, 0.42], soft: 0.06 }, shut: 0.85, seconds: 0.4, every: 2.2 },
      { kind: 'blink', where: { disc: [0.43, -0.1, 0.42], soft: 0.06 }, shut: 0.85, seconds: 0.4, every: 2.2 },
    ],
    // Its ears twitch, in turn.
    rabbit: [
      { kind: 'swing', where: { box: [-0.85, -0.2, 0.98, 1.9], soft: 0.08 }, pivot: [-0.5, 0.95], degrees: -10, seconds: 0.3, every: 1.5, oneWay: true },
      { kind: 'swing', where: { box: [0.2, 0.85, 0.98, 1.9], soft: 0.08 }, pivot: [0.5, 0.95], degrees: 10, seconds: 0.3, every: 1.5, delay: 0.75, oneWay: true },
    ],
    // Its whiskers twitch.
    cat: [
      { kind: 'swing', where: { box: [-1.25, -0.5, -0.28, 0.06], soft: 0.05 }, pivot: [-0.45, -0.08], degrees: 8, seconds: 0.24, every: 1.2 },
      { kind: 'swing', where: { box: [0.5, 1.25, -0.28, 0.06], soft: 0.05 }, pivot: [0.45, -0.08], degrees: -8, seconds: 0.24, every: 1.2 },
    ],
  },

  longestStepMs: 50, // a longer gap between two frames counts as this

  // What the long press on the background brings up (src/ui/hidden-ui.js):
  // the swap, which steps to the next ground, and the broom, which brings
  // the opening picture back. The shop door will sit beside them, 9 mm right of
  // the egg's axis; it is not built yet.
  hiddenUi: {
    belowBaseMm: 12, // the icons' centres, below the egg's base
    icons: [
      { name: 'swap', xMm: -9 },
      { name: 'broom', xMm: 0 },
    ],
    iconMm: 6,
    touchMm: 8, // the square around an icon that counts as touching it
    holdMs: 600, // stand-in: how long a press is long
    stillMm: 1.5, // stand-in: how far a still finger may wander
    stayMs: 4000, // stand-in: it closes after this long without touch
    fadeMs: 250,
    colour: '#8C8779', // stand-in
  },

  look: {
    kind: 'mmmooojjjiii',
    background: '#F6F4EE', // the page, the same under every ground. Stand-in
    grainMm: 0.144, // a coarse grain's radius
    dustMm: 0.075, // a grain of dust's radius
    sheetRoomMm: 1, // the sheet the grains are drawn on reaches this far beyond the egg
    rememberGround: true, // the ground is kept on the phone between visits
    // The grounds, in the order the swap steps through them; the first is
    // the one a new phone starts in. `sand` is the colours of the coarse
    // grains (the eyes and the mouths), `dust` those of the fine dust.
    // There are nine: the dark sand alone; two yellows, #FFE14A and
    // #FFCC33, each once as the egg under the dark sand and once as the
    // sand itself; and four with fire engine red (#CE2029) and a
    // high-visibility yellow (#DFFF00). Sand in a colour has every other
    // grain of dust a tenth deeper and its coarse grains an eighth deeper,
    // so that eyes and mouths show. Nothing is on black.
    grounds: [
      // Sand only: the egg has no colour of its own and is seen by its sand.
      {
        name: 'sand only',
        egg: null,
        sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'],
        dust: ['#4C4843', '#56524C', '#605C55', '#6A655E'],
      },
      // The dark sand on an egg in the first yellow.
      {
        name: 'dark sand on lemon yellow',
        egg: '#FFE14A',
        sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'],
        dust: ['#4C4843', '#56524C', '#605C55', '#6A655E'],
      },
      // Sand in the first yellow on the pale page: every other grain of
      // dust is a tenth deeper, and the coarse grains are an eighth deeper,
      // so that eyes and mouths show; the same yellow, no other colour.
      {
        name: 'lemon yellow sand',
        egg: null,
        sand: ['#E0C641', '#E0C641', '#E0C641', '#E0C641'],
        dust: ['#FFE14A', '#E6CB43', '#FFE14A', '#E6CB43'],
      },
      // The same two with the second, warmer yellow.
      {
        name: 'dark sand on warm yellow',
        egg: '#FFCC33',
        sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'],
        dust: ['#4C4843', '#56524C', '#605C55', '#6A655E'],
      },
      {
        name: 'warm yellow sand',
        egg: null,
        sand: ['#E0B42D', '#E0B42D', '#E0B42D', '#E0B42D'],
        dust: ['#FFCC33', '#E6B82E', '#FFCC33', '#E6B82E'],
      },
      // Red sand on the pale page.
      {
        name: 'red sand',
        egg: null,
        sand: ['#B51C24', '#B51C24', '#B51C24', '#B51C24'],
        dust: ['#CE2029', '#B91D25', '#CE2029', '#B91D25'],
      },
      // Sand in a third yellow, #FFD93B, on a red egg.
      {
        name: 'yellow sand on red',
        egg: '#CE2029',
        sand: ['#E0BF34', '#E0BF34', '#E0BF34', '#E0BF34'],
        dust: ['#FFD93B', '#E6C335', '#FFD93B', '#E6C335'],
      },
      // The red sand on an egg in the high-visibility yellow.
      {
        name: 'red sand on high-visibility yellow',
        egg: '#DFFF00',
        sand: ['#B51C24', '#B51C24', '#B51C24', '#B51C24'],
        dust: ['#CE2029', '#B91D25', '#CE2029', '#B91D25'],
      },
      // The dark sand on that egg.
      {
        name: 'dark sand on high-visibility yellow',
        egg: '#DFFF00',
        sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'],
        dust: ['#4C4843', '#56524C', '#605C55', '#6A655E'],
      },
    ],
  },
};
