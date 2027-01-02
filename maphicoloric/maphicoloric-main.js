// Starts maphicoloric: maphicute with coloured sand, whose pictures are
// there once for each of its sand steps. The app is src/board-sand-app.js;
// this file brings it the pictures of the step it starts in, and fetches
// those of another step when that step is first chosen.
import { phoneStorage, startBoardSand } from './board-sand-app.js';
import { inSteps, picturesToCome, placesIn, readStep } from './maphicoloric/pictures.js';

export async function start(release) {
  const { steps, startsIn, rememberStep } = release.sand;

  // The step is kept on the phone, so the board reopens in the step it was
  // left in. Anything unusable kept there is ignored.
  const storage = rememberStep ? phoneStorage() : null;
  const key = `eggic.${release.id}.sand`;
  let step = startsIn;
  try {
    const kept = storage ? storage.getItem(key) : null;
    if (steps.includes(kept)) step = kept;
  } catch (error) {
    // The phone refuses storage: the board starts in its usual step.
  }
  const keep = (one) => {
    try {
      if (storage) storage.setItem(key, one);
    } catch (error) {
      // The phone refuses storage: the step lasts for this visit only.
    }
  };

  // A step's pictures are fetched once. If they do not come, the next ask
  // tries again.
  const fetched = new Map();
  const load = (one) => {
    if (!fetched.has(one)) {
      fetched.set(
        one,
        readStep(release, one).catch((error) => {
          fetched.delete(one);
          throw error;
        }),
      );
    }
    return fetched.get(one);
  };

  const first = await load(step);
  const pictures = picturesToCome(release).map((later) => first.find((picture) => picture.name === later.name) || later);
  startBoardSand(inSteps(release, step), pictures, { steps, step, placesIn, load, keep });
}
