// THE NINTH BELL — input, sound and the game loop. All puzzle rules
// live in state.js; all drawing lives in render.js.
import {
  alignScope, clearKeypad, climbRope, collectStar, examine, fitGear,
  flashSignal, hint, newGame, pressKeypad, pullChain, selectItem, shotState,
  strikeBell, swingPosition, touchBottle, turnTideGate, turnWheel,
} from './state.js';
import { H, W, draw, hitTest } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state = shot ? shotState(shot) : newGame();
let started = performance.now();
let pressAt = null;
let pressTarget = null; // 'chain' | 'signal' — both read tap vs hold

// --- Sound: everything synthesised, no audio files. A struck bell is
// inharmonic partials over a long decay; the rest is small mechanics.
let audio = null;
function ensureAudio() {
  if (!audio) {
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
  }
  if (audio && audio.state === 'suspended') audio.resume();
  return audio;
}
function tone(freq, dur, gain, type = 'sine', slideTo = null) {
  const ac = ensureAudio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}
function noise(dur, gain, freq = 900) {
  const ac = ensureAudio();
  if (!ac) return;
  const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}
const sfx = {
  bolt() { noise(0.16, 0.25, 420); tone(140, 0.18, 0.16, 'triangle', 90); },
  grind() { noise(0.4, 0.22, 240); },
  drawer() { noise(0.35, 0.2, 700); tone(523, 0.25, 0.08); tone(784, 0.35, 0.07); },
  bottle(i) { tone([880, 1046, 1318, 1568][i] || 880, 0.5, 0.1); },
  key() { tone(1244, 0.12, 0.1, 'square'); },
  buzz() { tone(150, 0.4, 0.16, 'sawtooth', 110); },
  safe() { noise(0.3, 0.2, 500); tone(392, 0.4, 0.1); tone(587, 0.5, 0.1); tone(784, 0.7, 0.09); },
  clunk() { noise(0.22, 0.3, 300); tone(98, 0.35, 0.22, 'triangle', 65); },
  lean() { noise(0.18, 0.12, 1100); tone(330, 0.22, 0.06, 'triangle', 440); },
  chain(long) { noise(long ? 0.7 : 0.3, 0.2, 1600); tone(long ? 196 : 262, 0.4, 0.1, 'triangle'); },
  bell(resonance = 3) {
    // Hum, prime, tierce, quint, nominal — a real bell's recipe.
    // Each true strike rings higher and longer as the resonance builds.
    const base = 164 + resonance * 24;
    for (const [mult, gain, dur] of [[0.5, 0.30, 6], [1, 0.34, 5], [1.19, 0.18, 3.5], [1.5, 0.12, 3], [2, 0.20, 4], [2.74, 0.07, 2]]) {
      tone(base * mult, dur * (0.55 + resonance * 0.22), gain);
    }
    noise(0.25, 0.12, 2400);
  },
  climb() { noise(0.3, 0.16, 900); tone(220, 0.22, 0.08, 'triangle', 330); },
  star() { tone(1568, 0.35, 0.09); tone(2093, 0.5, 0.07); },
  scope() { noise(0.14, 0.1, 1800); tone(988, 0.16, 0.06, 'triangle'); },
  tide() { noise(0.3, 0.16, 500); tone(196, 0.3, 0.1, 'triangle', 147); },
  flash(long) { tone(long ? 740 : 988, long ? 0.55 : 0.22, 0.09, 'sine'); },
  answer() { tone(740, 0.5, 0.07); setTimeout(() => tone(988, 0.25, 0.06), 420); setTimeout(() => tone(740, 0.6, 0.07), 760); },
};

function elapsedNow() {
  return state.escaped && state.escapeTime !== null
    ? state.escapeTime
    : (performance.now() - started) / 1000;
}

