// THE NINTH BELL — pure puzzle state. No DOM, no canvas: the whole
// three-lock chain lives here so tests can walk it end to end.
//
// The room is the top of a harbour bell tower. The keeper has gone
// down the cliff path and the iron door has slammed behind you. Three
// locks stand between you and the rescue rope, and each one changes
// the room itself when it opens:
//
//   Lock I   the wheel door   — wind-rose carved in the floor (N-E-S)
//   Lock II  the wall safe    — signal bottles spell 4-1-7-9
//   Lock III the bell gear    — fit the gear, pull short-short-long,
//                               then strike the ninth bell
//
// Solve all three and dawn comes up over the harbour with the rope.

export const WIND_SEQUENCE = ['N', 'E', 'S'];
export const SAFE_CODE = '4179';
export const CHAIN_SEQUENCE = ['short', 'short', 'long'];

export const ITEMS = {
  key: { name: 'Bronze Key', blurb: 'Warm from the drawer. It fits the winch housing.' },
  note: { name: "Keeper's Note", blurb: '"When the ninth bell speaks, pull short, short, long."' },
  gear: { name: 'Bell Gear', blurb: 'Nine teeth, one chipped. It belongs on the winch.' },
  hammer: { name: 'Bell Hammer', blurb: 'Felt-wrapped, heavy enough to wake the harbour.' },
  lamp: { name: 'Oil Lamp', blurb: 'Lit when the drawer opened. It makes the labels readable.' },
};

export function newGame() {
  return {
    startedAt: null,
    elapsed: 0,
    escaped: false,
    escapeTime: null,
    // Lock I
    windInput: [],
    drawerOpen: false,
    lampOn: false,
    // Lock II
    bottlesLit: [],
    codeSeen: false,
    keypadInput: '',
    safeOpen: false,
    // Lock III
    gearFitted: false,
    chainInput: [],
    chainReady: false,
    bellStruck: false,
    bellSwing: 0,
    dawn: 0,
    // Shared
    inventory: [],
    selected: null,
    log: ['Iron door slammed shut'],
    hintLevel: 0,
    mistakes: 0,
    message: 'Find a way out before dawn. Start with the wheel door.',
    focus: null, // 'safe' | 'note' | 'winch' | 'wheel' | null
    examined: [],
    grade: null,
  };
}

function say(state, message) {
  state.message = message;
  return state;
}

function log(state, line) {
  if (!state.log.includes(line)) state.log.push(line);
  if (state.log.length > 7) state.log.splice(0, state.log.length - 7);
}

function give(state, item) {
  if (!state.inventory.includes(item)) state.inventory.push(item);
}

export function lockStage(state) {
  if (state.escaped) return 3;
  if (state.safeOpen) return 2;
  if (state.drawerOpen) return 1;
  return 0;
}

export function locksSolved(state) {
  return [state.drawerOpen, state.safeOpen, state.escaped].filter(Boolean).length;
}

// --- Lock I: turn the wheel dial to the wind-rose points, in order.
export function turnWheel(state, point) {
  if (state.drawerOpen) return say(state, 'The wheel turns freely now. The drawer already gave up its secret.');
  if (!WIND_SEQUENCE.includes(point) && point !== 'W') return state;
  const expected = WIND_SEQUENCE[state.windInput.length];
  if (point !== expected) {
    state.windInput = [];
    state.mistakes += 1;
    return say(state, `The wheel grinds and resets. The floor carving reads N - E - S.`);
  }
  state.windInput.push(point);
  if (state.windInput.length < WIND_SEQUENCE.length) {
    return say(state, `A bolt slides somewhere in the wall. ${state.windInput.join(' - ')} ...`);
  }
  state.drawerOpen = true;
  state.lampOn = true;
  give(state, 'key');
  give(state, 'note');
  give(state, 'lamp');
  log(state, 'Clue found: Wind Rose (N-E-S)');
  log(state, 'Lock I open: desk drawer');
  return say(state, 'The desk drawer springs open and the oil lamp catches. A bronze key and the keeper\'s note.');
}

// --- Lock IIa: light the signal bottles; their labels spell the code.
export function touchBottle(state, index) {
  if (!state.bottlesLit.includes(index)) state.bottlesLit.push(index);
  if (state.bottlesLit.length >= 4 && !state.codeSeen) {
    state.codeSeen = true;
    log(state, 'Clue found: signal bottles 4-1-7-9');
    return say(state, 'Four bottles glow in a row. Their labels read 4 - 1 - 7 - 9.');
  }
  return say(state, 'A signal bottle flares green, then settles. Light them all.');
}

