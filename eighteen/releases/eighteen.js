// Settings of the release named eighteen: sand on the egg that gathers into
// figures of E8, a shape in eight dimensions (src/eighteen/e8.js). Each
// spot of the egg has its own figure. The sand has two sizes, coarse grains
// and fine dust. A held note gathers the figure, tightens it, makes the
// sand tremble, and in a long hold lets dust creep from heap to heap; in a
// very long hold the heaps pack into crowns.
// Nothing here is shown to a user except `title`. Values marked "stand-in"
// are starting points to be set by eye and ear on the phone.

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
    // the nearest; and how many coarse grains lie on each square millimetre
    // of it.
    heap: { smallestMm: 0.13, growMm: 0.95, power: 1.6, grainsPerMm2: 32 },
    // The skirt of fine dust round a heap.
    skirt: {
      reach: 0.9, // it reaches this many heap radii beyond the heap's edge,
      power: 1.6, //   thinning outward: the higher, the more of it lies close to the heap
      dustPerMm2: 13, // grains of dust on each square millimetre of that ground
      fromHeapMm: 0.3, // heaps smaller than this have no skirt;
      softHeapMm: 0.15, //   those this much larger have it in full
    },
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
      dustPerMm2: 115, // the echoes are made of dust: this many grains on each square millimetre
      startSeconds: 0.5, // while a note is held the echoes arrive one step at a time:
      everySeconds: 0.35, //   step k after startSeconds + k * everySeconds,
      fadeSeconds: 0.3, //   over this long
    },
    // The links: E8's own, from each point to its 12 nearest neighbours in
    // its shape. In a long hold the dust creeps along them from both ends.
    links: {
      longestMm: 6, // only between heaps no further apart than this,
      shortestFreeMm: 0.5, //   with at least this much open ground between their skirts,
      fromHeapMm: 0.35, //   and both at least this large;
      softHeapMm: 0.1, //   those this much larger have their links in full
      startSeconds: 3, // a link starts to grow when the note has been held this long,
      laterPerMm: 0.25, //   a longer link this much later for each millimetre of its length,
      growSeconds: 2.4, //   and is complete after this long
      widthMm: 0.09, // the dust lies this far to either side of the line
      dustPerMm: 7.5, // grains of dust on each millimetre of it
    },
  },

  // The sand (src/eighteen/sand.js). Two sizes: the coarse grains make the
  // heaps; the fine dust makes the skirts, the echoes and the links.
  sand: {
    grains: 7600, // the coarse grains
    dust: 20000, // the grains of fine dust: the first thing to lower if a phone draws too slowly
    seed: 12345, // the sand lies the same at every start
    shades: 4,
    mostInPlaces: 0.995, // the share of each size the figure's places may hold between them
    letGoPerSecond: 20.8, // how quickly a place with too much sand lets grains go
    restSeconds: [1.5, 3.5], // a grain that is let go rests where it lies between these two, unless it is taken; then it is swept away
    // How many loose grains the places take in a second, between them
    // (perSecond) and one place at most (eachPerSecond). The places are
    // served in the order `stride`, which shares no factor with their number.
    taken: {
      grains: { perSecond: 12600, eachPerSecond: 180, stride: 77 },
      dust: { perSecond: 36000, eachPerSecond: 260, stride: 143 },
    },
    netMm: 1.5, // the squares of the net the loose grains are sorted into
    // A grain that has a place hops to it: each hop about lengthMm long,
    // taking `seconds`, then a wait between the two waitSeconds; `wander`
    // is how far a hop may point away from its goal, in radians.
    hop: {
      grains: { lengthMm: 0.95, seconds: 0.07, waitSeconds: [0.02, 0.09], wander: 0.4 },
      dust: { lengthMm: 0.6, seconds: 0.06, waitSeconds: [0.03, 0.16], wander: 0.6 },
      wanderFromMm: 2.5, // nearer to its goal than this, a hop points straighter
      longerPerMm: 0.25, // a grain with far to go hops further: this much more for each millimetre still to go,
      longest: 4, //   up to this many times as far, and takes the square root of that as many times as long
      nearMm: 0.25, // nearer than this, the grain is in its place
      firstWaitSeconds: 0.12, // a grain that has just been taken waits up to this long before its first hop
    },
    settlePerSecond: 16, // how quickly a grain in its place settles on its own spot
    stillMm: 0.004, // nearer than this to its spot, it has arrived
    // Loose sand dances while a note sounds: little at the heaps (calmMm),
    // more where the ground is lively, further than liveWithinMm from any
    // heap (grainsMm and dustMm more).
    dance: {
      calmMm: 0.12,
      grainsMm: 0.45,
      dustMm: 0.7,
      liveWithinMm: 3,
      netMm: 1, // the squares of the net the ground's liveliness is kept in,
      everyFrames: 2, //   worked out anew every so many frames
      seconds: 0.06, // a hop of the dance takes this long,
      waitSeconds: [0.03, 0.14], //   and the wait before the next is between these two
      atTouch: 0.6, // at the touch the dance is this much of what it is when fully held
    },
    // The rim: sand lying along the egg's outline. Some of the dust is
    // kept for it and goes there as soon as the note reaches it. In a long
    // hold, the loose sand that no place has taken is swept there as well.
    rim: {
      keptDust: 2500, // the grains of dust kept for the rim: those that start nearest to it
      nearestMm: 0.12, // the rim lies from this far inside the outline
      widthMm: 1.6, //   to this much further in,
      power: 1.8, //   most of it close to the outline
      sweepMm: 0.8, // how far a hop takes a grain outward on lively ground,
      calmShare: 0.4, //   and this much of that at a heap
      sweepFromSeconds: 2.5, // other loose sand is swept only when the note has been held this long,
      sweepOverSeconds: 3, //   in full this much later
      arrivedMm: 0.05, // nearer than this to its spot in the rim, a grain has arrived
    },
    // A grain in its place trembles: in the middle of a heap stillShare of
    // the full trembling, at its rim all of it; dust trembles dustMore
    // times as much. A press harder than hardFrom throws grains out of the
    // rims of the heaps: each grain of a rim throwPerSecond times a second
    // (the lightest such press, the hardest), throwMm and throwRadii heap
    // radii far, and it hops back.
    pile: {
      stillShare: 0.25,
      dustMore: 1.25,
      hardFrom: 0.4,
      throwPerSecond: [0.3, 2.6],
      throwAtTouch: 0.3, // at the touch, this much of the throwing when fully held
      throwMm: 0.15,
      throwRadii: [0.35, 1.5],
      throwSpread: 0.6, // how far to either side of straight out, in radians
      throwSeconds: 0.07, // a throw takes this long,
      throwSecondsPerMm: 0.04, //   and this much longer for each millimetre
      backWaitSeconds: [0.05, 0.17], // it lies between these two before it hops back
    },
    // The note spreads over the egg from the finger: sand it has not
    // reached lies still, and places it has not reached take no sand.
    spread: {
      mmPerSecond: 45,
      softMm: 3, // a place this far behind the front wants all its sand
      wholeEggMm: 80, // when it has come this far it has passed the whole egg
    },
    // The trembling passes outward from the finger in rings.
    rings: {
      everyMm: 16, // from one ring to the next
      seconds: 1.8, // a ring passes a spot this often
      least: 0.3, // between two rings the sand trembles this much of the usual,
      most: 1.7, //   in a ring this much
    },
    // The crowns: when the note of one spot has been held very long, each
    // heap packs into a crown. A share of its grains stays in the middle
    // as a core; the others take sites round it, laid out the way balls
    // pack on a table. A new touch, or a slide to another spot, lets the
    // crowns fall back into heaps. All stand-ins.
    crown: {
      fromSeconds: 5, // the heap at the finger begins when the note has been held this long,
      mmPerSecond: 14, //   those further away later: the order spreads from the finger at this speed,
      growSeconds: 1.6, //   and a heap takes this long to turn into a crown
      spacingMm: 0.34, // from one site to the next
      coreShare: 0.5, // this share of a heap's grains stays in the core,
      coreRadius: 0.62, //   which is drawn in to this share of the heap's width
      coreGapMm: 0.22, // the bare ground between the core and the first sites
      reach: 1.9, // a crown is this many times as wide as its heap: as wide as the heap with its skirt,
      gapMm: 0.2, //   but stops this far short of half-way to the next heap,
      neighbourFromMm: 0.3, //   counting heaps at least this large,
      leastMm: 0.36, //   and is never smaller than this,
      widestMm: 3.6, //   nor larger than this
      oneSpotMm: 1.3, // heaps nearer to each other than this make one crown between them
      haloMm: 0.35, // the skirt of dust lies in a band this wide round the crown
      calm: 0.8, // the grains of a crown tremble this much less than those of a loose heap,
      throwsBelow: 0.05, //   and a heap throws grains only until it has turned this far into a crown
      everyFrames: 10, // the crowns are laid out anew every so many frames, as sand still comes and goes
    },
    landSeconds: 0.3, // when the note ends, hops and trembling die away over this long
    // While a note is held:
    held: {
      seconds: 3, // the changes below are complete after this long
      tighten: 0.18, // the heaps draw in by this share of their width,
      more: 0.3, //   and want this much more sand, so that the loose grains are taken up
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
    grainMm: 0.144, // a coarse grain's radius
    dustMm: 0.075, // a grain of dust's radius
    sheetRoomMm: 1, // the sheet the grains are drawn on reaches this far beyond the egg
    rememberGround: true, // the ground is kept on the phone between visits
    tintSeconds: 0.35, // how quickly the egg takes a new note's tint
    firstTint: 'c', // the tint before any note has been played
    // The grounds, in the order the swap steps through them; the first is
    // the one a new phone starts in. `sand` is the colours of the coarse
    // grains, `dust` those of the fine dust: a little nearer to the ground's
    // own colour, so that the heaps lead. All colours are stand-ins.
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
