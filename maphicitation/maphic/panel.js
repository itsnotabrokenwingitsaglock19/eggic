// The settings of maphic: words that lie on the board. Plain arithmetic,
// no browser parts; src/maphic/look.js draws them.
//
// A finger held still on the background above the board for a moment
// opens them, if it is alone (a finger on the drone button aside). While they are open the board plays nothing. The
// words stand in rows in the middle of the board. A row of two words sets
// one thing to one of two values: the word of the value in use is dark,
// and a tap on the other word chooses it. A row of one word steps on to
// the next value with every tap. A tap beside the board closes the
// settings, and they close by themselves when they are left alone.
//
// Positions are millimetres from the middle of the board, x to the right
// and y down.

// settings: the release's `panel`. board: { widthMm, heightMm }.
export function createPanel(settings, board) {
  const halfWidth = board.widthMm / 2;
  const halfHeight = board.heightMm / 2;
  const rows = settings.rows;
  const top = -(rows.length * settings.rowMm) / 2;

  let press = null; // the finger that may be starting the long hold
  const taps = new Map(); // touch id -> where that touch landed while the settings were open
  let openedMs = null; // when they opened; null while closed
  let closedMs = null; // when they began to close; null unless closing
  let levelAtClose = 0;
  let lastTouchMs = 0;

  const isOpen = () => openedMs !== null && closedMs === null;
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const onBoard = (spot) => Math.abs(spot.x) <= halfWidth && Math.abs(spot.y) <= halfHeight;
  // Where the hold that opens the settings may begin: above the board.
  const opensFrom = (spot) => spot.y < -(halfHeight + settings.aboveMm);

  // How visible the settings are, from 0 to 1.
  function strength(nowMs) {
    if (openedMs === null) return 0;
    const since = Math.max(0, nowMs - (closedMs === null ? openedMs : closedMs)) / settings.fadeMs;
    if (closedMs === null) return Math.min(1, since);
    return Math.max(0, levelAtClose * (1 - since));
  }

  function close(nowMs) {
    if (!isOpen()) return;
    levelAtClose = strength(nowMs);
    closedMs = nowMs;
    taps.clear();
  }

  // The places of the words: for every row its middle height and, for each
  // of its words, the middle of the word's place and the place's size. A
  // row of one word has one place as wide as two.
  function places(valuesOf) {
    return rows.map((row, index) => {
      const y = top + (index + 0.5) * settings.rowMm;
      const values = valuesOf(row);
      const one = values.length === 1;
      return {
        row,
        y,
        top: top + index * settings.rowMm,
        words: values.map((value, at) => ({
          value,
          x: one ? 0 : (at - (values.length - 1) / 2) * settings.columnMm,
          y,
          widthMm: one ? 2 * settings.columnMm : settings.columnMm,
          heightMm: settings.rowMm,
        })),
      };
    });
  }

  // What a tap at a spot means: { sets, value } for a word, 'beside' for a
  // tap beside the board, null for a tap on the board that is on no word.
  function hit(spot, valuesOf) {
    if (!onBoard(spot)) return 'beside';
    for (const place of places(valuesOf)) {
      for (const word of place.words) {
        if (Math.abs(spot.x - word.x) <= word.widthMm / 2 && Math.abs(spot.y - word.y) <= word.heightMm / 2) {
          return { sets: place.row.sets, value: word.value };
        }
      }
    }
    return null;
  }

  return {
    isOpen,
    strength,
    places,

    // A finger lands. `alone`: no other finger is on the screen, the one
    // on the drone button aside. Answers
    // true if the touch is for the settings, and so not for the board.
    down(id, spot, alone, nowMs) {
      if (isOpen()) {
        lastTouchMs = nowMs;
        taps.set(id, { from: spot, moved: false });
        return true;
      }
      press = alone && opensFrom(spot) ? { id, from: spot, sinceMs: nowMs } : null;
      return false;
    },

    move(id, spot) {
      if (press && press.id === id && apart(spot, press.from) > settings.stillMm) press = null;
      const tap = taps.get(id);
      if (tap && apart(spot, tap.from) > settings.stillMm) tap.moved = true;
    },

    // A finger lifts, or its touch is cancelled. `valuesOf(row)` gives the
    // values a row shows now. Answers what the tap chose, { sets, value },
    // or null: a tap beside the board closes the settings, and a cancelled
    // touch is never a tap.
    up(id, nowMs, cancelled, valuesOf) {
      if (press && press.id === id) press = null;
      if (isOpen()) lastTouchMs = nowMs;
      const tap = taps.get(id);
      if (!tap) return null;
      taps.delete(id);
      if (!isOpen() || tap.moved || cancelled) return null;
      const found = hit(tap.from, valuesOf);
      if (found === 'beside') {
        close(nowMs);
        return null;
      }
      return found;
    },

    // Called on every frame with the number of fingers on the screen, the
    // one on the drone button aside.
    // Answers { busy, opened }: busy while the settings need further
    // frames, opened in the frame in which they open.
    tick(nowMs, fingerCount) {
      let opened = false;
      if (press && fingerCount !== 1) press = null;
      if (press && nowMs - press.sinceMs >= settings.holdMs) {
        press = null;
        openedMs = nowMs;
        closedMs = null;
        lastTouchMs = nowMs;
        opened = true;
      }
      if (isOpen()) {
        if (fingerCount > 0) lastTouchMs = nowMs;
        else if (nowMs - lastTouchMs >= settings.stayMs) close(nowMs);
      }
      if (closedMs !== null && strength(nowMs) <= 0) {
        openedMs = null;
        closedMs = null;
      }
      return { busy: press !== null || openedMs !== null, opened };
    },
  };
}
