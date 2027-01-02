// Settings of the release named maphicoloric: maphicute with coloured sand.
// Its board, sound, two fingers, drone button, twenty pictures and four
// layouts are maphicute's (src/releases/maphicute.js, where they are
// explained); only what is different is set here.
//
// Every picture has three colours of its own: one for its dark parts, one
// for its medium parts and one for its light parts. A grain has the colour
// of the part it lies in, in the picture it belongs to; called to another
// picture, it takes that picture's colour at once. Nothing else is drawn:
// the cells give no light and the board has no cream, so the colour row is
// not in the settings.
//
// The sand can lie in four ways, the sand steps, which the settings step
// through: how full the light parts of a picture are. The number of grains
// is the same in every step. A change of step leaves the sand as it lies;
// the next note calls its picture as the new step has it.
//
// The pictures go by their numbers. Nothing here is shown to a user except
// `title` and the settings' words, the names of the layouts and of the sand
// steps among them; all the words are stand-ins.
import maphicute from './maphicute.js';

// The colours, as they were chosen. A grain's shade is the number of its
// colour in this list.
const colours = [
  { name: 'lemon', value: '#FFE92E' },
  { name: 'yellow', value: '#FFD400' },
  { name: 'gold', value: '#EFB000' },
  { name: 'yellow-orange', value: '#FFA600' },
  { name: 'orange', value: '#FF7A00' },
  { name: 'red-orange', value: '#FF4A14' },
  { name: 'red', value: '#E3202B' },
  { name: 'dark red', value: '#A8131C' },
  { name: 'pink', value: '#F4599C' },
  { name: 'purple', value: '#7A3DB8' },
  { name: 'dark purple', value: '#4F2496' },
  { name: 'light blue', value: '#4DB2FF' },
  { name: 'blue', value: '#1F5FD6' },
  { name: 'dark blue', value: '#0C2FA0' },
  { name: 'light green', value: '#52C94F' },
  { name: 'green', value: '#1FA64A' },
  { name: 'forest green', value: '#0E6636' },
  { name: 'brown', value: '#8A4A20' },
  { name: 'black', value: '#22201D' },
  { name: 'white', value: '#FFFFFF' },
  { name: 'grey', value: '#8E8E8E' },
  { name: 'hi-viz 3', value: '#EEFF00' },
];

// Each picture's three colours, as they were chosen: for its dark parts,
// its medium parts and its light parts.
const colourways = {
  '01': ['black', 'red', 'yellow'],
  '02': ['red', 'gold', 'hi-viz 3'],
  '03': ['black', 'brown', 'pink'],
  '04': ['dark blue', 'blue', 'white'],
  '05': ['black', 'grey', 'white'],
  '06': ['red', 'lemon', 'gold'],
  '07': ['dark blue', 'blue', 'light blue'],
  '08': ['forest green', 'green', 'white'],
  '11': ['black', 'red', 'gold'],
  '12': ['red', 'lemon', 'white'],
  '14': ['dark blue', 'purple', 'yellow'],
  '15': ['dark red', 'yellow-orange', 'white'],
  '16': ['gold', 'red', 'lemon'],
  '20': ['black', 'brown', 'white'],
  '21': ['gold', 'yellow', 'white'],
  '22': ['forest green', 'green', 'light green'],
  '23': ['black', 'gold', 'yellow'],
  '24': ['dark purple', 'purple', 'lemon'],
  '25': ['black', 'orange', 'white'],
  '26': ['gold', 'red', 'white'],
};

export default {
  ...maphicute,
  id: 'maphicoloric',
  entry: 'maphicoloric-main.js', // this release starts from its own file

  sand: {
    ...maphicute.sand,
    colours,
    colourways,
    // Which part of a picture a grain lies in is read off the picture it
    // was traced from, by how black the picture is under the grain: light
    // below the first share, dark from the second on, medium between.
    parts: { lightBelow: 0.4, darkFrom: 0.8 },
    // The sand steps, in the order the settings step through them. How each
    // is traced is told in tools/make-sand-step-pictures.mjs.
    steps: ['1', '3', '4', '5'],
    startsIn: '3', // the step a new phone starts in
    rememberStep: true, // the step is kept on the phone between visits
  },

  // The settings: the voice, the scale, the octave, the layout and the sand
  // step. There is no colour to choose.
  panel: {
    ...maphicute.panel,
    rows: [
      ...maphicute.panel.rows.filter((row) => row.sets !== 'colour'),
      // One word, the sand step in use; a tap steps on to the next.
      { sets: 'sand', kind: 'sand' },
    ],
  },

  look: {
    ...maphicute.look,
    // Nothing but the sand is drawn: no light of the cells and no board.
    colours: [{ name: 'invisible', glow: null, deep: null }],
    rememberColour: false,
    // The grains are drawn a little larger than maphicute's (its coarse
    // grains by a tenth, its dust by a quarter): the size they have on the
    // sheets the colours and the sand steps were chosen from.
    grainMm: 0.158,
    dustMm: 0.094,
    // The coarse grains and the dust, one colour for each shade.
    sand: colours.map((one) => one.value),
    dust: colours.map((one) => one.value),
  },
};
