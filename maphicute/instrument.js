// The instrument: turns the touches on the screen into sound. It decides
// which touch plays, works out what the cell under it plays in the tuning
// of the moment, tells the tuning method about the touches, answers a
// tuning gesture with sound, and fetches the note files.
//
// It draws nothing and listens to nothing. A release's starting file feeds
// it the touches and the egg's place on the screen, and takes from it what
// the picture needs: where the playing thumb is, and when the tuning has
// changed.
import { createHoldSpot } from './input/hold-spot.js';
import { EGG_HALF_WIDTH_MM, EGG_WIDEST_HEIGHT_MM } from './surface/egg-outline.js';
import { clientToEgg } from './surface/screen.js';
import { createStripesSurface } from './surface/stripes.js';
import { createGridSurface } from './surface/grid.js';
import { SCALES, REGISTER_ORDER, scaleNotes } from './engine/scales.js';
import { cellNotes, registerSpan } from './engine/cells.js';
import { soundSettings, createRestDetector, createPressVolume } from './engine/expression.js';
import { createSoundEngine } from './engine/sound-engine.js';
import { createFixedTuning } from './tuning/fixed.js';
import { createGestureTuning } from './tuning/gestures.js';

// The parts a release can pick from, by the names used in its settings.
const SURFACES = { stripes: createStripesSurface, grid: createGridSurface };
const TUNINGS = { fixed: createFixedTuning, gestures: createGestureTuning };

function pick(parts, kind, what) {
  if (!parts[kind]) throw new Error(`unknown ${what}: ${kind}`);
  return parts[kind];
}

