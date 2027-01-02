// The app of the releases that have sand on maphic's board: the board that
// two fingers play, with sand on it that lies in traced pictures
// (maphicitation, maphicute, maphicoloric). A release's starting file brings
// its pictures.
// The app connects touch to the instrument (src/instrument.js), to the
// settings (src/maphic/panel.js), to the sand (src/maphicitation/play.js)
// and to what is seen (src/maphicitation/look.js). The touches and the
// settings work as in src/maphic-main.js.
//
// A finger that lands on the board plays; two may play at once. A finger
// that rests on the unseen box below the board keeps a note going (the
// drone button). A finger held still above the board, while no other finger
// plays, opens the settings, and whatever sounds then fades away, the kept
// note too; while they are open the board plays nothing, and a tap on a
// word chooses the voice, the scale, the octave or the next colour. In a
// release with layouts (`play.layouts`: which two pictures every note has)
// one more word steps on to the next layout, and in a release with sand
// steps (its pictures traced more than once, each time with another amount
// of sand in the light parts) another word steps on to the next of those.
import { LIFE_SIZE_CSS_PX_PER_MM, clientToEgg, placeEgg } from './surface/screen.js';
import { createBoardSurface } from './surface/board.js';
import { createChosenTuning } from './tuning/chosen.js';
import { createHoldBox } from './input/hold-box.js';
import { trackTouches } from './input/touches.js';
import { createInstrument } from './instrument.js';
import { createPanel } from './maphic/panel.js';
import { scaleNotes } from './engine/scales.js';
import { soundSettings } from './engine/expression.js';
import { createSand } from './maphicitation/sand.js';
import { createPlay } from './maphicitation/play.js';
import { createLook } from './maphicitation/look.js';
import { debugRequested, drawDebug } from './debug.js';

