// Starts a release: reads its settings, picks the parts it names, and
// connects touch to the instrument (src/instrument.js) and to the picture.
import { EGG_HEIGHT_MM } from './surface/egg-outline.js';
import { LIFE_SIZE_CSS_PX_PER_MM, placeEgg } from './surface/screen.js';
import { createInstrument } from './instrument.js';
import { createSweepLook } from './look/sweep-look.js';
import { trackTouches } from './input/touches.js';
import { debugRequested, drawDebug } from './debug.js';

// The looks a release can pick from, by the names used in its settings.
const LOOKS = { sweep: createSweepLook };

export function start(release) {
  const debug = debugRequested();
  const canvas = document.getElementById('egg');
  const g = canvas.getContext('2d');

  if (!LOOKS[release.look.kind]) throw new Error(`unknown look: ${release.look.kind}`);
  const look = LOOKS[release.look.kind](release.look);
  const instrument = createInstrument(release, {
    debug,
    // The egg's colour follows the tuning.
    onTuning(current) {
      look.setTuning(current, performance.now());
      requestFrame();
    },
  });

  const view = { width: 0, height: 0, placement: null };
  let frameWanted = false;

  // ---- the picture ------------------------------------------------------

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    view.width = window.innerWidth;
    view.height = window.innerHeight;
    canvas.width = Math.round(view.width * ratio);
    canvas.height = Math.round(view.height * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    view.placement = placeEgg({
      viewWidth: view.width,
      viewHeight: view.height,
      centreAtFraction: release.surface.centreAtFraction,
      pxPerMm: LIFE_SIZE_CSS_PX_PER_MM,
      eggHeightMm: EGG_HEIGHT_MM,
    });
    requestFrame();
  }

  function requestFrame() {
    if (frameWanted) return;
    frameWanted = true;
    window.requestAnimationFrame(frame);
  }

  function frame(nowMs) {
    frameWanted = false;
    // The highlight sits under the playing thumb.
    look.setThumb(instrument.update(touches.list(), view.placement), performance.now());
    const moving = look.step(nowMs);
    look.draw(g, view);
    if (debug) drawDebug(g, view, instrument.surface(), debugLines());
    // Keep drawing while a finger is down (vibrato grows while the thumb is
    // still, with no touch events to announce it) or the picture is still
    // changing (the highlight fading, the colour blending).
    if (moving || touches.list().length > 0) requestFrame();
  }

  // ---- touch ------------------------------------------------------------

  function onTouch(kind, touch) {
    look.setThumb(instrument.touch(kind, touch, touches.list(), view.placement), performance.now());
    requestFrame();
  }

  const touches = trackTouches(canvas, onTouch);

  // No stuck notes: when the page is hidden, loses focus or is left, every
  // touch is forgotten and every sound stopped.
  function silence() {
    touches.clear();
    instrument.silence();
    requestFrame();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence();
  });
  window.addEventListener('pagehide', silence);
  window.addEventListener('blur', silence);

  // Some browsers only allow sound from the end of a touch, or from a click
  // or a key, so those count as well.
  for (const name of ['touchend', 'click', 'keydown']) {
    document.addEventListener(name, () => instrument.unlock());
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);

  // ---- debug readings ---------------------------------------------------

  function debugLines() {
    return [
      `view ${view.width} x ${view.height}  ${view.placement.pxPerMm.toFixed(3)} px/mm`,
      `touches ${touches.list().length}`,
    ].concat(instrument.readings());
  }

  if (debug) {
    window.eggicDebug = {
      engine: instrument.engine,
      touches,
      tuning: instrument.tuning,
      view,
      lastReading: instrument.lastReading,
    };
  }

  // ---- go ---------------------------------------------------------------

  look.setTuning(instrument.tuning.current(), performance.now());
  resize();
  instrument.start().then(requestFrame);
}
