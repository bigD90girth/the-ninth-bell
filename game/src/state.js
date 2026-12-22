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
// Lock III is the long one, and the harbour has to be ready before
// the bell is worth ringing: align the telescope on the dawn star to
// spot the rescue boat and learn her flash pattern, crank the tide
// gate to high water so she can cross the reef, flash the signal
// lamp back at her — long, short, long — then fit the gear, pull
// the chain, and strike the swinging bell three times true. Each
// hit builds the resonance and pulls dawn up over the harbour in
// stages. On the third the rescue rope drops, and you still have
// to climb it — five pulls, keeper and Moth and all — before you
// are out. Ten chained steps from wheel to rope.

export const WIND_SEQUENCE = ['N', 'E', 'S'];
export const SAFE_CODE = '4179';
export const CHAIN_SEQUENCE = ['short', 'short', 'long'];
// Timed strikes: hit the bell as it crosses the centre of its swing.
// The window narrows as the resonance builds.
export const STRIKE_WINDOWS = [0.42, 0.36, 0.30];
export const RESONANCE_GOAL = 3;
export const CLIMB_PULLS = 5;
// The harbour chain inside Lock III. The star chart in the drawer
// marks the dawn star south-east; the boat under it flashes her
// pattern, and the tide gate has to stand at high water before she
// can cross the reef and answer the bell with a rope.
export const BEARINGS = ['NE', 'E', 'SE', 'S'];
export const DAWN_BEARING = 'SE';
export const SIGNAL_SEQUENCE = ['long', 'short', 'long'];
export const TIDE_LEVELS = ['EBB', 'LOW', 'RISING', 'HIGH'];
// Three brass stars the keeper hid around the room. Pure collectible:
// find all three and the log says so, nothing else changes.
export const STARS = {
  rose: 'A brass star set into the wind-rose, worn smooth by boots.',
  shelf: 'A brass star behind the signal bottles, green with age.',
  crate: "A brass star under Moth's crate. She knew it was there.",
};

// Where the bell is in its swing at time t (ms): -1..1, 0 at centre.
// The renderer draws from this and the strike timing judges by it, so
// what you see is exactly what you are timed on.
export function swingPosition(tMs) {
  return Math.sin(tMs * 0.0026 + 1.1);
}

