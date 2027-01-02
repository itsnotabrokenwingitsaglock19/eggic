// Reads the twenty pictures of maphicute (src/maphicute/pictures-data.js):
// where every grain lies in each.
import { UNIT_MM, PICTURES } from './pictures-data.js';
import { unpackPictures } from '../maphicitation/unpack.js';

// [{ name, head: { x, height, radius }, grains, dust }]. Grain number n of
// one picture is grain number n of every other.
export function readPictures() {
  return unpackPictures(UNIT_MM, PICTURES);
}
