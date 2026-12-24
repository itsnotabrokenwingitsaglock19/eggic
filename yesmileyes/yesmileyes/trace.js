// Reads the settled picture (src/yesmileyes/trace-data.js): where every
// grain of the traced face and of the egg's rim lies. No browser parts
// beyond `atob`, which Node has as well.
import { UNIT_MM, HEAD, GRAINS, DUST, RIM } from './trace-data.js';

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

// { head: { x, height, radius }, grains, dust, rim }: the face's place on
// the egg, and the three lists of places.
export function readTrace() {
  return { head: { ...HEAD }, grains: unpack(GRAINS), dust: unpack(DUST), rim: unpack(RIM) };
}
