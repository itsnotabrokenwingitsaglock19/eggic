// Starts ssmmiilleeyy: makes the sand of the traced face, draws it, lets a
// finger push the sand anywhere on the page (src/sand/fingers.js) and play
// the notes while it is over the egg (src/instrument.js), lets the notes
// and the resting finger move the sand (src/ssmmiilleeyy/play.js), lets
// two fingers tune the sound, and runs the hidden UI with the swap, which
// steps to the next ground, and the broom, which puts the face back. This
// release is put together differently from the ones that start in main.js,
// so it has its own starting file.
import { EGG_HEIGHT_MM, EGG_HALF_WIDTH_MM, isInsideEgg, outlinePoints } from './surface/egg-outline.js';
import { LIFE_SIZE_CSS_PX_PER_MM, clientToEgg, placeEgg } from './surface/screen.js';
import { trackTouches } from './input/touches.js';
import { createInstrument } from './instrument.js';
import { scaleNotes } from './engine/scales.js';
import { soundSettings } from './engine/expression.js';
import { readTrace } from './yesmileyes/trace.js';
import { createSand } from './ssmmiilleeyy/sand.js';
import { createPlay } from './ssmmiilleeyy/play.js';
import { createSandFingers } from './sand/fingers.js';
import { createSsmmiilleeyyLook } from './look/ssmmiilleeyy-look.js';
import { createHiddenUi, drawHiddenUi } from './ui/hidden-ui.js';
import { debugRequested, drawReadings } from './debug.js';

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

  const outline = outlinePoints();
  const egg = { heightMm: EGG_HEIGHT_MM, halfWidthMm: EGG_HALF_WIDTH_MM, isInside: isInsideEgg };
  const sand = createSand(release, readTrace(), outline);
  const sound = soundSettings(release.sound);
  const play = createPlay(release, sand);
  const look = createSsmmiilleeyyLook(release.look, sand, outline, egg);
  // The hidden UI is found by a long press outside the egg's outline, which
  // stays where it was whatever the sand does.
  const ui = createHiddenUi(release.hiddenUi, EGG_HEIGHT_MM / 2, (spot) =>
    isInsideEgg(spot.x, EGG_HEIGHT_MM / 2 - spot.y),
  );
  // The notes stay where the egg is, wherever the sand lies. A touch plays
  // wherever it began, while it is over the egg; and any two fingers tune
  // (see the release's `touch`).
  const instrument = createInstrument(release, { debug, begins: release.touch.begins, plays: release.touch.plays });

  // The ground is kept on the phone, so the egg reopens on the ground it
  // was left on. Anything unusable kept there is ignored. The sand itself
  // starts as the finished face on every visit.
  const storage = release.look.rememberGround ? phoneStorage() : null;
  const storageKey = `eggic.${release.id}.ground`;
  try {
    if (storage) look.setGround(storage.getItem(storageKey));
  } catch (error) {
    // The phone refuses storage: the egg starts on its first ground.
  }

  function swapGround() {
    const name = look.nextGround();
    try {
      if (storage) storage.setItem(storageKey, name);
    } catch (error) {
      // The phone refuses storage: the ground is not kept.
    }
  }

  const view = { width: 0, height: 0, ratio: 1, placement: null };
  let frameWanted = false;
  let frames = 0; // how many frames have been drawn (a debug reading)
  let lastMs = null; // when the last frame was drawn
  let frameMs = 0; // how long the last frame took to work out and draw (a debug reading)

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    view.width = window.innerWidth;
    view.height = window.innerHeight;
    view.ratio = ratio;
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
    // The sand can be pushed as far as the page reaches.
    const corner = clientToEgg(view.placement, 0, 0);
    const opposite = clientToEgg(view.placement, view.width, view.height);
    sand.setPage({ minX: corner.xMm, maxX: opposite.xMm, minH: opposite.heightMm, maxH: corner.heightMm });
    // The egg may have moved on the screen: the fingers that are down are
    // placed anew, so that the move itself pushes no sand.
    for (const touch of touches.list()) fingers.place(touch.id, onPage(touch));
    requestFrame();
  }

  function requestFrame() {
    if (frameWanted) return;
    frameWanted = true;
    window.requestAnimationFrame(frame);
  }

  // What sounds now, for the sand (src/ssmmiilleeyy/play.js): the note a
  // finger plays; or, when none does, the note the drone button keeps; or
  // null.
  function soundingNote() {
    const reading = instrument.lastReading();
    if (reading) {
      const { quiet, loud } = sound.press;
      const spot = clientToEgg(view.placement, reading.touch.x, reading.touch.y);
      const notes = scaleNotes(instrument.tuning.current().scale);
      return {
        // The row's note by its name in the scale, for the ground's tint.
        note: notes[reading.cell.row],
        spot: `${reading.cell.row} ${reading.cell.column}`,
        row: reading.cell.row,
        rows: notes.length,
        column: reading.cell.column,
        columns: release.surface.columns,
        played: true,
        // Where the finger is: it rests there, or it does not.
        x: spot.xMm,
        height: spot.heightMm,
        press: (reading.wanted.gain - quiet) / (loud - quiet),
      };
    }
    const kept = instrument.kept();
    if (kept) {
      return {
        note: scaleNotes(kept.scale)[kept.cell.row],
        row: kept.cell.row,
        rows: kept.rows,
        column: kept.cell.column,
        columns: release.surface.columns,
        played: false,
        press: 0,
      };
    }
    return null;
  }

  function frame(nowMs) {
    frameWanted = false;
    frames += 1;
    const began = performance.now();
    // After a pause the sand goes on from where it was, not by a leap.
    const dt = lastMs === null ? 0 : Math.min(nowMs - lastMs, release.longestStepMs) / 1000;
    lastMs = nowMs;
    instrument.update(touches.list(), view.placement);
    fingers.tick(performance.now());
    const count = touches.list().length;
    const uiBusy = ui.tick(nowMs, count);
    const note = soundingNote();
    if (note) look.setNote(note.note);
    const sandBusy = play.step(dt, note);
    const tintBusy = look.tick(dt);
    look.draw(g, view);
    drawHiddenUi(g, view.placement, ui, release.hiddenUi, nowMs);
    if (debug) drawReadings(g, readings());
    frameMs = performance.now() - began;
    // Keep drawing while the sand moves or trembles, while the egg changes
    // colour, while a finger is down (a long press and a rest are told by
    // time alone) and while the hidden UI is showing.
    if (sandBusy || tintBusy || uiBusy || count > 0) requestFrame();
    else lastMs = null;
  }

  // ---- touch to sand, to sound and to the hidden UI -------------------------

  // Where a touch is, in millimetres from the egg's middle, y down the
  // screen: the hidden UI's measure.
  function fromMiddle(touch) {
    return {
      x: (touch.x - view.placement.centreX) / view.placement.pxPerMm,
      y: (touch.y - view.placement.centreY) / view.placement.pxPerMm,
    };
  }

  // Where a touch is on the page in the egg's own measure: x from the
  // egg's axis, y above its base. The sand's measure.
  function onPage(touch) {
    const spot = clientToEgg(view.placement, touch.x, touch.y);
    return { x: spot.xMm, y: spot.heightMm };
  }

  // A finger pushes sand, wherever it is and wherever it began: a dent
  // where it lands, then a groove along its way (src/sand/fingers.js).
  const fingers = createSandFingers(release.sand.land, (fromX, fromY, toX, toY, id) => {
    play.push(id, fromX, fromY, toX, toY);
  });

  // Fingers that tune push no sand, from the moment they begin to tune
  // until they lift.
  function tuningFingersPushNoSand() {
    for (const touch of touches.list()) {
      if (instrument.tunes(touch.id)) fingers.drop(touch.id);
    }
  }

  function onTouch(kind, touch) {
    const spot = fromMiddle(touch);
    const nowMs = performance.now();
    if (kind === 'down') {
      // A touch on an icon of the open hidden UI is not for the sand, nor
      // for the instrument.
      // A finger on the drone button is for neither, nor for the hidden UI.
      const holds = instrument.wouldHold(touch, view.placement);
      const onIcon = holds ? false : ui.down(touch.id, spot, touches.list().length === 1, nowMs);
      instrument.touch(kind, touch, touches.list(), view.placement, !onIcon);
      if (!onIcon && !holds) fingers.down(touch.id, onPage(touch), nowMs);
      tuningFingersPushNoSand();
    } else if (kind === 'move') {
      ui.move(touch.id, spot);
      instrument.touch(kind, touch, touches.list(), view.placement);
      tuningFingersPushNoSand();
      fingers.move(touch.id, onPage(touch), nowMs);
    } else {
      instrument.touch(kind, touch, touches.list(), view.placement);
      tuningFingersPushNoSand();
      fingers.up(touch.id);
      play.lifted(touch.id);
      const tapped = ui.up(touch.id, nowMs, touch.cancelled);
      if (tapped === 'swap') swapGround();
      if (tapped === 'broom') play.sweep();
    }
    requestFrame();
  }

  const touches = trackTouches(canvas, onTouch);

  // When the page is hidden, loses focus or is left, every touch is
  // forgotten, so that no finger is taken to be still on the screen, and
  // every sound is stopped, so that no note is left sounding.
  const forget = () => {
    touches.clear();
    instrument.silence();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) forget();
  });
  window.addEventListener('pagehide', forget);
  window.addEventListener('blur', forget);

  // Some browsers only allow sound from the end of a touch, or from a click
  // or a key, so those count as well.
  for (const name of ['touchend', 'click', 'keydown']) {
    document.addEventListener(name, () => instrument.unlock());
  }

  // ---- debug readings (only with ?debug in the address) ------------------

  function readings() {
    const box = look.box();
    return [
      `view ${view.width} x ${view.height}  ${view.placement.pxPerMm.toFixed(3)} px/mm`,
      `touches ${touches.list().length}  frame ${frameMs.toFixed(1)} ms`,
      `hidden UI ${ui.isOpen() ? 'open' : 'closed'}  ground ${look.ground()}${sand.isSweeping() ? '  sweeping' : ''}`,
      `sand ${sand.coarse} grains and ${sand.count - sand.coarse} of dust, ${sand.away()} away${sand.isGoingHome() ? `, ${sand.onWay()} on their way home` : ''}`,
      `rested ${play.restedSeconds().toFixed(1)} s${play.isWhole() ? '  whole' : ''}  stream ${play.flowing().toFixed(2)} x ${play.way().toFixed(1)} level ${play.level()}  nod ${play.nodding().toFixed(1)}  rim ${play.rim().toFixed(1)}`,
      box ? `drawn ${box.right - box.left} x ${box.bottom - box.top} px` : 'drawn nothing',
    ].concat(instrument.readings());
  }

  if (debug) {
    window.eggicDebug = {
      sand,
      play,
      look,
      view,
      ui,
      touches,
      frames: () => frames,
      frameMs: () => frameMs,
      engine: instrument.engine,
      tuning: instrument.tuning,
      lastReading: instrument.lastReading,
      kept: instrument.kept,
    };
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  resize();
  instrument.start().then(requestFrame);

  // The currents are worked out one at a time while nothing else is to be
  // done, so that the first note of each row does not have to wait for its
  // own.
  const later = window.requestIdleCallback || ((work) => window.setTimeout(work, 30));
  const prepare = () => {
    if (sand.prepare()) later(prepare);
  };
  later(prepare);
}
