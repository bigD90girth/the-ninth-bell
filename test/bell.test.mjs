// THE NINTH BELL — the three-lock chain, walked end to end.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CLIMB_PULLS, EXAMINABLES, ITEMS, SAFE_CODE, STRIKE_WINDOWS, alignScope,
  clearKeypad, climbRope, collectStar, examine, fitGear, flashSignal,
  formatTime, gradeFor, hint, journalPages, locksSolved, newGame,
  pressKeypad, pullChain, selectItem, shotState, strikeBell, swingPosition,
  touchBottle, turnTideGate, turnWheel,
} from '../game/src/state.js';
import { hitTest, hotspots } from '../game/src/render.js';

function throughLock1(s) {
  turnWheel(s, 'N'); turnWheel(s, 'E'); turnWheel(s, 'S');
  return s;
}
function throughLock2(s) {
  throughLock1(s);
  for (let i = 0; i < 4; i++) touchBottle(s, i);
  for (const d of SAFE_CODE) pressKeypad(s, d);
  return s;
}

test('lock I: wrong point resets, N-E-S opens drawer and lights lamp', () => {
  const s = newGame();
  turnWheel(s, 'E');
  assert.equal(s.windInput.length, 0);
  assert.equal(s.mistakes, 1);
  turnWheel(s, 'N'); turnWheel(s, 'W');
  assert.equal(s.windInput.length, 0);
  throughLock1(s);
  assert.equal(s.drawerOpen, true);
  assert.equal(s.lampOn, true);
  assert.deepEqual(s.inventory, ['key', 'note', 'lamp', 'chart']);
  assert.equal(locksSolved(s), 1);
});

test('keypad is dark before lock I', () => {
  const s = newGame();
  pressKeypad(s, '4');
  assert.equal(s.keypadInput, '');
  assert.equal(s.safeOpen, false);
});

test('lock II: bottles reveal 4-1-7-9, wrong code resets, right code opens', () => {
  const s = throughLock1(newGame());
  touchBottle(s, 0); touchBottle(s, 1);
  assert.equal(s.codeSeen, false);
  touchBottle(s, 2); touchBottle(s, 3);
  assert.equal(s.codeSeen, true);
  for (const d of '1234') pressKeypad(s, d);
  assert.equal(s.safeOpen, false);
  assert.equal(s.keypadInput, '');
  pressKeypad(s, '4'); pressKeypad(s, '1');
  clearKeypad(s);
  assert.equal(s.keypadInput, '');
  for (const d of SAFE_CODE) pressKeypad(s, d);
  assert.equal(s.safeOpen, true);
  assert.ok(s.inventory.includes('gear'));
  assert.ok(s.inventory.includes('hammer'));
  assert.equal(locksSolved(s), 2);
});

test('lock III: gear needs the safe first, chain order matters', () => {
  const s = throughLock1(newGame());
  fitGear(s);
  assert.equal(s.gearFitted, false);
  pullChain(s, 'short');
  assert.equal(s.chainInput.length, 0);
  const s2 = harbourReady(throughLock2(newGame()));
  pullChain(s2, 'short');
  assert.equal(s2.chainInput.length, 0, 'no gear yet');
  fitGear(s2);
  assert.equal(s2.gearFitted, true);
  pullChain(s2, 'long');
  assert.equal(s2.chainInput.length, 0);
  assert.equal(s2.mistakes, 1);
  pullChain(s2, 'short'); pullChain(s2, 'short');
  strikeBell(s2, 100);
  assert.equal(s2.escaped, false, 'bell not cocked yet');
  pullChain(s2, 'long');
  assert.equal(s2.chainReady, true);
  assert.equal(s2.resonance, 0);
});

function harbourReady(s) {
  alignScope(s, 'SE');
  turnTideGate(s); turnTideGate(s); turnTideGate(s);
  flashSignal(s, 'long'); flashSignal(s, 'short'); flashSignal(s, 'long');
  return s;
}
function cocked() {
  const s = harbourReady(throughLock2(newGame()));
  fitGear(s);
  pullChain(s, 'short'); pullChain(s, 'short'); pullChain(s, 'long');
  return s;
}

