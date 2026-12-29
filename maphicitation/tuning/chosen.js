// The "chosen" tuning method: the player picks the voice, the scale and the
// register one at a time, from settings the release shows (see
// src/maphic/panel.js). No gesture changes the tuning, so every finger on
// the surface is free to play. The tuning is kept on the phone between
// visits.
//
// It offers the same five things as every tuning method (see fixed.js),
// and `choose`.
import { REGISTER_ORDER } from '../engine/scales.js';

const KINDS = { voice: 'voices', scale: 'scales', register: 'registers' };

function isOffered(tuning, options) {
  return (
    !!tuning &&
    options.voices.indexOf(tuning.voice) >= 0 &&
    options.scales.indexOf(tuning.scale) >= 0 &&
    options.registers.indexOf(tuning.register) >= 0
  );
}

// settings: the release's `tuning` settings. voices: the release's voices.
// storage: where the tuning is kept (the browser's localStorage, or null).
export function createChosenTuning(settings, { voices, storage, storageKey }) {
  const options = {
    voices,
    scales: settings.scales,
    // A release may offer fewer registers than exist, lowest first.
    registers: settings.registers || REGISTER_ORDER,
  };
  const listeners = [];

  function remembered() {
    if (!storage || !settings.remember) return null;
    try {
      const kept = JSON.parse(storage.getItem(storageKey));
      return isOffered(kept, options)
        ? { voice: kept.voice, scale: kept.scale, register: kept.register }
        : null;
    } catch (error) {
      return null; // nothing kept, or the phone refuses storage
    }
  }

  function remember(tuning) {
    if (!storage || !settings.remember) return;
    try {
      storage.setItem(storageKey, JSON.stringify(tuning));
    } catch (error) {
      // The phone refuses storage: the tuning lasts for this visit only.
    }
  }

  let tuning = remembered() || Object.assign({}, settings.start);
  if (!isOffered(tuning, options)) throw new Error('the starting tuning is not among the options');

  return {
    current() {
      return tuning;
    },
    options() {
      return options;
    },
    // No fingers tune.
    touches() {
      return { active: false, pair: [] };
    },
    // Pick a voice, a scale or a register: choose('scale', 'major'). Answers
    // whether the tuning changed; a value that is not offered, or the one
    // already in use, changes nothing.
    choose(kind, value) {
      const offered = options[KINDS[kind]];
      if (!offered || offered.indexOf(value) < 0 || tuning[kind] === value) return false;
      tuning = Object.assign({}, tuning, { [kind]: value });
      remember(tuning);
      for (const listener of listeners) listener(kind, tuning);
      return true;
    },
    onChange(listener) {
      listeners.push(listener);
    },
    status() {
      return 'chosen';
    },
  };
}
