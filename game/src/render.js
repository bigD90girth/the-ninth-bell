// THE NINTH BELL — canvas renderer. The room fills the whole frame:
// iron wheel door, signal-bottle shelf, glowing wall safe, keeper's
// desk, and the great bronze bell under its beam, with the title,
// lock chips and clue log as overlays on the wall. The room itself
// is the progress bar — lamp, safe-light, gear, dawn.
import { BEARINGS, EXAMINABLES, ITEMS, SIGNAL_SEQUENCE, STRIKE_WINDOWS, TIDE_LEVELS, formatTime, journalPages, lockStage, locksSolved, swingPosition } from './state.js';

export const W = 1280;
export const H = 720;
const BAR_Y = 618;

const INK = '#f3e5c3';
const GOLD = '#e8b64c';
const GOLD_HI = '#ffe29a';
const WOOD = '#6b4423';
const WOOD_D = '#4a2d16';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function text(c, s, x, y, size, color = INK, align = 'left', weight = 700, font = 'Georgia, serif') {
  c.fillStyle = color;
  c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
// Deterministic speckle so every render of a state is identical.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}

// Blend two hex colours: dawn is a dial, not a switch, so the whole
// room warms up in stages as the resonance builds.
function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const m = pa.map((v, i) => Math.round(v + (pb[i] - v) * Math.min(1, Math.max(0, t))));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}
function drawStarShape(c, x, y, r, fill, stroke) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}

