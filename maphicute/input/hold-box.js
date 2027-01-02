// The hold box: the hold spot (src/input/hold-spot.js) of a release whose
// surface is a board. An invisible patch of the background below the board,
// on the left, where a resting finger holds a note (see src/instrument.js).
// It is given by a few lengths, all measured from the board, so it sits the
// same on every screen. No browser parts.

// settings:
//   belowMm   how far below the board's base the box begins
//   depthMm   how far down it goes from there
//   edgeMm    a strip at the page's left edge that is left free, where a
//             browser takes a swipe to mean "back"
//   rightMm   how far right it reaches, from the board's middle line (0: the line)
export function createHoldBox(settings) {
  return {
    // Whether a point is in the box. Positions are millimetres on the
    // board: x from its middle line, height from its base. pageLeftMm:
    // where the page's left edge is, in the same measure (a negative number).
    has(xMm, heightMm, pageLeftMm) {
      if (xMm > settings.rightMm || xMm < pageLeftMm + settings.edgeMm) return false;
      return heightMm <= -settings.belowMm && heightMm >= -(settings.belowMm + settings.depthMm);
    },
  };
}
