// The hold spot: an invisible patch of the background, to the lower left of
// the egg, where a resting finger holds a note (see src/instrument.js). It
// is given by a few lengths, all measured from the egg, so it sits the same
// on every screen. No browser parts.
import { EGG_HEIGHT_MM, isInsideEgg } from '../surface/egg-outline.js';

// settings:
//   aboveBaseMm  how far above the egg's base the spot begins
//   belowBaseMm  how far below the egg's base it ends
//   edgeMm       a strip at the page's left edge that is left free, where a
//                browser takes a swipe to mean "back"
//   gapMm        how far the spot keeps from the egg's outline
//   rightMm      how far right it reaches, from the egg's axis (0: the axis)
export function createHoldSpot(settings) {
  // Whether a point is on the egg, or closer to it than the gap.
  function nearEgg(xMm, heightMm) {
    if (isInsideEgg(xMm, heightMm)) return true;
    for (let k = 0; k < 12; k += 1) {
      const turn = (k / 12) * Math.PI * 2;
      if (isInsideEgg(xMm + settings.gapMm * Math.cos(turn), heightMm + settings.gapMm * Math.sin(turn))) return true;
    }
    return false;
  }
  return {
    // Whether a point is in the spot. Positions are millimetres on the egg:
    // x from its axis, height from its base. pageLeftMm: where the page's
    // left edge is, in the same measure (a negative number).
    has(xMm, heightMm, pageLeftMm) {
      if (xMm > settings.rightMm || xMm < pageLeftMm + settings.edgeMm) return false;
      if (heightMm > settings.aboveBaseMm || heightMm < -settings.belowBaseMm) return false;
      if (heightMm > EGG_HEIGHT_MM + settings.gapMm) return true;
      return !nearEgg(xMm, heightMm);
    },
  };
}