function act(id) {
  if (!id) return;
  ensureAudio();
  const before = {
    drawer: state.drawerOpen, safe: state.safeOpen,
    gear: state.gearFitted, escaped: state.escaped,
    mistakes: state.mistakes, wind: state.windInput.length,
    chain: state.chainInput.length, resonance: state.resonance,
    climb: state.climb, stars: state.stars.length,
    scope: state.scopeAligned, tide: state.tideHigh, signal: state.signalSent,
  };
  if (id.startsWith('wheel:')) {
    turnWheel(state, id.slice(6));
    if (state.drawerOpen && state.focus === 'wheel') state.focus = null;
  }
  else if (id.startsWith('bottle:')) { const i = Number(id.slice(7)); touchBottle(state, i); sfx.bottle(i); }
  else if (id.startsWith('key:')) {
    const d = id.slice(4);
    if (d === 'C') clearKeypad(state);
    else if (d === '✓') { if (!state.safeOpen) state.message = 'Enter all four digits first.'; }
    else { pressKeypad(state, d); sfx.key(); }
    if (state.safeOpen) state.focus = null;
  } else if (id.startsWith('examine:')) examine(state, id.slice(8));
  else if (id.startsWith('star:')) collectStar(state, id.slice(5));
  else if (id === 'scope') {
    if (!state.drawerOpen) state.message = 'A brass telescope on the sill. Too dark to read its chart — the room needs its lamp first.';
    else {
      state.focus = 'scope';
      state.message = state.scopeAligned
        ? 'South-east, under the dawn star: the boat. She flashes long, short, long.'
        : 'The telescope, up close. The star chart marks the dawn star south-east.';
      sfx.lean();
    }
  } else if (id.startsWith('bearing:')) { alignScope(state, id.slice(8)); sfx.scope(); }
  else if (id === 'tide') turnTideGate(state);
  else if (id === 'signal') {
    state.message = state.signalSent
      ? 'The boat has answered. She is coming in over the reef.'
      : 'The signal lamp: tap for a short flash, hold for a long one. She flashed long, short, long.';
  }
  else if (id === 'rope') climbRope(state, elapsedNow());
  else if (id === 'item:note' && state.inventory.includes('note')) {
    state.focus = 'note';
    state.message = "The keeper's journal. A page for every lock you have opened.";
  } else if (id.startsWith('item:')) selectItem(state, id.slice(5));
  else if (id === 'safe') {
    if (state.safeOpen) state.message = 'The safe stands open. Gear and hammer are yours.';
    else if (!state.drawerOpen) state.message = 'The keypad is dark. Something must power this room first.';
    else state.focus = 'safe';
  } else if (id === 'close') state.focus = null;
  else if (id === 'winch') {
    // First click seats the gear; once it is fitted, leaning in opens
    // the close-up where the chain and hammer work at arm's length.
    if (state.gearFitted) {
      state.focus = 'winch';
      state.message = state.ropeDropped
        ? 'The rope is down. Climb it.'
        : state.chainReady
          ? 'The bell is swinging. Strike as it crosses the green — three true hits.'
          : 'Up close: tap the chain, tap again, then hold. Short, short, long.';
      sfx.lean();
    } else fitGear(state);
  } else if (id === 'bell') {
    // Timed on the same swing the renderer draws.
    strikeBell(state, elapsedNow(), swingPosition(performance.now()));
    if (state.ropeDropped) state.focus = null;
  }
  else if (id === 'desk') {
    state.message = state.drawerOpen
      ? "The keeper's desk: chart, cold tea, and a note about short, short, long."
      : 'A locked desk drawer. The wheel door must release it.';
  } else if (id === 'door') {
    if (state.drawerOpen) {
      state.message = 'The wheel door is spent — its bolts held the desk drawer, not your freedom.';
    } else {
      state.focus = 'wheel';
      state.message = 'The wheel dial, up close. The floor carving reads N, then E, then S.';
      sfx.lean();
    }
  } else if (id === 'window') {
    state.message = state.ropeDropped && !state.escaped
      ? 'The rescue rope hangs past the sill. Click it and climb.'
      : state.escaped
        ? 'Dawn over the harbour. You made it out.'
        : 'Night sea, a lighthouse, one boat. Too far to shout. Ring for help instead.';
  }
  if (state.drawerOpen && !before.drawer) sfx.drawer();
  else if (state.windInput.length > before.wind) sfx.bolt();
  if (state.safeOpen && !before.safe) sfx.safe();
  if (state.gearFitted && !before.gear) sfx.clunk();
  if (state.scopeAligned && !before.scope) sfx.star();
  if (state.tideHigh && !before.tide) sfx.tide();
  else if (id === 'tide' && !before.tide) sfx.tide();
  if (state.signalSent && !before.signal) sfx.answer();
  if (state.resonance > before.resonance) sfx.bell(state.resonance);
  if (state.climb > before.climb) sfx.climb();
  if (state.stars.length > before.stars) sfx.star();
  if (state.escaped && !before.escaped) {
    try {
      const best = Number(localStorage.getItem('ninth-bell-best') || 0);
      if (!best || state.escapeTime < best) localStorage.setItem('ninth-bell-best', String(Math.round(state.escapeTime)));
    } catch { /* private mode: the bell still rang */ }
  }
  if (state.mistakes > before.mistakes) { sfx.grind(); if (id.startsWith('key:')) sfx.buzz(); }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = canvasPos(event);
  const id = hitTest(state, x, y);
  if (id === 'chain' || id === 'signal') {
    pressAt = performance.now();
    pressTarget = id;
    state.message = id === 'chain'
      ? 'Holding the chain... release quickly for short, hold for long.'
      : 'Lamp shutter open... release quickly for short, hold for long.';
    return;
  }
  act(id);
});
canvas.addEventListener('pointerup', (event) => {
  if (pressAt === null) return;
  const held = performance.now() - pressAt;
  const target = pressTarget;
  pressAt = null;
  pressTarget = null;
  const { x, y } = canvasPos(event);
  if (hitTest(state, x, y) !== target && held < 80) return;
  const kind = held >= 550 ? 'long' : 'short';
  const beforeMistakes = state.mistakes;
  if (target === 'signal') {
    const beforeSignal = state.signalInput.length;
    const wasSent = state.signalSent;
    flashSignal(state, kind);
    sfx.flash(kind === 'long');
    if (state.signalSent && !wasSent) sfx.answer();
    else if (state.signalInput.length > beforeSignal) sfx.bolt();
  } else {
    const beforeChain = state.chainInput.length;
    pullChain(state, kind);
    sfx.chain(kind === 'long');
    if (state.chainInput.length > beforeChain) sfx.bolt();
  }
  if (state.mistakes > beforeMistakes) sfx.grind();
});
canvas.addEventListener('pointermove', (event) => {
  const { x, y } = canvasPos(event);
  canvas.style.cursor = hitTest(state, x, y) ? 'pointer' : 'default';
});

