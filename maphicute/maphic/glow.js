// The light of maphic's cells. Plain arithmetic, no browser parts.
//
// A cell is lit while a finger plays it, and while the drone button keeps
// its note. When a finger leaves a cell, the light it gave stays behind and
// fades away evenly in a fixed time, so a slide leaves a trail. Light adds up: a cell that
// two fingers play, or one that a finger plays while the light another left
// there is still fading, is lit more than once over, and the picture shows
// that as a deeper shade (src/maphic/picture.js).

const MOST = 2; // light beyond twice over is not told apart

// settings: the release's `look`; its riseSeconds and fadeSeconds are used.
export function createGlow(settings) {
  const cells = new Map(); // "rows row column" -> the cell and its light
  let kept = null; // the key of the cell whose note is kept

  const keyOf = (cell) => `${cell.rows} ${cell.row} ${cell.column}`;
  function cellFor(cell) {
    const key = keyOf(cell);
    if (!cells.has(key)) {
      cells.set(key, {
        rows: cell.rows,
        row: cell.row,
        column: cell.column,
        fingers: 0, // how many fingers play it now
        light: 0, // the light of those fingers and of the kept note, as it is shown
        left: 0, // the light left behind, fading
        leftFrom: 0, // how much was left behind when it last began to fade
        fadeSeconds: settings.fadeSeconds, // how long the light left behind takes to go
        letGoSeconds: 0, // set when its kept note is let go: how long that light takes
      });
    }
    return cells.get(key);
  }
  const wanted = (cell, key) => Math.max(cell.fingers, key === kept ? 1 : 0);

  return {
    // The cells the fingers play at this moment: a list of { rows, row,
    // column }, one for every playing finger (`rows`: how many rows the
    // board has in the scale of the moment).
    press(list) {
      for (const cell of cells.values()) cell.fingers = 0;
      for (const one of list) cellFor(one).fingers += 1;
    },

    // The cell whose note the drone button keeps going; null lets it go,
    // and its light then fades over `fadeSeconds`, with the sound.
    keep(cell, fadeSeconds) {
      if (cell) {
        kept = keyOf(cell);
        cellFor(cell);
        return;
      }
      const was = kept ? cells.get(kept) : null;
      kept = null;
      if (was) was.letGoSeconds = fadeSeconds || settings.fadeSeconds;
    },

    // Let dt seconds pass. Answers true while any light is still changing.
    step(dt) {
      let moving = false;
      for (const [key, cell] of cells) {
        const goal = wanted(cell, key);
        if (cell.light < goal) {
          cell.light = Math.min(goal, cell.light + dt / settings.riseSeconds);
          if (cell.light < goal) moving = true;
        } else if (cell.light > goal) {
          // What is no longer played stays behind and fades.
          cell.left = Math.min(MOST, cell.left + cell.light - goal);
          cell.leftFrom = cell.left;
          cell.fadeSeconds = cell.letGoSeconds || settings.fadeSeconds;
          cell.light = goal;
        }
        cell.letGoSeconds = 0;
        if (cell.left > 0) {
          // However much was left, it has all gone after fadeSeconds.
          cell.left = Math.max(0, cell.left - (dt / cell.fadeSeconds) * cell.leftFrom);
          moving = true;
        }
        if (cell.light === 0 && cell.left === 0 && goal === 0) cells.delete(key);
      }
      return moving;
    },

    // What is lit: a list of { rows, row, column, level }, level above 0
    // and at most 2; above 1 where light lies on light.
    cells() {
      const lit = [];
      for (const cell of cells.values()) {
        const level = Math.min(MOST, cell.light + cell.left);
        if (level > 0) lit.push({ rows: cell.rows, row: cell.row, column: cell.column, level });
      }
      return lit;
    },

    // Whether anything is lit or about to be.
    any() {
      for (const [key, cell] of cells) {
        if (cell.light > 0 || cell.left > 0 || wanted(cell, key) > 0) return true;
      }
      return false;
    },

    // Put every light out at once.
    clear() {
      cells.clear();
      kept = null;
    },
  };
}