test('harbour chain: telescope, tide gate and signal lamp gate the bell', () => {
  const s = throughLock2(newGame());
  // Signal before scope: no pattern known, no progress, no mistake.
  flashSignal(s, 'long');
  assert.equal(s.signalInput.length, 0);
  assert.equal(s.mistakes, 0);
  // Wrong bearings show real views but do not align.
  alignScope(s, 'E');
  assert.equal(s.scopeAligned, false);
  assert.match(s.message, /lighthouse/);
  alignScope(s, 'S');
  assert.match(s.message, /reef/);
  alignScope(s, 'SE');
  assert.equal(s.scopeAligned, true);
  assert.match(s.message, /long, short, long/);
  // Tide gate climbs notch by notch and locks at HIGH.
  turnTideGate(s);
  assert.equal(s.tideHigh, false);
  turnTideGate(s);
  assert.equal(s.tideHigh, false);
  turnTideGate(s);
  assert.equal(s.tideHigh, true);
  turnTideGate(s);
  assert.equal(s.tideLevel, 3, 'locked at the top notch');
  // Wrong flash resets and costs; the boat's pattern answers.
  flashSignal(s, 'short');
  assert.equal(s.signalInput.length, 0);
  assert.equal(s.mistakes, 1);
  flashSignal(s, 'long'); flashSignal(s, 'short');
  assert.equal(s.signalSent, false);
  flashSignal(s, 'long');
  assert.equal(s.signalSent, true);
});

test('chain refuses to ring at an empty reef until the harbour is ready', () => {
  const s = throughLock2(newGame());
  fitGear(s);
  pullChain(s, 'short');
  assert.equal(s.chainInput.length, 0);
  assert.equal(s.mistakes, 0, 'a refusal, not a mistake');
  assert.match(s.message, /telescope/);
  alignScope(s, 'SE');
  pullChain(s, 'short');
  assert.match(s.message, /tide gate/);
  turnTideGate(s); turnTideGate(s); turnTideGate(s);
  pullChain(s, 'short');
  assert.match(s.message, /signal lamp/);
  flashSignal(s, 'long'); flashSignal(s, 'short'); flashSignal(s, 'long');
  pullChain(s, 'short'); pullChain(s, 'short'); pullChain(s, 'long');
  assert.equal(s.chainReady, true);
});

test('timed strikes: off-centre misses cost, centre hits build resonance and dawn', () => {
  const s = cocked();
  strikeBell(s, 300, 0.9);
  assert.equal(s.resonance, 0);
  assert.equal(s.mistakes, 1);
  assert.match(s.message, /Too late/);
  strikeBell(s, 300, -0.9);
  assert.match(s.message, /Too early/);
  strikeBell(s, 300, STRIKE_WINDOWS[0]);
  assert.equal(s.resonance, 1);
  assert.ok(Math.abs(s.dawn - 1 / 3) < 1e-9);
  // The window narrows: last hit's edge is now a miss.
  strikeBell(s, 300, STRIKE_WINDOWS[0]);
  assert.equal(s.resonance, 1);
  strikeBell(s, 300, 0);
  assert.equal(s.resonance, 2);
  assert.ok(Math.abs(s.dawn - 2 / 3) < 1e-9);
  assert.equal(s.ropeDropped, false);
  strikeBell(s, 300, 0);
  assert.equal(s.resonance, 3);
  assert.equal(s.dawn, 1);
  assert.equal(s.ropeDropped, true);
  assert.equal(s.escaped, false, 'rope down is not out yet');
});

test('rope climb: five pulls to escape, grade lands at the top', () => {
  const s = cocked();
  climbRope(s, 100);
  assert.equal(s.climb, 0, 'no rope before the bell speaks');
  strikeBell(s, 581, 0); strikeBell(s, 581, 0); strikeBell(s, 581, 0);
  for (let i = 0; i < CLIMB_PULLS - 1; i++) climbRope(s, 581);
  assert.equal(s.climb, 4);
  assert.equal(s.escaped, false);
  climbRope(s, 581);
  assert.equal(s.escaped, true);
  assert.equal(s.escapeTime, 581);
  assert.equal(locksSolved(s), 3);
  assert.equal(formatTime(581), '09:41');
  assert.ok(s.grade.startsWith('B'));
});

