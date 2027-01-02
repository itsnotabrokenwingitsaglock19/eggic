// What maphic shows: the page, the board, the light of its cells and the
// settings' words. The board at rest is a faint cream rectangle; while it
// is played the cream goes, and comes back a while after the last light
// has faded. A lit cell is a patch of the chosen colour whose edges fade
// (src/maphic/glow.js, src/maphic/picture.js). In the colour that has no
// glow nothing of this is drawn, not even the board.
import { createGlow } from './glow.js';
import { createPicture, softPatch } from './picture.js';

const rgbOf = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
// How light a colour is to the eye, 0 to 255.
const lightness = ([red, green, blue]) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;
const FONT = '-apple-system, system-ui, "Helvetica Neue", Helvetica, Arial, sans-serif';

// A small canvas of its own, for a picture that is stretched onto the page.
function softCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  return { canvas, g, image: g.createImageData(width, height) };
}

// release: the release's settings.
export function createLook(release) {
  const settings = release.look;
  const board = release.surface;
  const words = release.panel;
  const glow = createGlow(settings);
  const picture = createPicture(board, settings.softPxPerMm, settings.featherMm);

  let colour = settings.colours[0];
  let soft = null; // the picture of the lit cells; made at the first drawing
  let patch = null; // the patch of colour behind the colour's word, and the colour it was made in
  let cream = 1; // how much of the resting board's cream shows, 0 to 1
  let quietSeconds = Infinity; // how long nothing has been played or lit
  let fingers = 0; // how many fingers play now
  let lastMs = null;

  // The board's place on the page, in CSS pixels.
  function boardBox(placement) {
    const width = board.widthMm * placement.pxPerMm;
    const height = board.heightMm * placement.pxPerMm;
    return { left: placement.centreX - width / 2, top: placement.baseY - height, width, height };
  }

  function drawCells(g, box) {
    const cells = glow.cells();
    if (cells.length === 0) return;
    if (!soft) soft = softCanvas(picture.size.width, picture.size.height);
    picture.paint(soft.image.data, cells, rgbOf(colour.glow), rgbOf(colour.deep));
    soft.g.putImageData(soft.image, 0, 0);
    g.save();
    g.beginPath();
    g.rect(box.left, box.top, box.width, box.height);
    g.clip();
    g.imageSmoothingEnabled = true;
    g.drawImage(
      soft.canvas,
      box.left,
      box.top,
      (picture.size.widthMm / board.widthMm) * box.width,
      (picture.size.heightMm / board.heightMm) * box.height,
    );
    g.restore();
  }

  // The patch of colour that lies behind the colour's word in the settings.
  function patchFor(shown, pxPerMm) {
    const width = Math.ceil(2 * words.columnMm * settings.softPxPerMm);
    const height = Math.ceil(words.rowMm * settings.softPxPerMm);
    if (!patch) patch = { ...softCanvas(width, height), solid: softPatch(width, height, settings.featherMm * settings.softPxPerMm * 0.6), of: null };
    if (patch.of !== shown.name) {
      const rgb = rgbOf(shown.glow);
      const pixels = patch.image.data;
      for (let i = 0; i < patch.solid.length; i += 1) {
        pixels[i * 4] = rgb[0];
        pixels[i * 4 + 1] = rgb[1];
        pixels[i * 4 + 2] = rgb[2];
        pixels[i * 4 + 3] = patch.solid[i] * 255;
      }
      patch.g.putImageData(patch.image, 0, 0);
      patch.of = shown.name;
    }
    return { canvas: patch.canvas, width: 2 * words.columnMm * pxPerMm, height: words.rowMm * pxPerMm };
  }

  // A word in small capitals with a little room between its letters,
  // centred on x.
  function spaced(g, text, x, y, sizePx) {
    const letters = text.toUpperCase().split('');
    const gap = sizePx * 0.14;
    const widths = letters.map((letter) => g.measureText(letter).width);
    let at = x - (widths.reduce((sum, width) => sum + width, 0) + gap * (letters.length - 1)) / 2;
    g.textAlign = 'left';
    letters.forEach((letter, index) => {
      g.fillText(letter, at, y);
      at += widths[index] + gap;
    });
  }

  // The settings: a veil over the board, and on it the rows of words.
  // rows: [{ kind, topMm, words: [{ text, xMm, yMm, inUse, colour }] }],
  // positions in millimetres from the board's middle, y down; `colour` is
  // the colour a word stands for, where it stands for one.
  function drawPanel(g, placement, box, strength, rows) {
    if (strength <= 0) return;
    const px = placement.pxPerMm;
    g.save();
    g.globalAlpha = strength * words.veilStrength;
    g.fillStyle = words.veil;
    g.fillRect(box.left, box.top, box.width, box.height);
    g.globalAlpha = strength;
    g.textBaseline = 'middle';
    for (const row of rows) {
      g.font = `500 ${words.kindMm * px}px ${FONT}`;
      g.fillStyle = words.kind;
      spaced(g, row.kind, placement.centreX, placement.centreY + (row.topMm + words.kindMm) * px, words.kindMm * px);
      for (const word of row.words) {
        const x = placement.centreX + word.xMm * px;
        const y = placement.centreY + (word.yMm + words.rowMm * 0.11) * px;
        let ink = word.inUse ? words.wordInUse : words.word;
        if (word.colour && word.colour.glow) {
          const behind = patchFor(word.colour, px);
          g.imageSmoothingEnabled = true;
          g.drawImage(behind.canvas, x - behind.width / 2, y - behind.height / 2, behind.width, behind.height);
          // On a dark colour the word is in the page's colour.
          if (lightness(rgbOf(word.colour.glow)) < 140) ink = settings.background;
        }
        g.font = `${word.inUse ? 600 : 400} ${words.wordMm * px}px ${FONT}`;
        g.fillStyle = ink;
        g.textAlign = 'center';
        g.fillText(word.text, x, y);
      }
    }
    g.restore();
  }

  return {
    // Choose a colour by its name. Answers false if there is none.
    setColour(name) {
      const found = settings.colours.find((one) => one.name === name);
      if (found) colour = found;
      return !!found;
    },
    colour: () => colour,
    // The colour after the one in use, round and round.
    nextColour() {
      return settings.colours[(settings.colours.indexOf(colour) + 1) % settings.colours.length];
    },

    // The cells the fingers play at this moment: [{ rows, row, column }].
    press(list) {
      fingers = list.length;
      glow.press(list);
    },
    // The cell whose note the drone button keeps going; null lets it go.
    keep: (cell, fadeSeconds) => glow.keep(cell, fadeSeconds),

    // Move the lights and the board's cream on to the time given. Answers
    // true while anything is still changing.
    step(nowMs) {
      const dt = lastMs === null ? 0 : Math.min(release.longestStepMs, Math.max(0, nowMs - lastMs)) / 1000;
      lastMs = nowMs;
      const moving = glow.step(dt);
      const busy = fingers > 0 || glow.any();
      if (busy) {
        quietSeconds = 0;
        cream = Math.max(0, cream - dt / settings.cream.outSeconds);
      } else {
        quietSeconds += dt;
        if (quietSeconds >= settings.cream.backAfterSeconds) cream = Math.min(1, cream + dt / settings.cream.inSeconds);
      }
      const settled = cream === 1 || (busy && cream === 0);
      if (settled && !moving) lastMs = null; // the next step begins a new count of time
      return moving || !settled;
    },

    // Draw the page. panel: { strength, rows } of the settings. `between`,
    // where given, draws what lies over the light and under the settings.
    draw(g, view, panel, between) {
      g.fillStyle = settings.background;
      g.fillRect(0, 0, view.width, view.height);
      const box = boardBox(view.placement);
      if (colour.glow) {
        if (cream > 0) {
          g.save();
          g.globalAlpha = cream;
          g.fillStyle = settings.rest;
          g.fillRect(box.left, box.top, box.width, box.height);
          g.restore();
        }
        drawCells(g, box);
      }
      if (between) between();
      drawPanel(g, view.placement, box, panel.strength, panel.rows);
    },

    // For the debug view and the checks: what is lit, and how much of the
    // board's cream shows.
    lit: () => glow.cells(),
    cream: () => cream,
  };
}