// --- Lock IIb: the safe keypad.
export function pressKeypad(state, digit) {
  if (state.safeOpen) return say(state, 'The safe stands open, breathing green light.');
  if (!state.drawerOpen) return say(state, 'The keypad is dark. Something must power this room first.');
  state.keypadInput += String(digit);
  if (state.keypadInput.length < SAFE_CODE.length) {
    return say(state, `Keypad: ${'●'.repeat(state.keypadInput.length)}${'○'.repeat(SAFE_CODE.length - state.keypadInput.length)}`);
  }
  if (state.keypadInput !== SAFE_CODE) {
    state.keypadInput = '';
    state.mistakes += 1;
    return say(state, 'The safe buzzes red and forgets. The bottles know the number.');
  }
  state.keypadInput = '';
  state.safeOpen = true;
  give(state, 'gear');
  give(state, 'hammer');
  log(state, 'Lock II open: wall safe');
  return say(state, 'The safe sighs open. Inside: a nine-tooth gear and the bell hammer.');
}

export function clearKeypad(state) {
  state.keypadInput = '';
  return say(state, 'Keypad cleared.');
}

// --- Lock IIIa: fit the gear (needs the bronze key to open the housing).
export function fitGear(state) {
  if (state.gearFitted) return say(state, 'The gear sits true on the winch shaft.');
  if (!state.inventory.includes('gear')) return say(state, 'The winch shaft is bare. A gear belongs here.');
  if (!state.inventory.includes('key')) return say(state, 'The winch housing is locked shut.');
  state.gearFitted = true;
  state.selected = null;
  log(state, 'Bell gear fitted to the winch');
  return say(state, 'Key turns, housing opens, gear drops onto the shaft with a deep clunk.');
}

// --- Lock IIIb: pull the chain short, short, long (the keeper's note).
export function pullChain(state, kind) {
  if (state.escaped) return state;
  if (!state.gearFitted) return say(state, 'The chain rattles uselessly. The winch has no gear.');
  if (state.chainReady) return say(state, 'The bell hangs cocked and ready. Strike it.');
  const expected = CHAIN_SEQUENCE[state.chainInput.length];
  if (kind !== expected) {
    state.chainInput = [];
    state.mistakes += 1;
    return say(state, 'The winch slips back to rest. The note said: short, short, long.');
  }
  state.chainInput.push(kind);
  if (state.chainInput.length < CHAIN_SEQUENCE.length) {
    return say(state, `The bell rises a hand's breadth. ${state.chainInput.join(', ')} ...`);
  }
  state.chainReady = true;
  log(state, 'Chain pulled: short, short, long');
  return say(state, 'The great bell hangs cocked, humming. One strike will wake the harbour.');
}

// --- Lock IIIc: strike the bell with the hammer.
export function strikeBell(state, nowSeconds = 0) {
  if (state.escaped) return state;
  if (!state.chainReady) return say(state, 'The bell is too low and slack to sing. Work the winch first.');
  if (!state.inventory.includes('hammer')) return say(state, 'You need the bell hammer for this.');
  state.bellStruck = true;
  state.grade = gradeFor(nowSeconds, state.mistakes);
  state.escaped = true;
  state.escapeTime = nowSeconds;
  state.bellSwing = 1;
  state.dawn = 1;
  log(state, 'Lock III open: the ninth bell');
  log(state, 'ESCAPED — rescue rope away');
  return say(state, 'The ninth bell speaks. Dawn breaks, a rope drops past the window. You are out.');
}

export function selectItem(state, item) {
  if (!state.inventory.includes(item)) return state;
  state.selected = state.selected === item ? null : item;
  const def = ITEMS[item];
  return say(state, def ? `${def.name} — ${def.blurb}` : '');
}

export function useSelectedOn(state, target, nowSeconds = 0) {
  if (target === 'winch' && (state.selected === 'gear' || state.selected === 'key' || !state.selected)) {
    return fitGear(state);
  }
  if (target === 'bell' && (state.selected === 'hammer' || !state.selected)) {
    return strikeBell(state, nowSeconds);
  }
  if (target === 'chain') return say(state, 'Take hold of the chain: tap for a short pull, hold for a long one.');
  return say(state, 'Nothing happens. The room keeps its counsel.');
}

const HINTS = [
  'The floor carving by the door is not decoration. Turn the wheel to its points, in order.',
  'Light every signal bottle on the shelf, then read their labels left to right.',
  'Fit the gear to the winch, pull the chain the way the note says, then strike the bell.',
  'Short, short, long. Tap the chain twice, then hold it. Then the hammer.',
];