test('swing position is a bounded sine the timing can judge', () => {
  for (let t = 0; t < 10000; t += 137) {
    const v = swingPosition(t);
    assert.ok(v >= -1 && v <= 1);
  }
  // Centre crossings exist and are hittable in every window.
  let crossings = 0;
  for (let t = 0; t < 5000; t += 16) if (Math.abs(swingPosition(t)) < 0.05) crossings++;
  assert.ok(crossings > 5);
});

test('three brass stars collect once each and log the set', () => {
  const s = newGame();
  collectStar(s, 'rose'); collectStar(s, 'rose');
  assert.equal(s.stars.length, 1);
  collectStar(s, 'shelf'); collectStar(s, 'crate');
  assert.equal(s.stars.length, 3);
  assert.ok(s.log.some((l) => l.includes('All three brass stars')));
  collectStar(s, 'nope');
  assert.equal(s.stars.length, 3);
});

test('inventory selection and hints follow the current lock', () => {
  const s = newGame();
  hint(s);
  assert.match(s.message, /floor carving/);
  throughLock1(s);
  selectItem(s, 'note');
  assert.match(s.message, /short, short, long/);
  selectItem(s, 'note');
  assert.equal(s.selected, null);
  hint(s);
  assert.match(s.message, /signal bottle/);
});

test('screenshot states are real played states', () => {
  const cover = shotState('cover');
  assert.equal(cover.drawerOpen, true);
  assert.equal(cover.safeOpen, true);
  assert.equal(cover.inventory.length, 6);
  assert.equal(cover.codeSeen, true);
  const keypad = shotState('keypad');
  assert.equal(keypad.focus, 'safe');
  assert.equal(keypad.keypadInput, '41');
  assert.equal(cover.resonance, 2, 'cover is mid-climax');
  assert.equal(cover.scopeAligned, true);
  assert.equal(cover.tideHigh, true);
  assert.equal(cover.signalSent, true);
  const scope = shotState('scope');
  assert.equal(scope.focus, 'scope');
  assert.equal(scope.scopeBearing, 'SE');
  assert.equal(scope.scopeAligned, true);
  assert.equal(scope.signalSent, false, 'pattern read, not yet sent');
  assert.equal(cover.chainReady, true);
  assert.equal(cover.stars.length, 2);
  const winch = shotState('winch');
  assert.equal(winch.gearFitted, true);
  assert.equal(winch.focus, 'winch');
  assert.deepEqual(winch.chainInput, ['short', 'short', 'long']);
  assert.equal(winch.resonance, 1);
  const dawn = shotState('dawn');
  assert.equal(dawn.ropeDropped, true);
  assert.equal(dawn.climb, 3, 'dawn shot is mid-climb');
  assert.equal(dawn.dawn, 1);
  assert.equal(dawn.stars.length, 3);
  // The HUD "seen" count tracks progression across the four states.
  assert.equal(keypad.examined.length, 3);
  assert.equal(scope.examined.length, 6);
  assert.equal(cover.examined.length, 7);
  assert.equal(winch.examined.length, 8);
  assert.equal(dawn.examined.length, 12);
});

test('hotspots cover wheel, bottles, safe, chain, bell, inventory', () => {
  const s = throughLock1(newGame());
  assert.equal(hitTest(s, 129, 336), 'wheel:N');
  assert.equal(hitTest(s, 129, 484), 'wheel:S');
  assert.equal(hitTest(s, 322, 250), 'bottle:0');
  assert.equal(hitTest(s, 712, 290), 'safe');
  assert.equal(hitTest(s, 910, 520), 'chain');
  assert.equal(hitTest(s, 962, 290), 'bell');
  assert.equal(hitTest(s, 204, 669), 'item:key');
  s.focus = 'safe';
  assert.equal(hitTest(s, 567, 386), 'key:1');
  assert.ok(hotspots(s).length > 10);
});

test('winch close-up: chain, strike and close are clickable', () => {
  const s = shotState('winch');
  assert.equal(hitTest(s, 800, 300), 'chain');
  assert.equal(hitTest(s, 800, 452), 'chain', 'the ring itself');
  assert.equal(hitTest(s, 902, 514), 'bell', 'strike button');
  assert.equal(hitTest(s, 952, 92), 'close');
  assert.equal(hitTest(s, 60, 300), 'close', 'backdrop steps back');
  // Striking inside the close-up still builds the resonance.
  strikeBell(s, 400, 0);
  assert.equal(s.resonance, 2);
  strikeBell(s, 400, 0);
  assert.equal(s.ropeDropped, true);
});