export const ITEMS = {
  key: { name: 'Bronze Key', blurb: 'Warm from the drawer. It fits the winch housing.' },
  note: { name: "Keeper's Note", blurb: '"When the ninth bell speaks, pull short, short, long."' },
  gear: { name: 'Bell Gear', blurb: 'Nine teeth, one chipped. It belongs on the winch.' },
  hammer: { name: 'Bell Hammer', blurb: 'Felt-wrapped, heavy enough to wake the harbour.' },
  lamp: { name: 'Oil Lamp', blurb: 'Lit when the drawer opened. It makes the labels readable.' },
  chart: { name: 'Star Chart', blurb: 'The dawn star stands south-east, over the reef. Align the telescope there.' },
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
    // Lock III — the harbour first, then the bell
    scopeBearing: null,
    scopeAligned: false,
    tideLevel: 0,
    tideHigh: false,
    signalInput: [],
    signalSent: false,
    gearFitted: false,
    chainInput: [],
    chainReady: false,
    bellStruck: false,
    bellSwing: 0,
    resonance: 0,
    dawn: 0,
    ropeDropped: false,
    climb: 0,
    // Shared
    inventory: [],
    selected: null,
    log: ['Iron door slammed shut'],
    hintLevel: 0,
    mistakes: 0,
    message: 'Find a way out before dawn. Start with the wheel door.',
    focus: null, // 'safe' | 'note' | 'winch' | 'wheel' | 'scope' | null
    examined: [],
    stars: [],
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
  give(state, 'chart');
  log(state, 'Clue found: Wind Rose (N-E-S)');
  log(state, 'Lock I open: desk drawer');
  return say(state, 'The desk drawer springs open and the oil lamp catches. A bronze key, the keeper\'s note, and a star chart.');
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

// --- Lock IIIa: align the telescope on the dawn star. The chart
// says south-east; every other bearing shows you something real but
// useless, and the right one finds the rescue boat and her pattern.
const SCOPE_VIEWS = {
  NE: 'North-east: empty sea and the last of the rain. No boat.',
  E: 'Due east: the lighthouse, sweeping its beam over black water.',
  S: 'Due south: the reef, white water over rock. Nothing can cross that at ebb tide.',
};
export function alignScope(state, bearing) {
  if (!BEARINGS.includes(bearing)) return state;
  if (!state.drawerOpen) return say(state, 'Too dark to read the star chart. The room needs its lamp first.');
  state.scopeBearing = bearing;
  if (bearing !== DAWN_BEARING) return say(state, SCOPE_VIEWS[bearing]);
  if (!state.scopeAligned) {
    state.scopeAligned = true;
    log(state, 'Telescope aligned: dawn star SE');
    log(state, 'Boat flashes: long, short, long');
  }
  return say(state, 'South-east, under the dawn star: the rescue boat, riding the swell. She flashes long, short, long.');
}

// --- Lock IIIb: crank the tide gate to high water. The marker
// climbs one notch per turn and locks at the top — the boat needs
// the reef covered before she can come in.
export function turnTideGate(state) {
  if (state.tideHigh) return say(state, 'The tide gate stands locked at high water. The reef is covered.');
  state.tideLevel = Math.min(TIDE_LEVELS.length - 1, state.tideLevel + 1);
  const level = TIDE_LEVELS[state.tideLevel];
  if (level === 'HIGH') {
    state.tideHigh = true;
    log(state, 'Tide gate: HIGH water');
    return say(state, 'The gate wheel clunks home at HIGH. Water pours over the reef — the boat can cross now.');
  }
  return say(state, `The tide marker climbs to ${level}. The reef still shows its teeth. Keep cranking.`);
}

// --- Lock IIIc: flash the signal lamp back at the boat, in the
// pattern she sent. Tap for a short flash, hold for a long one.
export function flashSignal(state, kind) {
  if (state.signalSent) return say(state, 'The boat has answered. She is coming in over the reef.');
  if (!state.scopeAligned) return say(state, 'Flash at what? You do not know her pattern yet — the telescope first.');
  const expected = SIGNAL_SEQUENCE[state.signalInput.length];
  if (kind !== expected) {
    state.signalInput = [];
    state.mistakes += 1;
    return say(state, 'The lamp sputters out of turn. She flashed long, short, long. Again.');
  }
  state.signalInput.push(kind);
  if (state.signalInput.length < SIGNAL_SEQUENCE.length) {
    return say(state, `Flash sent: ${state.signalInput.join(', ')} ...`);
  }
  state.signalSent = true;
  log(state, 'Signal sent: long, short, long');
  return say(state, 'Long, short, long — and out on the water, a light answers. She is turning for the tower.');
}

// --- Lock IIId: fit the gear (needs the bronze key to open the housing).
export function fitGear(state) {
  if (state.gearFitted) return say(state, 'The gear sits true on the winch shaft.');
  if (!state.inventory.includes('gear')) return say(state, 'The winch shaft is bare. A gear belongs here.');
  if (!state.inventory.includes('key')) return say(state, 'The winch housing is locked shut.');
  state.gearFitted = true;
  state.selected = null;
  log(state, 'Bell gear fitted to the winch');
  return say(state, 'Key turns, housing opens, gear drops onto the shaft with a deep clunk.');
}

// --- Lock IIIe: pull the chain short, short, long (the keeper's note).
export function pullChain(state, kind) {
  if (state.escaped) return state;
  if (!state.gearFitted) return say(state, 'The chain rattles uselessly. The winch has no gear.');
  if (state.chainReady) return say(state, 'The bell hangs cocked and ready. Strike it.');
  if (!state.scopeAligned || !state.tideHigh || !state.signalSent) {
    const missing = [
      !state.scopeAligned && 'align the telescope (dawn star, south-east)',
      !state.tideHigh && 'crank the tide gate to HIGH',
      !state.signalSent && 'flash the signal lamp (long, short, long)',
    ].filter(Boolean).join(', then ');
    return say(state, `Ringing now summons nobody. First: ${missing}.`);
  }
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
  return say(state, 'The bell is swinging. Strike it as it crosses the centre — three true hits and it speaks.');
}

// --- Lock IIIf: three hammer strikes timed to the swing. `timing`
// is the bell's swing position (-1..1) at the moment of the strike;
// near the centre is a true hit. Each hit builds resonance and dawn.
export function strikeBell(state, nowSeconds = 0, timing = 0) {
  if (state.escaped) return state;
  if (state.ropeDropped) return say(state, 'The bell has spoken. The rope is waiting — climb.');
  if (!state.chainReady) return say(state, 'The bell is too low and slack to sing. Work the winch first.');
  if (!state.inventory.includes('hammer')) return say(state, 'You need the bell hammer for this.');
  const window = STRIKE_WINDOWS[Math.min(state.resonance, STRIKE_WINDOWS.length - 1)];
  if (Math.abs(timing) > window) {
    state.mistakes += 1;
    return say(state, timing < 0
      ? 'Too early — the hammer glances off. Wait for the bell to cross the centre.'
      : 'Too late — the bell has swung past. Catch it crossing the centre.');
  }
  state.resonance += 1;
  state.bellSwing = state.resonance / RESONANCE_GOAL;
  state.dawn = state.resonance / RESONANCE_GOAL;
  if (state.resonance < RESONANCE_GOAL) {
    log(state, `Resonance ${state.resonance}/3 — dawn is coming`);
    return say(state, state.resonance === 1
      ? 'A true hit. The note rolls out over the water and the sky pales. Two more.'
      : 'The bell is singing now, swinging wide, gold light spilling in. One more true hit.');
  }
  state.bellStruck = true;
  state.ropeDropped = true;
  log(state, 'Lock III open: the ninth bell');
  log(state, 'Rescue rope away — climb!');
  return say(state, 'The ninth bell speaks. Dawn floods the room and a rope drops past the window. Climb!');
}

// --- The climb: five pulls up the rescue rope, Moth on your shoulder.
export function climbRope(state, nowSeconds = 0) {
  if (state.escaped) return state;
  if (!state.ropeDropped) return say(state, 'No rope yet. The bell has to speak first.');
  state.climb = Math.min(CLIMB_PULLS, state.climb + 1);
  if (state.climb < CLIMB_PULLS) {
    return say(state, `Hand over hand, Moth clinging to your shoulder. ${state.climb * 20}% up — keep climbing.`);
  }
  state.escaped = true;
  state.escapeTime = nowSeconds;
  state.grade = gradeFor(nowSeconds, state.mistakes);
  log(state, 'ESCAPED — over the sill at dawn');
  return say(state, 'Over the sill into the dawn, keeper and Moth with you. You are out.');
}

export function collectStar(state, id) {
  const line = STARS[id];
  if (!line) return state;
  if (!state.stars.includes(id)) {
    state.stars.push(id);
    log(state, `Brass star found (${state.stars.length}/3)`);
    if (state.stars.length === 3) log(state, 'All three brass stars');
  }
  return say(state, line);
}

export function selectItem(state, item) {
  if (!state.inventory.includes(item)) return state;
  state.selected = state.selected === item ? null : item;
  const def = ITEMS[item];
  return say(state, def ? `${def.name} — ${def.blurb}` : '');
}

export function useSelectedOn(state, target, nowSeconds = 0, timing = 0) {
  if (target === 'winch' && (state.selected === 'gear' || state.selected === 'key' || !state.selected)) {
    return fitGear(state);
  }
  if (target === 'bell' && (state.selected === 'hammer' || !state.selected)) {
    return strikeBell(state, nowSeconds, timing);
  }
  if (target === 'chain') return say(state, 'Take hold of the chain: tap for a short pull, hold for a long one.');
  return say(state, 'Nothing happens. The room keeps its counsel.');
}

const HINTS = [
  'The floor carving by the door is not decoration. Turn the wheel to its points, in order.',
  'Light every signal bottle on the shelf, then read their labels left to right.',
  'The harbour first: telescope on the dawn star, tide gate to HIGH, signal lamp long-short-long. Then gear, chain, hammer.',
  'Short, short, long. Tap the chain twice, then hold it. Then time the hammer to the swing.',
];

export function hint(state) {
  if (state.ropeDropped && !state.escaped) {
    state.hintLevel += 1;
    log(state, 'Hint taken');
    return say(state, 'Click the rope (or press Space) five times. Hand over hand, all the way up.');
  }
  if (state.chainReady && !state.ropeDropped) {
    state.hintLevel += 1;
    log(state, 'Hint taken');
    return say(state, 'Strike the bell as it crosses the centre of its swing. Three true hits build the resonance.');
  }
  if (state.safeOpen && !state.chainReady) {
    state.hintLevel += 1;
    log(state, 'Hint taken');
    if (!state.scopeAligned) return say(state, 'Click the telescope on the sill and swing it south-east, where the star chart puts the dawn star.');
    if (!state.tideHigh) return say(state, 'Crank the tide gate by the winch until the marker locks at HIGH. The boat needs the reef covered.');
    if (!state.signalSent) return say(state, 'Flash the signal lamp on the desk the way the boat flashed: hold, tap, hold. Long, short, long.');
    if (!state.gearFitted) return say(state, 'Fit the gear to the winch, then pull the chain short, short, long.');
  }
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
// the HUD "seen" count tracks progression instead of reading 0/12.
export function shotState(name) {
  const s = newGame();
  s.elapsed = 214;
  const look = (...ids) => { for (const id of ids) examine(s, id); };
  const throughSafe = () => {
    turnWheel(s, 'N'); turnWheel(s, 'E'); turnWheel(s, 'S');
    touchBottle(s, 0); touchBottle(s, 1); touchBottle(s, 2); touchBottle(s, 3);
    for (const d of SAFE_CODE) pressKeypad(s, d);
  };
  const harbourReady = () => {
    alignScope(s, 'SE');
    turnTideGate(s); turnTideGate(s); turnTideGate(s);
    flashSignal(s, 'long'); flashSignal(s, 'short'); flashSignal(s, 'long');
  };
  const cockBell = () => {
    harbourReady();
    fitGear(s);
    pullChain(s, 'short'); pullChain(s, 'short'); pullChain(s, 'long');
  };
  if (name === 'cover') {
    // Mid-climax: bell swinging wide at resonance 2, dawn half up,
    // locks I and II open, Lock III live, inventory full.
    look('keeper', 'cat', 'clock', 'map', 'books', 'herbs', 'candle');
    throughSafe();
    collectStar(s, 'rose'); collectStar(s, 'shelf');
    cockBell();
    strikeBell(s, 214, 0);
    strikeBell(s, 214, 0.05);
    s.focus = null;
    s.message = 'Boat signalled, tide high, two true hits — the bell is singing. One more, on the centre.';
  } else if (name === 'keypad') {
    look('keeper', 'cat', 'clock');
    turnWheel(s, 'N'); turnWheel(s, 'E'); turnWheel(s, 'S');
    touchBottle(s, 0); touchBottle(s, 1); touchBottle(s, 2); touchBottle(s, 3);
    pressKeypad(s, '4'); pressKeypad(s, '1');
    collectStar(s, 'rose');
    s.focus = 'safe';
    s.message = 'Keypad: ●●○○ — the bottles spell the rest.';
  } else if (name === 'scope') {
    // The telescope close-up, aligned on the dawn star: the rescue
    // boat in the glass and her flash pattern read off.
    look('keeper', 'cat', 'clock', 'map', 'books', 'herbs');
    throughSafe();
    collectStar(s, 'rose');
    alignScope(s, 'E');
    alignScope(s, 'SE');
    s.focus = 'scope';
    s.message = 'South-east, under the dawn star: the boat. She flashes long, short, long.';
  } else if (name === 'winch') {
    // The swing close-up: resonance 1 banked, strike window live.
    look('keeper', 'cat', 'clock', 'map', 'books', 'barrel', 'herbs', 'candle');
    throughSafe();
    collectStar(s, 'rose'); collectStar(s, 'shelf');
    cockBell();
    strikeBell(s, 214, 0);
    s.focus = 'winch';
    s.message = 'Resonance 1 of 3. Strike as the bell crosses the green.';
  } else if (name === 'dawn') {
    // Full dawn, rope down, three pulls up the climb with Moth aboard.
    look('keeper', 'cat', 'clock', 'map', 'books', 'barrel', 'chart', 'porthole', 'jars', 'herbs', 'candle', 'coil');
    throughSafe();
    collectStar(s, 'rose'); collectStar(s, 'shelf'); collectStar(s, 'crate');
    cockBell();
    strikeBell(s, 581, 0); strikeBell(s, 581, 0); strikeBell(s, 581, 0);
    climbRope(s, 581); climbRope(s, 581); climbRope(s, 581);
    s.elapsed = 581;
    s.message = 'Hand over hand into the dawn — 60% up, Moth on your shoulder.';
  }
  return s;
}

// --- Examining the room: twelve props tell the keeper's story.
export const EXAMINABLES = {
  keeper: 'The keeper himself, lantern in hand. He points at whichever lock is next and says nothing.',
  cat: 'Moth the tower cat sits up, wide awake, and watches the keeper\'s lantern.',
  clock: 'Five to nine. The ninth bell is due, and the keeper is not here to ring it.',
  map: 'The harbour chart: reef, channel, and a red ring round this tower.',
  books: 'Tide tables, open at today: high water at dawn. The gate marker wants its top notch.',
  barrel: 'Salt pork and lamp oil. The keeper provisions for a long winter.',
  chart: 'Last night\'s log: "Wind rising. Door bolted. Bell ready." Then nothing.',
  porthole: 'Through the porthole: cliff path, wet stone, and the door chain drawn tight from outside.',
  jars: 'Pickled eggs, lamp wicks, and a jar labelled only "for Moth". She has read it.',
  herbs: 'Dried sea lavender and rosemary, hung where the draught can argue with them.',
  candle: 'A stub of candle in a brass sconce, burned down to a keeper\'s patience.',
  coil: 'A coil of good rope, tarred and ready. Not the rope you need. That one comes by boat.',
};

export function examine(state, id) {
  const line = EXAMINABLES[id];
  if (!line) return state;
  if (!state.examined.includes(id)) {
    state.examined.push(id);
    log(state, `Examined: ${id} (${state.examined.length}/${Object.keys(EXAMINABLES).length})`);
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
    pages.push('Page three — "Boat first, bell second. Telescope south-east to the dawn star, tide gate to HIGH, lamp long-short-long. Ring before that and you are shouting at an empty reef."');
  }
  if (state.signalSent) {
    pages.push('Page four — "Gear on the winch, chain short, short, long, then strike her as she crosses centre, three times true. She has never once failed to answer."');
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
