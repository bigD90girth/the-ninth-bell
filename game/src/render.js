// THE NINTH BELL — canvas renderer. One dense illustrated room in a
// single frame: iron wheel door, signal-bottle shelf, glowing wall
// safe, keeper's desk, and the great bronze bell under its beam.
// The room itself is the progress bar — lamp, safe-light, gear, dawn.
import { ITEMS, formatTime, journalPages, lockStage, locksSolved } from './state.js';

export const W = 1280;
export const H = 720;
const PANEL_X = 1006;
const BAR_Y = 634;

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

function drawWall(c, s, t) {
  const dawn = s.dawn;
  const g = c.createLinearGradient(0, 0, 0, BAR_Y);
  g.addColorStop(0, dawn ? '#3d3a4e' : '#232c3d');
  g.addColorStop(0.55, dawn ? '#54465a' : '#2e3850');
  g.addColorStop(1, dawn ? '#5e4a3e' : '#1c2436');
  c.fillStyle = g;
  c.fillRect(0, 0, PANEL_X, BAR_Y);
  // Stone courses of the round tower, curving with perspective rows.
  const r = rng(97);
  c.strokeStyle = 'rgba(0,0,0,0.35)';
  c.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = 36 + row * 62;
    line(c, 0, y, PANEL_X, y - 14);
    const off = (row % 2) * 70;
    for (let x = off; x < PANEL_X; x += 140) line(c, x, y, x - 8, y + 58);
  }
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(${r() > 0.5 ? '255,240,210' : '0,0,10'},${0.03 + r() * 0.05})`;
    c.fillRect(r() * PANEL_X, r() * 540, 3 + r() * 14, 2 + r() * 4);
  }
  // Floor: wide planks running to the viewer, warm where the lamp is.
  const fg = c.createLinearGradient(0, 500, 0, BAR_Y);
  fg.addColorStop(0, dawn ? '#6e4e2e' : '#4d3520');
  fg.addColorStop(1, dawn ? '#7c5a34' : '#33220f');
  c.fillStyle = fg;
  c.fillRect(0, 512, PANEL_X, BAR_Y - 512);
  c.strokeStyle = 'rgba(0,0,0,0.45)';
  for (let i = 0; i <= 10; i++) line(c, i * 112 - 40, BAR_Y, 430 + i * 18, 512);
  for (let i = 0; i < 4; i++) line(c, 0, 540 + i * 28, PANEL_X, 534 + i * 28);
  // Rug under the bell.
  c.fillStyle = dawn ? '#7e3b3b' : '#5e2b33';
  c.beginPath(); c.ellipse(735, 592, 215, 34, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3;
  c.beginPath(); c.ellipse(735, 592, 196, 27, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(232,182,76,0.5)'; c.lineWidth = 2;
  c.beginPath(); c.ellipse(735, 592, 150, 19, 0, 0, Math.PI * 2); c.stroke();
  if (s.lampOn) {
    const lg = c.createRadialGradient(300, 400, 30, 300, 400, 520);
    lg.addColorStop(0, 'rgba(255,176,66,0.34)');
    lg.addColorStop(1, 'rgba(255,176,66,0)');
    c.fillStyle = lg;
    c.fillRect(0, 0, PANEL_X, BAR_Y);
  }
  if (dawn) {
    const dg = c.createLinearGradient(620, 0, PANEL_X, BAR_Y);
    dg.addColorStop(0, 'rgba(255,190,90,0.42)');
    dg.addColorStop(1, 'rgba(255,140,60,0.05)');
    c.fillStyle = dg;
    c.fillRect(0, 0, PANEL_X, BAR_Y);
  }
  void t;
}

function drawWindow(c, s, t) {
  const x = 648, y = 54, w = 238, h = 300;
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
  if (s.dawn) { sky.addColorStop(0, '#7fb2d9'); sky.addColorStop(0.55, '#f7c873'); sky.addColorStop(1, '#ff9d5c'); }
  else { sky.addColorStop(0, '#0a1630'); sky.addColorStop(0.6, '#16305c'); sky.addColorStop(1, '#1d4a6e'); }
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  const r = rng(41);
  if (!s.dawn) {
    c.fillStyle = '#fff6d8';
    for (let i = 0; i < 70; i++) { c.globalAlpha = 0.35 + r() * 0.65; c.fillRect(x + r() * w, y + r() * 170, 2, 2); }
    c.globalAlpha = 1;
    circ(c, x + 178, y + 62, 25); c.fillStyle = '#f7ecc4'; c.fill();
    circ(c, x + 166, y + 54, 22); c.fillStyle = '#10264c'; c.fill();
  } else {
    circ(c, x + 120, y + 196, 34); c.fillStyle = '#fff3b0'; c.fill();
    circ(c, x + 120, y + 196, 52); c.fillStyle = 'rgba(255,220,130,0.35)'; c.fill();
  }
  // Sea with moon / dawn glitter.
  c.fillStyle = s.dawn ? '#3e7ea6' : '#123a5e';
  c.fillRect(x, y + 205, w, h - 205);
  const r2 = rng(7);
  for (let i = 0; i < 60; i++) {
    c.fillStyle = s.dawn ? 'rgba(255,214,140,0.8)' : 'rgba(190,220,255,0.55)';
    const yy = y + 212 + r2() * 82;
    c.fillRect(x + 20 + r2() * (w - 60), yy, 8 + r2() * 26, 2);
  }
  // Distant lighthouse + sweeping beam, a harbour boat.
  c.fillStyle = '#0d1b2e';
  c.fillRect(x + 18, y + 150, 16, 62);
  c.fillStyle = s.dawn ? '#e8e2d0' : '#c9d4e2';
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
  c.fillStyle = '#081426';
  c.beginPath();
  c.moveTo(x + 138, y + 252); c.lineTo(x + 196, y + 252); c.lineTo(x + 184, y + 266); c.lineTo(x + 148, y + 266);
  c.closePath(); c.fill();
  c.fillRect(x + 164, y + 224, 4, 28);
  c.beginPath(); c.moveTo(x + 168, y + 226); c.lineTo(x + 168, y + 250); c.lineTo(x + 190, y + 250); c.closePath();
  c.fillStyle = s.dawn ? '#fff6e0' : '#9fb6cc'; c.fill();
  if (s.escaped) {
    // Rescue rope dropped past the window, with a loop and a lantern.
    c.strokeStyle = '#d9b878'; c.lineWidth = 6;
    line(c, x + 96, y - 6, x + 96, y + 330);
    c.strokeStyle = 'rgba(90,60,20,0.7)'; c.lineWidth = 2;
    for (let i = 0; i < 16; i++) line(c, x + 90, y + i * 21, x + 102, y + i * 21 + 10);
    circ(c, x + 96, y + 322, 17); c.strokeStyle = '#d9b878'; c.lineWidth = 6; c.stroke();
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
  // Sill with a telescope and a gull.
  c.fillStyle = WOOD_D; c.fillRect(x - 14, y + h, w + 28, 16);
  c.save(); c.translate(x + 52, y + h - 8); c.rotate(-0.5);
  c.fillStyle = '#b98a3e'; c.fillRect(0, -6, 74, 12);
  c.fillStyle = '#7c5a24'; c.fillRect(58, -8, 18, 16);
  c.restore();
  c.fillStyle = '#e8ecf2';
  c.beginPath(); c.ellipse(x + 206, y + h - 12, 17, 10, 0, 0, Math.PI * 2); c.fill();
  circ(c, x + 220, y + h - 22, 7); c.fill();
  c.fillStyle = '#e8912d';
  c.beginPath(); c.moveTo(x + 226, y + h - 22); c.lineTo(x + 238, y + h - 19); c.lineTo(x + 226, y + h - 17); c.closePath(); c.fill();
}

function drawDoor(c, s) {
  const x = 34, y = 128, w = 176, h = 412;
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
  text(c, 'LOCK I', x + w / 2, y + 128, 19, GOLD_HI, 'center');
  text(c, 'WHEEL DOOR', x + w / 2, y + 150, 15, INK, 'center');
  // The wheel dial: N E S W points, lit as the sequence lands.
  const cx = x + w / 2, cy = y + 252, rad = 66;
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
  text(c, s.drawerOpen ? '✓ OPEN' : 'turn N → E → S', cx, y + 356, 17, s.drawerOpen ? '#a8e69a' : INK, 'center');
  // Keyhole plate + hanging keys.
  rr(c, cx - 22, y + 372, 44, 30, 8); c.fillStyle = '#141d2c'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
  circ(c, cx, y + 384, 6); c.fillStyle = GOLD_HI; c.fill();
  c.fillRect(cx - 3, y + 384, 6, 12);
}

function drawWindRose(c, s) {
  const cx = 535, cy = 584;
  c.save();
  c.translate(cx, cy); c.scale(1, 0.42);
  circ(c, 0, 0, 72); c.fillStyle = 'rgba(20,26,40,0.85)'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
  circ(c, 0, 0, 54); c.strokeStyle = 'rgba(232,182,76,0.55)'; c.lineWidth = 3; c.stroke();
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
  text(c, 'N', cx, cy - 40, 19, GOLD_HI, 'center');
  text(c, 'E', cx + 58, cy - 18, 19, GOLD_HI, 'center');
  text(c, 'S', cx, cy + 40, 19, GOLD_HI, 'center');
  void s;
}

function drawShelfAndDesk(c, s, t) {
  // Signal-bottle shelf.
  const sx = 248, sy = 148;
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
    rr(c, 486, sy + 82 - i * 15, 44 - i * 4, 13, 3); c.fill();
    c.fillStyle = 'rgba(255,240,200,0.7)'; c.fillRect(490, sy + 86 - i * 15, 20, 3);
  }
  // Keeper's desk with drawer, lamp, chart, mug, candle.
  const dx = 238, dy = 438;
  c.fillStyle = WOOD_D; c.fillRect(dx, dy + 86, 16, 66); c.fillRect(dx + 232, dy + 86, 16, 66);
  const dg = c.createLinearGradient(dx, dy, dx, dy + 92);
  dg.addColorStop(0, '#8a5a30'); dg.addColorStop(1, '#5e3c1e');
  c.fillStyle = dg; rr(c, dx - 10, dy, 268, 92, 8); c.fill();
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
  const kx = 292, ky = 72;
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
  c.fillStyle = '#dcc491'; rr(c, 448, 286, 76, 96, 4); c.fill();
  c.strokeStyle = '#7c94b8'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(456, 360); c.bezierCurveTo(478, 320, 492, 344, 516, 306); c.stroke();
  circ(c, 508, 316, 6); c.strokeStyle = '#b84a4a'; c.stroke();
  text(c, 'HARBOUR', 486, 300, 11, '#5e4a24', 'center');
}

function drawSafe(c, s, t) {
  const x = 534, y = 196, w = 104, h = 142;
  text(c, 'LOCK II', x + w / 2, y - 30, 18, GOLD_HI, 'center');
  text(c, 'WALL SAFE', x + w / 2, y - 10, 14, INK, 'center');
  c.fillStyle = '#141c2a'; rr(c, x - 8, y - 4, w + 16, h + 12, 12); c.fill();
  if (s.safeOpen) {
    const gg = c.createRadialGradient(x + w / 2, y + h / 2, 8, x + w / 2, y + h / 2, 120);
    gg.addColorStop(0, 'rgba(110,255,160,0.55)'); gg.addColorStop(1, 'rgba(110,255,160,0)');
    c.fillStyle = gg; c.fillRect(x - 60, y - 50, w + 120, h + 110);
    c.fillStyle = '#0e2e1c'; rr(c, x, y, w, h, 10); c.fill();
    drawGearIcon(c, x + 32, y + 48, 21, GOLD);
    drawHammerIcon(c, x + 70, y + 98, 0.8);
    text(c, '✓ OPEN', x + w / 2, y + h + 26, 17, '#a8e69a', 'center');
    // Door swung aside.
    c.fillStyle = '#46586e'; rr(c, x + w + 6, y + 8, 34, h - 16, 8); c.fill();
    c.strokeStyle = '#141c2a'; c.lineWidth = 3; c.stroke();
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
  c.fillStyle = WOOD_D; c.fillRect(560, 58, 446, 30);
  c.fillStyle = WOOD; c.fillRect(560, 58, 446, 10);
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2;
  for (let i = 0; i < 7; i++) line(c, 590 + i * 62, 62, 606 + i * 62, 84);
  text(c, 'LOCK III · THE NINTH BELL', 782, 40, 19, GOLD_HI, 'center');
  // Swing: gentle sway always, full swing once struck.
  const amp = s.escaped ? 0.30 : s.chainReady ? 0.07 : 0.025;
  const ang = Math.sin(t * (s.escaped ? 0.0028 : 0.0012)) * amp;
  const px = 796, py = 88;
  c.save();
  c.translate(px, py); c.rotate(ang);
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
  circ(c, Math.sin(t * 0.003) * (s.escaped ? 46 : 8), 292, 15);
  c.fillStyle = '#5e3c1e'; c.fill();
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 3; c.stroke();
  // Highlight sweep.
  c.fillStyle = 'rgba(255,250,220,0.20)';
  c.beginPath();
  c.moveTo(-52, 70); c.bezierCurveTo(-74, 140, -76, 210, -84, 268);
  c.lineTo(-52, 268); c.bezierCurveTo(-46, 190, -40, 120, -30, 76);
  c.closePath(); c.fill();
  c.restore();
  if (s.escaped) {
    // Sound rings rolling out over the harbour.
    for (let i = 0; i < 3; i++) {
      const ph = ((t * 0.00035) + i / 3) % 1;
      circ(c, px, 300, 90 + ph * 210);
      c.strokeStyle = `rgba(255,226,154,${0.5 * (1 - ph)})`;
      c.lineWidth = 5; c.stroke();
    }
  }
  // Chain from bell crown down to the winch, taut when ready.
  c.strokeStyle = '#20242c'; c.lineWidth = 7;
  c.beginPath();
  c.moveTo(px - 60, 150);
  c.quadraticCurveTo(660, s.chainReady || s.escaped ? 300 : 340, 656, 452);
  c.stroke();
  c.strokeStyle = 'rgba(200,212,224,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(px - 63, 150); c.quadraticCurveTo(657, 302, 653, 452); c.stroke();
  // Winch frame + drum + gear.
  const wx = 606, wy = 452;
  c.fillStyle = WOOD_D;
  c.fillRect(wx, wy + 34, 16, 104); c.fillRect(wx + 118, wy + 34, 16, 104);
  c.fillRect(wx - 8, wy + 128, 150, 16);
  circ(c, wx + 66, wy + 62, 44); c.fillStyle = '#5e3c1e'; c.fill();
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 5; c.stroke();
  c.strokeStyle = '#d9b878'; c.lineWidth = 4;
  for (let i = 0; i < 5; i++) { circ(c, wx + 66, wy + 62, 12 + i * 8); c.stroke(); }
  if (s.gearFitted) {
    drawGearIcon(c, wx + 66, wy + 62, 52, GOLD);
    text(c, 'GEAR FITTED', wx + 66, wy + 162, 15, '#a8e69a', 'center');
  } else {
    circ(c, wx + 66, wy + 62, 15); c.fillStyle = '#141c2a'; c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
    text(c, 'gear missing', wx + 66, wy + 162, 14, INK, 'center', 600, 'Verdana, sans-serif');
  }
  text(c, 'WINCH', wx + 66, wy + 4, 16, GOLD_HI, 'center');
  // Pull chain hanging by the winch, with a handle ring.
  const pull = s.chainInput.length;
  c.strokeStyle = '#20242c'; c.lineWidth = 6;
  line(c, wx + 152, wy + 10, wx + 152, wy + 96 + pull * 10);
  circ(c, wx + 152, wy + 112 + pull * 10, 15);
  c.strokeStyle = GOLD; c.lineWidth = 6; c.stroke();
  text(c, 'CHAIN', wx + 152, wy - 8, 14, GOLD_HI, 'center');
  text(c, s.chainReady ? 'ready — strike!' : 'tap, tap, hold', wx + 152, wy + 146, 13, INK, 'center', 600, 'Verdana, sans-serif');
  // Chain progress pips.
  ['short', 'short', 'long'].forEach((k, i) => {
    const done = s.chainInput.length > i || s.chainReady || s.escaped;
    circ(c, wx + 128 + i * 24, wy + 166, 8);
    c.fillStyle = done ? '#57d98a' : '#26324a'; c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
  });
  // Barrel, crate, rope coil, lantern post — harbour clutter.
  c.fillStyle = '#6e4822'; rr(c, 896, 512, 62, 92, 14); c.fill();
  c.strokeStyle = '#2a1a0c'; c.lineWidth = 3; c.stroke();
  for (const yy of [532, 562, 590]) line(c, 898, yy, 956, yy);
  c.fillStyle = '#7c5a30'; rr(c, 830, 552, 66, 52, 5); c.fill();
  c.strokeStyle = '#3a2410'; c.stroke();
  line(c, 830, 552, 896, 604); line(c, 896, 552, 830, 604);
  c.strokeStyle = '#d9b878'; c.lineWidth = 5;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(438, 602 - i * 7, 38 - i * 7, 12 - i * 2, 0, 0, Math.PI * 2); c.stroke(); }
  // Cat asleep on the crate, tail twitching.
  c.fillStyle = '#2e3444';
  c.beginPath(); c.ellipse(862, 544, 26, 13, 0, 0, Math.PI * 2); c.fill();
  circ(c, 886, 536, 11); c.fill();
  c.beginPath(); c.moveTo(878, 528); c.lineTo(880, 516); c.lineTo(888, 526); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(888, 526); c.lineTo(894, 516); c.lineTo(896, 528); c.closePath(); c.fill();
  c.strokeStyle = '#2e3444'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(838, 548);
  c.quadraticCurveTo(818, 536 + Math.sin(t * 0.004) * 6, 822, 520); c.stroke();
  text(c, 'Moth, the tower cat', 862, 620, 12, 'rgba(243,229,195,0.75)', 'center', 600, 'Verdana, sans-serif');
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
export function drawGearIcon(c, x, y, r, color = GOLD) {
  c.save(); c.translate(x, y);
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

function drawPanel(c, s) {
  const x = PANEL_X;
  const g = c.createLinearGradient(x, 0, W, 0);
  g.addColorStop(0, '#1a2233'); g.addColorStop(1, '#121826');
  c.fillStyle = g; c.fillRect(x, 0, W - x, BAR_Y);
  c.strokeStyle = GOLD; c.lineWidth = 3; line(c, x + 2, 0, x + 2, BAR_Y);
  text(c, 'THE NINTH', x + 137, 44, 37, GOLD_HI, 'center');
  text(c, 'BELL', x + 137, 84, 37, GOLD_HI, 'center');
  text(c, '3 locks · 1 room · escape before dawn', x + 137, 116, 12.5, INK, 'center', 600, 'Verdana, sans-serif');
  // Lock tracker: difficulty ramp I -> II -> III, readable at a glance.
  const locks = [
    ['I', 'Wheel Door', 'wind-rose N-E-S', s.drawerOpen],
    ['II', 'Wall Safe', 'bottles → keypad', s.safeOpen],
    ['III', 'Bell Gear', 'gear · chain · strike', s.escaped],
  ];
  locks.forEach(([num, name, sub, done], i) => {
    const y = 142 + i * 62;
    const active = !done && lockStage(s) === i;
    rr(c, x + 18, y, 238, 52, 10);
    c.fillStyle = done ? '#1e4426' : active ? '#4a3a16' : '#202a3e'; c.fill();
    c.strokeStyle = done ? '#57d98a' : active ? GOLD : '#3a4a61'; c.lineWidth = active ? 3.5 : 2; c.stroke();
    circ(c, x + 48, y + 26, 19);
    c.fillStyle = done ? '#57d98a' : active ? GOLD : '#31405a'; c.fill();
    text(c, done ? '✓' : num, x + 48, y + 27, done ? 20 : 16, '#141c2a', 'center');
    text(c, `Lock ${num} — ${name}`, x + 78, y + 18, 16.5, INK, 'left');
    text(c, sub, x + 78, y + 38, 12.5, 'rgba(243,229,195,0.75)', 'left', 600, 'Verdana, sans-serif');
  });
  // Timer + mistakes.
  text(c, `⏱ ${formatTime(s.escaped && s.escapeTime !== null ? s.escapeTime : s.elapsed)}`, x + 66, 348, 21, INK, 'center', 700, 'Verdana, sans-serif');
  text(c, `locks ${locksSolved(s)}/3`, x + 196, 348, 17, GOLD_HI, 'center', 700, 'Verdana, sans-serif');
  // Named clue log.
  text(c, 'CLUE LOG', x + 137, 382, 16, GOLD_HI, 'center');
  c.strokeStyle = 'rgba(232,182,76,0.5)'; c.lineWidth = 2;
  line(c, x + 28, 396, x + 246, 396);
  s.log.slice(-5).forEach((entry, i) => {
    const y = 418 + i * 36;
    c.fillStyle = GOLD; circ(c, x + 30, y, 3.5); c.fill();
    wrapText(c, entry, x + 42, y, 212, 13.5, INK);
  });
  // Controls footer.
  text(c, `examined ${s.examined.length}/7 · click the room`, x + 137, 588, 12.5, 'rgba(243,229,195,0.85)', 'center', 600, 'Verdana, sans-serif');
  text(c, 'click objects · H hint · R restart', x + 137, 606, 12.5, 'rgba(243,229,195,0.7)', 'center', 600, 'Verdana, sans-serif');
  text(c, 'keys 0-9 work the keypad', x + 137, 624, 12.5, 'rgba(243,229,195,0.7)', 'center', 600, 'Verdana, sans-serif');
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
  text(c, 'INVENTORY', 74, BAR_Y + 24, 15, GOLD_HI, 'center');
  text(c, 'of finds', 74, BAR_Y + 46, 12, 'rgba(243,229,195,0.7)', 'center', 600, 'Verdana, sans-serif');
  const order = ['key', 'note', 'lamp', 'gear', 'hammer'];
  order.forEach((item, i) => {
    const x = 150 + i * 118, y = BAR_Y + 10;
    const has = s.inventory.includes(item);
    const sel = s.selected === item;
    rr(c, x, y, 106, 66, 10);
    c.fillStyle = sel ? '#4a3a16' : has ? '#26324a' : '#1a2233'; c.fill();
    c.strokeStyle = sel ? GOLD_HI : has ? GOLD : '#33415c'; c.lineWidth = sel ? 4 : 2.5; c.stroke();
    if (has) {
      drawItemIcon(c, item, x + 53, y + 26);
      text(c, ITEMS[item].name, x + 53, y + 58, 12, INK, 'center', 700, 'Verdana, sans-serif');
    } else {
      text(c, '?', x + 53, y + 28, 26, 'rgba(243,229,195,0.35)', 'center');
      text(c, 'not found', x + 53, y + 56, 11.5, 'rgba(243,229,195,0.4)', 'center', 600, 'Verdana, sans-serif');
    }
  });
  // Message strip on the right of the bar.
  wrapText(c, s.message, 762, BAR_Y + 26, 496, 15, '#ffe9b8');
}

function drawSafeCloseup(c, s, t) {
  // Dim the room, bring the safe and bottles close (The Room style).
  c.fillStyle = 'rgba(6,10,18,0.72)';
  c.fillRect(0, 0, PANEL_X, BAR_Y);
  const x = 250, y = 92, w = 500, h = 470;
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

function drawEscaped(c, s) {
  if (!s.escaped) return;
  const x = 196, y = 470;
  rr(c, x, y, 560, 104, 16);
  c.fillStyle = 'rgba(20,26,40,0.88)'; c.fill();
  c.strokeStyle = GOLD_HI; c.lineWidth = 4; c.stroke();
  text(c, 'ESCAPED — THE NINTH BELL SPOKE', x + 280, y + 34, 27, GOLD_HI, 'center');
  text(c, `out in ${formatTime(s.escapeTime ?? s.elapsed)} · ${s.mistakes} mistakes · grade ${s.grade ?? ''}`,
    x + 280, y + 68, 16, INK, 'center', 600, 'Verdana, sans-serif');
  text(c, 'press R to be locked in again', x + 280, y + 90, 13, 'rgba(243,229,195,0.75)', 'center', 600, 'Verdana, sans-serif');
}

export function draw(c, s, t = 0) {
  c.clearRect(0, 0, W, H);
  drawWall(c, s, t);
  drawWindow(c, s, t);
  drawDoor(c, s);
  drawWindRose(c, s);
  drawShelfAndDesk(c, s, t);
  drawSafe(c, s, t);
  drawBellAndWinch(c, s, t);
  drawPanel(c, s);
  drawInventory(c, s);
  if (s.focus === 'safe' && !s.safeOpen) drawSafeCloseup(c, s, t);
  if (s.focus === 'note') drawJournal(c, s);
  drawEscaped(c, s);
}

// Clickable regions, in canvas coordinates. Order matters: first hit wins.
export function hotspots(s) {
  const spots = [];
  if (s.focus === 'safe' && !s.safeOpen) {
    const x = 250, y = 92;
    spots.push({ id: 'close', x: x + 500 - 48, y: y + 8, w: 40, h: 40 });
    const kx = x + 150, ky = y + 238;
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✓'].forEach((d, i) => {
      spots.push({ id: `key:${d}`, x: kx + (i % 3) * 62, y: ky + 38 + Math.floor(i / 3) * 42, w: 54, h: 36 });
    });
    digitsBottles(spots, x + 92, y + 84, 86, 52, 98);
    spots.push({ id: 'close', x: 0, y: 0, w: PANEL_X, h: BAR_Y });
    return spots;
  }
  if (s.focus === 'note') {
    spots.push({ id: 'close', x: 218 + 570 - 48, y: 96 + 8, w: 40, h: 40 });
    spots.push({ id: 'close', x: 0, y: 0, w: PANEL_X, h: BAR_Y });
    return spots;
  }
  spots.push({ id: 'examine:cat', x: 812, y: 508, w: 96, h: 52 });
  spots.push({ id: 'examine:clock', x: 252, y: 32, w: 84, h: 84 });
  spots.push({ id: 'examine:map', x: 444, y: 282, w: 84, h: 104 });
  spots.push({ id: 'examine:books', x: 482, y: 196, w: 52, h: 66 });
  spots.push({ id: 'examine:barrel', x: 892, y: 508, w: 70, h: 100 });
  spots.push({ id: 'examine:chart', x: 292, y: 406, w: 126, h: 40 });
  spots.push({ id: 'examine:telescope', x: 690, y: 322, w: 96, h: 44 });
  // Wheel dial compass points.
  const cx = 122, cy = 380;
  spots.push({ id: 'wheel:N', x: cx - 20, y: cy - 88, w: 40, h: 40 });
  spots.push({ id: 'wheel:E', x: cx + 48, y: cy - 20, w: 40, h: 40 });
  spots.push({ id: 'wheel:S', x: cx - 20, y: cy + 48, w: 40, h: 40 });
  spots.push({ id: 'wheel:W', x: cx - 88, y: cy - 20, w: 40, h: 40 });
  spots.push({ id: 'door', x: 34, y: 128, w: 176, h: 412 });
  digitsBottles(spots, 248, 148 + 6, 60, 44, 96);
  spots.push({ id: 'safe', x: 526, y: 188, w: 124, h: 170 });
  spots.push({ id: 'desk', x: 228, y: 400, w: 268, h: 140 });
  spots.push({ id: 'chain', x: 736, y: 440, w: 56, h: 190 });
  spots.push({ id: 'winch', x: 598, y: 452, w: 150, h: 170 });
  spots.push({ id: 'bell', x: 660, y: 120, w: 272, h: 280 });
  spots.push({ id: 'window', x: 648, y: 54, w: 238, h: 300 });
  // Inventory slots.
  ['key', 'note', 'lamp', 'gear', 'hammer'].forEach((item, i) => {
    spots.push({ id: `item:${item}`, x: 150 + i * 118, y: BAR_Y + 10, w: 106, h: 66 });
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

function drawJournal(c, s) {
  c.fillStyle = 'rgba(6,10,18,0.72)';
  c.fillRect(0, 0, PANEL_X, BAR_Y);
  const x = 218, y = 96, w = 570, h = 440;
  rr(c, x, y, w, h, 14);
  c.fillStyle = '#e9d9ae'; c.fill();
  c.strokeStyle = '#8a6a3a'; c.lineWidth = 5; c.stroke();
  c.strokeStyle = 'rgba(138,106,58,0.5)'; c.lineWidth = 2;
  line(c, x + w / 2, y + 18, x + w / 2, y + h - 18);
  text(c, "THE KEEPER'S JOURNAL", x + w / 2, y + 40, 25, '#40260d', 'center');
  const pages = journalPages(s);
  pages.forEach((page, i) => {
    wrapText(c, page, x + 36, y + 92 + i * 82, w - 72, 16, '#4a3418');
  });
  if (!s.safeOpen) {
    text(c, 'more pages are stuck together... open the next lock', x + w / 2, y + h - 34, 14, '#7a6238', 'center', 600, 'Verdana, sans-serif');
  }
  circ(c, x + w - 28, y + 28, 17); c.fillStyle = '#7d3a2e'; c.fill();
  text(c, '✕', x + w - 28, y + 29, 16, '#fff', 'center', 700, 'Verdana, sans-serif');
}