// The phone's own storage, or null where there is none or it is refused
// (private browsing).
export function phoneStorage() {
  try {
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

// release: the release's settings. pictures: its pictures, as
// src/maphicitation/unpack.js gives them.
// stepped: only for a release with sand steps. Such a release has every
// picture once in each step, each under a name of its own, and brings the
// pictures of the step it starts in; those of the other steps are given
// without their grains and come when their step is first used.
//   steps             the steps' names, in the order the settings step through them
//   step              the step it starts in
//   placesIn(table, step)  a table of places with its pictures named as that step has them
//   load(step)        promises that step's pictures
//   keep(step)        keeps the step on the phone
export function startBoardSand(release, pictures, stepped = null) {
  const debug = debugRequested();
  const canvas = document.getElementById('egg');
  const g = canvas.getContext('2d');
  const board = release.surface;

  // The step whose pictures the notes call, and the step the settings
  // show: the one chosen, which is in use once its pictures have come.
  let step = stepped ? stepped.step : null;
  let stepShown = step;
  const placesNow = (table) => (stepped ? stepped.placesIn(table, step) : table);

  const sand = createSand(release, pictures);
  const play = createPlay(stepped ? { ...release, play: { ...release.play, places: placesNow(release.play.places) } } : release, sand);
  const sound = soundSettings(release.sound);
  const look = createLook(release, sand);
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

  // The rings each head's dust streams along are worked out one picture at a
  // time while nothing else is to be done, so that no call has to wait.
  const later = window.requestIdleCallback ? (work) => window.requestIdleCallback(work) : (work) => window.setTimeout(work, 30);
  const prepare = () => {
    if (sand.prepare()) later(prepare);
  };

  const view = { width: 0, height: 0, ratio: 1, placement: null };
  let frameWanted = false;
  let lastMs = null; // when the last frame was drawn; null after a pause
  let frameMs = 0; // how long the last frame took to work out and draw (a debug reading)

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

  // ---- the layout -------------------------------------------------------------

  // A release with layouts starts in its first, and keeps the one in use on
  // the phone. Changing it calls nothing: the sand stays as it lies.
  const layouts = release.play.layouts || null;
  let layout = layouts ? layouts[0] : null;
  const layoutStorage = layouts && release.play.rememberLayout ? phoneStorage() : null;
  const layoutKey = `eggic.${release.id}.layout`;

  // Use a layout by its name. Answers false if there is none.
  function setLayout(name) {
    const found = layouts.find((one) => one.name === name);
    if (found && found !== layout) {
      layout = found;
      play.use(placesNow(found.places));
    }
    return !!found;
  }
  try {
    if (layoutStorage) setLayout(layoutStorage.getItem(layoutKey));
  } catch (error) {
    // The phone refuses storage: the board starts in its first layout.
  }

  function stepLayout() {
    setLayout(layouts[(layouts.indexOf(layout) + 1) % layouts.length].name);
    try {
      if (layoutStorage) layoutStorage.setItem(layoutKey, layout.name);
    } catch (error) {
      // The phone refuses storage: the layout lasts for this visit only.
    }
  }

  // ---- the sand step ----------------------------------------------------------

  // The next step is chosen. Its pictures are fetched if they are not there
  // yet, and from then on the notes call them. Nothing is called by it: the
  // sand stays as it lies.
  function stepSand() {
    const { steps } = stepped;
    const wanted = steps[(steps.indexOf(stepShown) + 1) % steps.length];
    stepShown = wanted;
    stepped.keep(wanted);
    stepped.load(wanted).then(
      (list) => {
        for (const picture of list) sand.load(picture);
        if (stepShown !== wanted) return; // another step has been chosen meanwhile
        step = wanted;
        play.use(placesNow(layout ? layout.places : release.play.places));
        later(prepare);
        requestFrame();
      },
      () => {
        // The pictures did not come: the step in use stays.
        if (stepShown !== wanted) return;
        stepShown = step;
        stepped.keep(step);
        requestFrame();
      },
    );
  }

  // ---- the settings -----------------------------------------------------------

  // The values a row of the settings shows now: the two a tuning row sets
  // between, or the one colour, layout or sand step in use.
  function valuesOf(row) {
    if (row.sets === 'colour') return [look.colour().name];
    if (row.sets === 'layout') return [layout.name];
    if (row.sets === 'sand') return [stepShown];
    const offered = tuning.options();
    return { voice: offered.voices, scale: offered.scales, register: offered.registers }[row.sets];
  }

  // A tap on a word: the colour, the layout or the sand step steps on, a
  // tuning value is chosen. The instrument answers a new tuning with its
  // sound.
  function choose(found) {
    if (found.sets === 'colour') stepColour();
    else if (found.sets === 'layout') stepLayout();
    else if (found.sets === 'sand') stepSand();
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
      words: place.words.map((word) => {
        if (place.row.sets === 'colour') return { text: word.value, xMm: word.x, yMm: word.y, inUse: true, colour: look.colour() };
        if (place.row.sets === 'layout' || place.row.sets === 'sand') return { text: word.value, xMm: word.x, yMm: word.y, inUse: true, colour: null };
        return { text: place.row.words[word.value] || word.value, xMm: word.x, yMm: word.y, inUse: current[place.row.sets] === word.value, colour: null };
      }),
    }));
    return { strength, rows };
  }

  // ---- the picture ------------------------------------------------------------

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    view.width = window.innerWidth;
    view.height = window.innerHeight;
    view.ratio = ratio;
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

  // The notes the fingers play, for the sand (src/maphicitation/play.js).
  function playedNotes() {
    const { quiet, loud } = sound.press;
    const notes = scaleNotes(tuning.current().scale);
    return instrument.nowPlaying().map((reading) => {
      const spot = clientToEgg(view.placement, reading.touch.x, reading.touch.y);
      return {
        id: reading.touch.id,
        note: notes[reading.cell.row],
        column: reading.cell.column,
        columns: board.columns,
        x: spot.xMm,
        height: spot.heightMm,
        press: (reading.wanted.gain - quiet) / (loud - quiet),
      };
    });
  }

  function frame() {
    frameWanted = false;
    const nowMs = performance.now();
    // After a pause the sand goes on from where it was, not by a leap.
    const dt = lastMs === null ? 0 : Math.min(nowMs - lastMs, release.longestStepMs) / 1000;
    lastMs = nowMs;
    const count = touches.list().length;
    const settings = panel.tick(nowMs, freeFingers().length);
    // As the settings open, whatever sounds fades away.
    if (settings.opened) instrument.hush(release.panel.hushSeconds);
    instrument.update(touches.list(), view.placement);
    showFingers();
    const sandMoves = play.step(dt, playedNotes(), !!instrument.kept());
    const moving = look.step(nowMs);
    look.draw(g, view, panelShown(nowMs));
    if (debug) drawDebug(g, view, instrument.surface(), debugLines());
    frameMs = performance.now() - nowMs;
    // Keep drawing while the sand moves, while a finger is down (a long hold is told by time
    // alone, and so is the vibrato of a resting finger), while lights are
    // fading or the board's cream is coming back, and while the settings
    // are showing.
    if (sandMoves || moving || settings.busy || count > 0) requestFrame();
    else lastMs = null;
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
      `settings ${panel.isOpen() ? 'open' : 'closed'}  colour ${look.colour().name}${layout ? `  layout ${layout.name}` : ''}${stepped ? `  sand step ${step}${stepShown === step ? '' : `, ${stepShown} coming`}` : ''}  lit ${look.lit().length}  cream ${look.cream().toFixed(2)}`,
      `sand ${sand.count} + ${sand.staying()} grains  frame ${frameMs.toFixed(1)} ms  ${sand.whole() < 0 ? 'mixed' : `all ${sand.names[sand.whole()]}`}  calls ${sand.calls()}  gesture ${sand.gesturing() < 0 ? 'none' : sand.names[sand.gesturing()]}  surge ${play.surge().toFixed(2)}`,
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
      sand,
      play,
      layout: () => (layout ? layout.name : null),
      step: () => step,
      stepShown: () => stepShown,
      frameMs: () => frameMs,
      lastReading: instrument.lastReading,
      nowPlaying: instrument.nowPlaying,
      kept: instrument.kept,
    };
  }

  // ---- go ---------------------------------------------------------------------

  resize();
  instrument.start().then(requestFrame);

  later(prepare);
}
