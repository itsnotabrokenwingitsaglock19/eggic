// Settings of the release named yesmileeeyes: the face traced in sand of
// yesmileyes (src/yesmileyes/trace-data.js), played another way. Every
// visit opens on loose sand; the first touch gathers it into the face.
// After that the face looks at the finger: it turns towards it like a ball,
// further the further the finger is from its middle, and stays looking
// there when the finger lifts. While a note sounds, the sand of the face
// streams along the picture's own lines, so that the picture stays while
// every grain travels: a low note is one broad, slow current round the
// whole face, a high note many small, quick whirls round the eyes and the
// mouth. The columns to the right make the face nod by itself round the
// place it looks at, wider and quicker with every column. A long hold
// brings the dust of the egg's rim round the egg as well.
// Nothing here is shown to a user except `title`. Values marked "stand-in"
// are starting points to be set by eye and ear on the phone.

export default {
  id: 'yesmileeeyes',
  title: 'eggic',
  entry: 'yesmileeeyes-main.js', // this release starts from its own file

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

  // One finger plays, two fingers tune, as on the gesture-tuned egg.
  tuning: {
    kind: 'gestures',
    scales: ['pentatonic', 'major'],
    registers: ['down one', 'normal'],
    start: { voice: 'choir2', scale: 'pentatonic', register: 'normal' },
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
  // While only the kept note sounds, the sand goes on streaming and the
  // face stays looking where it was left.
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

  // How far inside the egg a place is, is worked out once on a net of
  // points this far apart, reaching this far beyond the outline
  // (src/surface/egg-distance.js).
  fieldStepMm: 0.5,
  fieldSideMm: 6,

  // The currents of the fine dust (src/yesmileeeyes/stream.js): the sand
  // streams like water circling in a lake whose depth is the picture.
  // Lengths are in face radii unless they say millimetres.
  stream: {
    grid: 96, // the lake is worked out on a net of this many squares each way,
    halfWidth: 1.08, //   reaching this far from the face's middle
    depthBlurCells: 1.5, // the picture is smoothed over this many squares to give the depth
    landBelow: 0.3, // where the sand is thinner than this share of the usual, there is land
    sweeps: 400, // how many times the net is gone over to find a current,
    overshoot: 1.85, //   each square going this much further than its neighbours ask
    levels: 8, // how many currents there are, from the broadest to the finest
    broad: 0.45, // the broadest current sees the picture blurred this much,
    fine: 0.06, //   the finest this much,
    surround: 1.6, //   each compared with the picture blurred this many times as much
    mmPerSecond: [3, 6], // stand-in: how fast the sand usually streams, in the broadest and in the finest current
    usualShare: 0.85, // "usually": this share of the grains are no faster
    fastest: 5, // no grain streams faster than this many times the usual
  },

  // The tracks of the coarse grains of the eyes and the mouth
  // (src/yesmileeeyes/tracks.js): they go round inside their own shapes.
  tracks: {
    togetherMm: 0.6, // grains nearer than this to each other belong to one shape
    fewest: 30, // a shape of fewer grains than this stays still
    netMm: 0.08, // how deep in its shape a grain lies is measured on a net this fine,
    blotMm: 0.24, //   each grain counting as a blot of this radius
    ringMm: 0.22, // the grains of one ring lie within this much of the same depth
    fewestInRing: 10, // a ring of fewer grains than this joins the ring outside it
    mmPerSecond: [2, 5], // stand-in: how fast the grains go round, for the lowest and the highest note
  },

  // The grains (src/yesmileeeyes/sand.js).
  sand: {
    seed: 7,
    shades: 4,
    streakFrom: 1.03, // sand further from the face's middle than this many face radii belongs to the streaks
    lagSeconds: [0.04, 0.16], // each grain follows with its own delay, between these two
    lagSteps: 16, // the delays come in this many steps
    stillMm: 0.004, // nearer than this to its place, a grain has arrived
    looseInsideMm: 0.6, // the loose sand of the start lies at least this far inside the outline
    mostTurn: 0.46, // the face never turns further than this (the sine of the angle), or the sand would fold over itself
    wake: {
      mmPerSecond: 45, // the first touch spreads over the loose sand from the finger at this speed,
      slower: 3, //   the grains follow this many times as slowly as usual,
      settleSeconds: 0.9, //   and the face is whole this long after the touch has passed the whole egg
    },
    sweep: { seconds: 1.5, slower: 3, shakeMm: 0.12 }, // the broom: the grains follow this many times as slowly, trembling, for this long
    trembleMm: [0.02, 0.07], // while a note sounds the sand trembles: for the lightest and the hardest press
    trembleEverySeconds: 1 / 30, // the trembling is drawn anew this often
  },

  // What the finger and the notes do (src/yesmileeeyes/play.js).
  play: {
    look: {
      degrees: 25, // stand-in: the furthest the face turns towards the finger,
      reachMm: 20, //   which it does when the finger is this far from the face's middle;
      middleMm: 3, //   a finger nearer the middle than this straightens it
      followSeconds: 0.1, // how quickly the look is judged to follow, for its speed below
    },
    stream: {
      riseSeconds: 0.7, // how the stream rises when the finger rests,
      fallSeconds: 0.9, //   and how it slows to a stop at the lift
      calmFrom: 0.25, // the stream begins to calm when the face turns faster than this (sine of the angle a second),
      calmAt: 1.1, //   and stands still when it turns this fast
      sideMm: 2, // the finger must be this far to one side of the face's middle to set the direction,
      turnSeconds: 0.6, //   and the flow turns round in about this time
    },
    // The columns: the left one leaves the face still; in each column to
    // the right it nods by itself round the place it looks at.
    bob: {
      degrees: [5, 11], // stand-in: how far each way, in the second column and in the last
      seconds: [1.5, 0.8], // stand-in: how long one nod takes, in the second column and in the last
      inSeconds: 0.4, // how it begins,
      outSeconds: 0.5, //   and ends
      streakSwing: 0.05, // the streaks beside the face swing with it, by this share of the face's radius for the widest nod
    },
    streaks: {
      fast: 0.9, // the streaks are drawn out when the face turns faster than this (sine of the angle a second),
      staySeconds: 0.35, //   and fall loose this long after it last did
      turnSeconds: 0.12, // how quickly they come round behind a new direction
    },
    longHoldSeconds: 3, // stand-in: a note held this long brings the rim's dust round the egg
    rim: {
      mmPerSecond: 7, // stand-in: how fast the rim's dust goes round along the outline
      inSeconds: 1.2, // how it starts,
      outSeconds: 1.5, //   and comes to rest
    },
  },

  longestStepMs: 50, // a longer gap between two frames counts as this

  // What the long press on the background brings up (src/ui/hidden-ui.js):
  // the swap, which steps to the next ground, and the broom, which spreads
  // the sand loose again. The shop door will sit beside them, 9 mm right of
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
    kind: 'yesmileeeyes',
    background: '#F6F4EE', // the page, the same under every ground. Stand-in
    grainMm: 0.144, // a coarse grain's radius
    dustMm: 0.075, // a grain of dust's radius
    sheetRoomMm: 1, // the sheet the grains are drawn on reaches this far beyond the egg
    rememberGround: true, // the ground is kept on the phone between visits
    tintSeconds: 0.35, // how quickly the egg takes a new note's tint
    firstTint: 'c', // the tint before any note has been played
    // The grounds, in the order the swap steps through them; the first is
    // the one a new phone starts in. `sand` is the colours of the coarse
    // grains (the eyes and the mouth), `dust` those of the fine dust: a
    // little nearer to the ground's own colour. All of them are stand-ins,
    // taken over from eighteen.
    grounds: [
      // Sand only: the egg has no colour of its own and is seen by its sand.
      {
        name: 'sand only',
        egg: null,
        sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'],
        dust: ['#4C4843', '#56524C', '#605C55', '#6A655E'],
      },
      // Gold dust on black, as in Japanese lacquer work.
      {
        name: 'gold dust on black',
        egg: '#100F0E',
        sand: ['#E6BF55', '#D4A63A', '#F1D47C', '#C0902C'],
        dust: ['#B5933D', '#A5802B', '#BFA255', '#967023'],
      },
      // The egg takes a pale tint from the note of the row, and keeps it
      // after the finger lifts.
      {
        name: 'tint',
        sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'],
        dust: ['#4C4843', '#56524C', '#605C55', '#6A655E'],
        tints: { c: '#F3EAD8', d: '#F3E2D6', e: '#E6ECD8', f: '#DCEBE2', g: '#DBE9EA', a: '#E3E0EF', b: '#ECDFEC', c2: '#F1DFE4' },
      },
    ],
  },
};
