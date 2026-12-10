// The "lit" look: a faint egg, the exact outline filled with one flat
// colour barely apart from the background, and on it the cells that are
// lit: flat blocks of colour, cut off by the outline, each coming on while
// it is pressed and fading when it is left. The colours come from a colour
// set and lean with the tuning (src/look/lit-cells.js).
import { rgbText } from './colour.js';
import { cellRectMm, cellRgb } from './lit-cells.js';
import { createLitState } from './lit-state.js';
import { drawRestingEgg, traceEgg } from './lit-draw.js';

// settings: the release's `look`. columns: how many columns its surface has.
export function createLitLook(settings, columns) {
  const state = createLitState(settings, columns);

  function draw(g, view) {
    const { placement } = view;
    const tint = state.tint();
    drawRestingEgg(g, view, settings, tint);
    const cells = state.glow.cells();
    if (!tint || cells.length === 0) return;

    // Cell edges are put on whole screen pixels, so that two lit cells side
    // by side meet without a seam.
    const ratio = (g.getTransform ? g.getTransform().a : 1) || 1;
    const snap = (value) => Math.round(value * ratio) / ratio;
    g.save();
    traceEgg(g, placement);
    g.clip(); // a cell never shows outside the egg
    for (const cell of cells) {
      const rect = cellRectMm(cell.rows, columns, cell);
      const left = snap(placement.centreX + rect.xMm * placement.pxPerMm);
      const right = snap(placement.centreX + (rect.xMm + rect.widthMm) * placement.pxPerMm);
      const bottom = snap(placement.baseY - rect.heightMm * placement.pxPerMm);
      const top = snap(placement.baseY - (rect.heightMm + rect.tallMm) * placement.pxPerMm);
      g.globalAlpha = cell.level;
      g.fillStyle = rgbText(cellRgb(settings, state.set(), cell.scale, cell, tint));
      g.fillRect(left, top, right - left, bottom - top);
    }
    g.restore();
  }

  return {
    setTuning: state.setTuning,
    setSet: state.setSet,
    set: () => state.set().name,
    // The cell under the playing thumb; null when no thumb plays.
    press: (cell, scale, rows) => state.glow.press(cell, scale, rows),
    // The cell whose note the drone button keeps going; null lets it go.
    keep: (cell, scale, rows, fadeMs) => state.glow.keep(cell, scale, rows, fadeMs),
    sing: state.sing,
    showSet: state.showSet,
    step: state.step,
    draw,
    // For the debug view and the checks: what is lit, and the tint shown.
    lit: () => state.glow.cells(),
    tint: state.tint,
  };
}
