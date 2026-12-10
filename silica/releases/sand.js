// Settings of the release named silica, built into the folder `silica`: the
// egg's outline filled with sand, which fingers push around. In the code it
// goes by its working label, "the sand egg", and the id `sand`. Nothing
// here is shown to a user except `title`.
//
// Values marked "stand-in" are starting points to be set by eye and ear on
// the phone.

export default {
  id: 'sand',
  title: 'eggic',
  entry: 'sand-main.js', // this release starts from its own file

  // The shop door is not built yet, and there is no shop address yet.
  shopLink: null,

  // Its voices, in the order the voice gesture steps through them. Their
  // note files go into the release's folder.
  voices: ['choir2', 'glass'],

  // The notes lie where the egg was at the start, on the grid of the
  // gesture-tuned egg: the rows are the notes of the scale; the left
  // column plays the row's note alone, and each column to the right adds a
  // second note sounding with it, one scale step higher per column.
  surface: {
    kind: 'grid',
    columns: 6,
    across: 'harmony',
    // Where the middle of the egg sits, as a fraction of the visible page's
    // height.
    centreAtFraction: 0.5,
  },

  // One finger plays and pushes sand; two fingers tune and push none (see
  // src/tuning/gestures.js). The same gestures as the gesture-tuned egg's.
  tuning: {
    kind: 'gestures',
    scales: ['pentatonic', 'major'],
    // The harmony reaches one octave above the rows and there are three
    // octaves of notes, so the register gesture has two positions.
    registers: ['down one', 'normal'],
    start: { voice: 'choir2', scale: 'pentatonic', register: 'normal' },
    remember: true, // the tuning is kept on the phone between visits
    slideMm: 6, // stand-in: how far two fingers slide before it counts
    pinchMm: 7, // stand-in: how much a pinch or spread must change
  },

  // Nothing overridden: the instrument's own sound settings apply.
  sound: {},

  // The drone button (`hold` in the code): an unseen spot on the background,
  // to the lower left of the egg. A finger resting there catches the note
  // that is sounding, or the next one played, and keeps it going, a little
  // quieter, under whatever is played after. When the finger lifts, the
  // note fades out. Lengths are measured from the egg. As in lucasite.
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

  sand: {
    // The field the sand can move in, centred on the egg. It is larger than
    // the screens of the test phones; sand cannot leave it.
    widthMm: 72,
    heightMm: 160,
    cellMm: 0.25, // the sand's depth is kept every quarter of a millimetre
    depthMm: 1.0, // stand-in: how deep the sand lies in the egg
    edgeMm: 0.15, // its depth right at the outline
    edgeSlope: 0.6, // how steeply it rises from the outline to full depth
    reposeSlope: 0.65, // sand steeper than this slides (about 33 degrees)
    stillMm: 0.0005, // movement smaller than this counts as lying still
    slumpPasses: 6, // how much sliding is worked out per frame
    // Stand-ins: how long the sand waits after a finger lands before it
    // moves, and how far the finger may travel before the wait ends early.
    // A second finger that lands meanwhile begins a tuning gesture, and
    // the first has left no mark (src/sand/fingers.js).
    land: { waitMs: 80, travelMm: 3 },

    // What a finger does to the sand. All stand-ins.
    finger: {
      radiusMm: 3, // the groove is twice this wide
      flatPart: 0.7, // the share of the radius where the sand is cleared
      floorMm: 0.02, // what is left under the finger: a few grains
      rimMm: 1.5, // how far the cleared floor rises towards the rim
      forward: 0.15, // how much the sand is carried ahead instead of aside
      spread: 0.5, // how far its way is turned to either side, in radians
      throwMm: 0.5, // how far beyond the rim the sand lands
    },
  },

  // What the long press on the background brings up (src/ui/hidden-ui.js).
  // The shop door will sit beside the broom, 9 mm to the right of the egg's
  // axis; it is not built yet.
  hiddenUi: {
    belowBaseMm: 12, // the icons' centres, below the egg's base
    icons: [{ name: 'broom', xMm: -9 }], // the broom puts the sand back
    iconMm: 6,
    touchMm: 8, // the square around an icon that counts as touching it
    holdMs: 600, // stand-in: how long a press is long
    stillMm: 1.5, // stand-in: how far a still finger may wander
    stayMs: 4000, // stand-in: it closes after this long without touch
    fadeMs: 250,
    colour: '#7A6F5C', // stand-in
  },

  // What the broom does: the grains tremble, then the sand settles back
  // into the egg's shape. All stand-ins.
  reset: {
    trembleMs: 250,
    settleMs: 750,
    trembleTexels: 2, // how far the grains jump while they tremble
    blurPasses: 2, // how fast the grooves and ridges blur while settling
  },

  look: {
    kind: 'sand',
    background: '#FBFAF6', // nearly white with a trace of cream; stand-in
    sand: '#D9C8A5', // a brown-tinted cream; stand-in
    texelsPerCell: 3, // each cell of the sand is drawn as 3 x 3 squares
    // The grains. All stand-ins.
    grains: {
      seed: 20261111,
      grainMm: 0.25,
      domeMm: 0.09, // how far a grain stands up from the sand around it
      // How light or dark single grains are, as a share of the sand colour.
      shades: { from: 0.9, to: 1.07, dark: 0.7, darkShare: 0.07, bright: 1.14, brightShare: 0.05 },
      // The depth of sand at which a grain first shows. Thinner sand shows
      // as scattered grains.
      firstShowsMm: { from: 0.01, to: 0.12 },
    },
    // The light. All stand-ins.
    light: {
      fromDeg: 125, // from the upper left (0 is from the right, 90 from above)
      heightDeg: 38, // how high the light stands over the sand
      shadowReachMm: [0.35, 0.9], // how far from a ridge its shadow is looked for
      shadowSoftMm: 0.35, // how soft the shadow's edge is
    },
    shading: {
      ambient: 0.35, // light that reaches every slope
      darkest: 0.6,
      lightest: 1.16,
      sandShadow: 0.24, // how dark a ridge's shadow is on sand
      groundShadow: 0.16, // and on the background
    },
  },
};
