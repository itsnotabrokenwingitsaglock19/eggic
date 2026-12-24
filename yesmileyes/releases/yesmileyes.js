// Settings of the release named yesmileyes: a face traced in sand on the
// egg (the settled picture, src/yesmileyes/trace-data.js). Every visit
// opens on loose sand; the first touch gathers it into the one face. Each
// note after that makes every face divide into two smaller ones, as the
// cells of an egg do, until after `cells.last` divisions they are too small
// to be faces and break into loose sand. A long hold on one note gathers
// them again, pair by pair, into the one face, which then nods for as long
// as the hold lasts.
// Nothing here is shown to a user except `title`. Values marked "stand-in"
// are starting points to be set by eye and ear on the phone.

export default {
  id: 'yesmileyes',
  title: 'eggic',
  entry: 'yesmileyes-main.js', // this release starts from its own file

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

  // How far inside the egg a place is, is worked out once on a net of
  // points this far apart, reaching this far beyond the outline
  // (src/surface/egg-distance.js).
  fieldStepMm: 0.5,
  fieldSideMm: 6,

  // The faces and cells: round, soft, pressing on each other and on the
  // egg's outline (src/yesmileyes/cells.js).
  cells: {
    seed: 20261224, // the sand is shared out between the halves the same way at every start
    last: 9, // a cell that has come from this many divisions breaks into loose sand
    room: 1.22, // the room a cell keeps, as a multiple of its face's radius
    press: 1.12, // cells push as if this much larger again, so that they fill the egg
    uneven: 0.07, // the two halves of a division differ by up to this share of the sand
    splitSeconds: [0.75, 0.75, 0.75, 0.75, 0.75, 0.42, 0.42, 0.42, 0.42, 0.42], // how long a division or a merging takes, by how many divisions lie behind the two halves
    startApart: 0.02, // the two halves begin this share of the radius from the middle
    axes: 12, // a cell splits along the one of this many lines that has the most room,
    axisReach: 0.72, //   judged this share of its room from its middle,
    axisRoom: 0.7, //   where a half needs this share of that room
    tiltDeg: [6, 14], // a new face is tipped by an angle between these two as it parts, and rights itself
    stepsPerSecond: 120, // how often the pressing is worked out
    pushShare: 0.15, // each time, two cells that overlap part by this share of the overlap each,
    shellShare: 0.3, //   and a cell over the outline moves in by this share
    restMm: 0.002, // when no cell moved further than this in one step,
    restSteps: 40, //   this many steps running, the cells are at rest
    restSeconds: 3, // and they are taken to be at rest this long after the last division or merging
  },

  // The grains (src/yesmileyes/sand.js). Every grain of the face keeps its
  // own place in the face; in a smaller face it lies at the same place,
  // nearer the middle.
  sand: {
    seed: 7,
    shades: 4,
    streakFrom: 1.03, // sand further from the face's middle than this many face radii belongs to the streaks
    lagSeconds: [0.05, 0.22], // each grain follows its place with its own delay, between these two
    lagSteps: 16, // the delays come in this many steps
    stillMm: 0.004, // nearer than this to its place, a grain has arrived
    stirRad: 0.9, // while a cell divides its features dissolve: each grain swings round the middle by its own angle, and comes back
    scatterMm: 1.3, // how far the grains of a cell that breaks stray,
    insideMm: 0.5, //   staying this far inside the egg's outline
    looseInsideMm: 0.6, // the loose sand of the start lies at least this far inside the outline
    wake: {
      mmPerSecond: 45, // the first touch spreads over the loose sand from the finger at this speed,
      slower: 3, //   the grains follow this many times as slowly as usual,
      settleSeconds: 0.9, //   and the face is whole this long after the touch has passed the whole egg
    },
    sweep: { seconds: 1.5, slower: 3, shakeMm: 0.12 }, // the broom: the grains follow this many times as slowly, trembling, for this long
    trembleMm: [0.02, 0.07], // while a note sounds the sand trembles: for the lightest and the hardest press
    trembleEverySeconds: 1 / 30, // the trembling is drawn anew this often
  },

  // What the notes do (src/yesmileyes/play.js).
  play: {
    noteMmPerSecond: 70, // a new note crosses the egg from the finger at this speed; a face divides as it passes
    lateSeconds: 0.12, // each face answers up to this much late, so that no two keep the same time
    longHoldSeconds: 1.5, // stand-in: a note held this long begins to gather the faces
    gatherMmPerSecond: 60, // the gathering spreads from the finger at this speed
    restSeconds: [0.05, 0.14], // two halves that have just formed rest between these two before they merge,
    restPerMm: 0.002, //   those further from the finger this much longer for each millimetre
    nod: {
      waitSeconds: 0.5, // the face is whole for this long before it nods
      degrees: 18, // the face turns like a ball, this far each way,
      seconds: 1.5, //   once in this time
      inSeconds: 0.4, // how the nod begins,
      outSeconds: 0.5, //   and how it ends at the lift
      streakSwing: 0.05, // the streaks beside the face swing with the nod, by this share of the face's radius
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
    kind: 'yesmileyes',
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
