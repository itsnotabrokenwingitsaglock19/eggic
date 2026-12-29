// Settings of the release named maphic: a player without the egg's outline.
// It is a board, a rectangle as tall as the egg and four millimetres wider
// than its widest point, with the notes of the gesture-tuned egg over all
// of it: the rows are the notes of the scale and every row has all six
// columns. Two fingers play at once. Nothing tunes by gesture: a long hold
// on the background above the board brings up the settings, words that lie
// on the board, where the voice, the scale, the octave and the colour are
// chosen. A finger lights its cell in the chosen colour; the light fades
// after it, so a slide leaves a trail.
// The words under `panel` and the names of the colours are shown to a
// user, and so is `title`; all of them are stand-ins. Values marked
// "stand-in" are starting points to be set by eye and ear on the phone.

export default {
  id: 'maphic',
  title: 'eggic',
  entry: 'maphic-main.js', // this release starts from its own file

  // The shop door is not built yet, and there is no shop address yet.
  shopLink: null,

  // The board (src/surface/board.js). Its width is the egg's widest point,
  // 43.56 mm, and 4 mm more; its height is the egg's, so that its rows are
  // as tall as the egg's. The left column plays the row's note alone, and
  // each column to the right adds a second note sounding with it, one
  // scale step higher per column.
  surface: {
    kind: 'board',
    widthMm: 47.56,
    heightMm: 56.14,
    columns: 6,
    across: 'harmony',
    centreAtFraction: 0.5, // where the board's middle sits, as a share of the page's height
  },

  voices: ['choir2', 'glass'],

  // The tuning is chosen in the settings (src/tuning/chosen.js).
  tuning: {
    kind: 'chosen',
    scales: ['pentatonic', 'major'],
    registers: ['down one', 'normal'],
    start: { voice: 'choir2', scale: 'pentatonic', register: 'normal' },
    remember: true, // the tuning is kept on the phone between visits
  },

  // Which touches count (src/instrument.js). A finger plays if it began on
  // the board, and two may play at once; a third plays nothing.
  touch: { begins: 'egg', fingers: 2 },

  // Two fingers, each with up to two notes, and the kept note under them
  // are more sound at once than the eggs make, so everything is a little
  // quieter here. Stand-in: not judged by ear.
  sound: { masterGain: 0.7 },

  // The drone button (`hold` in the code): an unseen box on the background
  // below the board, on the left (src/input/hold-box.js). A finger resting
  // there catches the note that is sounding (of two, the one whose finger
  // landed last), or the next one played, and keeps it going, a little
  // quieter, under whatever is played after. When the finger lifts, the
  // note fades out. Lengths are measured from the board.
  hold: {
    kind: 'drone',
    belowMm: 1.5, // the box begins this far below the board's base
    depthMm: 17.5, // and goes this far down from there
    edgeMm: 4, // a strip at the page's left edge is left free
    rightMm: 0, // it reaches right as far as the board's middle line
    level: 0.8, // how loud the kept note stays, as a share of how loud it was
    fadeSeconds: 1.5, // let go, it is all but gone after this long
    tails: 6, // for a pedal, which this release does not use
  },

  // The settings (src/maphic/panel.js). A finger held still, alone, on the
  // background above the board opens them; a tap beside the board closes
  // them, and so does leaving them alone. While they are open the board
  // plays nothing.
  panel: {
    aboveMm: 2, // the hold that opens them begins at least this far above the board
    holdMs: 600, // stand-in: how long that hold is
    stillMm: 1.5, // stand-in: how far a still finger may wander
    stayMs: 5000, // stand-in: they close after this long without touch
    fadeMs: 250, // how they come and go
    hushSeconds: 0.8, // whatever sounds as they open is all but gone after this long
    // The words stand in one block in the middle of the board: two beside
    // each other in every row, or one alone.
    columnMm: 17.2, // how wide the place of a word is,
    rowMm: 9.9, //   and how tall
    wordMm: 3.8, // the size of the letters of a word,
    kindMm: 1.65, //   and of the small word above a row that says what it sets
    veil: '#F8F3E3', // what lies over the board under the words,
    veilStrength: 0.88, //   and how much of the board it hides
    wordInUse: '#2B2925', // the word of the value in use
    word: '#B3AB9B', // the other word
    kind: '#8C8779', // the small word above a row
    // The rows from the top. `words` gives the word shown for each value.
    rows: [
      { sets: 'voice', kind: 'voice', words: { choir2: 'choir', glass: 'glass' } },
      { sets: 'scale', kind: 'scale', words: { pentatonic: '5 notes', major: '7 notes' } },
      { sets: 'register', kind: 'octave', words: { 'down one': 'low', normal: 'normal' } },
      // One word, the colour in use; a tap steps on to the next.
      { sets: 'colour', kind: 'colour' },
    ],
  },

  longestStepMs: 50, // a longer gap between two frames counts as this

  look: {
    kind: 'maphic',
    background: '#FAF8F2', // the page
    rest: '#F8F3E3', // the board while nothing plays: a creamier off-white, faint on the page
    // The board's cream goes while it is played, and comes back after.
    cream: {
      outSeconds: 0.3, // it is gone this long after the first touch
      backAfterSeconds: 2, // it begins to come back this long after the last light has faded,
      inSeconds: 0.6, //   and is back after this long
    },
    // The light of a cell (src/maphic/glow.js, src/maphic/picture.js).
    featherMm: 1.8, // stand-in: how soft a lit cell's edges are (as in chromazine)
    softPxPerMm: 3, // the soft picture is worked out this fine, then stretched smooth
    riseSeconds: 0.06, // stand-in: how fast a pressed cell comes on
    fadeSeconds: 1, // how slowly a cell that is left goes off; a slide leaves a trail
    // The colours, in the order the settings step through them; the first
    // is the one a new phone starts in. `glow` is the colour of a lit cell,
    // `deep` the shade where light lies on light (a tenth deeper): a cell
    // that one finger has just left and another plays, or two fingers in
    // one cell. In the last nothing is drawn at all, not even the board.
    colours: [
      { name: 'lemon', glow: '#FFE14A', deep: '#E6CB43' },
      { name: 'warm', glow: '#FFCC33', deep: '#E6B82E' },
      { name: 'red', glow: '#CE2029', deep: '#B91D25' },
      { name: 'hi-viz 1', glow: '#DFFF00', deep: '#C9E600' },
      { name: 'hi-viz 2', glow: '#E7FF00', deep: '#D0E600' },
      { name: 'hi-viz 3', glow: '#EEFF00', deep: '#D6E600' },
      { name: 'invisible', glow: null, deep: null },
    ],
    rememberColour: true, // the colour is kept on the phone between visits
  },
};
