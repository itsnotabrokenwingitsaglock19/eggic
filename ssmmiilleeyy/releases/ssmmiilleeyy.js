// Settings of the release named ssmmiilleeyy: the face traced in sand of
// yesmileyes (src/yesmileyes/trace-data.js), as sand that a finger pushes
// about. Every visit opens on the finished face. A finger that moves
// pushes the sand aside, anywhere on the page, and leaves a groove with
// the sand heaped along it; a note sounds only while the finger is over
// the egg. While a note sounds the sand trembles where that note's current
// runs, and in the columns to the right it drifts slowly along it, so that
// a groove is wound into the current. A finger that rests on one spot
// calls the sand back: it hops home, first where the note shakes most, the
// eyes and the mouth last, and after about five seconds the face is whole
// again. Then, for as long as the finger stays, the face nods, its sand
// streams and the dust of the egg's rim goes round the egg.
// Nothing here is shown to a user except `title`. Values marked "stand-in"
// are starting points to be set by eye and ear on the phone.

export default {
  id: 'ssmmiilleeyy',
  title: 'eggic',
  entry: 'ssmmiilleeyy-main.js', // this release starts from its own file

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

  // Which touches count (src/instrument.js). As on the sand egg: a touch
  // plays wherever it began, while it is over the egg, and any two fingers
  // tune, since the sand may lie anywhere on the page.
  touch: { begins: 'anywhere' },

  // Nothing overridden: the instrument's own sound settings apply.
  sound: {},

  // The drone button (`hold` in the code): an unseen spot on the background,
  // to the lower left of the egg. A finger resting there catches the note
  // that is sounding, or the next one played, and keeps it going, a little
  // quieter, under whatever is played after. When the finger lifts, the
  // note fades out. Lengths are measured from the egg. As in lucasite.
  // That finger pushes no sand. While only the kept note sounds, the sand
  // goes on trembling and drifting, and nothing calls it back.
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

  // The currents of the fine dust (src/yesmileeeyes/stream.js), as in
  // yesmileeeyes: the sand streams like water circling in a lake whose
  // depth is the picture. Lengths are in face radii unless they say
  // millimetres.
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
  // (src/yesmileeeyes/tracks.js), as in yesmileeeyes: they go round inside
  // their own shapes.
  tracks: {
    togetherMm: 0.6, // grains nearer than this to each other belong to one shape
    fewest: 30, // a shape of fewer grains than this stays still
    netMm: 0.08, // how deep in its shape a grain lies is measured on a net this fine,
    blotMm: 0.24, //   each grain counting as a blot of this radius
    ringMm: 0.22, // the grains of one ring lie within this much of the same depth
    fewestInRing: 10, // a ring of fewer grains than this joins the ring outside it
    mmPerSecond: [2, 5], // stand-in: how fast the grains go round, for the lowest and the highest note
  },

  // The grains (src/ssmmiilleeyy/sand.js).
  sand: {
    seed: 7,
    shades: 4,
    streakFrom: 1.03, // sand further from the face's middle than this many face radii belongs to the streaks
    lagSeconds: [0.04, 0.16], // when the face nods, each grain follows with its own delay, between these two
    lagSteps: 16, // the delays come in this many steps
    mostTurn: 0.46, // the face never turns further than this (the sine of the angle), or the sand would fold over itself
    awayMm: 0.01, // a grain further than this from its place counts as pushed away

    // What a finger does to the sand. All stand-ins.
    plough: {
      radiusMm: 3, // the groove is twice this wide
      dentMm: 1.4, // where a finger lands it clears only this far round itself,
      growMm: 4, //   and the groove is at its full width once the finger has travelled this far
      heapMm: 1.4, // the sand that is pushed aside lands within this far beyond the groove's edge,
      heapPower: 2, //   most of it near the edge: the higher this is, the nearer
      leftShare: 0.04, // this share of the grains slips under the finger and stays in the groove
      edgeMm: 0.5, // no grain is pushed nearer than this to the edge of the page
    },
    // How long the sand waits after a finger lands before it moves, and
    // how far the finger may travel before the wait ends early. A second
    // finger that lands meanwhile begins a tuning gesture, and the first
    // has left no mark (src/sand/fingers.js). As on the sand egg.
    land: { waitMs: 80, travelMm: 3 },

    // The trembling while a note sounds.
    trembleMm: [0.03, 0.1], // stand-in: where the note's current is fastest, for the lightest and the hardest press
    trembleFloor: 0.2, // where the current stands still the sand trembles this share of that
    coarseShare: 0.5, // the coarse grains of the eyes and the mouth tremble this share of it
    livelyAt: 1.6, // a grain trembles in full where the current is this many times as fast as usual
    livelyEverySeconds: 0.2, // where the current runs is looked up anew for every grain this often
    trembleEverySeconds: 1 / 30, // the trembling is drawn anew this often

    // The way home, when a resting finger calls the sand back.
    home: {
      leaveShare: 0.72, // the grains set out during this share of the time, in their order,
      coarseFrom: 0.8, //   the coarse grains of the eyes and the mouth in the last part of it, from this share on
      mmPerSecond: 30, // a grain goes home at about this speed,
      leastSeconds: 0.3, //   taking no less than this
      hopMm: 4, // in hops of about this length,
      mostHops: 6, //   no more of them than this,
      hopShare: 0.7, //   each taking this share of its time, the rest a pause
      shakeMm: 0.1, // a grain on its way trembles this much more
    },
    // The broom: every grain goes back to its place in the traced picture.
    sweep: { seconds: 1, shakeMm: 0.12 },
  },

  // What the finger and the notes do (src/ssmmiilleeyy/play.js).
  play: {
    // The columns: the left one leaves the sand where it is; in each column
    // to the right it drifts further along the note's current.
    drift: {
      most: 0.3, // stand-in: in the last column, this share of the full stream
      riseSeconds: 0.7, // how the drift and the stream rise,
      fallSeconds: 0.9, //   and how they slow to a stop
      sideMm: 2, // the finger must be this far to one side of the face's middle to set the direction,
      turnSeconds: 0.6, //   and the flow turns round in about this time
    },
    // The resting finger.
    rest: {
      stillMm: 2.5, // stand-in: a finger that stays within this far of where it came to rest is resting
      homeAfterSeconds: 1, // stand-in: after this long the sand sets out for home,
      homeBySeconds: 4.6, //   all of it is there by this time,
      leastHomeSeconds: 0.4, //   taking no less than this, however late it was called,
      wholeSeconds: 5, // stand-in: and from this time the face nods and its sand streams in full
    },
    // The nod of the whole face, as in yesmileyes.
    nod: {
      degrees: 18, // the face turns like a ball, this far each way,
      seconds: 1.5, //   once in this time
      inSeconds: 0.4, // how the nod begins,
      outSeconds: 0.5, //   and how it ends
      streakSwing: 0.05, // the streaks beside the face swing with the nod, by this share of the face's radius
    },
    rim: {
      mmPerSecond: 7, // stand-in: how fast the rim's dust goes round along the outline
      inSeconds: 1.2, // how it starts,
      outSeconds: 1.5, //   and comes to rest
    },
  },

  longestStepMs: 50, // a longer gap between two frames counts as this

  // What the long press on the background brings up (src/ui/hidden-ui.js):
  // the swap, which steps to the next ground, and the broom, which puts
  // the face back. The shop door will sit beside them, 9 mm right of the
  // egg's axis; it is not built yet.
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
    kind: 'ssmmiilleeyy',
    background: '#F6F4EE', // the page, the same under every ground. Stand-in
    grainMm: 0.144, // a coarse grain's radius
    dustMm: 0.075, // a grain of dust's radius
    boxRoomMm: 1, // the part of the page that is drawn anew reaches this far beyond the outermost grain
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
