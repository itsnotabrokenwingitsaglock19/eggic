// Unpacks pictures that tools/make-board-pictures.mjs wrote: where every
// grain lies in each. No browser parts beyond `atob`, which Node has as
// well.

// A packed list as numbers: x, height, x, height, ... in millimetres.
function unpack(text, unitMm) {
  const raw = atob(text);
  const values = new Float32Array(raw.length / 2);
  for (let i = 0; i < values.length; i += 1) {
    const whole = raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8);
    values[i] = (whole >= 0x8000 ? whole - 0x10000 : whole) * unitMm;
  }
  return values;
}

// unitMm, pictures: the UNIT_MM and the PICTURES of a written module.
// Answers [{ name, head: { x, height, radius }, grains, dust }]. Grain
// number n of one picture is grain number n of every other.
export function unpackPictures(unitMm, pictures) {
  return pictures.map((p) => ({ name: p.name, head: { ...p.head }, grains: unpack(p.grains, unitMm), dust: unpack(p.dust, unitMm) }));
}
