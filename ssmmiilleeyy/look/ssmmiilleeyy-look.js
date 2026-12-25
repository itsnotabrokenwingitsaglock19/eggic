// How ssmmiilleeyy is drawn: eighteen's grounds and eighteen's grains
// (src/look/eighteen-look.js), on a sheet as large as the whole page,
// because here the sand may lie anywhere on it.
//
// Clearing a sheet and putting it on the screen cost time by its size, so
// only the part of the sheet that holds sand is cleared, and only that
// part goes to the screen, by way of a canvas no larger than it needs to
// be: the box round all the grains, which is hardly larger than the egg
// until sand is pushed far.
import { createEighteenLook, createGrainPainter } from './eighteen-look.js';

// settings: the release's `look`. sand: the sand (src/ssmmiilleeyy/sand.js).
// outline: the egg's outline points. egg: { heightMm, halfWidthMm }.
// makeCanvas: makes a canvas of a size; the browser's own where none is
// given.
export function createSsmmiilleeyyLook(settings, sand, outline, egg, makeCanvas) {
  // The grounds, the tint and the egg's colour are eighteen's.
  const grounds = createEighteenLook(settings, sand, outline, egg, makeCanvas);
  // The grain painter takes the sheet for an egg with room round it: here
  // it is given the page instead, as far as it reaches to either side of
  // the egg's axis and above the egg's base.
  const page = { halfWidthMm: 0, heightMm: 0 };
  const paint = createGrainPainter({ ...settings, sheetRoomMm: 0 }, sand, page);
  const newCanvas =
    makeCanvas ||
    ((width, height) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      return canvas;
    });
  let sheet = null; // the grains' pixels for the whole page: { width, height, scale, image, pixels }
  let stage = null; // the canvas the box goes to the screen by: { width, height, canvas, ink }
  let drawn = null; // the box that was drawn last: { left, top, right, bottom } in the sheet's pixels
  const STEP = 128; // the canvas grows and shrinks in steps of this many pixels

  // A canvas at least as large as a box, and not much larger: made anew
  // only when the box has outgrown it or has become much smaller.
  function stageFor(wide, tall) {
    const fits = stage && stage.width >= wide && stage.height >= tall;
    const roomy = stage && (stage.width > wide + 2 * STEP || stage.height > tall + 2 * STEP);
    if (!fits || roomy) {
      const width = Math.ceil(wide / STEP) * STEP;
      const height = Math.ceil(tall / STEP) * STEP;
      const canvas = newCanvas(width, height);
      stage = { width, height, canvas, ink: canvas.getContext('2d') };
    }
    return stage;
  }

  // The sheet for a page of a size: made anew only when the size changes.
  function sheetAt(width, height, scale) {
    if (sheet && sheet.width === width && sheet.height === height && sheet.scale === scale) return sheet;
    const image = stageFor(STEP, STEP).ink.createImageData(width, height);
    sheet = { width, height, scale, image, pixels: new Uint32Array(image.data.buffer) };
    return sheet;
  }

  // The box round all the grains, in the sheet's pixels, with a little
  // room; null when no grain is on the sheet.
  function boxOf(on, leftMm, topMm) {
    const { x, height, count } = sand;
    let minX = Infinity;
    let maxX = -Infinity;
    let minH = Infinity;
    let maxH = -Infinity;
    for (let g = 0; g < count; g += 1) {
      const gx = x[g];
      const gh = height[g];
      if (gx < minX) minX = gx;
      if (gx > maxX) maxX = gx;
      if (gh < minH) minH = gh;
      if (gh > maxH) maxH = gh;
    }
    const room = settings.boxRoomMm;
    const left = Math.max(0, Math.floor((minX - room - leftMm) * on.scale));
    const right = Math.min(on.width, Math.ceil((maxX + room - leftMm) * on.scale));
    const top = Math.max(0, Math.floor((topMm - maxH - room) * on.scale));
    const bottom = Math.min(on.height, Math.ceil((topMm - minH + room) * on.scale));
    return right > left && bottom > top ? { left, top, right, bottom } : null;
  }

  return {
    ground: grounds.ground,
    setGround: grounds.setGround,
    nextGround: grounds.nextGround,
    setNote: grounds.setNote,
    tick: grounds.tick,
    eggColour: () => grounds.eggColour(),
    // The part of the page the sand was last drawn on, in the screen's own
    // pixels: { left, top, right, bottom }, or null (a reading).
    box: () => drawn,

    // Draw the ground and the sand. view: { width, height, ratio, placement };
    // `ratio` is how many of the screen's own pixels make one CSS pixel.
    draw(g, view) {
      const placement = view.placement;
      const px = placement.pxPerMm;
      g.fillStyle = settings.background;
      g.fillRect(0, 0, view.width, view.height);
      const fill = grounds.eggColour();
      if (fill) {
        g.beginPath();
        outline.forEach((point, i) => {
          const sx = placement.centreX + point.x * px;
          const sy = placement.baseY - point.height * px;
          if (i === 0) g.moveTo(sx, sy);
          else g.lineTo(sx, sy);
        });
        g.closePath();
        g.fillStyle = fill;
        g.fill();
      }
      // The grains, on their sheet, in the screen's own pixels: the sheet
      // lies on the page corner to corner.
      const ratio = view.ratio || 1;
      const on = sheetAt(Math.round(view.width * ratio), Math.round(view.height * ratio), px * ratio);
      const leftMm = -placement.centreX / px;
      const topMm = placement.baseY / px;
      const now = boxOf(on, leftMm, topMm);
      drawn = now;
      if (!now) return;
      // The painter is given only the rows of the box, as a sheet of their
      // own, so that it has no more to clear.
      page.halfWidthMm = -leftMm;
      page.heightMm = topMm - now.top / on.scale;
      const ground = settings.grounds.find((one) => one.name === grounds.ground());
      paint(on.pixels.subarray(now.top * on.width, now.bottom * on.width), on.width, now.bottom - now.top, on.scale, ground);
      // The box goes to the corner of the canvas, and from there to its
      // place on the screen, pixel for pixel.
      const wide = now.right - now.left;
      const tall = now.bottom - now.top;
      const by = stageFor(wide, tall);
      by.ink.putImageData(on.image, -now.left, -now.top, now.left, now.top, wide, tall);
      g.drawImage(by.canvas, 0, 0, wide, tall, now.left / ratio, now.top / ratio, wide / ratio, tall / ratio);
    },
  };
}
