// Reads the sixteen pictures (src/maphicitation/pictures-data.js): where
// every grain lies in each. No browser parts beyond `atob`, which Node has
// as well.
import { UNIT_MM, PICTURES } from './pictures-data.js';

// A packed list as numbers: x, height, x, height, ... in millimetres.
function unpack(text) {
  const raw = atob(text);
  const values = new Float32Array(raw.length / 2);
  for (let i = 0; i < values.length; i += 1) {
    const whole = raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8);
    values[i] = (whole >= 0x8000 ? whole - 0x10000 : whole) * UNIT_MM;
  }
  return values;
}

// [{ name, head: { x, height, radius }, grains, dust }]. Grain number n of
// one picture is grain number n of every other.
export function readPictures() {
  return PICTURES.map((p) => ({ name: p.name, head: { ...p.head }, grains: unpack(p.grains), dust: unpack(p.dust) }));
}
