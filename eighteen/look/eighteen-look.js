// How eighteen is drawn: the ground under the sand, and the grains. The
// release has several grounds, and the swap in the hidden UI steps through
// them (src/eighteen-main.js).
//
// The grains are small round dots. There are thousands of them, so they are
// not drawn one by one with the browser's own drawing, which is slow for so
// many: createGrainPainter sets their pixels itself, into a sheet the size
// of the egg, and needs no browser; createEighteenLook puts the page, the
// egg and that sheet on the screen.
//
// A ground is one of the release's `look.grounds`:
//   egg     the colour the egg is filled with; null for no fill, when the
//           egg is seen only by its sand
//   tints   instead of `egg`: a colour for each note; the egg takes the
//           colour of the note that is played, and keeps it
//   sand    the colours of the grains, one for each shade
//   rim     true where a rim of fine dust keeps the egg's edge
import { seededRandom } from '../eighteen/sand.js';
import { hexToRgb } from './colour.js';

// The dust of the rim: grains scattered just inside the egg's outline, more
// of them close to it. They never move. `outline`: the egg's outline points.
export function rimDust(settings, outline, centreHeightMm) {
  const random = seededRandom(settings.seed);
  const dust = [];
  for (let n = 0; n < settings.grains; n += 1) {
    const at = Math.floor(random() * outline.length);
    const a = outline[at];
    const b = outline[(at + 1) % outline.length];
    const t = random();
    const x = a.x + (b.x - a.x) * t;
    const height = a.height + (b.height - a.height) * t;
    const inward = Math.hypot(x, height - centreHeightMm);
    const deep = settings.nearestMm + settings.widthMm * random() ** settings.power;
    dust.push({
      x: x - (x / inward) * deep,
      height: height - ((height - centreHeightMm) / inward) * deep,
      shade: Math.floor(random() * settings.shades),
    });
  }
  return dust;
}

// A round dot of a given radius in pixels, ready to be set down at any
// place on a sheet `width` pixels wide: for each of FINE x FINE places
// within a pixel, the pixels round it that the dot covers (`step`: how far
// each is from the dot's own pixel, counted along the sheet's rows) and how
// much of each it covers (`cover`, 1 to 255).
const FINE = 4;
function makeStamps(radiusPx, width) {
  const reach = Math.ceil(radiusPx + 1); // pixels from the dot's own pixel to the stamp's edge
  const side = 2 * reach + 1;
  const stamps = [];
  const SAMPLES = 4;
  for (let fy = 0; fy < FINE; fy += 1) {
    for (let fx = 0; fx < FINE; fx += 1) {
      const centreX = reach + (fx + 0.5) / FINE;
      const centreY = reach + (fy + 0.5) / FINE;
      const step = [];
      const cover = [];
      for (let y = 0; y < side; y += 1) {
        for (let x = 0; x < side; x += 1) {
          let inside = 0;
          for (let sy = 0; sy < SAMPLES; sy += 1) {
            for (let sx = 0; sx < SAMPLES; sx += 1) {
              const dx = x + (sx + 0.5) / SAMPLES - centreX;
              const dy = y + (sy + 0.5) / SAMPLES - centreY;
              if (dx * dx + dy * dy <= radiusPx * radiusPx) inside += 1;
            }
          }
          if (inside === 0) continue;
          step.push((y - reach) * width + (x - reach));
          cover.push(Math.round((255 * inside) / (SAMPLES * SAMPLES)));
        }
      }
      stamps.push({ step: Int32Array.from(step), cover: Uint8Array.from(cover) });
    }
  }
  return { reach, stamps };
}

// The sheet the grains are set on: the egg with a little room round it.
// Answers its size in pixels for a scale, and where a place on the egg is
// on it.
export function sheetFor(settings, egg, pxPerMm) {
  const room = settings.sheetRoomMm;
  return {
    width: Math.ceil((2 * egg.halfWidthMm + 2 * room) * pxPerMm),
    height: Math.ceil((egg.heightMm + 2 * room) * pxPerMm),
    leftMm: -egg.halfWidthMm - room, // the sheet's left edge, from the egg's axis
    topMm: egg.heightMm + room, // its top edge, above the egg's base
  };
}