function drawWall(c, s, t) {
  const dawn = s.dawn;
  const g = c.createLinearGradient(0, 0, 0, BAR_Y);
  g.addColorStop(0, mix('#232c3d', '#3d3a4e', dawn));
  g.addColorStop(0.55, mix('#2e3850', '#54465a', dawn));
  g.addColorStop(1, mix('#1c2436', '#5e4a3e', dawn));
  c.fillStyle = g;
  c.fillRect(0, 0, W, BAR_Y);
  // Stone courses of the round tower, curving with perspective rows.
  const r = rng(97);
  c.strokeStyle = 'rgba(0,0,0,0.35)';
  c.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = 36 + row * 62;
    line(c, 0, y, W, y - 14);
    const off = (row % 2) * 70;
    for (let x = off; x < W; x += 140) line(c, x, y, x - 8, y + 58);
  }
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(${r() > 0.5 ? '255,240,210' : '0,0,10'},${0.03 + r() * 0.05})`;
    c.fillRect(r() * W, r() * 540, 3 + r() * 14, 2 + r() * 4);
  }
  // Cracks wandering down the stone, moss creeping up from the floor.
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.6;
  for (const [cx0, cy0, len] of [[252, 90, 130], [640, 70, 96], [760, 300, 120], [430, 330, 84]]) {
    c.beginPath(); c.moveTo(cx0, cy0);
    let px = cx0, py = cy0;
    for (let i = 0; i < 6; i++) { px += (r() - 0.5) * 26; py += len / 6; c.lineTo(px, py); }
    c.stroke();
  }
  for (let i = 0; i < 40; i++) {
    c.fillStyle = `rgba(70,110,60,${0.10 + r() * 0.16})`;
    c.beginPath(); c.ellipse(r() * W, 470 + r() * 44, 8 + r() * 20, 4 + r() * 6, 0, 0, Math.PI * 2); c.fill();
  }
  // Perspective: side walls and a ceiling closing over the back wall,
  // so the room reads as a round tower you are standing inside.
  c.fillStyle = 'rgba(8,12,22,0.55)';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(96, 64); c.lineTo(96, 512); c.lineTo(0, BAR_Y); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(W, 0); c.lineTo(W - 96, 64); c.lineTo(W - 96, 512); c.lineTo(W, BAR_Y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(10,14,24,0.5)';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W - 96, 64); c.lineTo(96, 64); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(232,182,76,0.35)'; c.lineWidth = 3;
  line(c, 96, 64, 96, 512); line(c, W - 96, 64, W - 96, 512); line(c, 96, 64, W - 96, 64);
  // Floor: wide planks running to the viewer, warm where the lamp is.
  const fg = c.createLinearGradient(0, 500, 0, BAR_Y);
  fg.addColorStop(0, mix('#4d3520', '#7c5a34', dawn));
  fg.addColorStop(1, mix('#33220f', '#8a683c', dawn));
  c.fillStyle = fg;
  c.fillRect(0, 512, W, BAR_Y - 512);
  c.strokeStyle = 'rgba(0,0,0,0.45)';
  for (let i = 0; i <= 12; i++) line(c, i * 118 - 60, BAR_Y, 520 + i * 22, 512);
  for (let i = 0; i < 4; i++) line(c, 0, 540 + i * 28, W, 534 + i * 28);
  // Rug under the bell.
  c.fillStyle = mix('#5e2b33', '#8a4440', dawn);
  c.beginPath(); c.ellipse(905, 592, 245, 34, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3;
  c.beginPath(); c.ellipse(905, 592, 224, 27, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(232,182,76,0.5)'; c.lineWidth = 2;
  c.beginPath(); c.ellipse(905, 592, 172, 19, 0, 0, Math.PI * 2); c.stroke();
  // Woven diamonds along the rug, squashed by perspective.
  for (let i = 0; i < 9; i++) {
    const rx = 905 - 176 + i * 44, ry = 592;
    c.beginPath();
    c.moveTo(rx, ry - 9); c.lineTo(rx + 13, ry); c.lineTo(rx, ry + 9); c.lineTo(rx - 13, ry);
    c.closePath();
    c.fillStyle = i % 2 ? 'rgba(232,182,76,0.55)' : 'rgba(243,229,195,0.4)';
    c.fill();
  }
  c.fillStyle = 'rgba(232,182,76,0.7)';
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    circ(c, 905 + Math.cos(a) * 233, 592 + Math.sin(a) * 30, 2.6); c.fill();
  }
  if (s.lampOn) {
    const lg = c.createRadialGradient(360, 400, 30, 360, 400, 560);
    lg.addColorStop(0, 'rgba(255,176,66,0.34)');
    lg.addColorStop(1, 'rgba(255,176,66,0)');
    c.fillStyle = lg;
    c.fillRect(0, 0, W, BAR_Y);
  }
  if (dawn > 0.02) {
    // Gold flood through the arch, stronger with every true strike,
    // with two light shafts raking across the floor.
    const dg = c.createLinearGradient(760, 0, W, BAR_Y);
    dg.addColorStop(0, `rgba(255,190,90,${0.32 * dawn})`);
    dg.addColorStop(1, `rgba(255,140,60,${0.06 * dawn})`);
    c.fillStyle = dg;
    c.fillRect(0, 0, W, BAR_Y);
    c.fillStyle = `rgba(255,214,130,${0.11 * dawn})`;
    c.beginPath();
    c.moveTo(830, 120); c.lineTo(1010, 96); c.lineTo(760, BAR_Y); c.lineTo(520, BAR_Y);
    c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(1040, 110); c.lineTo(1100, 160); c.lineTo(960, BAR_Y); c.lineTo(800, BAR_Y);
    c.closePath(); c.fill();
  }
  void t;
}

function drawWindow(c, s, t) {
  const x = 798, y = 78, w = 304, h = 332;
  // Arched opening to the night sea.
  c.save();
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + 90);
  c.quadraticCurveTo(x, y, x + w / 2, y);
  c.quadraticCurveTo(x + w, y, x + w, y + 90);
  c.lineTo(x + w, y + h);
  c.closePath();
  c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, mix('#0a1630', '#7fb2d9', s.dawn));
  sky.addColorStop(0.55, mix('#16305c', '#f7c873', s.dawn));
  sky.addColorStop(1, mix('#1d4a6e', '#ff9d5c', s.dawn));
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  const r = rng(41);
  if (s.dawn < 0.98) {
    c.fillStyle = '#fff6d8';
    for (let i = 0; i < 70; i++) { c.globalAlpha = (0.35 + r() * 0.65) * (1 - s.dawn); c.fillRect(x + r() * w, y + r() * 170, 2, 2); }
    c.globalAlpha = 1 - s.dawn * 0.85;
    circ(c, x + 178, y + 62, 25); c.fillStyle = '#f7ecc4'; c.fill();
    circ(c, x + 166, y + 54, 22); c.fillStyle = mix('#10264c', '#8fb8d9', s.dawn); c.fill();
    c.globalAlpha = 1;
  }
  if (s.dawn > 0.05) {
    // The sun climbs as the resonance builds: a rim at the first
    // strike, clear of the sea by the third.
    const sunY = y + 252 - s.dawn * 86;
    circ(c, x + 120, sunY, 56); c.fillStyle = `rgba(255,220,130,${0.38 * s.dawn})`; c.fill();
    circ(c, x + 120, sunY, 34); c.fillStyle = '#fff3b0'; c.fill();
  }
  // Sea with moon / dawn glitter.
  c.fillStyle = mix('#123a5e', '#3e7ea6', s.dawn);
  c.fillRect(x, y + 205, w, h - 205);
  const r2 = rng(7);
  for (let i = 0; i < 60; i++) {
    c.fillStyle = s.dawn > 0.5 ? 'rgba(255,214,140,0.8)' : 'rgba(190,220,255,0.55)';
    const yy = y + 212 + r2() * 82;
    c.fillRect(x + 20 + r2() * (w - 60), yy, 8 + r2() * 26, 2);
  }
  // The dawn star, south-east over the reef: bright enough to steer
  // a telescope by, fading as the sky pales.
  if (s.dawn < 0.92) {
    const sxp = x + 242, syp = y + 66;
    const sg = c.createRadialGradient(sxp, syp, 1, sxp, syp, 30);
    sg.addColorStop(0, `rgba(255,244,200,${0.9 * (1 - s.dawn)})`);
    sg.addColorStop(1, 'rgba(255,244,200,0)');
    c.fillStyle = sg; circ(c, sxp, syp, 30); c.fill();
    drawStarShape(c, sxp, syp, 9, `rgba(255,240,190,${1 - s.dawn * 0.8})`, null);
  }
  // Reef rocks breaking the surface, foam round their feet. At high
  // water they drown and the channel opens.
  const reefY = y + 268 + (s.tideHigh ? 16 : 0);
  c.fillStyle = '#0a1826';
  for (const [rx, rw, rh] of [[x + 196, 44, 18], [x + 238, 34, 13], [x + 160, 28, 11]]) {
    c.beginPath();
    c.moveTo(rx, reefY); c.lineTo(rx + rw * 0.3, reefY - rh);
    c.lineTo(rx + rw * 0.65, reefY - rh * 0.7); c.lineTo(rx + rw, reefY);
    c.closePath(); c.fill();
  }
  c.strokeStyle = 'rgba(230,244,255,0.65)'; c.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const fx = x + 156 + i * 20, fy = reefY + 3 + (i % 2) * 4;
    c.beginPath(); c.arc(fx, fy, 8, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  }
  // Distant lighthouse + sweeping beam, a harbour boat.
  c.fillStyle = '#0d1b2e';
  c.fillRect(x + 18, y + 150, 16, 62);
  c.fillStyle = mix('#c9d4e2', '#e8e2d0', s.dawn);
  c.fillRect(x + 18, y + 166, 16, 10); c.fillRect(x + 18, y + 186, 16, 10);
  const beamA = Math.sin(t * 0.0006) * 0.5;
  c.save();
  c.translate(x + 26, y + 148);
  c.rotate(beamA);
  const bg = c.createLinearGradient(0, 0, 190, 0);
  bg.addColorStop(0, 'rgba(255,240,180,0.55)');
  bg.addColorStop(1, 'rgba(255,240,180,0)');
  c.fillStyle = bg;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(195, -26); c.lineTo(195, 26); c.closePath(); c.fill();
  c.restore();
  // The rescue boat: far out until she is signalled, then she comes
  // in over the reef, bigger in the glass, lamp lit, wake behind her.
  const boatIn = s.signalSent || s.ropeDropped || s.escaped;
  const bx0 = boatIn ? x + 150 : x + 138, by0 = boatIn ? y + 246 : y + 252;
  const bs = boatIn ? 1.45 : 1;
  c.save(); c.translate(bx0, by0); c.scale(bs, bs);
  if (boatIn) {
    c.strokeStyle = 'rgba(230,244,255,0.7)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-6, 16); c.quadraticCurveTo(-34, 20, -58, 15); c.stroke();
    c.beginPath(); c.moveTo(-2, 19); c.quadraticCurveTo(-26, 24, -46, 21); c.stroke();
  }
  c.fillStyle = '#081426';
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(58, 0); c.lineTo(46, 14); c.lineTo(10, 14);
  c.closePath(); c.fill();
  c.fillRect(26, -28, 4, 28);
  c.beginPath(); c.moveTo(30, -26); c.lineTo(30, -2); c.lineTo(52, -2); c.closePath();
  c.fillStyle = mix('#9fb6cc', '#fff6e0', s.dawn); c.fill();
  c.beginPath(); c.moveTo(26, -24); c.lineTo(26, -2); c.lineTo(10, -2); c.closePath();
  c.fillStyle = mix('#7e97b2', '#f2e2c0', s.dawn); c.fill();
  if (s.scopeAligned || boatIn) {
    // Her signal lamp, answering across the water.
    const lg2 = c.createRadialGradient(28, -34, 1, 28, -34, 17);
    lg2.addColorStop(0, 'rgba(255,226,154,0.95)'); lg2.addColorStop(1, 'rgba(255,226,154,0)');
    c.fillStyle = lg2; circ(c, 28, -34, 17); c.fill();
    circ(c, 28, -34, 3.4); c.fillStyle = '#fff3b0'; c.fill();
  }
  c.restore();
  if (s.dawn < 0.9) {
    // Rain needling the glass, slanting in off the sea, easing off
    // as dawn comes up.
    c.strokeStyle = `rgba(190,220,255,${0.4 * (1 - s.dawn)})`;
    c.lineWidth = 2;
    for (let i = 0; i < 30; i++) {
      const rx = x + ((i * 67 + t * 0.06) % (w + 40)) - 20;
      const ry = y + ((i * 97 + t * 0.22) % (h + 30)) - 15;
      line(c, rx, ry, rx - 7, ry + 20);
    }
  }
  if (s.ropeDropped || s.escaped) {
    // Rescue rope dropped past the window: knotted, with a foot loop.
    c.strokeStyle = '#d9b878'; c.lineWidth = 7;
    line(c, x + 240, y - 10, x + 240, y + 336);
    c.strokeStyle = 'rgba(90,60,20,0.75)'; c.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) line(c, x + 233, y + i * 21, x + 247, y + i * 21 + 10);
    c.fillStyle = '#b98a3e';
    for (let i = 0; i < 5; i++) { circ(c, x + 240, y + 60 + i * 62, 8); c.fill(); }
    circ(c, x + 240, y + 330, 18); c.strokeStyle = '#d9b878'; c.lineWidth = 7; c.stroke();
  }
  c.restore();
  // Stone arch + mullions.
  c.strokeStyle = '#141c2c'; c.lineWidth = 14;
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + 90);
  c.quadraticCurveTo(x, y, x + w / 2, y);
  c.quadraticCurveTo(x + w, y, x + w, y + 90);
  c.lineTo(x + w, y + h);
  c.stroke();
  c.strokeStyle = 'rgba(232,182,76,0.65)'; c.lineWidth = 3; c.stroke();
  c.strokeStyle = '#101827'; c.lineWidth = 7;
  line(c, x + w / 2, y + 8, x + w / 2, y + h);
  line(c, x + 4, y + 150, x + w - 4, y + 150);
  line(c, x + 4, y + 232, x + w - 4, y + 232);
  // Sill with the brass telescope on its tripod, and a gull.
  c.fillStyle = WOOD_D; c.fillRect(x - 14, y + h, w + 28, 16);
  c.strokeStyle = '#3a2410'; c.lineWidth = 5; c.lineCap = 'round';
  line(c, x + 66, y + h - 34, x + 44, y + h + 2);
  line(c, x + 66, y + h - 34, x + 88, y + h + 2);
  line(c, x + 66, y + h - 34, x + 66, y + h + 2);
  c.lineCap = 'butt';
  c.save(); c.translate(x + 66, y + h - 38); c.rotate(s.scopeAligned ? -0.62 : -0.38);
  const tg = c.createLinearGradient(0, -11, 0, 11);
  tg.addColorStop(0, '#e0aa4e'); tg.addColorStop(0.5, '#b98a3e'); tg.addColorStop(1, '#7c5a24');
  c.fillStyle = tg; rr(c, -34, -10, 104, 20, 8); c.fill();
  c.strokeStyle = '#4a2c08'; c.lineWidth = 2.5; c.stroke();
  c.fillStyle = '#5e3c1e'; c.fillRect(52, -13, 20, 26);
  circ(c, 72, 0, 9); c.fillStyle = '#bfe0ff'; c.fill();
  c.strokeStyle = GOLD_HI; c.lineWidth = 2.5; c.stroke();
  c.fillStyle = '#3a2410'; c.fillRect(-46, -6, 14, 12);
  c.fillStyle = 'rgba(255,244,200,0.5)'; c.fillRect(-30, -7, 76, 4);
  c.restore();
  // Status pill under the sill, clear of the winch label.
  rr(c, x - 62, y + h + 9, 142, 26, 9);
  c.fillStyle = 'rgba(10,16,26,0.9)'; c.fill();
  c.strokeStyle = s.scopeAligned ? '#57d98a' : GOLD; c.lineWidth = 2; c.stroke();
  text(c, s.scopeAligned ? 'TELESCOPE ✓ SE' : 'TELESCOPE · align SE', x + 9, y + h + 23,
    12.5, s.scopeAligned ? '#a8e69a' : INK, 'center', 700, 'Verdana, sans-serif');
  c.fillStyle = '#e8ecf2';
  c.beginPath(); c.ellipse(x + 206, y + h - 12, 17, 10, 0, 0, Math.PI * 2); c.fill();
  circ(c, x + 220, y + h - 22, 7); c.fill();
  c.fillStyle = '#e8912d';
  c.beginPath(); c.moveTo(x + 226, y + h - 22); c.lineTo(x + 238, y + h - 19); c.lineTo(x + 226, y + h - 17); c.closePath(); c.fill();
}

function drawDoor(c, s) {
  const x = 30, y = 172, w = 198, h = 392;
  c.fillStyle = '#10151f';
  rr(c, x - 10, y - 12, w + 20, h + 12, 88); c.fill();
  const g = c.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#3d4a5c'); g.addColorStop(0.5, '#57687e'); g.addColorStop(1, '#2e3a4c');
  c.fillStyle = g;
  rr(c, x, y, w, h, 80); c.fill();
  c.strokeStyle = '#151d2a'; c.lineWidth = 5; c.stroke();
  // Rivets + iron bands.
  c.fillStyle = '#1a2333';
  for (const by of [y + 86, y + 206, y + 330]) c.fillRect(x + 6, by, w - 12, 16);
  c.fillStyle = '#93a5bc';
  const r = rng(3);
  for (let i = 0; i < 26; i++) { circ(c, x + 16 + (i % 2) * (w - 32), y + 40 + Math.floor(i / 2) * 30, 4); c.fill(); }
  void r;
  // Porthole with harbour light.
  circ(c, x + w / 2, y + 74, 30); c.fillStyle = '#0c2a44'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
  circ(c, x + w / 2 - 9, y + 64, 7); c.fillStyle = 'rgba(255,240,190,0.9)'; c.fill();
  text(c, 'LOCK I', x + w / 2, y + 112, 19, GOLD_HI, 'center');
  text(c, 'WHEEL DOOR', x + w / 2, y + 134, 15, INK, 'center');
  // The wheel dial: N E S W points, lit as the sequence lands.
  const cx = x + w / 2, cy = y + 238, rad = 72;
  circ(c, cx, cy, rad + 14); c.fillStyle = '#1c2636'; c.fill();
  c.strokeStyle = s.drawerOpen ? '#7dd87d' : GOLD; c.lineWidth = 4; c.stroke();
  c.strokeStyle = '#c8d2e0'; c.lineWidth = 9;
  circ(c, cx, cy, rad - 12); c.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    line(c, cx, cy, cx + Math.cos(a) * (rad - 12), cy + Math.sin(a) * (rad - 12));
  }
  circ(c, cx, cy, 17); c.fillStyle = GOLD; c.fill();
  circ(c, cx, cy, 8); c.fillStyle = '#7c5a24'; c.fill();
  const pts = [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]];
  for (const [p, dx, dy] of pts) {
    const px = cx + dx * (rad + 2), py = cy + dy * (rad + 2);
    const lit = s.windInput.includes(p) || (s.drawerOpen && p !== 'W');
    circ(c, px, py, 17);
    c.fillStyle = lit ? '#3f7d3a' : '#141d2c'; c.fill();
    c.strokeStyle = lit ? '#a8e69a' : GOLD; c.lineWidth = 3; c.stroke();
    text(c, p, px, py + 1, 19, lit ? '#eaffdf' : GOLD_HI, 'center');
  }
  text(c, s.drawerOpen ? '✓ OPEN' : 'turn N → E → S', cx, y + 340, 17, s.drawerOpen ? '#a8e69a' : INK, 'center');
  // Keyhole plate + hanging keys.
  rr(c, cx - 22, y + 354, 44, 30, 8); c.fillStyle = '#141d2c'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
  circ(c, cx, y + 366, 6); c.fillStyle = GOLD_HI; c.fill();
  c.fillRect(cx - 3, y + 366, 6, 12);
}

function drawWindRose(c, s) {
  const cx = 618, cy = 578;
  c.save();
  c.translate(cx, cy); c.scale(1, 0.42);
  circ(c, 0, 0, 86); c.fillStyle = 'rgba(20,26,40,0.85)'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
  circ(c, 0, 0, 64); c.strokeStyle = 'rgba(232,182,76,0.55)'; c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const big = i % 2 === 0;
    c.beginPath();
    c.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    c.lineTo(Math.cos(a + 0.16) * (big ? 50 : 34), Math.sin(a + 0.16) * (big ? 50 : 34));
    c.lineTo(Math.cos(a) * (big ? 68 : 46), Math.sin(a) * (big ? 68 : 46));
    c.lineTo(Math.cos(a - 0.16) * (big ? 50 : 34), Math.sin(a - 0.16) * (big ? 50 : 34));
    c.closePath();
    c.fillStyle = big ? GOLD : '#8fa3bd';
    c.fill();
  }
  circ(c, 0, 0, 13); c.fillStyle = GOLD_HI; c.fill();
  c.restore();
  text(c, 'N', cx, cy - 46, 21, GOLD_HI, 'center');
  text(c, 'E', cx + 70, cy - 20, 21, GOLD_HI, 'center');
  text(c, 'S', cx, cy + 46, 21, GOLD_HI, 'center');
  void s;
}

function drawShelfAndDesk(c, s, t) {
  // Signal-bottle shelf.
  const sx = 302, sy = 196;
  c.fillStyle = WOOD_D; c.fillRect(sx - 12, sy + 96, 252, 14);
  c.fillStyle = WOOD; c.fillRect(sx - 12, sy + 96, 252, 6);
  const digits = ['4', '1', '7', '9'];
  const hues = ['#57d98a', '#ffd166', '#6ec6ff', '#ff8fa3'];
  for (let i = 0; i < 4; i++) {
    const bx = sx + i * 60, lit = s.bottlesLit.includes(i) || s.codeSeen;
    if (lit) {
      const gg = c.createRadialGradient(bx + 20, sy + 52, 6, bx + 20, sy + 52, 58);
      gg.addColorStop(0, 'rgba(140,255,170,0.5)'); gg.addColorStop(1, 'rgba(140,255,170,0)');
      c.fillStyle = gg; c.fillRect(bx - 36, sy - 8, 112, 116);
    }
    c.fillStyle = lit ? hues[i] : '#33506b';
    rr(c, bx, sy + 34, 40, 62, 10); c.fill();
    c.fillRect(bx + 13, sy + 14, 14, 24);
    c.fillStyle = '#8a6a3a'; c.fillRect(bx + 12, sy + 6, 16, 12);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(bx + 6, sy + 40, 7, 46);
    // Label: the digit is faint until the bottle is lit.
    c.fillStyle = '#f3e5c3'; rr(c, bx + 5, sy + 58, 30, 30, 4); c.fill();
    text(c, digits[i], bx + 20, sy + 74, 24, lit ? '#40260d' : 'rgba(64,38,13,0.45)', 'center');
  }
  text(c, 'SIGNAL BOTTLES', sx + 114, sy - 14, 16, GOLD_HI, 'center');
  // Books + a rolled chart beside the bottles.
  const bookCols = ['#7e3b3b', '#2e5e4e', '#31456e', '#8a6a2a'];
  bookCols.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(sx + 238 + i * 0, sy + 96 - 14 - i * 13, 0, 0);
  });
  for (let i = 0; i < 4; i++) {
    c.fillStyle = bookCols[i];
    rr(c, 552, sy + 82 - i * 15, 44 - i * 4, 13, 3); c.fill();
    c.fillStyle = 'rgba(255,240,200,0.7)'; c.fillRect(556, sy + 86 - i * 15, 20, 3);
  }
  // Keeper's desk with drawer, lamp, chart, mug, candle.
  const dx = 292, dy = 446;
  c.fillStyle = WOOD_D; c.fillRect(dx, dy + 86, 16, 62); c.fillRect(dx + 272, dy + 86, 16, 62);
  const dg = c.createLinearGradient(dx, dy, dx, dy + 92);
  dg.addColorStop(0, '#8a5a30'); dg.addColorStop(1, '#5e3c1e');
  c.fillStyle = dg; rr(c, dx - 10, dy, 308, 92, 8); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 3; c.stroke();
  // Drawer face: shut, or sprung open with the key glinting.
  if (s.drawerOpen) {
    c.fillStyle = '#2a1a0c'; rr(c, dx + 96, dy + 26, 132, 52, 6); c.fill();
    c.fillStyle = '#a5763f'; rr(c, dx + 88, dy + 44, 148, 44, 6); c.fill();
    c.strokeStyle = '#3a2410'; c.lineWidth = 3; c.stroke();
    drawKeyIcon(c, dx + 140, dy + 66, 1.15, GOLD_HI);
    c.fillStyle = '#f7ecc4'; rr(c, dx + 176, dy + 52, 44, 28, 3); c.fill();
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) line(c, dx + 182, dy + 60 + i * 7, dx + 212, dy + 60 + i * 7);
    text(c, 'DRAWER OPEN', dx + 162, dy + 14, 14, '#a8e69a', 'center');
  } else {
    c.fillStyle = '#6e4822'; rr(c, dx + 96, dy + 26, 132, 52, 6); c.fill();
    c.strokeStyle = '#2e1c0c'; c.lineWidth = 3; c.stroke();
    circ(c, dx + 162, dy + 52, 8); c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
    text(c, 'locked drawer', dx + 162, dy + 14, 14, INK, 'center', 600, 'Verdana, sans-serif');
  }
  // Chart spread on the desk.
  c.fillStyle = '#e9d9ae'; rr(c, dx + 58, dy - 26, 118, 34, 4); c.fill();
  c.strokeStyle = '#7c94b8'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(dx + 66, dy - 4);
  c.bezierCurveTo(dx + 96, dy - 22, dx + 128, dy + 2, dx + 166, dy - 14); c.stroke();
  circ(c, dx + 150, dy - 12, 5); c.strokeStyle = '#b84a4a'; c.stroke();
  // Oil lamp.
  const lx = dx + 28, ly = dy - 8;
  if (s.lampOn) {
    const fl = 1 + Math.sin(t * 0.012) * 0.12;
    const lg = c.createRadialGradient(lx, ly - 34, 4, lx, ly - 34, 92);
    lg.addColorStop(0, 'rgba(255,205,110,0.85)'); lg.addColorStop(1, 'rgba(255,160,50,0)');
    c.fillStyle = lg; circ(c, lx, ly - 34, 92); c.fill();
    c.fillStyle = '#ffb84d';
    c.beginPath(); c.ellipse(lx, ly - 36, 9 * fl, 17 * fl, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff0bc';
    c.beginPath(); c.ellipse(lx, ly - 32, 4.5, 9, 0, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = 'rgba(220,235,255,0.75)'; c.lineWidth = 3;
  rr(c, lx - 13, ly - 58, 26, 44, 10); c.stroke();
  c.fillStyle = '#8a5a24'; rr(c, lx - 17, ly - 16, 34, 18, 5); c.fill();
  text(c, s.lampOn ? 'lamp lit' : 'cold lamp', lx, ly + 16, 12, INK, 'center', 600, 'Verdana, sans-serif');
  // Mug + spectacles + ink pot.
  c.fillStyle = '#b84a4a'; rr(c, dx + 196, dy - 24, 26, 24, 5); c.fill();
  c.strokeStyle = '#b84a4a'; c.lineWidth = 4;
  c.beginPath(); c.arc(dx + 228, dy - 12, 8, -1.2, 1.2); c.stroke();
  // Wall clock: five to nine, the ninth bell is due.
  const kx = 356, ky = 116;
  circ(c, kx, ky, 34); c.fillStyle = '#e9d9ae'; c.fill();
  c.strokeStyle = WOOD_D; c.lineWidth = 8; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, kx + Math.cos(a) * 25, ky + Math.sin(a) * 25, kx + Math.cos(a) * 30, ky + Math.sin(a) * 30);
  }
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 5;
  line(c, kx, ky, kx + 16, ky - 11);
  line(c, kx, ky, kx - 3, ky - 25);
  circ(c, kx, ky, 5); c.fillStyle = '#b84a4a'; c.fill();
  text(c, 'five to nine', kx + 74, ky, 13, GOLD_HI, 'left', 600, 'Verdana, sans-serif');
  // Harbour map pinned by the safe.
  c.fillStyle = '#dcc491'; rr(c, 556, 322, 76, 96, 4); c.fill();
  c.strokeStyle = '#7c94b8'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(564, 396); c.bezierCurveTo(586, 356, 600, 380, 624, 342); c.stroke();
  circ(c, 616, 352, 6); c.strokeStyle = '#b84a4a'; c.stroke();
  text(c, 'HARBOUR', 594, 336, 11, '#5e4a24', 'center');
  // The narrow wall between door and shelf: jars, hanging herbs, a
  // candle sconce. The room was lived in before it was a puzzle.
  c.fillStyle = WOOD_D; c.fillRect(234, 284, 66, 9);
  c.fillStyle = WOOD; c.fillRect(234, 284, 66, 4);
  const jarCols = ['#7e9a5e', '#b8641a', '#5e7e9a'];
  jarCols.forEach((col, i) => {
    const jx = 240 + i * 21;
    c.fillStyle = col; rr(c, jx, 252, 17, 32, 5); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(jx + 3, 256, 4, 22);
    c.fillStyle = '#8a6a3a'; c.fillRect(jx + 2, 246, 13, 8);
    c.fillStyle = '#f3e5c3'; c.fillRect(jx + 3, 264, 11, 9);
  });
  // Herb bundles on twine under the shelf.
  for (const hx of [252, 282]) {
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 2;
    line(c, hx, 293, hx, 308);
    for (let i = 0; i < 9; i++) {
      const a = -0.9 + i * 0.22;
      c.strokeStyle = i % 2 ? '#5e7e46' : '#7e9a5e'; c.lineWidth = 3.4; c.lineCap = 'round';
      line(c, hx, 310, hx + Math.sin(a) * 17, 310 + Math.cos(a) * 40);
    }
    c.lineCap = 'butt';
    c.fillStyle = '#b84a3a'; c.fillRect(hx - 6, 306, 12, 7);
  }
  // Candle sconce, flame leaning in the draught.
  c.fillStyle = '#31456e'; rr(c, 248, 436, 30, 8, 3); c.fill();
  c.strokeStyle = '#31456e'; c.lineWidth = 4;
  line(c, 263, 436, 263, 452);
  c.fillStyle = '#f3e5c3'; rr(c, 256, 404, 14, 34, 4); c.fill();
  c.fillStyle = 'rgba(180,140,90,0.6)'; c.fillRect(256, 404, 14, 6);
  const cfl = 1 + Math.sin(t * 0.016 + 2) * 0.14;
  const cg = c.createRadialGradient(263, 394, 2, 263, 394, 44);
  cg.addColorStop(0, 'rgba(255,205,110,0.7)'); cg.addColorStop(1, 'rgba(255,160,50,0)');
  c.fillStyle = cg; circ(c, 263, 394, 44); c.fill();
  c.fillStyle = '#ffb84d';
  c.beginPath(); c.ellipse(265, 394, 5.5 * cfl, 11 * cfl, 0.18, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff0bc';
  c.beginPath(); c.ellipse(264, 397, 2.6, 5.5, 0.18, 0, Math.PI * 2); c.fill();
  // The signal lamp on the desk corner: brass box, shuttered lens,
  // flash progress over it. Tap for short, hold for long.
  const slx = 522, sly = 392;
  if (s.signalSent) {
    const bg2 = c.createRadialGradient(slx + 31, sly + 26, 4, slx + 31, sly + 26, 96);
    bg2.addColorStop(0, 'rgba(255,226,154,0.75)'); bg2.addColorStop(1, 'rgba(255,226,154,0)');
    c.fillStyle = bg2; circ(c, slx + 31, sly + 26, 96); c.fill();
    // Beam raking up toward the window and the boat beyond it.
    c.fillStyle = 'rgba(255,226,154,0.16)';
    c.beginPath();
    c.moveTo(slx + 52, sly + 18); c.lineTo(1030, 210); c.lineTo(1052, 268); c.lineTo(slx + 56, sly + 36);
    c.closePath(); c.fill();
  }
  c.fillStyle = '#2c2118'; rr(c, slx, sly + 48, 62, 8, 3); c.fill();
  const slg = c.createLinearGradient(slx, sly, slx + 62, sly);
  slg.addColorStop(0, '#8a5f22'); slg.addColorStop(0.5, '#c98f2e'); slg.addColorStop(1, '#6e430f');
  c.fillStyle = slg; rr(c, slx + 4, sly + 6, 54, 44, 8); c.fill();
  c.strokeStyle = '#4a2c08'; c.lineWidth = 3; c.stroke();
  c.strokeStyle = '#4a2c08'; c.lineWidth = 4;
  c.beginPath(); c.arc(slx + 31, sly + 6, 13, Math.PI, 0); c.stroke();
  circ(c, slx + 31, sly + 28, 16);
  c.fillStyle = s.signalSent ? '#fff3b0' : s.signalInput.length ? '#ffd166' : '#33506b'; c.fill();
  c.strokeStyle = '#4a2c08'; c.lineWidth = 3.5; c.stroke();
  c.strokeStyle = 'rgba(74,44,8,0.8)'; c.lineWidth = 2.4;
  for (const dy of [-9, 0, 9]) line(c, slx + 17, sly + 28 + dy, slx + 45, sly + 28 + dy);
  // Flash progress: long, short, long.
  SIGNAL_SEQUENCE.forEach((kind, i) => {
    const done = s.signalSent || s.signalInput.length > i;
    const px2 = slx + 12 + i * 19, py2 = sly - 12;
    rr(c, px2 - (kind === 'long' ? 8 : 4), py2 - 4, kind === 'long' ? 16 : 8, 8, 4);
    c.fillStyle = done ? '#57d98a' : '#26324a'; c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 1.6; c.stroke();
  });
  rr(c, slx - 2, sly + 60, 70, 24, 8);
  c.fillStyle = 'rgba(10,16,26,0.9)'; c.fill();
  c.strokeStyle = s.signalSent ? '#57d98a' : GOLD; c.lineWidth = 2; c.stroke();
  text(c, s.signalSent ? 'SIGNAL ✓' : 'SIGNAL', slx + 33, sly + 73, 12.5,
    s.signalSent ? '#a8e69a' : INK, 'center', 700, 'Verdana, sans-serif');
}

// The tide gate: a brass plate, a glass tube that fills notch by
// notch, a crank wheel. Locked at HIGH, the reef drowns and the
// rescue boat can come in.
function drawTideGate(c, s) {
  const x = 664, y = 404, w = 56, h = 140;
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(x + w / 2, y + h + 8, 36, 7, 0, 0, Math.PI * 2); c.fill();
  const g = c.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#46586e'); g.addColorStop(0.5, '#5c718c'); g.addColorStop(1, '#33435a');
  c.fillStyle = g; rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = '#141c2a'; c.lineWidth = 3.5; c.stroke();
  text(c, 'TIDE', x + w / 2, y + 16, 13, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
  // Glass tube with the water standing at the marker.
  const tx = x + 36, ty = y + 30, th = 66;
  rr(c, tx, ty, 13, th, 6);
  c.fillStyle = 'rgba(16,32,52,0.9)'; c.fill();
  const fillH = 6 + (s.tideLevel / (TIDE_LEVELS.length - 1)) * (th - 10);
  rr(c, tx + 2, ty + th - fillH, 9, fillH - 2, 4);
  c.fillStyle = s.tideHigh ? '#57d98a' : '#6ec6ff'; c.fill();
  c.strokeStyle = 'rgba(220,235,255,0.8)'; c.lineWidth = 2;
  rr(c, tx, ty, 13, th, 6); c.stroke();
  // Notch labels, top to bottom, the live one lit.
  TIDE_LEVELS.slice().reverse().forEach((level, i) => {
    const idx = TIDE_LEVELS.length - 1 - i;
    const ly = ty + 8 + i * ((th - 14) / (TIDE_LEVELS.length - 1));
    const live = s.tideLevel === idx;
    c.strokeStyle = live ? GOLD_HI : 'rgba(243,229,195,0.5)'; c.lineWidth = 2;
    line(c, tx - 7, ly, tx - 1, ly);
    text(c, level, x + 17, ly, level === 'RISING' ? 8.5 : 9.5,
      live ? (s.tideHigh ? '#a8e69a' : GOLD_HI) : 'rgba(243,229,195,0.65)',
      'center', 700, 'Verdana, sans-serif');
  });
  // Crank wheel under the tube.
  const wx2 = x + w / 2, wy2 = y + h - 24;
  circ(c, wx2, wy2, 17); c.strokeStyle = '#c8d2e0'; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + s.tideLevel * 0.7 + 0.4;
    c.strokeStyle = '#c8d2e0'; c.lineWidth = 4;
    line(c, wx2, wy2, wx2 + Math.cos(a) * 15, wy2 + Math.sin(a) * 15);
  }
  circ(c, wx2, wy2, 5.5); c.fillStyle = GOLD; c.fill();
  rr(c, x - 56, y - 36, w + 16, 24, 8);
  c.fillStyle = 'rgba(10,16,26,0.9)'; c.fill();
  c.strokeStyle = s.tideHigh ? '#57d98a' : GOLD; c.lineWidth = 2; c.stroke();
  text(c, s.tideHigh ? 'TIDE HIGH ✓' : 'crank the tide', x + w / 2 - 48, y - 23, 11.5,
    s.tideHigh ? '#a8e69a' : INK, 'center', 700, 'Verdana, sans-serif');
}

function drawSafe(c, s, t) {
  const x = 652, y = 212, w = 120, h = 160;
  text(c, 'LOCK II', x + w / 2, y - 30, 18, GOLD_HI, 'center');
  text(c, 'WALL SAFE', x + w / 2, y - 10, 14, INK, 'center');
  c.fillStyle = '#141c2a'; rr(c, x - 8, y - 4, w + 16, h + 12, 12); c.fill();
  if (s.safeOpen) {
    const gg = c.createRadialGradient(x + w / 2, y + h / 2, 8, x + w / 2, y + h / 2, 120);
    gg.addColorStop(0, 'rgba(110,255,160,0.55)'); gg.addColorStop(1, 'rgba(110,255,160,0)');
    c.fillStyle = gg; c.fillRect(x - 60, y - 50, w + 120, h + 110);
    c.fillStyle = '#0e2e1c'; rr(c, x, y, w, h, 10); c.fill();
    drawGearIcon(c, x + 40, y + 56, 30, GOLD);
    drawHammerIcon(c, x + 76, y + 116, 1.05);
    text(c, '✓ OPEN', x + w / 2 + 18, y + h + 26, 17, '#a8e69a', 'center');
    // Door swung aside, its keypad still glowing green on the panel.
    c.fillStyle = '#46586e'; rr(c, x + w + 6, y + 8, 46, h - 16, 8); c.fill();
    c.strokeStyle = '#141c2a'; c.lineWidth = 3; c.stroke();
    rr(c, x + w + 13, y + 24, 32, 84, 6);
    c.fillStyle = 'rgba(16,60,44,0.95)'; c.fill();
    c.strokeStyle = '#57d98a'; c.lineWidth = 2.5; c.stroke();
    for (let i = 0; i < 9; i++) {
      circ(c, x + w + 20 + (i % 3) * 9, y + 42 + Math.floor(i / 3) * 20, 3.6);
      c.fillStyle = '#d8ffe2'; c.fill();
    }
    text(c, 'KEYPAD', x + w + 29, y + 122, 9.5, '#a8e69a', 'center', 700, 'Verdana, sans-serif');
  } else {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#4c5e74'); g.addColorStop(1, '#2c3a4e');
    c.fillStyle = g; rr(c, x, y, w, h, 10); c.fill();
    c.strokeStyle = '#101827'; c.lineWidth = 4; c.stroke();
    circ(c, x + 30, y + 44, 21); c.fillStyle = '#1c2636'; c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 3.5; c.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      c.strokeStyle = '#c8d2e0'; c.lineWidth = 5;
      line(c, x + 30, y + 44, x + 30 + Math.cos(a) * 18, y + 44 + Math.sin(a) * 18);
    }
    // Keypad: glowing digits, entered count as dots.
    const pulse = 0.75 + Math.sin(t * 0.006) * 0.25;
    rr(c, x + 56, y + 14, 40, 92, 7);
    c.fillStyle = s.drawerOpen ? `rgba(16,60,44,${pulse})` : '#10151f'; c.fill();
    c.strokeStyle = s.drawerOpen ? '#57d98a' : '#3a4a61'; c.lineWidth = 2.5; c.stroke();
    text(c, '●'.repeat(s.keypadInput.length) + '○'.repeat(4 - s.keypadInput.length),
      x + 76, y + 26, 11, '#a8e69a', 'center', 700, 'Verdana, sans-serif');
    const digs = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    digs.forEach((d, i) => {
      const kx = x + 63 + (i % 3) * 13, ky = y + 44 + Math.floor(i / 3) * 20;
      circ(c, kx, ky, 5.5);
      c.fillStyle = s.drawerOpen ? '#d8ffe2' : '#5a6c84'; c.fill();
    });
    text(c, 'KEYPAD', x + 76, y + 118, 11, s.drawerOpen ? '#a8e69a' : INK, 'center', 700, 'Verdana, sans-serif');
    text(c, s.drawerOpen ? 'bottles know it' : 'keypad dark', x + w / 2, y + h + 26, 14, INK, 'center', 600, 'Verdana, sans-serif');
  }
}

function drawBellAndWinch(c, s, t) {
  // Beam across the top of the room.
  c.fillStyle = WOOD_D; c.fillRect(688, 92, 562, 32);
  c.fillStyle = WOOD; c.fillRect(688, 92, 562, 10);
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2;
  for (let i = 0; i < 8; i++) line(c, 720 + i * 66, 96, 738 + i * 66, 120);
  // Swing: a sway at rest, then wider with every true strike. The
  // angle comes from swingPosition, the same value the strike timing
  // is judged on, so the centre crossing you see is the one that counts.
  const amp = s.ropeDropped || s.escaped ? 0.36
    : s.chainReady ? 0.12 + s.resonance * 0.09 : 0.025;
  const ang = swingPosition(t) * amp;
  const px = 962, py = 124;
  c.save();
  c.translate(px, py); c.rotate(ang); c.scale(1.2, 1.1);
  // Hanger + crown.
  c.fillStyle = '#2c2118'; c.fillRect(-14, 0, 28, 44);
  c.strokeStyle = '#191008'; c.lineWidth = 4; c.strokeRect(-14, 0, 28, 44);
  circ(c, 0, 52, 15); c.strokeStyle = '#8a6a2a'; c.lineWidth = 8; c.stroke();
  // Bell body: layered gold gradients, skirt flare, sound bow.
  const bg = c.createLinearGradient(-118, 0, 118, 0);
  bg.addColorStop(0, '#7c4d14'); bg.addColorStop(0.28, '#c98f2e');
  bg.addColorStop(0.5, '#ffe29a'); bg.addColorStop(0.74, '#d9a441'); bg.addColorStop(1, '#6e430f');
  c.fillStyle = bg;
  c.beginPath();
  c.moveTo(-34, 58);
  c.bezierCurveTo(-86, 84, -96, 150, -100, 214);
  c.bezierCurveTo(-118, 244, -126, 262, -128, 278);
  c.lineTo(128, 278);
  c.bezierCurveTo(126, 262, 118, 244, 100, 214);
  c.bezierCurveTo(96, 150, 86, 84, 34, 58);
  c.closePath(); c.fill();
  c.strokeStyle = '#4a2c08'; c.lineWidth = 4; c.stroke();
  // Inscription bands + rivets + a big IX.
  c.strokeStyle = 'rgba(90,54,10,0.75)'; c.lineWidth = 3;
  for (const yy of [128, 196, 252]) {
    c.beginPath(); c.moveTo(-96 + (yy - 128) * 0.12, yy);
    c.quadraticCurveTo(0, yy + 16, 96 - (yy - 128) * 0.12, yy); c.stroke();
  }
  text(c, 'IX', 0, 164, 54, 'rgba(74,44,8,0.9)', 'center');
  text(c, '· NINTH ·', 0, 226, 19, 'rgba(74,44,8,0.85)', 'center');
  c.fillStyle = 'rgba(255,244,200,0.85)';
  for (let i = 0; i < 9; i++) { circ(c, -88 + i * 22, 262, 4); c.fill(); }
  // Mouth + clapper.
  c.fillStyle = '#3a2408';
  c.beginPath(); c.ellipse(0, 278, 128, 17, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#201404';
  c.beginPath(); c.ellipse(0, 278, 104, 12, 0, 0, Math.PI * 2); c.fill();
  circ(c, swingPosition(t) * (s.chainReady ? 52 : 8), 292, 15);
  c.fillStyle = '#5e3c1e'; c.fill();
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 3; c.stroke();
  // Highlight sweep.
  c.fillStyle = 'rgba(255,250,220,0.20)';
  c.beginPath();
  c.moveTo(-52, 70); c.bezierCurveTo(-74, 140, -76, 210, -84, 268);
  c.lineTo(-52, 268); c.bezierCurveTo(-46, 190, -40, 120, -30, 76);
  c.closePath(); c.fill();
  // Verdigris patina weeping from the inscription bands.
  c.fillStyle = 'rgba(70,140,120,0.28)';
  for (const [px3, pw] of [[-78, 9], [-24, 7], [38, 10], [82, 8]]) {
    c.beginPath();
    c.moveTo(px3, 132); c.lineTo(px3 + pw, 132);
    c.lineTo(px3 + pw - 2, 236); c.lineTo(px3 + 2, 236);
    c.closePath(); c.fill();
  }
  c.restore();
  if (s.resonance > 0 || s.escaped) {
    // Sound rings rolling out over the harbour, louder per strike.
    for (let i = 0; i < 3; i++) {
      const ph = ((t * 0.00035) + i / 3) % 1;
      circ(c, px, 340, 100 + ph * 230);
      c.strokeStyle = `rgba(255,226,154,${(0.18 + 0.14 * s.resonance) * (1 - ph)})`;
      c.lineWidth = 5; c.stroke();
    }
  }
  if (s.chainReady && !s.ropeDropped && !s.escaped) {
    // Swing arc under the bell: the green centre is the strike
    // window, the gold dot is the bell, live. Resonance pill above.
    const arcR = 352;
    c.lineWidth = 9; c.lineCap = 'round';
    c.strokeStyle = 'rgba(20,28,44,0.85)';
    c.beginPath(); c.arc(px, py, arcR, Math.PI / 2 - 0.42, Math.PI / 2 + 0.42); c.stroke();
    const win = STRIKE_WINDOWS[Math.min(s.resonance, 2)] * amp;
    c.strokeStyle = '#57d98a';
    c.beginPath(); c.arc(px, py, arcR, Math.PI / 2 - win, Math.PI / 2 + win); c.stroke();
    const dotA = Math.PI / 2 + ang;
    circ(c, px + Math.cos(dotA) * arcR, py + Math.sin(dotA) * arcR, 13);
    c.fillStyle = GOLD_HI; c.fill();
    c.strokeStyle = '#4a2c08'; c.lineWidth = 3; c.stroke();
    c.lineCap = 'butt';
    rr(c, 884, 70, 380, 38, 11);
    c.fillStyle = 'rgba(10,16,26,0.92)'; c.fill();
    c.strokeStyle = GOLD_HI; c.lineWidth = 2.5; c.stroke();
    text(c, `RESONANCE ${'●'.repeat(s.resonance)}${'○'.repeat(3 - s.resonance)} · strike on centre`,
      1074, 90, 16, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
  }
  // Chain from bell crown down to the winch, taut when ready.
  c.strokeStyle = '#20242c'; c.lineWidth = 7;
  c.beginPath();
  c.moveTo(px - 72, 186);
  c.quadraticCurveTo(806, s.chainReady || s.escaped ? 330 : 368, 802, 452);
  c.stroke();
  c.strokeStyle = 'rgba(200,212,224,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(px - 75, 186); c.quadraticCurveTo(803, 332, 799, 452); c.stroke();
  // Winch frame + drum + gear.
  const wx = 752, wy = 452;
  c.fillStyle = WOOD_D;
  c.fillRect(wx, wy + 34, 16, 104); c.fillRect(wx + 118, wy + 34, 16, 104);
  c.fillRect(wx - 8, wy + 128, 150, 16);
  circ(c, wx + 66, wy + 62, 44); c.fillStyle = '#5e3c1e'; c.fill();
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 5; c.stroke();
  c.strokeStyle = '#d9b878'; c.lineWidth = 4;
  for (let i = 0; i < 5; i++) { circ(c, wx + 66, wy + 62, 12 + i * 8); c.stroke(); }
  if (s.gearFitted) {
    drawGearIcon(c, wx + 66, wy + 62, 52, GOLD);
  } else {
    circ(c, wx + 66, wy + 62, 15); c.fillStyle = '#141c2a'; c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
  }
  // Gear status sits on the winch frame itself, clear of the pips.
  rr(c, wx + 6, wy + 124, 120, 24, 8);
  c.fillStyle = 'rgba(10,16,26,0.88)'; c.fill();
  c.strokeStyle = s.gearFitted ? '#57d98a' : GOLD; c.lineWidth = 2; c.stroke();
  text(c, s.gearFitted ? 'GEAR FITTED' : s.inventory.includes('gear') ? 'fit the gear' : 'gear missing', wx + 66, wy + 137,
    14, s.gearFitted ? '#a8e69a' : INK, 'center', 700, 'Verdana, sans-serif');
  text(c, 'WINCH', wx + 66, wy + 4, 16, GOLD_HI, 'center');
  // Pull chain hanging by the winch, with a handle ring.
  const pull = s.chainInput.length;
  c.strokeStyle = '#20242c'; c.lineWidth = 6;
  line(c, wx + 152, wy + 10, wx + 152, wy + 96 + pull * 10);
  circ(c, wx + 152, wy + 112 + pull * 10, 15);
  c.strokeStyle = GOLD; c.lineWidth = 6; c.stroke();
  text(c, 'CHAIN', wx + 152, wy - 8, 14, GOLD_HI, 'center');
  // Instruction pill under the label, clear of ring, pips and cat.
  rr(c, wx + 100, wy + 2, 104, 26, 9);
  c.fillStyle = 'rgba(10,16,26,0.88)'; c.fill();
  c.strokeStyle = s.chainReady || s.escaped ? '#57d98a' : GOLD; c.lineWidth = 2; c.stroke();
  text(c, s.escaped ? '✓ bell rung' : s.ropeDropped ? 'climb the rope!'
    : s.chainReady ? `strike! ${s.resonance}/3` : 'tap, tap, hold', wx + 152, wy + 16,
    13, s.chainReady || s.escaped ? '#a8e69a' : INK, 'center', 700, 'Verdana, sans-serif');
  // Chain progress pips.
  ['short', 'short', 'long'].forEach((k, i) => {
    const done = s.chainInput.length > i || s.chainReady || s.escaped;
    circ(c, wx + 128 + i * 24, wy + 166, 8);
    c.fillStyle = done ? '#57d98a' : '#26324a'; c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
  });
  // Barrel, crate, rope coil — harbour clutter between winch and keeper.
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath(); c.ellipse(948, 608, 36, 8, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(1028, 608, 44, 8, 0, 0, Math.PI * 2); c.fill();
  const barrelG = c.createLinearGradient(921, 0, 975, 0);
  barrelG.addColorStop(0, '#54381c'); barrelG.addColorStop(0.5, '#7c5a30'); barrelG.addColorStop(1, '#46300f');
  c.fillStyle = barrelG; rr(c, 921, 514, 54, 90, 13); c.fill();
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.ellipse(948, 518, 24, 7, 0, 0, Math.PI * 2);
  c.fillStyle = '#8a6a3a'; c.fill(); c.stroke();
  for (const yy of [536, 562, 588]) line(c, 923, yy, 973, yy);
  text(c, 'OIL', 948, 562, 15, 'rgba(243,229,195,0.75)', 'center');
  c.fillStyle = '#7c5a30'; rr(c, 990, 552, 72, 52, 5); c.fill();
  c.strokeStyle = '#3a2410'; c.lineWidth = 3; c.stroke();
  line(c, 990, 552, 1062, 604); line(c, 1062, 552, 990, 604);
  text(c, 'IX', 1026, 580, 17, 'rgba(58,36,16,0.8)', 'center');
  c.strokeStyle = '#d9b878'; c.lineWidth = 5;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(498, 604 - i * 7, 38 - i * 7, 12 - i * 2, 0, 0, Math.PI * 2); c.stroke(); }
  if (!s.climb) {
    c.save();
    c.translate(1026 - 863 * 1.12, 556 - 552 * 1.12); c.scale(1.12, 1.12);
    drawCat(c, t);
    c.restore();
    text(c, 'Moth', 1026, 612, 13, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
  }
}

// Moth, awake and sitting up on her crate, watching the lantern.
function drawCat(c, t) {
  const ORANGE = '#e8912d';
  const DARK = '#b8641a';
  const CREAM = '#f7e3c0';
  // Tail curled round her paws, tip flicking.
  c.strokeStyle = ORANGE; c.lineCap = 'round'; c.lineWidth = 11;
  c.beginPath(); c.moveTo(890, 546);
  c.quadraticCurveTo(902, 522 + Math.sin(t * 0.005) * 4, 888, 506); c.stroke();
  c.strokeStyle = DARK; c.lineWidth = 11;
  c.beginPath(); c.moveTo(892, 518 + Math.sin(t * 0.005) * 4); c.lineTo(888, 506); c.stroke();
  c.lineCap = 'butt';
  // Haunches and chest.
  c.fillStyle = ORANGE;
  c.beginPath(); c.ellipse(863, 532, 31, 23, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(863, 516, 22, 26, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = CREAM;
  c.beginPath(); c.ellipse(863, 524, 12, 18, 0, 0, Math.PI * 2); c.fill();
  // Back stripes.
  c.strokeStyle = DARK; c.lineWidth = 4;
  for (const [sx, sy] of [[840, 514], [838, 528], [886, 514], [888, 528]]) {
    c.beginPath(); c.arc(sx, sy, 9, -0.7, 0.7); c.stroke();
  }
  // Front legs and paws on the crate edge.
  c.fillStyle = ORANGE;
  rr(c, 848, 524, 11, 28, 5); c.fill();
  rr(c, 867, 524, 11, 28, 5); c.fill();
  c.fillStyle = CREAM;
  c.beginPath(); c.ellipse(853, 552, 9, 5, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(873, 552, 9, 5, 0, 0, Math.PI * 2); c.fill();
  // Head: ears, stripes, wide-awake eyes on the keeper.
  c.fillStyle = ORANGE;
  c.beginPath(); c.moveTo(846, 482); c.lineTo(844, 460); c.lineTo(860, 474); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(880, 482); c.lineTo(882, 460); c.lineTo(866, 474); c.closePath(); c.fill();
  c.fillStyle = '#f2a7a0';
  c.beginPath(); c.moveTo(849, 478); c.lineTo(848, 467); c.lineTo(856, 475); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(877, 478); c.lineTo(878, 467); c.lineTo(870, 475); c.closePath(); c.fill();
  circ(c, 863, 492, 22); c.fillStyle = ORANGE; c.fill();
  c.strokeStyle = DARK; c.lineWidth = 3.5;
  for (const dx of [-8, 0, 8]) line(c, 863 + dx, 472, 863 + dx, 480);
  c.fillStyle = CREAM;
  c.beginPath(); c.ellipse(863, 503, 11, 8, 0, 0, Math.PI * 2); c.fill();
  for (const ex of [854, 872]) {
    circ(c, ex, 492, 6); c.fillStyle = '#2e7d46'; c.fill();
    circ(c, ex + 2, 492, 2.6); c.fillStyle = '#141c2a'; c.fill();
    circ(c, ex + 3, 490, 1.4); c.fillStyle = '#fff'; c.fill();
  }
  c.fillStyle = '#d96a6a';
  c.beginPath(); c.moveTo(859, 500); c.lineTo(867, 500); c.lineTo(863, 505); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,244,220,0.8)'; c.lineWidth = 1.6;
  for (const [x1, y1, x2, y2] of [[850, 500, 830, 496], [850, 504, 831, 506], [876, 500, 896, 496], [876, 504, 895, 506]]) {
    line(c, x1, y1, x2, y2);
  }
}

// A hanging oil lantern with a live flame, centre of the glass at x,y.
function drawLantern(c, x, y, scale, t) {
  const glow = c.createRadialGradient(x, y, 4, x, y, 86 * scale);
  glow.addColorStop(0, 'rgba(255,205,110,0.55)');
  glow.addColorStop(0.5, 'rgba(255,176,66,0.20)');
  glow.addColorStop(1, 'rgba(255,160,50,0)');
  c.fillStyle = glow; circ(c, x, y, 86 * scale); c.fill();
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.strokeStyle = '#2c2118'; c.lineWidth = 4;
  c.beginPath(); c.arc(0, -26, 13, Math.PI, 0); c.stroke();
  c.fillStyle = '#31456e';
  c.beginPath(); c.moveTo(-17, -22); c.lineTo(17, -22); c.lineTo(11, -34); c.lineTo(-11, -34); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,214,140,0.92)';
  rr(c, -15, -22, 30, 42, 8); c.fill();
  const fl = 1 + Math.sin(t * 0.014) * 0.13;
  c.fillStyle = '#ff9d3c';
  c.beginPath(); c.ellipse(0, 2, 7 * fl, 14 * fl, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff0bc';
  c.beginPath(); c.ellipse(0, 6, 3.5, 8, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#2c2118'; c.lineWidth = 3.5;
  rr(c, -15, -22, 30, 42, 8); c.stroke();
  line(c, -15, -2, 15, -2);
  c.fillStyle = '#31456e'; rr(c, -18, 20, 36, 10, 4); c.fill();
  c.restore();
}

function limb(c, pts, width, color) {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
function cuff(c, from, to) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  limb(c, [[to[0] - ux * 20, to[1] - uy * 20], [to[0] - ux * 6, to[1] - uy * 6]], 27, '#c98f2e');
}
function hand(c, x, y) {
  circ(c, x, y, 12); c.fillStyle = '#e8b48c'; c.fill();
  c.strokeStyle = 'rgba(120,70,30,0.55)'; c.lineWidth = 2; c.stroke();
}

// The keeper himself, foreground right. His pose is the room's
// state-change made flesh: lantern up at the door, pointing at the
// safe, hammer ready by the bell, waving at the rope at dawn. He
// never covers a lock, the inventory, or the clue log.
function drawKeeper(c, s, t) {
  const stage = lockStage(s);
  const COAT = '#2e4a5e';
  const SLEEVE = '#27404f';
  // Contact shadow and the lantern's pool on the boards.
  c.fillStyle = 'rgba(0,0,0,0.42)';
  c.beginPath(); c.ellipse(952, 628, 66, 10, 0, 0, Math.PI * 2); c.fill();
  const pool = c.createRadialGradient(920, 612, 6, 920, 612, 130);
  pool.addColorStop(0, 'rgba(255,190,100,0.20)'); pool.addColorStop(1, 'rgba(255,190,100,0)');
  c.fillStyle = pool;
  c.beginPath(); c.ellipse(920, 612, 130, 24, 0, 0, Math.PI * 2); c.fill();
  // Trousers and boots.
  c.fillStyle = '#3a3f4a';
  rr(c, 926, 548, 24, 58, 7); c.fill();
  rr(c, 956, 548, 24, 58, 7); c.fill();
  for (const bx of [918, 950]) {
    c.fillStyle = '#2c2118'; rr(c, bx, 598, 38, 30, 9); c.fill();
    c.fillStyle = 'rgba(255,240,200,0.28)'; rr(c, bx + 5, 602, 16, 7, 3); c.fill();
    c.fillStyle = '#191008'; c.fillRect(bx - 2, 624, 42, 6);
  }
  // Long oilskin coat.
  const coatG = c.createLinearGradient(904, 0, 998, 0);
  coatG.addColorStop(0, '#22394a'); coatG.addColorStop(0.45, COAT); coatG.addColorStop(1, '#1d303e');
  c.fillStyle = coatG;
  c.beginPath();
  c.moveTo(916, 406);
  c.quadraticCurveTo(952, 392, 988, 406);
  c.quadraticCurveTo(992, 486, 998, 560);
  c.quadraticCurveTo(952, 574, 904, 560);
  c.quadraticCurveTo(910, 486, 916, 406);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 3; c.stroke();
  // Belt, buckle, buttons, pocket flaps.
  c.fillStyle = '#4a2d16'; c.fillRect(914, 490, 76, 17);
  c.strokeStyle = GOLD; c.lineWidth = 3; c.strokeRect(940, 491, 24, 15);
  c.fillStyle = GOLD;
  for (const by of [438, 466, 526]) { circ(c, 968, by, 4.5); c.fill(); }
  c.strokeStyle = 'rgba(232,182,76,0.55)'; c.lineWidth = 2.5;
  line(c, 952, 420, 952, 488); line(c, 952, 507, 952, 558);
  c.fillStyle = '#22394a';
  rr(c, 918, 518, 26, 20, 4); c.fill(); rr(c, 962, 518, 26, 20, 4); c.fill();
  // Oilskin folds catching the lantern light.
  c.strokeStyle = 'rgba(190,220,240,0.20)'; c.lineWidth = 3;
  for (const fx of [924, 938, 976, 988]) {
    c.beginPath(); c.moveTo(fx, 452);
    c.quadraticCurveTo(fx - 4, 510, fx - 2, 556); c.stroke();
  }
  // Scarf: wrap behind the beard, striped tail down the coat.
  c.fillStyle = '#b84a3a';
  c.beginPath(); c.ellipse(952, 402, 42, 17, 0, 0, Math.PI * 2); c.fill();
  c.beginPath();
  c.moveTo(918, 408); c.lineTo(940, 414); c.lineTo(936, 486); c.lineTo(916, 478);
  c.closePath(); c.fill();
  c.strokeStyle = '#e8b64c'; c.lineWidth = 4;
  line(c, 919, 446, 938, 452); line(c, 918, 466, 937, 472);
  // Head, beard, sou'wester hat.
  const skinG = c.createRadialGradient(942, 344, 8, 952, 356, 40);
  skinG.addColorStop(0, '#f2c69c'); skinG.addColorStop(1, '#d99a68');
  circ(c, 952, 356, 33); c.fillStyle = skinG; c.fill();
  circ(c, 920, 358, 8); c.fillStyle = '#e0a878'; c.fill();
  circ(c, 984, 358, 8); c.fill();
  // Beard: a great grey wedge to the chest, strand lines over it.
  const beardG = c.createLinearGradient(0, 366, 0, 478);
  beardG.addColorStop(0, '#e3e8ef'); beardG.addColorStop(1, '#aeb8c6');
  c.fillStyle = beardG;
  c.beginPath();
  c.moveTo(921, 362);
  c.quadraticCurveTo(918, 430, 938, 466);
  c.quadraticCurveTo(952, 482, 966, 466);
  c.quadraticCurveTo(986, 430, 983, 362);
  c.quadraticCurveTo(952, 392, 921, 362);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(110,125,145,0.65)'; c.lineWidth = 2.5;
  for (const dx of [-20, -10, 0, 10, 20]) {
    c.beginPath(); c.moveTo(952 + dx, 396);
    c.quadraticCurveTo(952 + dx * 1.15, 432, 952 + dx * 0.55, 462); c.stroke();
  }
  // Moustache, nose, cheeks, eyes following the next lock.
  c.fillStyle = '#eef1f6';
  c.beginPath(); c.ellipse(938, 380, 15, 8, 0.35, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(966, 380, 15, 8, -0.35, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e0a878';
  c.beginPath(); c.ellipse(928, 366, 9, 12, 0.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(217,106,106,0.4)';
  circ(c, 934, 366, 8); c.fill(); circ(c, 972, 366, 8); c.fill();
  const gaze = stage === 3 ? [-2, -3] : [-3.5, 0];
  for (const ex of [940, 964]) {
    circ(c, ex, 350, 7); c.fillStyle = '#fff8ec'; c.fill();
    circ(c, ex + gaze[0], 350 + gaze[1], 3.4); c.fillStyle = '#26324a'; c.fill();
    circ(c, ex + gaze[0] + 1.2, 348.5 + gaze[1], 1.3); c.fillStyle = '#fff'; c.fill();
  }
  c.strokeStyle = '#cfd6e0'; c.lineWidth = 6; c.lineCap = 'round';
  const browLift = stage >= 2 ? -4 : 0;
  line(c, 931, 340 + browLift, 949, 337 + browLift);
  line(c, 957, 337 + browLift, 975, 340 + browLift);
  c.lineCap = 'butt';
  if (stage === 3) {
    c.strokeStyle = '#8a4a2a'; c.lineWidth = 3.5;
    c.beginPath(); c.arc(952, 386, 10, 0.25, Math.PI - 0.25); c.stroke();
  }
  // Hat: mustard sou'wester, dark band, brass badge.
  c.fillStyle = '#c98f2e';
  c.beginPath(); c.ellipse(952, 326, 54, 14, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#7c5a24'; c.lineWidth = 3; c.stroke();
  const hatG = c.createLinearGradient(918, 0, 986, 0);
  hatG.addColorStop(0, '#a5763f'); hatG.addColorStop(0.5, '#e0aa4e'); hatG.addColorStop(1, '#8a5f22');
  c.fillStyle = hatG;
  c.beginPath();
  c.moveTo(920, 326);
  c.quadraticCurveTo(922, 284, 952, 282);
  c.quadraticCurveTo(982, 284, 984, 326);
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#31456e'; c.fillRect(920, 312, 64, 13);
  circ(c, 952, 318, 6); c.fillStyle = GOLD_HI; c.fill();
  text(c, 'IX', 952, 319, 8, '#7c5a24', 'center');
  // Arms and what they hold, by stage. Right arm first, then left.
  const shL = [922, 414], shR = [982, 414];
  if (s.ropeDropped) {
    // Climbing: both hands up on the rope, lantern swinging at his belt.
    const reach = Math.sin(t * 0.004) * 6;
    limb(c, [shL, [908, 356], [926, 298 + reach]], 24, SLEEVE);
    cuff(c, [908, 356], [926, 298 + reach]);
    hand(c, 926, 296 + reach);
    limb(c, [shR, [996, 356], [978, 292 - reach]], 24, SLEEVE);
    cuff(c, [996, 356], [978, 292 - reach]);
    hand(c, 978, 290 - reach);
    drawLantern(c, 1006, 540, 0.8, t);
  } else if (stage === 0) {
    limb(c, [shR, [990, 462], [966, 498]], 24, SLEEVE);
    hand(c, 966, 498);
    limb(c, [shL, [884, 424], [846, 400]], 24, SLEEVE);
    cuff(c, [884, 424], [846, 400]);
    hand(c, 846, 400);
    drawLantern(c, 846, 438, 1, t);
  } else if (stage === 1) {
    // Cover pose: pointing at the safe, lantern low in the other hand.
    limb(c, [shR, [964, 468], [916, 488]], 24, SLEEVE);
    cuff(c, [964, 468], [916, 488]);
    hand(c, 916, 488);
    drawLantern(c, 916, 526, 1, t);
    limb(c, [shL, [850, 386]], 24, SLEEVE);
    cuff(c, shL, [850, 386]);
    hand(c, 850, 386);
    limb(c, [[844, 382], [826, 374]], 8, '#e8b48c');
  } else if (stage === 2) {
    limb(c, [shR, [990, 486], [982, 450]], 24, SLEEVE);
    cuff(c, [990, 486], [982, 450]);
    drawHammerIcon(c, 994, 428, 1.0);
    hand(c, 982, 450);
    limb(c, [shL, [886, 394], [858, 362]], 24, SLEEVE);
    cuff(c, [886, 394], [858, 362]);
    hand(c, 858, 362);
    drawLantern(c, 858, 400, 1, t);
  } else {
    limb(c, [shR, [964, 468], [916, 488]], 24, SLEEVE);
    cuff(c, [964, 468], [916, 488]);
    hand(c, 916, 488);
    drawLantern(c, 916, 526, 1, t);
    const wave = Math.sin(t * 0.008) * 7;
    limb(c, [shL, [896, 356], [884 + wave, 302]], 24, SLEEVE);
    cuff(c, [896, 356], [884 + wave, 302]);
    hand(c, 884 + wave, 302);
    limb(c, [[880 + wave, 294], [874 + wave, 280]], 7, '#e8b48c');
    limb(c, [[888 + wave, 293], [888 + wave, 278]], 7, '#e8b48c');
    c.strokeStyle = 'rgba(255,226,154,0.75)'; c.lineWidth = 3.5;
    c.beginPath(); c.arc(884, 300, 34, -2.4, -1.2); c.stroke();
    c.beginPath(); c.arc(884, 300, 46, -2.3, -1.3); c.stroke();
  }
}

// Foreground depth: top beam, hanging lanterns, dust in the lamplight,
// a vignette that leaves every label readable.
function drawForeground(c, s, t) {
  c.fillStyle = '#241708';
  c.fillRect(0, 0, 15, BAR_Y);
  c.fillRect(W - 15, 0, 15, BAR_Y);
  // Hanging lanterns on short chains, clear of the HUD strip.
  for (const [lx, ly, sc] of [[612, 128, 0.8], [1218, 122, 0.72]]) {
    c.strokeStyle = '#20242c'; c.lineWidth = 4;
    line(c, lx, 64, lx, ly - 40 * sc);
    drawLantern(c, lx, ly, sc, t);
  }
  // Dust motes drifting through the lamp and lantern light.
  const r = rng(1234);
  for (let i = 0; i < 46; i++) {
    const baseX = 180 + r() * 980;
    const baseY = 120 + r() * 420;
    const dx = Math.sin(t * 0.0004 + i * 1.7) * 9;
    const dy = Math.cos(t * 0.0003 + i * 2.3) * 7;
    c.fillStyle = `rgba(255,226,170,${0.10 + r() * 0.22})`;
    circ(c, baseX + dx, baseY + dy, 1.4 + r() * 1.8); c.fill();
  }
  // Vignette over the room only.
  const vg = c.createRadialGradient(640, 330, 420, 640, 330, 880);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,6,12,0.40)');
  c.fillStyle = vg;
  c.fillRect(0, 0, W, BAR_Y);
  void s;
}

export function drawKeyIcon(c, x, y, scale = 1, color = GOLD) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.strokeStyle = color; c.lineWidth = 6;
  circ(c, -16, 0, 11); c.stroke();
  line(c, -6, 0, 26, 0);
  line(c, 18, 0, 18, 11);
  line(c, 26, 0, 26, 14);
  c.restore();
}
export function drawGearIcon(c, x, y, r, color = GOLD, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = color;
  for (let i = 0; i < 9; i++) {
    c.save(); c.rotate((i / 9) * Math.PI * 2);
    c.fillRect(-r * 0.16, -r * 1.08, r * 0.32, r * 0.34);
    c.restore();
  }
  circ(c, 0, 0, r * 0.82); c.fill();
  c.strokeStyle = '#4a2c08'; c.lineWidth = 3; c.stroke();
  circ(c, 0, 0, r * 0.34); c.fillStyle = '#26324a'; c.fill();
  c.strokeStyle = '#4a2c08'; c.stroke();
  c.restore();
}
export function drawHammerIcon(c, x, y, scale = 1) {
  c.save(); c.translate(x, y); c.rotate(-0.6); c.scale(scale, scale);
  c.fillStyle = '#8a5a30'; c.fillRect(-5, -6, 10, 52);
  c.fillStyle = '#46586e'; rr(c, -24, -30, 48, 28, 7); c.fill();
  c.fillStyle = '#c9a86a'; rr(c, -24, -30, 48, 10, 5); c.fill();
  c.restore();
}
function drawItemIcon(c, item, x, y) {
  if (item === 'key') drawKeyIcon(c, x, y, 1.25);
  else if (item === 'gear') drawGearIcon(c, x, y, 27);
  else if (item === 'hammer') drawHammerIcon(c, x, y + 8, 0.95);
  else if (item === 'note') {
    c.fillStyle = '#f7ecc4'; rr(c, x - 20, y - 24, 40, 44, 4); c.fill();
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = '#7a6238'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) line(c, x - 13, y - 12 + i * 9, x + 13, y - 12 + i * 9);
    text(c, 'IX', x, y + 13, 13, '#b84a4a', 'center');
  } else if (item === 'chart') {
    c.fillStyle = '#1c2c4e'; rr(c, x - 24, y - 26, 48, 48, 5); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke();
    const pts = [[-14, 12], [-6, -2], [3, 4], [12, -10], [17, -17]];
    c.strokeStyle = 'rgba(190,220,255,0.75)'; c.lineWidth = 1.8;
    c.beginPath(); pts.forEach(([px4, py4], i) => i ? c.lineTo(x + px4, y + py4) : c.moveTo(x + px4, y + py4)); c.stroke();
    pts.forEach(([px4, py4], i) => drawStarShape(c, x + px4, y + py4, i === 4 ? 7 : 4, i === 4 ? '#ffd166' : '#dfeaff', null));
    text(c, 'SE', x + 13, y + 15, 11, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
  } else if (item === 'lamp') {
    const lg = c.createRadialGradient(x, y - 6, 3, x, y - 6, 38);
    lg.addColorStop(0, 'rgba(255,205,110,0.9)'); lg.addColorStop(1, 'rgba(255,160,50,0)');
    c.fillStyle = lg; circ(c, x, y - 6, 38); c.fill();
    c.fillStyle = '#ffb84d';
    c.beginPath(); c.ellipse(x, y - 8, 8, 15, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(220,235,255,0.9)'; c.lineWidth = 3;
    rr(c, x - 13, y - 30, 26, 42, 10); c.stroke();
    c.fillStyle = '#8a5a24'; rr(c, x - 17, y + 10, 34, 16, 5); c.fill();
  }
}

function drawHud(c, s) {
  // Title strip across the top of the room, translucent so the tower
  // stays one frame behind it.
  const g = c.createLinearGradient(0, 0, 0, 66);
  g.addColorStop(0, 'rgba(10,15,26,0.92)');
  g.addColorStop(1, 'rgba(10,15,26,0.72)');
  c.fillStyle = g; c.fillRect(0, 0, W, 66);
  c.strokeStyle = 'rgba(232,182,76,0.7)'; c.lineWidth = 2.5;
  line(c, 0, 66, W, 66);
  text(c, 'THE NINTH BELL', 26, 26, 34, GOLD_HI, 'left');
  text(c, '3 locks · 10 chained steps · climb the rope', 28, 52, 13.5, INK, 'left', 600, 'Verdana, sans-serif');
  // Lock chips: the difficulty ramp I -> II -> III, state at a glance.
  const locks = [
    ['I', 'Wheel Door', '●○○ wind-rose', s.drawerOpen],
    ['II', 'Wall Safe', '●●○ keypad', s.safeOpen],
    ['III', 'Bell Gear', s.ropeDropped && !s.escaped ? '●●● climb the rope'
      : s.chainReady ? `●●● resonance ${s.resonance}/3`
      : s.safeOpen && !(s.scopeAligned && s.tideHigh && s.signalSent) ? '●●● scope·tide·signal'
      : '●●● chain + swing', s.escaped],
  ];
  locks.forEach(([num, name, sub, done], i) => {
    const x = 408 + i * 196, y = 9;
    const active = !done && lockStage(s) === i;
    rr(c, x, y, 186, 48, 10);
    c.fillStyle = done ? 'rgba(30,68,38,0.95)' : active ? 'rgba(74,58,22,0.95)' : 'rgba(32,42,62,0.9)'; c.fill();
    c.strokeStyle = done ? '#57d98a' : active ? GOLD_HI : '#3a4a61'; c.lineWidth = active ? 3.5 : 2; c.stroke();
    circ(c, x + 27, y + 24, 17);
    c.fillStyle = done ? '#57d98a' : active ? GOLD : '#31405a'; c.fill();
    text(c, done ? '✓' : num, x + 27, y + 25, done ? 18 : 14, '#141c2a', 'center');
    text(c, `Lock ${num} ${name}`, x + 52, y + 17, 15.5, INK, 'left');
    text(c, sub, x + 52, y + 36, 11.5, 'rgba(243,229,195,0.8)', 'left', 600, 'Verdana, sans-serif');
  });
  text(c, `⏱ ${formatTime(s.escaped && s.escapeTime !== null ? s.escapeTime : s.elapsed)}`,
    1128, 24, 22, INK, 'center', 700, 'Verdana, sans-serif');
  text(c, `locks ${locksSolved(s)}/3 · seen ${s.examined.length}/${Object.keys(EXAMINABLES).length} · ★ ${s.stars.length}/3`, 1128, 50, 12.5, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
  // Clue log: a small card pinned over the wall above the door.
  const entries = s.log.slice(-3);
  rr(c, 20, 78, 262, 30 + entries.length * 24, 10);
  c.fillStyle = 'rgba(12,18,30,0.86)'; c.fill();
  c.strokeStyle = 'rgba(232,182,76,0.65)'; c.lineWidth = 2; c.stroke();
  text(c, 'CLUE LOG', 36, 94, 13, GOLD_HI, 'left', 700, 'Verdana, sans-serif');
  entries.forEach((entry, i) => {
    const y = 118 + i * 24;
    c.fillStyle = GOLD; circ(c, 38, y, 3.2); c.fill();
    text(c, entry, 50, y, 13, INK, 'left', 600, 'Verdana, sans-serif');
  });
}

function wrapText(c, s, x, y, maxW, size, color) {
  c.font = `600 ${size}px Verdana, sans-serif`;
  const words = s.split(' ');
  let lineStr = '';
  let yy = y;
  for (const w of words) {
    const trial = lineStr ? `${lineStr} ${w}` : w;
    if (c.measureText(trial).width > maxW && lineStr) {
      text(c, lineStr, x, yy, size, color, 'left', 600, 'Verdana, sans-serif');
      yy += size + 3;
      lineStr = w;
    } else lineStr = trial;
  }
  text(c, lineStr, x, yy, size, color, 'left', 600, 'Verdana, sans-serif');
}

function drawInventory(c, s) {
  c.fillStyle = '#141a28'; c.fillRect(0, BAR_Y, W, H - BAR_Y);
  c.strokeStyle = GOLD; c.lineWidth = 3; line(c, 0, BAR_Y + 2, W, BAR_Y + 2);
  text(c, 'INVENTORY', 74, BAR_Y + 34, 16, GOLD_HI, 'center');
  text(c, 'of finds', 74, BAR_Y + 58, 12.5, 'rgba(243,229,195,0.7)', 'center', 600, 'Verdana, sans-serif');
  text(c, 'H hint · R restart', 74, BAR_Y + 82, 11, 'rgba(243,229,195,0.55)', 'center', 600, 'Verdana, sans-serif');
  const order = ['key', 'note', 'lamp', 'chart', 'gear', 'hammer'];
  order.forEach((item, i) => {
    const x = 146 + i * 124, y = BAR_Y + 7;
    const has = s.inventory.includes(item);
    const sel = s.selected === item;
    rr(c, x, y, 116, 88, 11);
    c.fillStyle = sel ? '#4a3a16' : has ? '#26324a' : '#1a2233'; c.fill();
    c.strokeStyle = sel ? GOLD_HI : has ? GOLD : '#33415c'; c.lineWidth = sel ? 4 : 2.5; c.stroke();
    if (has) {
      drawItemIcon(c, item, x + 58, y + 34);
      text(c, ITEMS[item].name, x + 58, y + 74, 13, INK, 'center', 700, 'Verdana, sans-serif');
    } else {
      text(c, '?', x + 58, y + 34, 30, 'rgba(243,229,195,0.35)', 'center');
      text(c, 'not found', x + 58, y + 72, 12.5, 'rgba(243,229,195,0.4)', 'center', 600, 'Verdana, sans-serif');
    }
  });
  // Message strip on the right of the bar.
  wrapText(c, s.message, 896, BAR_Y + 30, 362, 16, '#ffe9b8');
}

function drawSafeCloseup(c, s, t) {
  // Dim the room, bring the safe and bottles close (The Room style).
  c.fillStyle = 'rgba(6,10,18,0.72)';
  c.fillRect(0, 0, W, BAR_Y);
  const x = 390, y = 92, w = 500, h = 470;
  rr(c, x, y, w, h, 18);
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#2c3850'); g.addColorStop(1, '#1a2233');
  c.fillStyle = g; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
  text(c, 'LOCK II — WALL SAFE', x + w / 2, y + 34, 26, GOLD_HI, 'center');
  text(c, 'the signal bottles spell the code', x + w / 2, y + 62, 15, INK, 'center', 600, 'Verdana, sans-serif');
  // Bottle strip across the top of the close-up.
  const digits = ['4', '1', '7', '9'];
  const hues = ['#57d98a', '#ffd166', '#6ec6ff', '#ff8fa3'];
  digits.forEach((d, i) => {
    const bx = x + 92 + i * 86, by = y + 84;
    const lit = s.bottlesLit.includes(i) || s.codeSeen;
    c.fillStyle = lit ? hues[i] : '#33506b';
    rr(c, bx, by + 22, 52, 76, 12); c.fill();
    c.fillRect(bx + 17, by, 18, 26);
    c.fillStyle = '#8a6a3a'; c.fillRect(bx + 16, by - 8, 20, 12);
    c.fillStyle = '#f3e5c3'; rr(c, bx + 7, by + 52, 38, 38, 5); c.fill();
    text(c, d, bx + 26, by + 72, 30, lit ? '#40260d' : 'rgba(64,38,13,0.45)', 'center');
  });
  text(c, '4 — 1 — 7 — 9', x + w / 2, y + 212, 22, '#a8e69a', 'center', 700, 'Verdana, sans-serif');
  // Big keypad.
  const kx = x + 150, ky = y + 238;
  rr(c, kx - 18, ky - 14, 216, 208, 14);
  c.fillStyle = '#10151f'; c.fill();
  c.strokeStyle = '#57d98a'; c.lineWidth = 3; c.stroke();
  text(c, '●'.repeat(s.keypadInput.length) + '○'.repeat(4 - s.keypadInput.length),
    kx + 90, ky + 12, 24, '#a8e69a', 'center', 700, 'Verdana, sans-serif');
  const pulse = 0.85 + Math.sin(t * 0.006) * 0.15;
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✓'].forEach((d, i) => {
    const bx = kx + (i % 3) * 62, by = ky + 38 + Math.floor(i / 3) * 42;
    rr(c, bx, by, 54, 36, 9);
    c.fillStyle = d === '✓' ? '#2e7d46' : d === 'C' ? '#7d3a2e' : `rgba(38,66,54,${pulse})`;
    c.fill();
    c.strokeStyle = '#57d98a'; c.lineWidth = 2; c.stroke();
    text(c, d, bx + 27, by + 19, 20, '#eaffdf', 'center', 700, 'Verdana, sans-serif');
  });
  // Dial wheel beside the keypad.
  circ(c, x + 428, y + 330, 52); c.fillStyle = '#1c2636'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    c.strokeStyle = '#c8d2e0'; c.lineWidth = 7;
    line(c, x + 428, y + 330, x + 428 + Math.cos(a) * 46, y + 330 + Math.sin(a) * 46);
  }
  circ(c, x + 428, y + 330, 13); c.fillStyle = GOLD; c.fill();
  text(c, 'click digits or press 0-9 · Esc to step back', x + w / 2, y + h - 22, 14, INK, 'center', 600, 'Verdana, sans-serif');
  // Close button.
  circ(c, x + w - 28, y + 28, 17); c.fillStyle = '#7d3a2e'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke();
  text(c, '✕', x + w - 28, y + 29, 16, '#fff', 'center', 700, 'Verdana, sans-serif');
}

function closeButton(c, x, y) {
  circ(c, x, y, 17); c.fillStyle = '#7d3a2e'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke();
  text(c, '✕', x, y + 1, 16, '#fff', 'center', 700, 'Verdana, sans-serif');
}

// Lock III up close: meshing gears, the pull chain at arm's length,
// the short-short-long rhythm as three big pills, hammer strike.
function drawWinchCloseup(c, s, t) {
  c.fillStyle = 'rgba(6,10,18,0.74)';
  c.fillRect(0, 0, W, BAR_Y);
  const x = 300, y = 64, w = 680, h = 512;
  rr(c, x, y, w, h, 18);
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#2c3850'); g.addColorStop(1, '#182136');
  c.fillStyle = g; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
  const swinging = s.chainReady && !s.ropeDropped && !s.escaped;
  text(c, swinging ? 'LOCK III — SWING THE BELL' : 'LOCK III — THE WINCH', x + w / 2, y + 36, 27, GOLD_HI, 'center');
  text(c, swinging ? `resonance ${'●'.repeat(s.resonance)}${'○'.repeat(3 - s.resonance)} — strike as the bell crosses the green`
    : 'nine teeth, one chipped — seated true', x + 258, y + 64, 15, INK, 'center', 600, 'Verdana, sans-serif');
  if (swinging) {
    // Momentum bar: the gold marker is the bell, live; the green
    // centre is the strike window and it narrows every hit.
    const bx = 356, bw = 400, by = y + 92;
    rr(c, bx, by, bw, 30, 10);
    c.fillStyle = '#141c2a'; c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2.5; c.stroke();
    const winW = bw * STRIKE_WINDOWS[Math.min(s.resonance, 2)];
    rr(c, bx + bw / 2 - winW / 2, by + 3, winW, 24, 7);
    c.fillStyle = '#2e7d46'; c.fill();
    text(c, 'STRIKE HERE', bx + bw / 2, by + 16, 13, '#eaffdf', 'center', 700, 'Verdana, sans-serif');
    const mx = bx + bw / 2 + swingPosition(t) * (bw / 2 - 14);
    c.fillStyle = GOLD_HI;
    c.beginPath(); c.moveTo(mx, by - 8); c.lineTo(mx - 10, by - 24); c.lineTo(mx + 10, by - 24);
    c.closePath(); c.fill();
    circ(c, mx, by + 15, 10); c.fill();
    c.strokeStyle = '#4a2c08'; c.lineWidth = 2.5; c.stroke();
  }
  // Timber frame behind the mechanism.
  c.fillStyle = WOOD_D;
  c.fillRect(x + 66, y + 108, 26, 300);
  c.fillRect(x + 396, y + 108, 26, 300);
  c.fillRect(x + 52, y + 392, 384, 24);
  c.fillStyle = WOOD;
  c.fillRect(x + 66, y + 108, 8, 300); c.fillRect(x + 396, y + 108, 8, 300);
  // Drum with rope wraps behind the great gear.
  circ(c, 490, 316, 128); c.fillStyle = '#4a2d16'; c.fill();
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 5; c.stroke();
  c.strokeStyle = 'rgba(217,184,120,0.7)'; c.lineWidth = 5;
  for (let i = 0; i < 4; i++) { circ(c, 490, 316, 96 + i * 10); c.stroke(); }
  // Meshing gears: the great wheel and its pinion, turned by the pulls.
  const turn = s.chainInput.length * 0.55 + (s.chainReady || s.escaped ? 0.35 : 0);
  drawGearIcon(c, 490, 316, 104, GOLD, turn);
  drawGearIcon(c, 632, 234, 58, '#c98f2e', -turn * 1.8 + 0.18);
  c.fillStyle = '#26324a';
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2;
    circ(c, 490 + Math.cos(a) * 62, 316 + Math.sin(a) * 62, 13); c.fill();
  }
  circ(c, 490, 316, 24); c.fillStyle = '#7c5a24'; c.fill();
  c.strokeStyle = '#4a2c08'; c.lineWidth = 4; c.stroke();
  circ(c, 490, 316, 9); c.fillStyle = GOLD_HI; c.fill();
  circ(c, 632, 234, 14); c.fillStyle = '#7c5a24'; c.fill(); c.stroke();
  // The pull chain: individual links down to a big ring, keeper's
  // sleeve reaching in from the right to grip it.
  const pullY = s.chainInput.length * 16 + (s.chainReady ? 22 : 0);
  const chainX = 800;
  c.strokeStyle = '#c8d2e0'; c.lineWidth = 4;
  for (let ly = y + 96; ly < 392 + pullY; ly += 21) {
    c.beginPath(); c.ellipse(chainX, ly, 8, 12, (Math.round(ly / 21) % 2) * 0.5 - 0.25, 0, Math.PI * 2); c.stroke();
  }
  limb(c, [[x + w, 372], [chainX + 40, 404 + pullY]], 34, '#27404f');
  cuff(c, [x + w, 372], [chainX + 40, 404 + pullY]);
  circ(c, chainX, 420 + pullY, 32);
  c.strokeStyle = GOLD; c.lineWidth = 10; c.stroke();
  hand(c, chainX + 30, 406 + pullY);
  text(c, 'CHAIN', chainX, y + 84, 16, GOLD_HI, 'center');
  // Rhythm pills: short, short, long, filled as the pulls land.
  text(c, s.ropeDropped ? 'the rope is down — climb!' : s.chainReady ? 'strike on the centre — three true hits' : 'tap, tap, hold',
    x + 258, y + 440, 21, s.chainReady ? '#a8e69a' : GOLD_HI, 'center');
  ['1 · SHORT', '2 · SHORT', '3 · LONG'].forEach((label, i) => {
    const px = x + 30 + i * 165, py = y + 462;
    const done = s.chainInput.length > i || s.chainReady || s.escaped;
    const current = !done && s.chainInput.length === i && !s.chainReady;
    rr(c, px, py, 150, 40, 12);
    c.fillStyle = done ? '#1e4426' : current ? '#4a3a16' : '#202a3e'; c.fill();
    c.strokeStyle = done ? '#57d98a' : current ? GOLD_HI : '#3a4a61';
    c.lineWidth = current ? 4 : 2.5; c.stroke();
    text(c, done ? `✓ ${label}` : label, px + 75, py + 21, 17,
      done ? '#a8e69a' : current ? GOLD_HI : INK, 'center', 700, 'Verdana, sans-serif');
  });
  // Strike button with the hammer, lit once the bell is cocked.
  const bx = x + 540, by = y + 398;
  const ready = s.chainReady && !s.escaped;
  const pulse = ready ? 0.8 + Math.sin(t * 0.01) * 0.2 : 1;
  rr(c, bx, by, 124, 104, 14);
  c.fillStyle = ready ? `rgba(122,84,20,${pulse})` : '#202a3e'; c.fill();
  c.strokeStyle = ready ? GOLD_HI : '#3a4a61'; c.lineWidth = ready ? 4 : 2.5; c.stroke();
  drawHammerIcon(c, bx + 62, by + 38, 0.95);
  text(c, 'STRIKE', bx + 62, by + 76, 19, ready ? GOLD_HI : INK, 'center', 700, 'Verdana, sans-serif');
  text(c, ready ? 'on the centre' : 'when ready', bx + 62, by + 94, 12, 'rgba(243,229,195,0.75)', 'center', 600, 'Verdana, sans-serif');
  closeButton(c, x + w - 28, y + 28);
}

// Lock I up close: the wheel dial big enough to turn by hand.
function drawWheelCloseup(c, s) {
  c.fillStyle = 'rgba(6,10,18,0.74)';
  c.fillRect(0, 0, W, BAR_Y);
  const x = 370, y = 64, w = 540, h = 512;
  rr(c, x, y, w, h, 18);
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#2c3850'); g.addColorStop(1, '#182136');
  c.fillStyle = g; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
  text(c, 'LOCK I — THE WHEEL DOOR', x + w / 2, y + 36, 26, GOLD_HI, 'center');
  text(c, 'the wind-rose in the floor reads north, east, south', x + w / 2, y + 64, 15, INK, 'center', 600, 'Verdana, sans-serif');
  const cx = x + w / 2, cy = y + 248, rad = 128;
  circ(c, cx, cy, rad + 34); c.fillStyle = '#141c2a'; c.fill();
  c.strokeStyle = '#3a4a61'; c.lineWidth = 4; c.stroke();
  c.fillStyle = '#93a5bc';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circ(c, cx + Math.cos(a) * (rad + 22), cy + Math.sin(a) * (rad + 22), 5); c.fill();
  }
  c.strokeStyle = '#c8d2e0'; c.lineWidth = 17;
  circ(c, cx, cy, rad - 26); c.stroke();
  c.strokeStyle = 'rgba(70,88,110,0.8)'; c.lineWidth = 6;
  circ(c, cx, cy, rad - 40); c.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    c.strokeStyle = '#c8d2e0'; c.lineWidth = 13;
    line(c, cx, cy, cx + Math.cos(a) * (rad - 26), cy + Math.sin(a) * (rad - 26));
  }
  circ(c, cx, cy, 34); c.fillStyle = GOLD; c.fill();
  c.strokeStyle = '#7c5a24'; c.lineWidth = 4; c.stroke();
  circ(c, cx, cy, 15); c.fillStyle = '#7c5a24'; c.fill();
  const pts = [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]];
  for (const [p, dx, dy] of pts) {
    const px = cx + dx * (rad + 4), py = cy + dy * (rad + 4);
    const lit = s.windInput.includes(p);
    circ(c, px, py, 34);
    c.fillStyle = lit ? '#3f7d3a' : '#141d2c'; c.fill();
    c.strokeStyle = lit ? '#a8e69a' : GOLD; c.lineWidth = 4; c.stroke();
    text(c, p, px, py + 1, 34, lit ? '#eaffdf' : GOLD_HI, 'center');
  }
  // Sequence progress along the bottom.
  ['N', 'E', 'S'].forEach((p, i) => {
    const px = cx - 92 + i * 92, py = y + h - 54;
    const done = s.windInput.length > i;
    circ(c, px, py, 22);
    c.fillStyle = done ? '#1e4426' : '#202a3e'; c.fill();
    c.strokeStyle = done ? '#57d98a' : GOLD; c.lineWidth = 3; c.stroke();
    text(c, done ? '✓' : p, px, py + 1, 22, done ? '#a8e69a' : GOLD_HI, 'center');
    if (i < 2) text(c, '→', px + 46, py, 22, INK, 'center');
  });
  text(c, 'turn the points in order · Esc to step back', cx, y + h - 14, 13.5, INK, 'center', 600, 'Verdana, sans-serif');
  closeButton(c, x + w - 28, y + 28);
}

function drawEscaped(c, s) {
  if (!s.escaped) return;
  const x = 360, y = 470;
  rr(c, x, y, 560, 104, 16);
  c.fillStyle = 'rgba(20,26,40,0.88)'; c.fill();
  c.strokeStyle = GOLD_HI; c.lineWidth = 4; c.stroke();
  text(c, 'ESCAPED — THE NINTH BELL SPOKE', x + 280, y + 34, 27, GOLD_HI, 'center');
  text(c, `out in ${formatTime(s.escapeTime ?? s.elapsed)} · ${s.mistakes} mistakes · ★ ${s.stars.length}/3 · grade ${s.grade ?? ''}`,
    x + 280, y + 68, 16, INK, 'center', 600, 'Verdana, sans-serif');
  text(c, 'press R to be locked in again', x + 280, y + 90, 13, 'rgba(243,229,195,0.75)', 'center', 600, 'Verdana, sans-serif');
}

// Three brass stars hidden in plain sight. Bright with a glint until
// found, then a dim ghost so the room remembers.
const STAR_POS = { rose: [618, 578], shelf: [574, 232], crate: [1012, 580] };
function drawStars(c, s, t) {
  for (const [id, [x, y]] of Object.entries(STAR_POS)) {
    const found = s.stars.includes(id);
    if (!found) {
      const gl = c.createRadialGradient(x, y, 2, x, y, 30);
      gl.addColorStop(0, `rgba(255,226,154,${0.55 + Math.sin(t * 0.006) * 0.2})`);
      gl.addColorStop(1, 'rgba(255,226,154,0)');
      c.fillStyle = gl; circ(c, x, y, 30); c.fill();
    }
    drawStarShape(c, x, y, 17, found ? 'rgba(160,130,70,0.45)' : '#ffd166', found ? 'rgba(120,90,40,0.6)' : '#8a5f22');
    if (found) text(c, '✓', x, y + 1, 13, '#eaffdf', 'center', 700, 'Verdana, sans-serif');
  }
}

function drawClimbPill(c, s) {
  const x = 350, y = 548, w = 580, h = 56;
  rr(c, x, y, w, h, 14);
  c.fillStyle = 'rgba(10,16,26,0.92)'; c.fill();
  c.strokeStyle = GOLD_HI; c.lineWidth = 3; c.stroke();
  text(c, `CLIMB THE ROPE — click the rope or press Space · height ${s.climb * 20}%`,
    x + w / 2, y + 19, 16.5, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
  rr(c, x + 24, y + 36, w - 48, 11, 5);
  c.fillStyle = '#26324a'; c.fill();
  if (s.climb > 0) {
    rr(c, x + 24, y + 36, (w - 48) * (s.climb / 5), 11, 5);
    c.fillStyle = '#57d98a'; c.fill();
  }
}

export function draw(c, s, t = 0) {
  c.clearRect(0, 0, W, H);
  drawWall(c, s, t);
  drawWindow(c, s, t);
  drawDoor(c, s);
  drawWindRose(c, s);
  drawShelfAndDesk(c, s, t);
  drawSafe(c, s, t);
  drawTideGate(c, s);
  drawBellAndWinch(c, s, t);
  drawStars(c, s, t);
  // The keeper climbs toward the rope and up past the window as the
  // pulls land; Moth rides his shoulder once he leaves the floor.
  const climbP = s.climb / 5;
  const keeperX = 1152 - climbP * 122;
  const keeperY = BAR_Y - climbP * 215;
  c.save();
  c.translate(keeperX - 952 * 1.08, keeperY - 628 * 1.08); c.scale(1.08, 1.08);
  drawKeeper(c, s, t);
  c.restore();
  if (s.climb > 0) {
    c.save();
    c.translate(keeperX - 46 - 863 * 0.72, keeperY - 242 - 500 * 0.72);
    c.scale(0.72, 0.72);
    drawCat(c, t);
    c.restore();
  }
  if (s.ropeDropped || s.escaped) {
    // The rope again, over the keeper, so his hands read as gripping it.
    c.strokeStyle = '#e8cc8f'; c.lineWidth = 7;
    line(c, 1038, 66, 1038, 452);
    c.strokeStyle = 'rgba(90,60,20,0.8)'; c.lineWidth = 2.5;
    for (let i = 0; i < 18; i++) line(c, 1031, 78 + i * 21, 1045, 88 + i * 21);
    c.fillStyle = '#b98a3e';
    for (let i = 0; i < 5; i++) { circ(c, 1038, 138 + i * 62, 8); c.fill(); }
    circ(c, 1038, 466, 18); c.strokeStyle = '#e8cc8f'; c.lineWidth = 7; c.stroke();
  }
  if (s.ropeDropped && !s.escaped) drawClimbPill(c, s);
  drawForeground(c, s, t);
  drawHud(c, s);
  drawInventory(c, s);
  if (s.focus === 'safe' && !s.safeOpen) drawSafeCloseup(c, s, t);
  if (s.focus === 'winch') drawWinchCloseup(c, s, t);
  if (s.focus === 'wheel' && !s.drawerOpen) drawWheelCloseup(c, s);
  if (s.focus === 'note') drawJournal(c, s);
  if (s.focus === 'scope') drawScopeCloseup(c, s, t);
  drawEscaped(c, s);
}

// Clickable regions, in canvas coordinates. Order matters: first hit wins.
export function hotspots(s) {
  const spots = [];
  if (s.focus === 'safe' && !s.safeOpen) {
    const x = 390, y = 92;
    spots.push({ id: 'close', x: x + 500 - 48, y: y + 8, w: 40, h: 40 });
    const kx = x + 150, ky = y + 238;
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✓'].forEach((d, i) => {
      spots.push({ id: `key:${d}`, x: kx + (i % 3) * 62, y: ky + 38 + Math.floor(i / 3) * 42, w: 54, h: 36 });
    });
    digitsBottles(spots, x + 92, y + 84, 86, 52, 98);
    spots.push({ id: 'close', x: 0, y: 0, w: W, h: BAR_Y });
    return spots;
  }
  if (s.focus === 'scope') {
    spots.push({ id: 'close', x: 300 + 680 - 48, y: 64 + 8, w: 40, h: 40 });
    BEARINGS.forEach((b, i) => {
      spots.push({ id: `bearing:${b}`, x: 340 + i * 160, y: 492, w: 144, h: 46 });
    });
    spots.push({ id: 'close', x: 0, y: 0, w: W, h: BAR_Y });
    return spots;
  }
  if (s.focus === 'note') {
    spots.push({ id: 'close', x: 355 + 570 - 48, y: 96 + 8, w: 40, h: 40 });
    spots.push({ id: 'close', x: 0, y: 0, w: W, h: BAR_Y });
    return spots;
  }
  if (s.focus === 'winch') {
    spots.push({ id: 'close', x: 300 + 680 - 48, y: 64 + 8, w: 40, h: 40 });
    spots.push({ id: 'bell', x: 840, y: 462, w: 124, h: 104 });
    spots.push({ id: 'chain', x: 740, y: 130, w: 120, h: 330 });
    spots.push({ id: 'close', x: 0, y: 0, w: W, h: BAR_Y });
    return spots;
  }
  if (s.focus === 'wheel' && !s.drawerOpen) {
    spots.push({ id: 'close', x: 370 + 540 - 48, y: 64 + 8, w: 40, h: 40 });
    spots.push({ id: 'wheel:N', x: 604, y: 144, w: 72, h: 72 });
    spots.push({ id: 'wheel:E', x: 736, y: 276, w: 72, h: 72 });
    spots.push({ id: 'wheel:S', x: 604, y: 408, w: 72, h: 72 });
    spots.push({ id: 'wheel:W', x: 472, y: 276, w: 72, h: 72 });
    spots.push({ id: 'close', x: 0, y: 0, w: W, h: BAR_Y });
    return spots;
  }
  if (s.ropeDropped && !s.escaped) {
    spots.push({ id: 'rope', x: 1006, y: 70, w: 64, h: 380 });
    spots.push({ id: 'rope', x: 350, y: 548, w: 580, h: 56 });
  }
  spots.push({ id: 'star:rose', x: 592, y: 552, w: 52, h: 52 });
  spots.push({ id: 'star:shelf', x: 548, y: 206, w: 52, h: 52 });
  spots.push({ id: 'star:crate', x: 986, y: 554, w: 52, h: 52 });
  spots.push({ id: 'scope', x: 812, y: 332, w: 108, h: 124 });
  spots.push({ id: 'tide', x: 656, y: 364, w: 72, h: 186 });
  spots.push({ id: 'signal', x: 516, y: 376, w: 76, h: 104 });
  spots.push({ id: 'examine:cat', x: 986, y: 452, w: 84, h: 104 });
  spots.push({ id: 'examine:keeper', x: 1094, y: 240, w: 116, h: 378 });
  spots.push({ id: 'examine:clock', x: 316, y: 76, w: 84, h: 84 });
  spots.push({ id: 'examine:map', x: 552, y: 318, w: 84, h: 104 });
  spots.push({ id: 'examine:books', x: 548, y: 244, w: 52, h: 66 });
  spots.push({ id: 'examine:barrel', x: 921, y: 514, w: 34, h: 90 });
  spots.push({ id: 'examine:chart', x: 346, y: 414, w: 126, h: 40 });
  spots.push({ id: 'examine:porthole', x: 96, y: 214, w: 66, h: 66 });
  spots.push({ id: 'examine:jars', x: 234, y: 240, w: 68, h: 54 });
  spots.push({ id: 'examine:herbs', x: 236, y: 294, w: 62, h: 80 });
  spots.push({ id: 'examine:candle', x: 238, y: 378, w: 52, h: 72 });
  spots.push({ id: 'examine:coil', x: 452, y: 576, w: 94, h: 42 });
  // Wheel dial compass points.
  const cx = 129, cy = 410;
  spots.push({ id: 'wheel:N', x: cx - 20, y: cy - 88, w: 40, h: 40 });
  spots.push({ id: 'wheel:E', x: cx + 48, y: cy - 20, w: 40, h: 40 });
  spots.push({ id: 'wheel:S', x: cx - 20, y: cy + 48, w: 40, h: 40 });
  spots.push({ id: 'wheel:W', x: cx - 88, y: cy - 20, w: 40, h: 40 });
  spots.push({ id: 'door', x: 30, y: 172, w: 198, h: 392 });
  digitsBottles(spots, 302, 196 + 6, 60, 44, 96);
  spots.push({ id: 'safe', x: 644, y: 204, w: 184, h: 196 });
  spots.push({ id: 'desk', x: 282, y: 408, w: 308, h: 140 });
  spots.push({ id: 'chain', x: 882, y: 440, w: 56, h: 190 });
  spots.push({ id: 'winch', x: 744, y: 452, w: 150, h: 170 });
  spots.push({ id: 'bell', x: 808, y: 150, w: 308, h: 300 });
  spots.push({ id: 'window', x: 798, y: 78, w: 304, h: 332 });
  // Inventory slots.
  ['key', 'note', 'lamp', 'chart', 'gear', 'hammer'].forEach((item, i) => {
    spots.push({ id: `item:${item}`, x: 146 + i * 124, y: BAR_Y + 7, w: 116, h: 88 });
  });
  return spots;
}
function digitsBottles(spots, x, y, step, w, h) {
  for (let i = 0; i < 4; i++) spots.push({ id: `bottle:${i}`, x: x + i * step - 4, y: y - 6, w, h });
}

export function hitTest(s, x, y) {
  for (const spot of hotspots(s)) {
    if (x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h) return spot.id;
  }
  return null;
}

// The telescope up close: a brass-ringed circle of night sea, the
// star chart pinned beside it, four bearings to swing through. Only
// south-east puts the dawn star over the rescue boat.
function drawScopeCloseup(c, s, t) {
  c.fillStyle = 'rgba(6,10,18,0.74)';
  c.fillRect(0, 0, W, BAR_Y);
  const x = 300, y = 64, w = 680, h = 512;
  rr(c, x, y, w, h, 18);
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#2c3850'); g.addColorStop(1, '#182136');
  c.fillStyle = g; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
  text(c, 'THE TELESCOPE', x + w / 2, y + 36, 27, GOLD_HI, 'center');
  text(c, 'swing her to the dawn star — the chart in your pack knows where',
    x + w / 2, y + 64, 15, INK, 'center', 600, 'Verdana, sans-serif');
  // The glass: sky, sea, and whatever the bearing finds.
  const cx = 512, cy = 316, rad = 146;
  c.save();
  circ(c, cx, cy, rad); c.clip();
  const sky = c.createLinearGradient(0, cy - rad, 0, cy + rad);
  sky.addColorStop(0, mix('#0a1630', '#7fb2d9', s.dawn));
  sky.addColorStop(0.58, mix('#16305c', '#f7c873', s.dawn));
  sky.addColorStop(1, mix('#1d4a6e', '#ff9d5c', s.dawn));
  c.fillStyle = sky; c.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  const r = rng(23);
  c.fillStyle = '#fff6d8';
  for (let i = 0; i < 90; i++) {
    c.globalAlpha = (0.3 + r() * 0.7) * (1 - s.dawn * 0.8);
    c.fillRect(cx - rad + r() * rad * 2, cy - rad + r() * 150, 2.2, 2.2);
  }
  c.globalAlpha = 1;
  // Sea with glitter and foam.
  c.fillStyle = mix('#123a5e', '#3e7ea6', s.dawn);
  c.fillRect(cx - rad, cy + 34, rad * 2, rad);
  const r2 = rng(11);
  for (let i = 0; i < 46; i++) {
    c.fillStyle = 'rgba(190,220,255,0.55)';
    c.fillRect(cx - rad + 16 + r2() * (rad * 2 - 50), cy + 44 + r2() * 86, 10 + r2() * 30, 2.4);
  }
  const bearing = s.scopeBearing;
  if (bearing === 'SE' || s.scopeAligned) {
    // Dawn star over the boat, her lamp flashing the pattern.
    const sxp = cx + 52, syp = cy - 88;
    const sg = c.createRadialGradient(sxp, syp, 1, sxp, syp, 44);
    sg.addColorStop(0, 'rgba(255,244,200,0.95)'); sg.addColorStop(1, 'rgba(255,244,200,0)');
    c.fillStyle = sg; circ(c, sxp, syp, 44); c.fill();
    drawStarShape(c, sxp, syp, 15, '#fff0be', '#e8b64c');
    text(c, 'dawn star', sxp - 6, syp + 30, 13, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
    // The boat, big in the glass, lamp lit.
    c.save(); c.translate(cx + 6, cy + 74); c.scale(1.9, 1.9);
    c.fillStyle = '#081426';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(58, 0); c.lineTo(46, 14); c.lineTo(10, 14);
    c.closePath(); c.fill();
    c.fillRect(26, -30, 4, 30);
    c.beginPath(); c.moveTo(30, -28); c.lineTo(30, -2); c.lineTo(52, -2); c.closePath();
    c.fillStyle = mix('#9fb6cc', '#fff6e0', s.dawn); c.fill();
    c.beginPath(); c.moveTo(26, -26); c.lineTo(26, -2); c.lineTo(10, -2); c.closePath();
    c.fillStyle = mix('#7e97b2', '#f2e2c0', s.dawn); c.fill();
    const flash = 0.55 + Math.abs(Math.sin(t * 0.004)) * 0.45;
    const lg = c.createRadialGradient(28, -37, 1, 28, -37, 13);
    lg.addColorStop(0, `rgba(255,226,154,${flash})`); lg.addColorStop(1, 'rgba(255,226,154,0)');
    c.fillStyle = lg; circ(c, 28, -37, 13); c.fill();
    circ(c, 28, -37, 3.6); c.fillStyle = '#fff3b0'; c.fill();
    c.restore();
    text(c, 'the rescue boat', cx + 34, cy + 118, 14, INK, 'center', 700, 'Verdana, sans-serif');
  } else if (bearing === 'E') {
    // The lighthouse, sweeping.
    c.fillStyle = '#0d1b2e'; c.fillRect(cx - 14, cy - 66, 28, 104);
    c.fillStyle = '#c9d4e2'; c.fillRect(cx - 14, cy - 40, 28, 16); c.fillRect(cx - 14, cy - 8, 28, 16);
    const beamA = Math.sin(t * 0.0009) * 0.45;
    c.save(); c.translate(cx, cy - 72); c.rotate(beamA);
    const bg = c.createLinearGradient(0, 0, 150, 0);
    bg.addColorStop(0, 'rgba(255,240,180,0.6)'); bg.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = bg;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(150, -22); c.lineTo(150, 22); c.closePath(); c.fill();
    c.restore();
    circ(c, cx, cy - 72, 8); c.fillStyle = '#fff3b0'; c.fill();
    text(c, 'the lighthouse — no boat', cx, cy + 122, 14, INK, 'center', 700, 'Verdana, sans-serif');
  } else if (bearing === 'S') {
    // Reef teeth in white water.
    c.fillStyle = '#0a1826';
    for (const [rx, rw, rh] of [[cx - 110, 80, 44], [cx - 30, 64, 34], [cx + 40, 76, 40]]) {
      c.beginPath();
      c.moveTo(rx, cy + 96); c.lineTo(rx + rw * 0.3, cy + 96 - rh);
      c.lineTo(rx + rw * 0.65, cy + 96 - rh * 0.7); c.lineTo(rx + rw, cy + 96);
      c.closePath(); c.fill();
    }
    c.strokeStyle = 'rgba(230,244,255,0.75)'; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(cx - 90 + i * 36, cy + 100, 13, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
    text(c, 'the reef — white water, no boat', cx, cy + 128, 14, INK, 'center', 700, 'Verdana, sans-serif');
  } else {
    text(c, bearing === 'NE' ? 'empty sea, last of the rain' : 'swing the glass — pick a bearing',
      cx, cy + 122, 14, INK, 'center', 700, 'Verdana, sans-serif');
  }
  // Crosshair.
  c.strokeStyle = 'rgba(255,226,154,0.5)'; c.lineWidth = 2;
  line(c, cx - rad + 18, cy, cx - 26, cy); line(c, cx + 26, cy, cx + rad - 18, cy);
  line(c, cx, cy - rad + 18, cx, cy - 26); line(c, cx, cy + 26, cx, cy + rad - 18);
  circ(c, cx, cy, 24); c.stroke();
  c.restore();
  // Brass ring of the scope.
  circ(c, cx, cy, rad + 6); c.strokeStyle = '#7c5a24'; c.lineWidth = 13; c.stroke();
  circ(c, cx, cy, rad + 6); c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
  c.fillStyle = GOLD;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circ(c, cx + Math.cos(a) * (rad + 6), cy + Math.sin(a) * (rad + 6), 3.4); c.fill();
  }
  // Star chart card pinned beside the glass: the clue, plain sight.
  const chx = 700, chy = 168, chw = 244, chh = 212;
  rr(c, chx, chy, chw, chh, 12);
  c.fillStyle = '#1c2c4e'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
  text(c, 'STAR CHART', chx + chw / 2, chy + 26, 17, GOLD_HI, 'center');
  const pts = [[-70, 52], [-38, 8], [-4, 26], [34, -22], [66, -52]];
  c.strokeStyle = 'rgba(190,220,255,0.8)'; c.lineWidth = 2.2;
  c.beginPath();
  pts.forEach(([px4, py4], i) => i ? c.lineTo(chx + chw / 2 + px4, chy + 104 + py4) : c.moveTo(chx + chw / 2 + px4, chy + 104 + py4));
  c.stroke();
  pts.forEach(([px4, py4], i) => {
    drawStarShape(c, chx + chw / 2 + px4, chy + 104 + py4, i === 4 ? 13 : 7,
      i === 4 ? '#ffd166' : '#dfeaff', null);
  });
  text(c, 'dawn star: SOUTH-EAST', chx + chw / 2, chy + chh - 38, 15, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
  text(c, 'over the reef, over the boat', chx + chw / 2, chy + chh - 16, 12.5, INK, 'center', 600, 'Verdana, sans-serif');
  if (s.scopeAligned) {
    rr(c, chx, chy + chh + 14, chw, 52, 11);
    c.fillStyle = 'rgba(30,68,38,0.95)'; c.fill();
    c.strokeStyle = '#57d98a'; c.lineWidth = 2.5; c.stroke();
    text(c, 'she flashes:', chx + chw / 2, chy + chh + 30, 12.5, INK, 'center', 600, 'Verdana, sans-serif');
    text(c, 'LONG · SHORT · LONG', chx + chw / 2, chy + chh + 51, 16, '#a8e69a', 'center', 700, 'Verdana, sans-serif');
  }
  // Bearing buttons along the bottom.
  const labels = { NE: 'NE · 45°', E: 'E · 90°', SE: 'SE · 135°', S: 'S · 180°' };
  BEARINGS.forEach((b, i) => {
    const bx = 340 + i * 160, by = 492;
    const live = s.scopeBearing === b;
    const right = live && s.scopeAligned;
    rr(c, bx, by, 144, 46, 12);
    c.fillStyle = right ? '#1e4426' : live ? '#4a3a16' : '#202a3e'; c.fill();
    c.strokeStyle = right ? '#57d98a' : live ? GOLD_HI : '#3a4a61';
    c.lineWidth = live ? 4 : 2.5; c.stroke();
    text(c, right ? `✓ ${labels[b]}` : labels[b], bx + 72, by + 24, 18,
      right ? '#a8e69a' : live ? GOLD_HI : INK, 'center', 700, 'Verdana, sans-serif');
  });
  closeButton(c, x + w - 28, y + 28);
}

function drawJournal(c, s) {
  c.fillStyle = 'rgba(6,10,18,0.72)';
  c.fillRect(0, 0, W, BAR_Y);
  const x = 355, y = 96, w = 570, h = 440;
  rr(c, x, y, w, h, 14);
  c.fillStyle = '#e9d9ae'; c.fill();
  c.strokeStyle = '#8a6a3a'; c.lineWidth = 5; c.stroke();
  c.strokeStyle = 'rgba(138,106,58,0.5)'; c.lineWidth = 2;
  line(c, x + w / 2, y + 18, x + w / 2, y + h - 18);
  text(c, "THE KEEPER'S JOURNAL", x + w / 2, y + 40, 25, '#40260d', 'center');
  const pages = journalPages(s);
  pages.forEach((page, i) => {
    wrapText(c, page, x + 36, y + 86 + i * 66, w - 72, 15, '#4a3418');
  });
  if (!s.safeOpen) {
    text(c, 'more pages are stuck together... open the next lock', x + w / 2, y + h - 34, 14, '#7a6238', 'center', 600, 'Verdana, sans-serif');
  }
  circ(c, x + w - 28, y + 28, 17); c.fillStyle = '#7d3a2e'; c.fill();
  text(c, '✕', x + w - 28, y + 29, 16, '#fff', 'center', 700, 'Verdana, sans-serif');
}