window.addEventListener('keydown', (event) => {
  const k = event.key;
  if (/^[0-9]$/.test(k)) {
    if (!state.drawerOpen) { state.message = 'The keypad is dark. Something must power this room first.'; return; }
    if (!state.safeOpen) {
      pressKeypad(state, k);
      sfx.key();
      if (state.safeOpen) { state.focus = null; sfx.safe(); }
    }
  } else if (k === 'Escape') state.focus = null;
  else if (k === 'h' || k === 'H') hint(state);
  else if (k === 'r' || k === 'R') restart();
  else if (k === 'n' || k === 'N') act('wheel:N');
  else if (k === 'e' || k === 'E') act('wheel:E');
  else if (k === 's' || k === 'S') act('wheel:S');
  else if (k === 'w' || k === 'W') act('wheel:W');
  else if (k === 't' || k === 'T') act('tide');
  else if (k === 'f') { flashSignal(state, 'short'); sfx.flash(false); }
  else if (k === 'F') { flashSignal(state, 'long'); sfx.flash(true); }
  else if (k === ' ') { event.preventDefault(); act(state.ropeDropped && !state.escaped ? 'rope' : 'bell'); }
});

function restart() {
  state = newGame();
  started = performance.now();
  pressAt = null;
  pressTarget = null;
}

function frame(now) {
  if (!shot) state.elapsed = elapsedNow();
  draw(ctx, state, shot ? 1200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for the screenshot harness and curious keepers.
window.__ninthBell = { get state() { return state; }, act, restart };