// Sets the grains' pixels. settings: the release's `look`. sand: the sand.
// dust: the rim's dust (rimDust). egg: { heightMm, halfWidthMm }.
export function createGrainPainter(settings, sand, dust, egg) {
  let scale = 0; // the scale and the sheet's width the stamps were made for
  let madeFor = 0;
  let grainStamps = null;
  let dustStamps = null;

  // One dot. `colour` is its red, green and blue as the low 24 bits of a
  // pixel. Where dots overlap, the one that covers a pixel most has it.
  function dot(pixels, width, height, kit, px, py, colour) {
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    if (!(ix >= kit.reach && iy >= kit.reach && ix < width - kit.reach && iy < height - kit.reach)) return;
    const stamp = kit.stamps[Math.floor((py - iy) * FINE) * FINE + Math.floor((px - ix) * FINE)];
    const { step, cover } = stamp;
    const own = iy * width + ix;
    for (let n = 0; n < step.length; n += 1) {
      const at = own + step[n];
      const a = cover[n];
      if (a > pixels[at] >>> 24) pixels[at] = ((a << 24) | colour) >>> 0;
    }
  }

  // Paint the sand of a ground. pixels: one number for each pixel of the
  // sheet (red in the lowest byte, then green, blue, and how solid it is),
  // `width` pixels to the row; pxPerMm: the sheet's scale.
  return function paint(pixels, width, height, pxPerMm, ground) {
    if (pxPerMm !== scale || width !== madeFor) {
      scale = pxPerMm;
      madeFor = width;
      grainStamps = makeStamps(settings.grainMm * pxPerMm, width);
      dustStamps = makeStamps(settings.grainMm * settings.rim.fine * pxPerMm, width);
    }
    const sheet = sheetFor(settings, egg, pxPerMm);
    const colours = ground.sand.map((hex) => {
      const [r, g, b] = hexToRgb(hex);
      return (b << 16) | (g << 8) | r;
    });
    pixels.fill(0);
    if (ground.rim) {
      for (const grain of dust) {
        dot(pixels, width, height, dustStamps, (grain.x - sheet.leftMm) * pxPerMm, (sheet.topMm - grain.height) * pxPerMm, colours[grain.shade]);
      }
    }
    for (let n = 0; n < sand.count; n += 1) {
      dot(
        pixels,
        width,
        height,
        grainStamps,
        (sand.x[n] + sand.shakeX[n] - sheet.leftMm) * pxPerMm,
        (sheet.topMm - sand.height[n] - sand.shakeY[n]) * pxPerMm,
        colours[sand.shade[n]],
      );
    }
  };
}

// settings: the release's `look`. sand: the sand (src/eighteen/sand.js).
// outline: the egg's outline points. egg: { heightMm, halfWidthMm }.
// centreHeightMm: the egg's middle. makeCanvas: makes a canvas of a size;
// the browser's own where none is given.
export function createEighteenLook(settings, sand, outline, egg, centreHeightMm, makeCanvas) {
  const grounds = settings.grounds;
  const dust = rimDust(settings.rim, outline, centreHeightMm);
  const paint = createGrainPainter(settings, sand, dust, egg);
  const newCanvas =
    makeCanvas ||
    ((width, height) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      return canvas;
    });
  let ground = grounds[0];
  let tint = null; // the egg's colour now, as [r, g, b], on a ground with tints
  let tintGoal = null;
  let sheet = null; // { scale, canvas, ink, image, pixels, width, height, leftMm, topMm }

  // The sheet for a scale: made anew only when the scale changes.
  function sheetAt(pxPerMm) {
    if (sheet && sheet.scale === pxPerMm) return sheet;
    const size = sheetFor(settings, egg, pxPerMm);
    const canvas = newCanvas(size.width, size.height);
    const ink = canvas.getContext('2d');
    const image = ink.createImageData(size.width, size.height);
    sheet = { ...size, scale: pxPerMm, canvas, ink, image, pixels: new Uint32Array(image.data.buffer) };
    return sheet;
  }

  function setGround(name) {
    const found = grounds.find((one) => one.name === name);
    if (!found) return false;
    ground = found;
    if (ground.tints) {
      const first = hexToRgb(ground.tints[settings.firstTint]);
      tintGoal = tintGoal || first;
      tint = tintGoal.slice();
    }
    return true;
  }

  return {
    ground: () => ground.name,
    setGround,
    // Step to the next ground; answers its name.
    nextGround() {
      setGround(grounds[(grounds.indexOf(ground) + 1) % grounds.length].name);
      return ground.name;
    },
    // The note that is played, by its name in the scale: on a ground with
    // tints the egg goes over to that note's colour.
    setNote(note) {
      for (const one of grounds) {
        if (one.tints && one.tints[note]) tintGoal = hexToRgb(one.tints[note]);
      }
    },
    // Let dt seconds pass. Answers whether the egg's colour is still changing.
    tick(dt) {
      if (!ground.tints || !tint || !tintGoal) return false;
      const eased = 1 - Math.exp(-dt / settings.tintSeconds);
      let changing = false;
      for (let i = 0; i < 3; i += 1) {
        tint[i] += (tintGoal[i] - tint[i]) * eased;
        if (Math.abs(tintGoal[i] - tint[i]) > 0.5) changing = true;
      }
      return changing;
    },
    eggColour() {
      if (ground.tints) return tint ? `rgb(${tint.map((value) => Math.round(value)).join(', ')})` : ground.tints[settings.firstTint];
      return ground.egg;
    },

    // Draw the ground and the sand. view: { width, height, ratio, placement };
    // `ratio` is how many of the screen's own pixels make one CSS pixel.
    draw(g, view) {
      const placement = view.placement;
      const px = placement.pxPerMm;
      g.fillStyle = settings.background;
      g.fillRect(0, 0, view.width, view.height);
      const fill = this.eggColour();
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
      // The grains, on their sheet, in the screen's own pixels.
      const ratio = view.ratio || 1;
      const on = sheetAt(px * ratio);
      paint(on.pixels, on.width, on.height, on.scale, ground);
      on.ink.putImageData(on.image, 0, 0);
      // The sheet is set down on whole pixels of the screen, so that its
      // pixels are the screen's and nothing is blurred.
      g.drawImage(
        on.canvas,
        Math.round((placement.centreX + on.leftMm * px) * ratio) / ratio,
        Math.round((placement.baseY - on.topMm * px) * ratio) / ratio,
        on.width / ratio,
        on.height / ratio,
      );
    },
  };
}
