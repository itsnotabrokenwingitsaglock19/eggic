// What maphicitation shows: maphic's page, board, light and settings
// (src/maphic/look.js), with the sand on the board between the light and
// the settings. The grains are set pixel by pixel on a sheet the size of
// the board, as on eighteen (src/look/eighteen-look.js).
import { createLook as createBoardLook } from '../maphic/look.js';
import { createGrainPainter, sheetFor } from '../look/eighteen-look.js';

// release: the release's settings. sand: src/maphicitation/sand.js.
export function createLook(release, sand) {
  const settings = release.look;
  const size = { heightMm: release.surface.heightMm, halfWidthMm: release.surface.widthMm / 2 };
  const board = createBoardLook(release);
  const paint = createGrainPainter(settings, sand.seen, size);
  let sheet = null; // { scale, canvas, ink, image, pixels, width, height, leftMm, topMm }

  // The sheet for a scale: made anew only when the scale changes.
  function sheetAt(pxPerMm) {
    if (sheet && sheet.scale === pxPerMm) return sheet;
    const { width, height, leftMm, topMm } = sheetFor(settings, size, pxPerMm);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ink = canvas.getContext('2d');
    const image = ink.createImageData(width, height);
    sheet = { width, height, leftMm, topMm, scale: pxPerMm, canvas, ink, image, pixels: new Uint32Array(image.data.buffer) };
    return sheet;
  }

  // The grains, on whole pixels of the screen so that nothing is blurred.
  function drawSand(g, view) {
    const { placement, ratio } = view;
    const px = placement.pxPerMm;
    const on = sheetAt(px * ratio);
    paint(on.pixels, on.width, on.height, on.scale, settings);
    on.ink.putImageData(on.image, 0, 0);
    g.drawImage(
      on.canvas,
      Math.round((placement.centreX + on.leftMm * px) * ratio) / ratio,
      Math.round((placement.baseY - on.topMm * px) * ratio) / ratio,
      on.width / ratio,
      on.height / ratio,
    );
  }

  return {
    ...board,
    // view: { width, height, ratio, placement }; `ratio` is how many of the
    // screen's own pixels make one CSS pixel.
    draw: (g, view, panel) => board.draw(g, view, panel, () => drawSand(g, view)),
  };
}
