// Reads the pictures of maphicoloric. The twenty pictures are there once for
// each sand step (src/maphicoloric/pictures-sand-1.js and so on, written by
// tools/make-sand-step-pictures.mjs): where every grain lies, and which part
// of the picture it lies in. A step's pictures are fetched when they are
// first asked for. So that the sand can hold the pictures of all the steps
// at once, a picture has a name of its own in every step.
import { unpackPictures } from '../maphicitation/unpack.js';

// The steps' modules. Each is named here in full, so that a build finds it.
const modules = {
  1: () => import('./pictures-sand-1.js'),
  3: () => import('./pictures-sand-3.js'),
  4: () => import('./pictures-sand-4.js'),
  5: () => import('./pictures-sand-5.js'),
};

// The name of a picture as a step has it.
export const nameIn = (step, name) => `${name} in sand ${step}`;

// The pictures the release's layouts name, in the order of their numbers.
export function picturesOf(release) {
  return [...new Set(release.play.layouts.flatMap((layout) => Object.values(layout.places).flat()))].sort();
}

// A table of places with its pictures named as a step has them.
export function placesIn(table, step) {
  return Object.fromEntries(Object.entries(table).map(([note, pair]) => [note, pair.map((name) => nameIn(step, name))]));
}

// The release as its sand needs it when it starts in a step: it opens on
// its picture of that step, and a picture has its gesture in every step.
export function inSteps(release, step) {
  const gestures = {};
  for (const one of release.sand.steps) {
    for (const name of picturesOf(release)) if (release.gestures[name]) gestures[nameIn(one, name)] = release.gestures[name];
  }
  return { ...release, sand: { ...release.sand, opensOn: nameIn(step, release.sand.opensOn) }, gestures };
}

// Every picture of every step by its name and nothing else: what the sand
// is given for the pictures that come later.
export function picturesToCome(release) {
  return release.sand.steps.flatMap((step) => picturesOf(release).map((name) => ({ name: nameIn(step, name), head: null, grains: null, dust: null })));
}

// The parts of a picture's grains: 0 light, 1 medium, 2 dark.
function unpackParts(text, count) {
  const raw = atob(text);
  const parts = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) parts[i] = (raw.charCodeAt(i >> 2) >> (2 * (i & 3))) & 3;
  return parts;
}

// The shade of every grain of a picture: the number of the colour its part
// of the picture has (the release's `sand.colourways` and `sand.colours`).
export function shadesOf(release, name, parts) {
  const { colours, colourways } = release.sand;
  const [dark, medium, light] = colourways[name].map((colour) => {
    const number = colours.findIndex((one) => one.name === colour);
    if (number < 0) throw new Error(`picture ${name} has a colour that is not among the colours: ${colour}`);
    return number;
  });
  const byPart = [light, medium, dark];
  return Uint8Array.from(parts, (part) => byPart[part]);
}

// Promises the pictures of a step: [{ name, head: { x, height, radius },
// grains, dust, shades }], named as that step has them. Grain number n of
// one picture is grain number n of every other, in every step.
export async function readStep(release, step) {
  if (!modules[step]) throw new Error(`there is no sand step ${step}`);
  const { UNIT_MM, PICTURES } = await modules[step]();
  return unpackPictures(UNIT_MM, PICTURES).map((picture, at) => ({
    ...picture,
    name: nameIn(step, picture.name),
    shades: shadesOf(release, picture.name, unpackParts(PICTURES[at].parts, (picture.grains.length + picture.dust.length) / 2)),
  }));
}