test('wheel close-up: big compass points turn the dial', () => {
  const s = newGame();
  s.focus = 'wheel';
  assert.equal(hitTest(s, 640, 180), 'wheel:N');
  assert.equal(hitTest(s, 772, 312), 'wheel:E');
  assert.equal(hitTest(s, 640, 444), 'wheel:S');
  assert.equal(hitTest(s, 508, 312), 'wheel:W');
  assert.equal(hitTest(s, 882, 92), 'close');
  turnWheel(s, 'N'); turnWheel(s, 'E'); turnWheel(s, 'S');
  assert.equal(s.drawerOpen, true);
});

test('keeper and cat are examinable in the room', () => {
  const s = newGame();
  assert.equal(hitTest(s, 1152, 470), 'examine:keeper');
  assert.equal(hitTest(s, 1026, 500), 'examine:cat');
  examine(s, 'keeper');
  assert.match(s.message, /lantern in hand/);
  assert.equal(s.examined.length, 1);
});

test('examining props and journal pages unlock with the locks', () => {
  const s = newGame();
  examine(s, 'cat');
  examine(s, 'cat');
  assert.equal(s.examined.length, 1);
  assert.equal(journalPages(s).length, 1);
  throughLock2(s);
  assert.equal(journalPages(s).length, 3);
  hint(s);
  assert.match(s.message, /telescope/);
  harbourReady(s);
  assert.equal(journalPages(s).length, 4);
  assert.equal(gradeFor(200, 0).startsWith('S'), true);
  assert.equal(gradeFor(900, 5).startsWith('C'), true);
});

test('full-bleed layout: HUD chips, clue card and inventory span the frame', () => {
  const s = shotState('cover');
  assert.equal(locksSolved(s), 2);
  // Six inventory slots span the bar, star chart among them.
  assert.equal(hitTest(s, 204 + 3 * 124, 669), 'item:chart');
  assert.equal(hitTest(s, 204 + 5 * 124, 669), 'item:hammer');
  // The keeper stands in the right foreground, clear of the winch.
  assert.equal(hitTest(s, 818, 520), 'winch');
});

test('scope close-up: bearing buttons swing the glass', () => {
  const s = shotState('scope');
  assert.equal(hitTest(s, 412, 515), 'bearing:NE');
  assert.equal(hitTest(s, 732, 515), 'bearing:SE');
  assert.equal(hitTest(s, 892, 515), 'bearing:S');
  assert.equal(hitTest(s, 952, 92), 'close');
  alignScope(s, 'NE');
  assert.equal(s.scopeBearing, 'NE');
});

test('honest counts: 39 room hotspots, 6 items, 12 props, stars and rope clickable', () => {
  const cover = shotState('cover');
  assert.equal(hotspots(cover).length, 39);
  assert.equal(Object.keys(ITEMS).length, 6);
  assert.equal(Object.keys(EXAMINABLES).length, 12);
  assert.equal(hitTest(cover, 866, 394), 'scope');
  assert.equal(hitTest(cover, 692, 470), 'tide');
  assert.equal(hitTest(cover, 553, 420), 'signal');
  assert.equal(hitTest(cover, 129, 247), 'examine:porthole');
  assert.equal(hitTest(cover, 267, 267), 'examine:jars');
  assert.equal(hitTest(cover, 267, 334), 'examine:herbs');
  assert.equal(hitTest(cover, 264, 414), 'examine:candle');
  assert.equal(hitTest(cover, 499, 597), 'examine:coil');
  assert.equal(hitTest(cover, 618, 578), 'star:rose');
  assert.equal(hitTest(cover, 574, 232), 'star:shelf');
  assert.equal(hitTest(cover, 1012, 580), 'star:crate');
  const dawn = shotState('dawn');
  assert.equal(hitTest(dawn, 1058, 300), 'rope');
  assert.equal(hitTest(dawn, 640, 576), 'rope', 'climb pill');
  assert.equal(cover.inventory.length, 6);
});