export function hint(state) {
  const stage = Math.min(lockStage(state), HINTS.length - 1);
  state.hintLevel += 1;
  log(state, 'Hint taken');
  return say(state, HINTS[stage]);
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// Deterministic states for the four screenshots. These are real game
// states reached by playing the chain, not mock-ups. Each state also
// examines the props a player would have looked at by that point, so
// the HUD "seen" count tracks progression instead of reading 0/8.
export function shotState(name) {
  const s = newGame();
  s.elapsed = 214;
  const look = (...ids) => { for (const id of ids) examine(s, id); };
  if (name === 'cover') {
    look('keeper', 'cat', 'clock', 'map', 'books');
    turnWheel(s, 'N'); turnWheel(s, 'E'); turnWheel(s, 'S');
    touchBottle(s, 0); touchBottle(s, 1); touchBottle(s, 2); touchBottle(s, 3);
    for (const d of SAFE_CODE) pressKeypad(s, d);
    s.focus = null;
    s.message = 'Safe open, gear and hammer in hand. The winch is next.';
  } else if (name === 'keypad') {
    look('keeper', 'cat', 'clock');
    turnWheel(s, 'N'); turnWheel(s, 'E'); turnWheel(s, 'S');
    touchBottle(s, 0); touchBottle(s, 1); touchBottle(s, 2); touchBottle(s, 3);
    pressKeypad(s, '4'); pressKeypad(s, '1');
    s.focus = 'safe';
    s.message = 'Keypad: ●●○○ — the bottles spell the rest.';
  } else if (name === 'winch') {
    look('keeper', 'cat', 'clock', 'map', 'books', 'barrel');
    turnWheel(s, 'N'); turnWheel(s, 'E'); turnWheel(s, 'S');
    touchBottle(s, 0); touchBottle(s, 1); touchBottle(s, 2); touchBottle(s, 3);
    for (const d of SAFE_CODE) pressKeypad(s, d);
    fitGear(s);
    pullChain(s, 'short'); pullChain(s, 'short');
    s.focus = 'winch';
    s.message = 'Short, short... one long pull, then strike.';
  } else if (name === 'dawn') {
    look('keeper', 'cat', 'clock', 'map', 'books', 'barrel', 'chart', 'telescope');
    turnWheel(s, 'N'); turnWheel(s, 'E'); turnWheel(s, 'S');
    touchBottle(s, 0); touchBottle(s, 1); touchBottle(s, 2); touchBottle(s, 3);
    for (const d of SAFE_CODE) pressKeypad(s, d);
    fitGear(s);
    pullChain(s, 'short'); pullChain(s, 'short'); pullChain(s, 'long');
    strikeBell(s, 581);
    s.elapsed = 581;
  }
  return s;
}

// --- Examining the room: eight props tell the keeper's story.
export const EXAMINABLES = {
  keeper: 'The keeper himself, lantern in hand. He points at whichever lock is next and says nothing.',
  cat: 'Moth the tower cat sits up, wide awake, and watches the keeper\'s lantern.',
  clock: 'Five to nine. The ninth bell is due, and the keeper is not here to ring it.',
  map: 'The harbour chart: reef, channel, and a red ring round this tower.',
  books: 'Tide tables, a signal-flag codebook, and a novel with the last page torn out.',
  barrel: 'Salt pork and lamp oil. The keeper provisions for a long winter.',
  chart: 'Last night\'s log: "Wind rising. Door bolted. Bell ready." Then nothing.',
  telescope: 'Through the glass: one boat, far out, riding the swell toward the reef.',
};

export function examine(state, id) {
  const line = EXAMINABLES[id];
  if (!line) return state;
  if (!state.examined.includes(id)) {
    state.examined.push(id);
    log(state, `Examined: ${id} (${state.examined.length}/8)`);
  }
  return say(state, line);
}

// The keeper's journal, a page for every lock you have opened.
export function journalPages(state) {
  const pages = [
    'Page one — "The wheel door fools everyone. The floor knows the way: north, east, south, like the wind coming home."',
  ];
  if (state.drawerOpen) {
    pages.push('Page two — "Bottles on the shelf, green to pink. Read the labels and the safe will listen. Four numbers, no more."');
  }
  if (state.safeOpen) {
    pages.push('Page three — "Gear on the winch, chain short, short, long, then strike her true. She has never once failed to answer."');
  }
  if (state.escaped) {
    pages.push('Last page — "If you are reading this at dawn, the bell did its work. Mind Moth. She owns the tower."');
  }
  return pages;
}

export function gradeFor(seconds, mistakes) {
  if (seconds <= 240 && mistakes === 0) return 'S — keeper material';
  if (seconds <= 420 && mistakes <= 2) return 'A — a clean escape';
  if (seconds <= 720) return 'B — out before dawn';
  return 'C — the rope came anyway';
}
