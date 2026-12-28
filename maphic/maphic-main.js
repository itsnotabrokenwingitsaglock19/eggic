// Starts maphic: the board that two fingers play. It connects touch to the
// instrument (src/instrument.js), to the settings (src/maphic/panel.js) and
// to the picture (src/maphic/look.js).
//
// A finger that lands on the board plays; two may play at once. A finger
// that rests on the unseen box below the board keeps a note going (the
// drone button). A finger held still above the board, while no other finger
// plays, opens the settings, and whatever sounds then fades away, the kept
// note too; while they are open the board plays nothing, and a tap on a
// word chooses the voice, the scale, the octave or the next colour.
import { LIFE_SIZE_CSS_PX_PER_MM, placeEgg } from './surface/screen.js';
import { createBoardSurface } from './surface/board.js';
import { createChosenTuning } from './tuning/chosen.js';
import { createHoldBox } from './input/hold-box.js';
import { trackTouches } from './input/touches.js';
import { createInstrument } from './instrument.js';
import { createPanel } from './maphic/panel.js';
import { createLook } from './maphic/look.js';
import { debugRequested, drawDebug } from './debug.js';

// The phone's own storage, or null where there is none or it is refused
// (private browsing).
function phoneStorage() {
  try {
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

export function start(release) {
  const debug = debugRequested();
  const canvas = document.getElementById('egg');
  const g = canvas.getContext('2d');
  const board = release.surface;

  const look = createLook(release);
  const panel = createPanel(release.panel, board);
  const instrument = createInstrument(release, {
    debug,
    begins: release.touch.begins,
    fingers: release.touch.fingers,
    // The parts only this release uses.
    parts: {
      surfaces: { board: createBoardSurface },
      tunings: { chosen: createChosenTuning },
      holdSpot: createHoldBox,
    },
    onTuning: () => requestFrame(),
  });
  const tuning = instrument.tuning;

  const view = { width: 0, height: 0, placement: null };
  let frameWanted = false;

  // ---- the colour -------------------------------------------------------------

  // The colour is kept on the phone, so the board reopens in the colour it
  // was left in. Anything unusable kept there is ignored.
  const storage = release.look.rememberColour ? phoneStorage() : null;
  const storageKey = `eggic.${release.id}.colour`;
  try {
    if (storage) look.setColour(storage.getItem(storageKey));
  } catch (error) {
    // The phone refuses storage: the board starts in its first colour.
  }

  function stepColour() {
    const next = look.nextColour();
    look.setColour(next.name);
    try {
      if (storage) storage.setItem(storageKey, next.name);
    } catch (error) {
      // The phone refuses storage: the colour lasts for this visit only.
    }
  }

  // ---- the settings -----------------------------------------------------------

  // The values a row of the settings shows now: the two a tuning row sets
  // between, or the one colour in use.
  function valuesOf(row) {
    if (row.sets === 'colour') return [look.colour().name];
    const offered = tuning.options();
    return { voice: offered.voices, scale: offered.scales, register: offered.registers }[row.sets];
  }

  // A tap on a word: the colour steps on, a tuning value is chosen. The
  // instrument answers a new tuning with its sound.
  function choose(found) {
    if (found.sets === 'colour') stepColour();
    else tuning.choose(found.sets, found.value);
  }

  // The settings as the picture draws them.
  function panelShown(nowMs) {
    const strength = panel.strength(nowMs);
    if (strength <= 0) return { strength, rows: [] };
    const current = tuning.current();
    const rows = panel.places(valuesOf).map((place) => ({
      kind: place.row.kind,
      topMm: place.top,
      words: place.words.map((word) =>
        place.row.sets === 'colour'
          ? { text: word.value, xMm: word.x, yMm: word.y, inUse: true, colour: look.colour() }
          : { text: place.row.words[word.value] || word.value, xMm: word.x, yMm: word.y, inUse: current[place.row.sets] === word.value, colour: null },
      ),
    }));
    return { strength, rows };
  }

  // ---- the picture ------------------------------------------------------------

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    view.width = window.innerWidth;
    view.height = window.innerHeight;
    canvas.width = Math.round(view.width * ratio);
    canvas.height = Math.round(view.height * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    // The board is placed as the egg is: life size, its middle at the
    // middle of the page.
    view.placement = placeEgg({
      viewWidth: view.width,
      viewHeight: view.height,
      centreAtFraction: board.centreAtFraction,
      pxPerMm: LIFE_SIZE_CSS_PX_PER_MM,
      eggHeightMm: board.heightMm,
    });
    requestFrame();
  }

  function requestFrame() {
    if (frameWanted) return;
    frameWanted = true;
    window.requestAnimationFrame(frame);
  }

  // Tell the look which cells the fingers play, and which cell's note the
  // drone button keeps going.
  let keptShown = null;
  function showFingers() {
    const rows = instrument.surface().rows;
    look.press(instrument.nowPlaying().map((reading) => ({ rows, row: reading.cell.row, column: reading.cell.column })));
    const kept = instrument.kept();
    if (kept === keptShown) return;
    if (kept) look.keep({ rows: kept.rows, row: kept.cell.row, column: kept.cell.column });
    else look.keep(null, release.hold.fadeSeconds);
    keptShown = kept;
  }

  function frame() {
    frameWanted = false;
    const nowMs = performance.now();
    const count = touches.list().length;
    const settings = panel.tick(nowMs, freeFingers().length);
    // As the settings open, whatever sounds fades away.
    if (settings.opened) instrument.hush(release.panel.hushSeconds);
    instrument.update(touches.list(), view.placement);
    showFingers();
    const moving = look.step(nowMs);
    look.draw(g, view, panelShown(nowMs));
    if (debug) drawDebug(g, view, instrument.surface(), debugLines());
    // Keep drawing while a finger is down (a long hold is told by time
    // alone, and so is the vibrato of a resting finger), while lights are
    // fading or the board's cream is coming back, and while the settings
    // are showing.
    if (moving || settings.busy || count > 0) requestFrame();
  }

  // ---- touch ------------------------------------------------------------------

  // The fingers on the screen that are not on the drone button. A finger
  // on the button does not keep the settings from opening: the note it
  // keeps fades away with the rest as they open.
  const freeFingers = () => touches.list().filter((one) => !instrument.holds(one.id));

  // Where a touch is, in millimetres from the board's middle, y down.
  function fromMiddle(touch) {
    return {
      x: (touch.x - view.placement.centreX) / view.placement.pxPerMm,
      y: (touch.y - view.placement.centreY) / view.placement.pxPerMm,
    };
  }

  function onTouch(kind, touch) {
    const spot = fromMiddle(touch);
    const nowMs = performance.now();
    if (kind === 'down') {
      // While the settings are open every touch is theirs. Otherwise a
      // finger on the drone button is not for the settings.
      const holds = !panel.isOpen() && instrument.wouldHold(touch, view.placement);
      const alone = freeFingers().every((one) => one.id === touch.id);
      const taken = holds ? false : panel.down(touch.id, spot, alone, nowMs);
      instrument.touch(kind, touch, touches.list(), view.placement, !taken);
    } else if (kind === 'move') {
      panel.move(touch.id, spot);
      instrument.touch(kind, touch, touches.list(), view.placement);
    } else {
      instrument.touch(kind, touch, touches.list(), view.placement);
      const found = panel.up(touch.id, nowMs, touch.cancelled, valuesOf);
      if (found) choose(found);
    }
    showFingers();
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

  // ---- debug readings (only with ?debug in the address) -----------------------

  function debugLines() {
    return [
      `view ${view.width} x ${view.height}  ${view.placement.pxPerMm.toFixed(3)} px/mm`,
      `touches ${touches.list().length}  playing ${instrument.nowPlaying().length}`,
      `settings ${panel.isOpen() ? 'open' : 'closed'}  colour ${look.colour().name}  lit ${look.lit().length}  cream ${look.cream().toFixed(2)}`,
    ].concat(instrument.readings());
  }

  if (debug) {
    window.eggicDebug = {
      engine: instrument.engine,
      touches,
      tuning,
      view,
      panel,
      look,
      lastReading: instrument.lastReading,
      nowPlaying: instrument.nowPlaying,
      kept: instrument.kept,
    };
  }

  // ---- go ---------------------------------------------------------------------

  resize();
  instrument.start().then(requestFrame);
}
