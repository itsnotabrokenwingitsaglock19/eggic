// Settings of the release named maphicute: maphicitation with other
// pictures and with four layouts. A layout says which two pictures every
// note has, left and right of the board's middle line. The settings have one
// more row, a single word that steps on to the next layout with every tap;
// the sand stays as it lies, and the next note calls its picture of the new
// layout. Everything else is maphicitation's (src/releases/maphicitation.js,
// where it is explained); only what is different is set here.
// The pictures go by their numbers. Twenty of them are in this release
// (src/maphicute/pictures-data.js): the ones its layouts name.
// Nothing here is shown to a user except `title` and the settings' words,
// the layouts' names among them; all the words are stand-ins.
import maphicitation from './maphicitation.js';

// The layouts, in the order the settings step through them; the first is
// the one a new phone starts in. Each gives the two pictures of every note:
// left of the middle line, right of it.
const layouts = [
  {
    name: 'first',
    places: { c: ['01', '06'], d: ['04', '26'], e: ['05', '23'], f: ['07', '25'], g: ['02', '12'], a: ['03', '16'], b: ['11', '08'], c2: ['14', '15'] },
  },
  {
    name: 'a',
    places: { c: ['24', '01'], d: ['02', '22'], e: ['25', '04'], f: ['05', '26'], g: ['11', '21'], a: ['07', '14'], b: ['23', '15'], c2: ['16', '08'] },
  },
  {
    name: 'b',
    places: { c: ['21', '24'], d: ['22', '05'], e: ['04', '23'], f: ['26', '03'], g: ['12', '02'], a: ['14', '20'], b: ['07', '25'], c2: ['15', '11'] },
  },
  {
    name: 'c',
    places: { c: ['01', '22'], d: ['24', '04'], e: ['02', '11'], f: ['08', '20'], g: ['05', '15'], a: ['25', '07'], b: ['14', '21'], c2: ['26', '23'] },
  },
];
const used = new Set(layouts.flatMap((layout) => Object.values(layout.places).flat()));

export default {
  ...maphicitation,
  id: 'maphicute',
  entry: 'maphicute-main.js', // this release starts from its own file

  // Every visit opens on this picture. It is in all four layouts, so the
  // board opens the same whichever layout the phone has kept.
  sand: { ...maphicitation.sand, opensOn: '25' },

  play: {
    ...maphicitation.play,
    places: layouts[0].places,
    layouts,
    rememberLayout: true, // the layout is kept on the phone between visits
  },

  // The settings: maphic's rows, and under them the layout.
  panel: {
    ...maphicitation.panel,
    rows: [
      ...maphicitation.panel.rows,
      // One word, the layout in use; a tap steps on to the next.
      { sets: 'layout', kind: 'layout' },
    ],
  },

  // The long-hold gestures of maphicitation's pictures that are here. The
  // pictures 20 to 26 have none yet: held whole, they lie still.
  gestures: Object.fromEntries(Object.entries(maphicitation.gestures).filter(([name]) => used.has(name))),
};