// The phone's own storage, or null where there is none or it is refused
// (private browsing).
function phoneStorage() {
  try {
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

// release: the release's settings; its `surface`, `tuning`, `voices` and
// `sound` are used here. options:
//   begins     'egg' (the usual): a touch plays, and takes part in a tuning
//              gesture, only if it began on the egg. 'anywhere': every touch
//              does, wherever it began; it still sounds only while it is
//              inside the egg's outline.
//   plays      where a touch must begin in order to play, when that differs
//              from `begins`: 'anywhere' lets a touch that began beside the
//              egg play once it slides onto it, while a tuning gesture
//              still needs both fingers to have begun on the egg
//   fingers    how many fingers may play at once; one if left out
//   parts      parts of its own that the release's starting file brings,
//              so that the releases that do not use them need not carry
//              them: { surfaces, tunings } by the names used in the
//              settings, and holdSpot, which makes the hold's spot in
//              place of the one beside the egg
//   onTuning   called with the new tuning after every change of tuning
//   onAnswer   called when the sound that answers a tuning gesture begins,
//              with { kind, cells, stepSeconds, holdSeconds, fadeSeconds }:
//              the cells it sings, one after the other
//   debug      measure the loudness of what is playing, for the debug view
//   storage    where the tuning is kept between visits; the phone's own
//              storage if left out
//   makeEngine makes the sound engine; the real one if left out
export function createInstrument(release, options = {}) {
  const begins = options.begins || 'egg';
  const playsFrom = options.plays || begins;
  const fingers = options.fingers || 1;
  const parts = options.parts || {};
  const onTuning = options.onTuning || (() => {});
  const onAnswer = options.onAnswer || (() => {});
  const debug = !!options.debug;

  const sound = soundSettings(release.sound);
  const tuning = pick({ ...TUNINGS, ...parts.tunings }, release.tuning.kind, 'tuning')(release.tuning, {
    voices: release.voices,
    storage: options.storage === undefined ? phoneStorage() : options.storage,
    storageKey: `eggic.${release.id}.tuning`,
  });
  const engine = (options.makeEngine || createSoundEngine)({ basePath: 'notes', settings: sound, meter: debug });
  const press = createPressVolume(sound.press);
  const makeSurface = pick({ ...SURFACES, ...parts.surfaces }, release.surface.kind, 'surface');

  // The notes and the surface depend on the scale: one row per note.
  let notes = scaleNotes(tuning.current().scale);
  let surface = makeSurface(release.surface, notes.length);

  // What the surface's columns mean, and how many registers above the
  // tuning's own the surface reaches (see src/engine/cells.js).
  const across = release.surface.across;
  const span = registerSpan(across, surface.columns);
  for (const register of tuning.options().registers) {
    if (REGISTER_ORDER.indexOf(register) + span > REGISTER_ORDER.length) {
      throw new Error(`register "${register}" has no notes for the top of the surface`);
    }
  }

  const playing = new Map(); // touch id -> how that touch is being played
  // The hold, where the release has one (`release.hold`): a finger resting
  // on the hold spot keeps a note going. As a 'drone' it catches the note
  // that is sounding, or the next one played, and holds it under whatever
  // is played after, until the finger lifts and the note fades. As a
  // 'pedal' every note that is left rings on and fades slowly.
  const holdSettings = release.hold || null;
  const holdSpot = holdSettings ? (parts.holdSpot || createHoldSpot)(holdSettings) : null;
  let hold = null; // while a finger is on the spot: { id, waiting, kept } (waiting: for a note to catch; kept: what was caught)
  let lastReading = null;
  let readingsNow = []; // one reading for every finger that sounds a cell now
  // Where the thumb last played, for the sound that answers a gesture.
  // Before anything is played: the egg's widest point, left of the axis.
  let lastSpot = { xMm: -EGG_HALF_WIDTH_MM / 2, heightMm: EGG_WIDEST_HEIGHT_MM };

  function nowSeconds() {
    return performance.now() / 1000;
  }

  // ---- touch to sound ---------------------------------------------------

  // As many touches play at a time as the release allows (`fingers`), one
  // unless it says otherwise. A touch plays if it may (see `begins`, `plays`)
  // and landed while fewer touches than that were playing; it keeps that
  // role until it lifts or takes part in a tuning gesture. A touch that
  // landed while as many were playing never plays.
  function playingTouches(list) {
    const found = [];
    for (const touch of list) {
      const state = playing.get(touch.id);
      if (state && state.plays) found.push(touch);
    }
    return found;
  }

  // Bring the sound up to date with the touches. `list` is every touch on
  // the screen, earliest first; `placement` is where the egg sits. Answers
  // where the playing thumb is on the egg ({ xMm, heightMm }), the earliest
  // where several play, or null when no touch has the playing role.
  function update(list, placement) {
    if (!placement) return null;
    const now = nowSeconds();
    const current = tuning.current();
    const players = playingTouches(list);
    let thumb = null;
    lastReading = null;
    readingsNow = [];

    for (const [id, state] of playing) {
      if (!players.some((player) => player.id === id)) {
        engine.setTouch(id, null);
        state.cell = null;
        state.caught = null;
        state.rest.reset();
      }
    }

    for (const player of players) {
      const state = playing.get(player.id);
      const spot = clientToEgg(placement, player.x, player.y);
      const where = surface.locate(spot.xMm, spot.heightMm);
      if (!thumb) thumb = spot;
      const cell = surface.cellFrom(spot.xMm, spot.heightMm, state.cell);
      if (cell) {
        const moved =
          !state.cell || cell.row !== state.cell.row || cell.column !== state.cell.column;
        if (moved) {
          state.rest.reset(); // a new note: no vibrato yet
          state.caught = null;
          // With the pedal down, the note that is left rings on.
          if (hold && holdSettings.kind === 'pedal') engine.tail(player.id, holdSettings.fadeSeconds, holdSettings.tails);
        }
        state.cell = cell;
        state.rest.update(spot.xMm, spot.heightMm, now);
        const played = cellNotes(notes, current.register, cell, across);
        const wanted = {
          voice: current.voice,
          register: played.main.register,
          note: played.main.note,
          second: played.second
            ? { register: played.second.register, note: played.second.note, level: sound.harmony.level }
            : null,
          gain: press.gainFor(player.contactSize),
          tone: where.tone,
          vibratoCents: state.rest.cents(now),
        };
        // A thumb still on the cell whose note was caught adds no second
        // sound of the same note: the held note is its sound.
        if (!state.caught) engine.setTouch(player.id, wanted);
        lastSpot = spot;
        lastReading = { touch: player, wanted, cell };
        readingsNow.push(lastReading);
        if (hold && hold.waiting && !state.caught) catchNote(player.id);
      } else {
        // The thumb is off the egg: silence until it comes back.
        quiet(player.id);
        state.cell = null;
        state.caught = null;
        state.rest.reset();
      }
    }
    return thumb;
  }

  // ---- the hold ---------------------------------------------------------

  // A touch's note ends: at once, or, with the pedal down, as a slow tail.
  function quiet(id) {
    if (hold && holdSettings.kind === 'pedal') engine.tail(id, holdSettings.fadeSeconds, holdSettings.tails);
    else engine.setTouch(id, null);
  }

  // The drone catches the note a touch is sounding: the note goes on by
  // itself, and that touch is silent until it moves to another cell.
  function catchNote(id) {
    if (holdSettings.kind !== 'drone') return;
    const state = playing.get(id);
    if (!state || !state.cell) return;
    if (engine.hold(id, holdSettings.level)) {
      hold.waiting = false;
      hold.kept = { cell: state.cell, scale: tuning.current().scale, rows: surface.rows };
      state.caught = state.cell;
    }
  }

  function holdDown(id, list) {
    hold = { id, waiting: holdSettings.kind === 'drone' };
    // Where several fingers play, the note of the one that landed last.
    const players = playingTouches(list);
    for (let i = players.length - 1; i >= 0 && hold.waiting; i -= 1) catchNote(players[i].id);
  }

  function holdUp() {
    hold = null;
    if (holdSettings.kind === 'drone') engine.letGo(holdSettings.fadeSeconds);
    for (const state of playing.values()) state.caught = null;
  }

  // ---- tuning -----------------------------------------------------------

  // Tell the tuning method about the touches. While two fingers make a
  // tuning gesture neither of them plays, then or later: the note that was
  // sounding fades out.
  function updateTuning(list, placement) {
    const told = list.filter((touch) => !holds(touch.id)).map((touch) => {
      const spot = clientToEgg(placement, touch.x, touch.y);
      const state = playing.get(touch.id);
      return {
        id: touch.id,
        xMm: spot.xMm,
        heightMm: spot.heightMm,
        beganOnEgg: !!state && state.takesPart,
      };
    });
    const gesture = tuning.touches(told);
    for (const id of gesture.pair) {
      const state = playing.get(id);
      if (state) {
        state.plays = false;
        state.tunes = true;
      }
    }
  }

  // The sound that answers a gesture: what the thumb last played, in the
  // new tuning. A new voice or register: that note, for about half a
  // second. A new scale: a quick run from that note up to the top.
  function answer(kind) {
    const current = tuning.current();
    const cell = surface.cellAt(lastSpot.xMm, lastSpot.heightMm) || { row: 0, column: 0 };
    const rows = [];
    for (let row = cell.row; row < (kind === 'scale' ? notes.length : cell.row + 1); row += 1) {
      rows.push(row);
    }
    const sung = rows.map((row) => {
      const main = cellNotes(notes, current.register, { row, column: cell.column }, across).main;
      return { voice: current.voice, register: main.register, note: main.note };
    });
    const answerSettings = sound.answer;
    const timing = {
      stepSeconds: Math.min(
        answerSettings.slowestStepSeconds,
        Math.max(answerSettings.fastestStepSeconds, answerSettings.runSeconds / sung.length),
      ),
      holdSeconds: answerSettings.holdSeconds,
      fadeSeconds: answerSettings.fadeSeconds,
    };
    const sang = engine.sing(sung, {
      gain: answerSettings.gain,
      tone: surface.locate(lastSpot.xMm, lastSpot.heightMm).tone,
      ...timing,
    });
    if (sang) onAnswer({ kind, cells: rows.map((row) => ({ row, column: cell.column })), ...timing });
    return sang;
  }

  tuning.onChange((kind, current) => {
    notes = scaleNotes(current.scale);
    if (notes.length !== surface.rows) {
      surface = makeSurface(release.surface, notes.length);
      for (const state of playing.values()) {
        state.cell = null;
        state.caught = null;
      }
    }
    onTuning(current);
    // The new tuning's files may still be on their way; answer when they
    // are here, unless the tuning has moved on by then.
    loadTuning(current)
      .then(() => {
        if (tuning.current() === current) answer(kind);
      })
      .catch(() => {});
  });

  // Whether a touch is the finger on the hold spot.
  function holds(id) {
    const state = playing.get(id);
    return !!state && !!state.holds;
  }

  // Whether a touch is on the hold spot, where the release has one.
  function inHoldSpot(touched, placement) {
    if (!holdSpot || !placement) return false;
    const spot = clientToEgg(placement, touched.x, touched.y);
    return holdSpot.has(spot.xMm, spot.heightMm, -placement.centreX / placement.pxPerMm);
  }

  // A touch has landed ('down'), moved ('move') or ended ('up'). `list` is
  // every touch now on the screen, this one included unless it has ended.
  // `counts` is false for a landing touch that is not for the instrument
  // (one on a control): it never plays or tunes. Answers as update does.
  function touch(kind, touched, list, placement, counts = true) {
    // Sound may only be started from inside a touch; see engine.unlock.
    if (kind !== 'move') engine.unlock();
    if (kind === 'down' && counts) {
      const spot = clientToEgg(placement, touched.x, touched.y);
      // A touch that lands on the hold spot holds, and does nothing else:
      // it never plays or tunes. One finger holds at a time.
      const onSpot = !hold && inHoldSpot(touched, placement);
      const onEgg = surface.locate(spot.xMm, spot.heightMm).inside;
      const takesPart = !onSpot && (begins === 'anywhere' || onEgg); // in a tuning gesture
      const mayPlay = !onSpot && (playsFrom === 'anywhere' || onEgg);
      playing.set(touched.id, {
        holds: onSpot,
        takesPart,
        plays: mayPlay && playingTouches(list).length < fingers,
        tunes: false, // set once the touch takes part in a tuning gesture
        cell: null,
        caught: null, // the cell whose note the drone caught from this touch
        rest: createRestDetector(sound.vibrato),
      });
      if (onSpot) holdDown(touched.id, list);
    }
    if (kind === 'up') {
      if (hold && hold.id === touched.id) holdUp();
      else quiet(touched.id);
      playing.delete(touched.id);
    }
    updateTuning(list, placement);
    return update(list, placement); // at once, not at the next frame, so the note is not late
  }

  // ---- loading ----------------------------------------------------------

  // The files one tuning needs: its scale's notes in every register the
  // surface reaches, the tuning's own register first.
  function loadTuning(current) {
    const wanted = scaleNotes(current.scale);
    const first = REGISTER_ORDER.indexOf(current.register);
    let loaded = Promise.resolve();
    for (let above = 0; above < span; above += 1) {
      loaded = loaded.then(() => engine.load(current.voice, REGISTER_ORDER[first + above], wanted));
    }
    return loaded;
  }

  // After the starting tuning's files, fetch the rest one voice and register
  // at a time, nearest tunings first, so a gesture is answered without a
  // wait. Each lot holds the notes of every scale the release offers.
  function loadTheRest() {
    const offered = tuning.options();
    const first = tuning.current();
    const everyNote = [];
    for (const scale of offered.scales) {
      for (const note of SCALES[scale]) {
        if (everyNote.indexOf(note) < 0) everyNote.push(note);
      }
    }
    const distance = (voice, register) =>
      (voice === first.voice ? 0 : 2) +
      Math.abs(REGISTER_ORDER.indexOf(register) - REGISTER_ORDER.indexOf(first.register));
    // Every register the surface can reach in some tuning.
    const registers = [];
    for (const register of offered.registers) {
      for (let above = 0; above < span; above += 1) {
        const played = REGISTER_ORDER[REGISTER_ORDER.indexOf(register) + above];
        if (registers.indexOf(played) < 0) registers.push(played);
      }
    }
    const lots = [];
    for (const voice of offered.voices) {
      for (const register of registers) lots.push({ voice, register });
    }
    lots.sort((a, b) => distance(a.voice, a.register) - distance(b.voice, b.register));

    function next() {
      const lot = lots.shift();
      if (!lot) return;
      engine
        .load(lot.voice, lot.register, everyNote)
        .catch(() => {})
        .then(() => setTimeout(next, 150));
    }
    next();
  }

  // Fetch the starting tuning's files, then the rest in the background.
  // The promise settles when the starting tuning's are here, or have
  // failed: the egg then stays silent and the debug view shows the error.
  function start() {
    return loadTuning(tuning.current())
      .catch(() => {})
      .then(() => {
        loadTheRest();
      });
  }

  // ---- debug readings ---------------------------------------------------

  function readings() {
    const status = engine.status();
    const current = tuning.current();
    const lines = [
      `audio ${status.audio} ${status.sampleRate} Hz  files ${status.loaded} (+${status.loading})`,
      `level ${engine.level().toFixed(3)}  sounding ${status.sounding.length}${status.singing ? '  singing' : ''}`,
      `tuning ${current.voice}, ${current.scale}, ${current.register}  (${tuning.status()})`,
    ];
    if (lastReading) {
      const { touch: thumb, wanted, cell } = lastReading;
      lines.push(
        `row ${cell.row} column ${cell.column}  ${wanted.register} ${wanted.note}${wanted.second ? ` + ${wanted.second.register} ${wanted.second.note}` : ''}  gain ${wanted.gain.toFixed(2)}  tone ${wanted.tone.toFixed(2)}`,
        `vibrato ${wanted.vibratoCents.toFixed(1)} c`,
        `contact ${thumb.width.toFixed(1)} x ${thumb.height.toFixed(1)}  pressure ${thumb.pressure.toFixed(2)}  ${thumb.kind}`,
      );
    }
    if (holdSettings) {
      lines.push(`hold ${hold ? (hold.waiting ? 'waiting for a note' : holdSettings.kind === 'drone' ? 'holding a note' : 'pedal down') : '-'}  held ${(status.held || []).length}  tails ${status.tails || 0}`);
    }
    const range = press.range();
    if (range) lines.push(`contact range ${range.smallest.toFixed(1)} to ${range.largest.toFixed(1)}`);
    if (status.error) lines.push(`error ${status.error}`);
    return lines;
  }

  return {
    tuning,
    engine,
    // The surface of the moment; it is made anew when the scale changes.
    surface: () => surface,
    touch,
    update,
    // Whether a touch has taken part in a tuning gesture. Such a touch does
    // not play again, even after the gesture is over.
    tunes(id) {
      const state = playing.get(id);
      return !!state && state.tunes;
    },
    // Whether a touch is the finger on the hold spot, and whether a touch
    // that lands now would be: such a touch is for nothing else.
    holds,
    wouldHold: (touched, placement) => !hold && inHoldSpot(touched, placement),
    // The note the drone keeps going: { cell, scale, rows } as it was caught,
    // the same object for as long as it is kept; null when none is.
    kept: () => (hold && hold.kept) || null,
    // Sound may only be started from inside a touch, a click or a key.
    unlock: () => engine.unlock(),
    // No stuck notes: stop every sound. The caller forgets the touches.
    silence() {
      hold = null;
      for (const state of playing.values()) state.caught = null;
      engine.stopAll();
    },
    start,
    readings,
    lastReading: () => lastReading,
    // Every finger that sounds a cell now, in the order the fingers landed:
    // each { touch, wanted, cell }, as lastReading.
    nowPlaying: () => readingsNow,
    // Let everything that sounds fade out, all but gone after `seconds`,
    // the kept note too. The fingers on the screen play no more; a finger
    // plays again once it has lifted and landed anew.
    hush(seconds) {
      hold = null;
      readingsNow = [];
      lastReading = null;
      for (const state of playing.values()) {
        state.plays = false;
        state.cell = null;
        state.caught = null;
      }
      engine.fadeAll(seconds);
    },
  };
}
