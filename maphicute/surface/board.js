// The board surface layout: a rectangle, with the rows and columns of the
// grid layout (src/surface/grid.js) over all of it. The rows are the notes
// of the scale, the lowest at the base; what the columns add is the
// release's choice (see src/engine/cells.js). Every row has every column.
//
// Positions are given as on the egg, so that the instrument can treat the
// two alike: x across from the board's middle line, height up from its base.

export const BOARD_DEFAULTS = {
  columns: 6,
  // How far past a cell's edge a finger must go before the note changes.
  // Without it a finger resting on an edge would flicker between two notes.
  edgeMarginMm: 0.4,
  // The tone of every note, from 0 (dark) to 1 (bright).
  tone: 0.7,
};

// settings: the release's `surface`; its widthMm and heightMm are the
// board's size.
export function createBoardSurface(settings, rowCount) {
  const option = (name) => (settings[name] === undefined ? BOARD_DEFAULTS[name] : settings[name]);
  const { widthMm, heightMm } = settings;
  if (!(widthMm > 0 && heightMm > 0)) throw new Error('the board needs a width and a height');
  const rows = rowCount;
  const columns = option('columns');
  const edgeMarginMm = option('edgeMarginMm');
  const tone = option('tone');
  const rowHeightMm = heightMm / rows;
  const columnWidthMm = widthMm / columns;
  const halfMm = widthMm / 2;

  const isInside = (xMm, atMm) => Math.abs(xMm) <= halfMm && atMm >= 0 && atMm <= heightMm;

  // The cell at a point: { row, column }, rows counted from 0 at the base,
  // columns from 0 at the left. null outside the board.
  function cellAt(xMm, atMm) {
    if (!isInside(xMm, atMm)) return null;
    return {
      row: Math.min(rows - 1, Math.floor(atMm / rowHeightMm)),
      column: Math.min(columns - 1, Math.max(0, Math.floor((xMm + halfMm) / columnWidthMm))),
    };
  }

  // The cell for a finger that is already playing `current`: it stays in
  // that row, and in that column, until it is clearly inside another one.
  function cellFrom(xMm, atMm, current) {
    const cell = cellAt(xMm, atMm);
    if (!cell || !current) return cell;
    let { row, column } = cell;
    if (row !== current.row) {
      const bottom = current.row * rowHeightMm - edgeMarginMm;
      const top = (current.row + 1) * rowHeightMm + edgeMarginMm;
      if (atMm >= bottom && atMm <= top) row = current.row;
    }
    if (column !== current.column) {
      const left = -halfMm + current.column * columnWidthMm - edgeMarginMm;
      const right = -halfMm + (current.column + 1) * columnWidthMm + edgeMarginMm;
      if (xMm >= left && xMm <= right) column = current.column;
    }
    return { row, column };
  }

  function locate(xMm, atMm) {
    return { inside: isInside(xMm, atMm), tone };
  }

  // Where the edges between rows and between columns are, for the debug
  // view: heights from the base, and positions across from the middle line.
  function rowEdgesMm() {
    const edges = [];
    for (let i = 1; i < rows; i += 1) edges.push(i * rowHeightMm);
    return edges;
  }
  function columnEdgesMm() {
    const edges = [];
    for (let i = 1; i < columns; i += 1) edges.push(-halfMm + i * columnWidthMm);
    return edges;
  }

  return { rows, columns, widthMm, heightMm, rowHeightMm, columnWidthMm, cellAt, cellFrom, locate, rowEdgesMm, columnEdgesMm };
}
