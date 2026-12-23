// Settings of the release named eighteen: sand on the egg that gathers into
// figures of E8, a shape in eight dimensions (src/eighteen/e8.js). Each
// spot of the egg has its own figure. A held note gathers the figure,
// tightens it and makes the sand tremble. Nothing here is shown to a user
// except `title`. Values marked "stand-in" are starting points to be set by
// eye and ear on the phone.

const GOLDEN = (1 + Math.sqrt(5)) / 2;

export default {
  id: 'eighteen',
  title: 'eggic',
  entry: 'eighteen-main.js', // this release starts from its own file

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
  // note fades out. Lengths are measured from the egg. As in lucasite. The
  // sand shows nothing of its own for it: while only the kept note sounds,
  // the sand stays in that note's figure and trembles.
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

  // The figure (src/eighteen/figure.js). Lengths are millimetres.
  figure: {
    centreHeightMm: 26, // the figure's middle, above the egg's base
    fill: 0.93, // the figure's outermost points come this share of the way to the egg's outline
    tenFold: 'inner', // the row's note tilts the inner shape; the column tilts the outer one
    octaveDeg: 150, // an octave up the egg tilts the ten-fold shape half of this: short of a full return, so the top row differs from the bottom one
    columnDeg: 13, // each column tilts the six-fold shape this much further
    // A heap's radius: smallestMm for the farthest point, growMm more for
    // the nearest; and how much sand lies on each square millimetre of it.
    heap: { smallestMm: 0.13, growMm: 0.95, power: 1.6, grainsPerMm2: 32 },
    // A touch sees only the nearest points; holding the note sees deeper,
    // down to the farthest after `seconds`.
    gather: { fromNear: 0.72, softNear: 0.12, seconds: 2.6 },
    echoes: {
      steps: 7, // how many times a heap is repeated outward
      ratio: GOLDEN ** 0.25, // each echo is this many times as far from the middle as the last
      first: 0.62, // the echoes' size, as a share of the heap's:
      each: 0.86, //   first * each, first * each * each, and so on
      smallestMm: 0.14,
      fromHeapMm: 0.4, // heaps smaller than this have no echoes;
      softHeapMm: 0.1, //   those this much larger have them in full
      groundHeapMm: 0.3, // heaps at least this large keep the ground round them clear of echoes,
      clearMm: 0.95, //   this far from their edge;
      softClearMm: 0.3, //   an echo this much further off is there in full
      outermost: 0.985, // no echo lies beyond this share of the way to the egg's outline
      startSeconds: 0.5, // while a note is held the echoes arrive one step at a time:
      everySeconds: 0.35, //   step k after startSeconds + k * everySeconds,
      fadeSeconds: 0.3, //   over this long
    },
  },

  // The sand (src/eighteen/sand.js).
  sand: {
    grains: 7600, // the first thing to lower if a phone draws too slowly
    seed: 12345, // the sand lies the same at every start
    shades: 4,
    mostInHeaps: 0.995, // the share of the sand the heaps may hold between them
    slowestPerSecond: 5, // how quickly a grain goes to its place: between these two
    quickestPerSecond: 12,
    letGoPerSecond: 20.8, // how quickly a heap with too much sand lets grains go
    takenPerSecond: 12600, // how many loose grains the heaps take in a second, between them,
    takenPerHeapPerSecond: 180, //   and one heap at most
    stride: 77, // the heaps are served in this order; it shares no factor with their number
    netMm: 1.5, // the squares of the net the loose grains are sorted into
    looseWanderMm: 0.05, // how far a loose grain may wander in a thirtieth of a second while a note sounds
    stillMm: 0.004, // a grain nearer than this to its place has arrived
    // While a note is held:
    held: {
      seconds: 3, // the changes below are complete after this long
      tighten: 0.18, // the heaps draw in by this share of their width,
      more: 0.3, //   and want this much more sand, so that the loose sand is taken up
      shakeMm: [0.03, 0.1], // the trembling, at the touch and when fully held,
      press: [0.4, 2], //   times this for the lightest and the hardest press
      pulse: 0.16, // with the vibrato at its fullest, the heaps breathe in and out by this share
    },
    // The broom: the sand goes back to where it lay at the start.
    reset: { seconds: 1.5, perSecond: 6, shakeMm: 0.12 }, // after `seconds` a grain is within a hundredth of a millimetre, and is put exactly there
  },

  // How quickly the figure turns towards a new spot's: a share of the way,
  // every second. Stand-in.
  turnPerSecond: 7,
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
    kind: 'eighteen',
    background: '#F6F4EE', // the page, the same under every ground. Stand-in
    grainMm: 0.144, // a grain's radius
    sheetRoomMm: 1, // the sheet the grains are drawn on reaches this far beyond the egg
    rememberGround: true, // the ground is kept on the phone between visits
    tintSeconds: 0.35, // how quickly the egg takes a new note's tint
    firstTint: 'c', // the tint before any note has been played
    // The grounds, in the order the swap steps through them; the first is
    // the one a new phone starts in. All colours are stand-ins.
    grounds: [
      // Sand only: the egg has no colour of its own and is seen by its sand;
      // a rim of fine dust keeps its edge.
      { name: 'sand only', egg: null, rim: true, sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'] },
      // Gold dust on black, as in Japanese lacquer work.
      { name: 'gold dust on black', egg: '#100F0E', rim: false, sand: ['#E6BF55', '#D4A63A', '#F1D47C', '#C0902C'] },
      // The egg takes a pale tint from the note of the row, and keeps it
      // after the finger lifts.
      {
        name: 'tint',
        rim: false,
        sand: ['#22201D', '#2E2B28', '#3A3733', '#46423E'],
        tints: { c: '#F3EAD8', d: '#F3E2D6', e: '#E6ECD8', f: '#DCEBE2', g: '#DBE9EA', a: '#E3E0EF', b: '#ECDFEC', c2: '#F1DFE4' },
      },
    ],
    // The rim of fine dust of the 'sand only' ground: grains scattered from
    // nearestMm to nearestMm + widthMm inside the outline, most of them close
    // to it; each drawn `fine` times the size of a grain of sand.
    rim: { grains: 1500, seed: 5, shades: 4, nearestMm: 0.12, widthMm: 1.1, power: 1.6, fine: 0.62 },
  },
};
