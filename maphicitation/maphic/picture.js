// The soft picture of maphic's lit cells: light whose edges fade, worked
// out at a coarse size (a few pixels per millimetre) and later stretched
// smooth over the board. Plain arithmetic, no browser parts.
//
// The picture is a grid of pixels over the board. Pixels are kept as a
// browser keeps them: four numbers each (red, green, blue and how solid,
// 0 to 255), row after row from the top.
import { softStretch } from '../look/soft-picture.js';

// board: { widthMm, heightMm, columns }. pxPerMm: how fine the picture is.
// featherMm: how soft a cell's edges are.
export function createPicture(board, pxPerMm, featherMm) {
  const width = Math.ceil(board.widthMm * pxPerMm);
  const height = Math.ceil(board.heightMm * pxPerMm);
  const size = { width, height, pxPerMm, widthMm: width / pxPerMm, heightMm: height / pxPerMm };
  const light = new Float32Array(width * height);
  const known = new Map(); // how many rows -> the shares of its columns and rows

  // Where the middle of a pixel lies on the board, in millimetres: x from
  // the board's left edge, y down from its top.
  const xMm = (column) => (column + 0.5) / pxPerMm;
  const yMm = (row) => (row + 0.5) / pxPerMm;

  // How strongly each column of cells, and each row, counts at every pixel
  // across and down the picture. The outermost cells go on past the
  // board's edge, so their light does not thin out towards it. Everywhere,
  // the columns add up to 1 and so do the rows: cells lit side by side
  // melt into one another and the grid is not seen.
  function sharesFor(rows) {
    if (known.has(rows)) return known.get(rows);
    const across = [];
    for (let column = 0; column < board.columns; column += 1) {
      const low = column === 0 ? -Infinity : (column * board.widthMm) / board.columns;
      const high = column === board.columns - 1 ? Infinity : ((column + 1) * board.widthMm) / board.columns;
      const share = new Float32Array(width);
      for (let x = 0; x < width; x += 1) share[x] = softStretch(xMm(x), low, high, featherMm);
      across.push(share);
    }
    const down = [];
    for (let row = 0; row < rows; row += 1) {
      // Row 0 is at the base, which is the bottom of the picture.
      const low = row === rows - 1 ? -Infinity : board.heightMm - ((row + 1) * board.heightMm) / rows;
      const high = row === 0 ? Infinity : board.heightMm - (row * board.heightMm) / rows;
      const share = new Float32Array(height);
      for (let y = 0; y < height; y += 1) share[y] = softStretch(yMm(y), low, high, featherMm);
      down.push(share);
    }
    const shares = { across, down };
    known.set(rows, shares);
    return shares;
  }

  const FAINT = 0.002; // beyond this share a cell adds nothing that could be seen
  const reach = (share) => {
    let first = 0;
    let last = share.length - 1;
    while (first < last && share[first] < FAINT) first += 1;
    while (last > first && share[last] < FAINT) last -= 1;
    return [first, last];
  };

  return {
    size,

    // The light of the cells at every pixel: each { rows, row, column,
    // level } adds a patch of its level with soft edges. Answers the
    // light, one number per pixel, 0 where nothing is lit; it is the same
    // list every time, filled anew.
    lightOf(cells) {
      light.fill(0);
      for (const cell of cells) {
        const { across, down } = sharesFor(cell.rows);
        const shareX = across[cell.column];
        const shareY = down[cell.row];
        const [left, right] = reach(shareX);
        const [top, bottom] = reach(shareY);
        for (let y = top; y <= bottom; y += 1) {
          const rowLight = shareY[y] * cell.level;
          for (let x = left; x <= right; x += 1) light[y * width + x] += shareX[x] * rowLight;
        }
      }
      return light;
    },

    // Paint the cells into `pixels` in one colour: `glow` ([red, green,
    // blue]) where the light is up to once over, more solid the more
    // light, and from there towards `deep` as the light goes to twice over.
    // Where nothing is lit the picture is clear.
    paint(pixels, cells, glow, deep) {
      this.lightOf(cells);
      for (let i = 0; i < light.length; i += 1) {
        const value = light[i];
        const at = i * 4;
        if (value < FAINT) {
          pixels[at] = 0;
          pixels[at + 1] = 0;
          pixels[at + 2] = 0;
          pixels[at + 3] = 0;
          continue;
        }
        const over = Math.min(1, Math.max(0, value - 1));
        pixels[at] = glow[0] + (deep[0] - glow[0]) * over;
        pixels[at + 1] = glow[1] + (deep[1] - glow[1]) * over;
        pixels[at + 2] = glow[2] + (deep[2] - glow[2]) * over;
        pixels[at + 3] = Math.min(1, value) * 255;
      }
    },
  };
}

// A soft-edged patch: how solid it is at every pixel of a picture `width`
// by `height` pixels, 1 in its middle and fading to nothing at the
// picture's edges over about three times `featherPx`.
export function softPatch(width, height, featherPx) {
  const inset = featherPx * 2.4;
  const solid = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const down = softStretch(y + 0.5, inset, height - inset, featherPx);
    for (let x = 0; x < width; x += 1) {
      solid[y * width + x] = Math.max(0, softStretch(x + 0.5, inset, width - inset, featherPx) * down);
    }
  }
  return solid;
}
