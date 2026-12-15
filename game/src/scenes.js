// Twinlight Atelier — six procedural scenes, each painted twice.
// Every scene is ONE draw function plus an alteration set: draw(ctx, alt)
// renders the original when alt is empty and the twin when alt holds the
// indices of the declared differences. Because both pictures come from the
// same code path, they can only differ where a declared difference says so —
// the ?selftest=1 pixel diff in main.js proves it scene by scene.
//
// Scene space is 560x420 logical units. A difference is {x, y, r, label}:
// the click target, the ring, and the radius the self-test allows changed
// pixels inside.

export const SCENE_W = 560;
export const SCENE_H = 420;

// Deterministic scatter (stars, snow, plankton): same seed, same picture,
// so decoration never becomes an accidental difference.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}
function circ(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function ring(ctx, x, y, r, color, w = 3) {
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}
function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
}
function rrect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function tri(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
  ctx.closePath(); ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, w = 3) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function ell(ctx, x, y, rx, ry, color, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
}
function text(ctx, str, x, y, size, color, align = 'center') {
  ctx.fillStyle = color;
  ctx.font = `${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function cloud(ctx, x, y, s, color) {
  ell(ctx, x, y, 34 * s, 15 * s, color);
  ell(ctx, x - 24 * s, y + 5 * s, 24 * s, 12 * s, color);
  ell(ctx, x + 26 * s, y + 5 * s, 26 * s, 12 * s, color);
  ell(ctx, x + 2 * s, y - 9 * s, 24 * s, 14 * s, color);
}
function bird(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, y); ctx.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y);
  ctx.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 11 * s, y);
  ctx.stroke();
}
function lamp(ctx, x, y, glow) {
  line(ctx, x, y, x, y + 46, '#2c2438', 4);
  circ(ctx, x, y - 6, 9, glow);
  ring(ctx, x, y - 6, 11, '#2c2438', 2.5);
  tri(ctx, x - 13, y - 14, x + 13, y - 14, x, y - 26, '#2c2438');
}

// ---------------------------------------------------------------- Harbor Dawn
function drawHarbor(ctx, alt) {
  sky(ctx, [[0, '#2e2a5e'], [0.45, '#8a4a7a'], [0.72, '#e8875a'], [1, '#f7c873']]);
  // sun (diff 0: rises and pales in the twin)
  const sunY = alt.has(0) ? 168 : 196;
  circ(ctx, 408, sunY, 46, 'rgba(255,209,102,0.25)');
  circ(ctx, 408, sunY, 34, alt.has(0) ? '#ffe9b8' : '#ffd166');
  cloud(ctx, 110, 70, 1, 'rgba(255,214,190,0.85)');
  cloud(ctx, 300, 48, 0.8, 'rgba(255,196,180,0.7)');
  cloud(ctx, 492, 96, 0.7, 'rgba(255,214,190,0.75)');
  bird(ctx, 180, 110, 1, '#3a2c50'); bird(ctx, 228, 88, 0.8, '#3a2c50');
  if (!alt.has(1)) bird(ctx, 140, 140, 0.9, '#3a2c50'); // diff 1: a gull vanishes
  // distant headland + lighthouse
  tri(ctx, 0, 262, 150, 196, 240, 262, '#4a3566');
  rect(ctx, 96, 168, 16, 52, '#f4ead8');
  rect(ctx, 96, 182, 16, 10, '#c94f4f'); rect(ctx, 96, 200, 16, 10, '#c94f4f');
  tri(ctx, 92, 168, 116, 168, 104, 152, '#33264a');
  circ(ctx, 104, 162, 5, '#ffe9a3');
  // sea
  const sea = ctx.createLinearGradient(0, 262, 0, 420);
  sea.addColorStop(0, '#7a4a72'); sea.addColorStop(1, '#2c2a5e');
  ctx.fillStyle = sea; ctx.fillRect(0, 262, SCENE_W, 158);
  const r = rng(41);
  for (let i = 0; i < 46; i++) {
    const x = r() * 540 + 10, y = 272 + r() * 138, w = 12 + r() * 30;
    line(ctx, x, y, x + w, y, 'rgba(255,205,150,0.35)', 2.5);
  }
  for (let i = 0; i < 9; i++) {
    const y = 272 + i * 16, w = 26 + i * 7;
    line(ctx, 408 - w / 2, y, 408 + w / 2, y, 'rgba(255,190,110,0.55)', 3.5);
  }
  // fishing boat
  const bx = 268, by = 318;
  tri(ctx, bx - 58, by, bx + 62, by, bx + 40, by + 26, '#5e3a2e');
  rect(ctx, bx - 58, by - 6, 120, 8, '#7a4a36');
  line(ctx, bx, by - 4, bx, by - 96, '#3a2c28', 4);
  // sail (diff 2: cream sail turns teal)
  tri(ctx, bx + 4, by - 92, bx + 4, by - 12, bx + 52, by - 12,
       alt.has(2) ? '#2a9d8f' : '#f6ecd9');
  tri(ctx, bx - 4, by - 84, bx - 4, by - 12, bx - 40, by - 12, '#e8d9bc');
  // flag (diff 3: pennant missing in the twin)
  if (!alt.has(3)) tri(ctx, bx, by - 96, bx, by - 82, bx + 24, by - 89, '#e4572e');
  circ(ctx, bx - 30, by + 8, 5, '#ffd166'); circ(ctx, bx, by + 10, 5, '#ffd166');
  circ(ctx, bx + 30, by + 8, 5, '#ffd166');
  // quay, crates, barrel
  rect(ctx, 0, 386, SCENE_W, 34, '#3a2c44');
  rect(ctx, 36, 352, 40, 34, '#8a5a36'); rect(ctx, 82, 360, 34, 26, '#a06a3e');
  line(ctx, 36, 352, 76, 386, '#6e4526', 3); line(ctx, 76, 352, 36, 386, '#6e4526', 3);
  // barrel (diff 4: gains a red band)
  rrect(ctx, 470, 350, 34, 38, 6, '#7a4a36');
  rect(ctx, 470, 358, 34, 5, '#4a3226'); rect(ctx, 470, 374, 34, 5, '#4a3226');
  if (alt.has(4)) rect(ctx, 470, 365, 34, 7, '#c94f4f');
  lamp(ctx, 150, 344, '#ffe9a3');
}

// ---------------------------------------------------------------- Market Lane
function drawMarket(ctx, alt) {
  sky(ctx, [[0, '#f7d9a0'], [0.6, '#f2b879'], [1, '#e08a5a']]);
  circ(ctx, 70, 62, 30, '#fff3c4');
  const roofs = [[0, 150, '#b5533c'], [110, 128, '#9c4636'], [230, 142, '#b5533c'],
                 [350, 122, '#8f4034'], [460, 140, '#b5533c']];
  for (const [x, y, c] of roofs) {
    rect(ctx, x, y, 120, 190, '#e8c39a');
    tri(ctx, x - 8, y, x + 128, y, x + 60, y - 44, c);
  }
  const r = rng(7);
  for (let i = 0; i < 14; i++) {
    const x = 18 + (i % 7) * 78, y = 176 + Math.floor(i / 7) * 62;
    rrect(ctx, x, y, 26, 34, 3, r() > 0.5 ? '#5e4632' : '#7a5a40');
    line(ctx, x + 13, y, x + 13, y + 34, '#e8c39a', 2);
  }
  rect(ctx, 0, 336, SCENE_W, 84, '#9c6a4a');
  for (let x = 0; x < SCENE_W; x += 46) line(ctx, x, 336, x - 18, 420, 'rgba(90,55,35,0.5)', 3);
  const stall = (x, awning, goods) => {
    rect(ctx, x, 292, 118, 52, '#7a4a30');
    line(ctx, x + 6, 292, x + 6, 244, '#5e3a26', 5);
    line(ctx, x + 112, 292, x + 112, 244, '#5e3a26', 5);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f6ecd9' : awning;
      ctx.beginPath();
      ctx.moveTo(x - 4 + i * 21, 246); ctx.lineTo(x + 17 + i * 21, 246);
      ctx.lineTo(x + 12 + i * 21, 222); ctx.lineTo(x + 1 + i * 21, 222);
      ctx.closePath(); ctx.fill();
    }
    goods(x);
  };
  stall(28, '#c94f4f', (x) => {
    const cols = ['#e4572e', '#f2a03d', '#c94f4f', '#8fbf4d'];
    for (let i = 0; i < 12; i++)
      circ(ctx, x + 16 + (i % 6) * 17, 282 - Math.floor(i / 6) * 13, 8, cols[i % 4]);
  });
  // middle stall awning (diff 0: green becomes purple)
  stall(222, alt.has(0) ? '#7a4a9e' : '#3f7d4e', (x) => {
    for (let i = 0; i < 4; i++) ell(ctx, x + 22 + i * 26, 284, 13, 8, '#d99a52');
    for (let i = 0; i < 3; i++) rrect(ctx, x + 30 + i * 28, 258, 14, 18, 3, '#b5533c');
  });
  stall(416, '#2a6d8f', (x) => {
    const cols = ['#e4578e', '#f2d03d', '#9e6dd8', '#e4572e'];
    for (let i = 0; i < 8; i++) {
      const fx = x + 18 + i * 13;
      line(ctx, fx, 292, fx, 268, '#3f7d4e', 2.5);
      circ(ctx, fx, 262, 7, cols[i % 4]); circ(ctx, fx, 262, 2.6, '#fff3c4');
    }
  });
  // hanging sign (diff 1: the fish becomes a star)
  line(ctx, 196, 196, 196, 216, '#4a3226', 3);
  rrect(ctx, 168, 216, 56, 40, 5, '#5e3a26');
  if (alt.has(1)) {
    ctx.fillStyle = '#ffd166'; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 8 : 17;
      const px = 196 + Math.cos(a) * rad, py = 236 + Math.sin(a) * rad;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else {
    ell(ctx, 196, 236, 19, 9, '#f2d03d');
    tri(ctx, 212, 236, 226, 226, 226, 246, '#f2d03d');
    circ(ctx, 186, 233, 2.6, '#4a3226');
  }
  // bunting (diff 2: one flag changes colour)
  ctx.strokeStyle = '#5e3a26'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 96); ctx.quadraticCurveTo(280, 140, 560, 92); ctx.stroke();
  const flagCols = ['#c94f4f', '#f2a03d', '#3f7d4e', '#2a6d8f', '#e4578e'];
  for (let i = 0; i < 11; i++) {
    const t = (i + 0.5) / 11;
    const x = 560 * t, y = 96 + 88 * t * (1 - t) - 4 * t * t + 8;
    tri(ctx, x - 11, y, x + 11, y, x, y + 24,
        (alt.has(2) && i === 5) ? '#ffd166' : flagCols[i % 5]);
  }
  // cat on the crates (diff 3: cat gone in the twin)
  rect(ctx, 352, 356, 44, 34, '#8a5a36');
  if (!alt.has(3)) {
    ell(ctx, 374, 348, 20, 11, '#3a3a44');
    circ(ctx, 392, 340, 9, '#3a3a44');
    tri(ctx, 386, 334, 388, 324, 394, 332, '#3a3a44');
    tri(ctx, 394, 332, 400, 324, 401, 334, '#3a3a44');
    ctx.strokeStyle = '#3a3a44'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(356, 350); ctx.quadraticCurveTo(340, 338, 344, 322); ctx.stroke();
    circ(ctx, 395, 339, 1.8, '#ffd166');
  }
  // chalkboard (diff 4: price changes)
  rrect(ctx, 96, 356, 52, 44, 3, '#2e4038');
  rect(ctx, 96, 356, 52, 6, '#7a4a30');
  text(ctx, alt.has(4) ? '3 for 2' : '2 for 1', 122, 380, 15, '#f6ecd9');
  // lanterns (diff 5: one goes dark)
  for (let i = 0; i < 5; i++) {
    const x = 60 + i * 110, y = 168 + (i % 2) * 10;
    line(ctx, x, y - 22, x, y - 8, '#4a3226', 2);
    circ(ctx, x, y + 4, 11, (alt.has(5) && i === 3) ? '#6e5a4a' : '#ffcf7a');
    ring(ctx, x, y + 4, 11, '#8a5a36', 2);
  }
}

// ------------------------------------------------------- Observatory Garden
function drawObservatory(ctx, alt) {
  sky(ctx, [[0, '#141433'], [0.55, '#2c2a5e'], [1, '#4a3a72']]);
  const r = rng(99);
  for (let i = 0; i < 90; i++)
    circ(ctx, r() * 560, r() * 250, r() * 1.6 + 0.5, 'rgba(255,246,220,0.9)');
  // moon (diff 0: crescent flips)
  circ(ctx, 478, 66, 27, '#f6ecd9');
  circ(ctx, alt.has(0) ? 494 : 462, 58, 23, '#1d1d42');
  // constellation (diff 1: one star missing)
  const stars = [[70, 60], [118, 92], [168, 66], [214, 104], [262, 78]];
  ctx.strokeStyle = 'rgba(200,210,255,0.45)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  stars.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  stars.forEach(([x, y], i) => {
    if (alt.has(1) && i === 2) return;
    circ(ctx, x, y, 4, '#ffe9a3'); ring(ctx, x, y, 8, 'rgba(255,233,163,0.4)', 2);
  });
  // dome + tower
  rect(ctx, 330, 218, 150, 150, '#6e6390');
  ctx.fillStyle = '#8a7fb0';
  ctx.beginPath(); ctx.arc(405, 218, 78, Math.PI, 0); ctx.fill();
  // dome slit + telescope tube (diff 2: slit closes)
  if (!alt.has(2)) {
    ctx.save();
    ctx.beginPath(); ctx.arc(405, 218, 78, Math.PI, 0); ctx.clip();
    ctx.translate(405, 218); ctx.rotate(-0.5);
    rect(ctx, -11, -86, 22, 86, '#241f42');
    ctx.restore();
    line(ctx, 438, 168, 486, 116, '#c9bfe0', 13);
    line(ctx, 438, 168, 486, 116, '#8a7fb0', 7);
  }
  // tower window (diff 3: lit window goes dark)
  rrect(ctx, 386, 262, 38, 52, 16, alt.has(3) ? '#332c52' : '#ffd98a');
  line(ctx, 405, 262, 405, 314, '#6e6390', 3);
  rrect(ctx, 346, 330, 30, 38, 4, '#4a4270');
  // garden
  rect(ctx, 0, 368, SCENE_W, 52, '#24382e');
  ell(ctx, 120, 384, 150, 26, '#2c4638'); ell(ctx, 430, 392, 170, 24, '#2c4638');
  tri(ctx, 250, 420, 310, 420, 292, 368, '#8a7a66');
  tri(ctx, 250, 420, 292, 368, 268, 368, '#9c8a72');
  // lawn telescope (diff 4: swings the other way)
  const tx = 128, ty = 330;
  line(ctx, tx, ty, tx - 22, ty + 40, '#4a4270', 5);
  line(ctx, tx, ty, tx + 22, ty + 40, '#4a4270', 5);
  line(ctx, tx, ty, tx, ty + 42, '#4a4270', 5);
  if (alt.has(4)) line(ctx, tx - 34, ty - 38, tx + 16, ty + 6, '#c9bfe0', 13);
  else line(ctx, tx + 34, ty - 38, tx - 16, ty + 6, '#c9bfe0', 13);
  circ(ctx, tx, ty, 7, '#8a7fb0');
  // hedges + roses (diff 5: a red rose turns white)
  ell(ctx, 66, 356, 62, 24, '#2f5240'); ell(ctx, 520, 360, 58, 22, '#2f5240');
  [[40, 348], [78, 342], [104, 354], [492, 352], [528, 346]].forEach(([x, y], i) =>
    circ(ctx, x, y, 6, (alt.has(5) && i === 1) ? '#f6ecd9' : '#d94f6a'));
  // fireflies (diff 6: one extra)
  [[200, 320], [238, 296], [310, 330], [170, 276]].forEach(([x, y]) => {
    circ(ctx, x, y, 8, 'rgba(255,233,122,0.25)'); circ(ctx, x, y, 3.4, '#ffe97a');
  });
  if (alt.has(6)) {
    circ(ctx, 352, 300, 8, 'rgba(255,233,122,0.25)'); circ(ctx, 352, 300, 3.4, '#ffe97a');
  }
  lamp(ctx, 268, 330, '#ffe9a3');
}

// ------------------------------------------------------------- Alpine Station
function drawAlpine(ctx, alt) {
  sky(ctx, [[0, '#a8c8e8'], [0.6, '#dcebf7'], [1, '#f4f8fc']]);
  circ(ctx, 500, 56, 26, '#fff3c4');
  cloud(ctx, 120, 60, 0.9, 'rgba(255,255,255,0.95)');
  cloud(ctx, 340, 44, 0.7, 'rgba(255,255,255,0.9)');
  const peak = (x, w, h, c) => {
    tri(ctx, x, 300, x + w, 300, x + w / 2, 300 - h, c);
    tri(ctx, x + w / 2 - w * 0.16, 300 - h * 0.68, x + w / 2 + w * 0.16, 300 - h * 0.68,
        x + w / 2, 300 - h, '#ffffff');
  };
  peak(-40, 300, 210, '#7a94b8'); peak(150, 320, 250, '#6482ac'); peak(360, 280, 196, '#7a94b8');
  rect(ctx, 0, 300, SCENE_W, 120, '#eef4fa');
  const pine = (x, y, s) => {
    rect(ctx, x - 3 * s, y - 14 * s, 6 * s, 14 * s, '#5e4230');
    tri(ctx, x - 20 * s, y - 10 * s, x + 20 * s, y - 10 * s, x, y - 48 * s, '#2f5d46');
    tri(ctx, x - 15 * s, y - 34 * s, x + 15 * s, y - 34 * s, x, y - 66 * s, '#38694f');
    tri(ctx, x - 10 * s, y - 54 * s, x + 10 * s, y - 54 * s, x, y - 80 * s, '#2f5d46');
  };
  pine(44, 352, 1); pine(96, 366, 0.8); pine(516, 356, 1.05); pine(468, 372, 0.75);
  // station house
  rect(ctx, 196, 262, 168, 84, '#a06a4a');
  tri(ctx, 182, 262, 378, 262, 280, 210, '#7a4a36');
  line(ctx, 196, 250, 280, 208, '#ffffff', 7); line(ctx, 364, 250, 280, 208, '#ffffff', 7);
  // clock (diff 0: hands move)
  circ(ctx, 280, 246, 17, '#f6ecd9'); ring(ctx, 280, 246, 17, '#4a3226', 3);
  if (alt.has(0)) { line(ctx, 280, 246, 280, 234, '#4a3226', 3); line(ctx, 280, 246, 289, 252, '#4a3226', 3); }
  else { line(ctx, 280, 246, 272, 238, '#4a3226', 3); line(ctx, 280, 246, 280, 233, '#4a3226', 3); }
  // sign (diff 1: station renamed)
  rrect(ctx, 222, 282, 116, 24, 3, '#4a3226');
  text(ctx, alt.has(1) ? 'NORDLYS' : 'ALPENROSE', 280, 295, 15, '#f6ecd9');
  rrect(ctx, 214, 314, 30, 32, 3, '#ffd98a'); rrect(ctx, 316, 314, 30, 32, 3, '#ffd98a');
  rrect(ctx, 264, 310, 32, 36, 3, '#5e3a26'); circ(ctx, 290, 330, 3, '#ffd166');
  // chimney smoke (diff 2: gone)
  rect(ctx, 332, 216, 16, 30, '#8a5a44');
  if (!alt.has(2)) {
    circ(ctx, 340, 204, 9, 'rgba(255,255,255,0.9)');
    circ(ctx, 350, 188, 12, 'rgba(255,255,255,0.8)');
    circ(ctx, 364, 170, 15, 'rgba(255,255,255,0.65)');
  }
  // train
  rect(ctx, 0, 392, SCENE_W, 6, '#6e6e7a');
  for (let x = 8; x < SCENE_W; x += 34) rect(ctx, x, 398, 20, 5, '#8a6a4e');
  const ty = 344;
  rrect(ctx, 388, ty, 118, 44, 7, '#b5533c');
  rrect(ctx, 388, ty - 22, 40, 26, 5, '#9c4636');
  rrect(ctx, 396, ty - 17, 24, 16, 3, '#dcebf7');
  rect(ctx, 478, ty - 16, 14, 18, '#4a3a3a');
  // steam (diff 3: no plume)
  if (!alt.has(3)) {
    circ(ctx, 488, ty - 30, 10, 'rgba(255,255,255,0.95)');
    circ(ctx, 502, ty - 48, 14, 'rgba(255,255,255,0.85)');
  }
  rrect(ctx, 262, ty + 4, 112, 40, 6, '#2a6d8f');
  for (let i = 0; i < 4; i++) rrect(ctx, 274 + i * 26, ty + 12, 18, 16, 3, '#dcebf7');
  // carriage stripe (diff 4: colour)
  rect(ctx, 262, ty + 34, 112, 6, alt.has(4) ? '#ffd166' : '#f6ecd9');
  rrect(ctx, 140, ty + 4, 108, 40, 6, '#3f7d4e');
  for (let i = 0; i < 4; i++) rrect(ctx, 152 + i * 25, ty + 12, 17, 16, 3, '#dcebf7');
  [168, 220, 292, 346, 414, 478].forEach((x) => {
    circ(ctx, x, 390, 11, '#33333e'); circ(ctx, x, 390, 4, '#9c9ca8');
  });
  // snowman (diff 5: scarf colour)
  circ(ctx, 84, 398, 17, '#ffffff'); circ(ctx, 84, 370, 12, '#ffffff'); circ(ctx, 84, 350, 9, '#ffffff');
  circ(ctx, 81, 348, 1.8, '#333333'); circ(ctx, 87, 348, 1.8, '#333333');
  tri(ctx, 84, 351, 84, 355, 96, 353, '#e4572e');
  rect(ctx, 74, 357, 20, 6, alt.has(5) ? '#2a9d8f' : '#c94f4f');
  line(ctx, 74, 368, 56, 356, '#5e4230', 3.5); line(ctx, 94, 368, 112, 354, '#5e4230', 3.5);
  // skis (diff 6: one missing)
  line(ctx, 398, 346, 382, 292, '#c94f4f', 5);
  if (!alt.has(6)) line(ctx, 410, 346, 394, 292, '#2a6d8f', 5);
  // snowfall (diff 7: extra flake cluster)
  const r = rng(5);
  for (let i = 0; i < 40; i++) circ(ctx, r() * 560, r() * 300, 2.2, 'rgba(255,255,255,0.95)');
  if (alt.has(7)) {
    circ(ctx, 150, 120, 4, '#ffffff'); circ(ctx, 166, 134, 3.4, '#ffffff');
    circ(ctx, 138, 140, 3, '#ffffff');
  }
}

// ----------------------------------------------------------------- Coral Reef
function drawReef(ctx, alt) {
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, '#2a7fa8'); g.addColorStop(0.6, '#1d5f86'); g.addColorStop(1, '#123f63');
  ctx.fillStyle = g; ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  ctx.fillStyle = 'rgba(190,235,255,0.13)';
  for (const x of [70, 200, 350, 470]) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 46, 0); ctx.lineTo(x + 110, 420); ctx.lineTo(x + 30, 420);
    ctx.closePath(); ctx.fill();
  }
  const r = rng(23);
  for (let i = 0; i < 34; i++)
    circ(ctx, r() * 560, r() * 380, r() * 1.8 + 0.6, 'rgba(220,245,255,0.5)');
  ell(ctx, 280, 452, 380, 74, '#e8d5a8');
  ell(ctx, 90, 430, 170, 44, '#dfc894'); ell(ctx, 480, 434, 180, 46, '#dfc894');
  const coral = (x, y, c, s = 1) => {
    ctx.strokeStyle = c; ctx.lineCap = 'round';
    const branch = (bx, by, a, len, w) => {
      if (len < 9) { circ(ctx, bx, by, w * 0.75, c); return; }
      const nx = bx + Math.cos(a) * len, ny = by + Math.sin(a) * len;
      ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(nx, ny); ctx.stroke();
      branch(nx, ny, a - 0.45, len * 0.72, w * 0.72);
      branch(nx, ny, a + 0.4, len * 0.72, w * 0.72);
    };
    branch(x, y, -Math.PI / 2, 34 * s, 9 * s);
  };
  coral(66, 404, '#e4578e', 1.15); coral(508, 408, '#f28a4d', 1.05); coral(150, 416, '#b565d8', 0.8);
  // anemone (diff 0: turns green)
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    line(ctx, 430, 398, 430 + Math.cos(a) * 30, 398 + Math.sin(a) * 30,
         alt.has(0) ? '#4dd88a' : '#e4578e', 5);
    circ(ctx, 430 + Math.cos(a) * 32, 398 + Math.sin(a) * 32, 4.5,
         alt.has(0) ? '#8affc0' : '#ffb3cd');
  }
  const weed = (x, h, c) => {
    ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 420);
    ctx.bezierCurveTo(x - 16, 420 - h * 0.4, x + 16, 420 - h * 0.7, x - 6, 420 - h);
    ctx.stroke();
  };
  weed(28, 150, '#2f8f5e'); weed(48, 110, '#3aa86e'); weed(536, 140, '#2f8f5e');
  const fish = (x, y, s, body, fin, flip = 1) => {
    ell(ctx, x, y, 26 * s, 14 * s, body);
    tri(ctx, x - 22 * s * flip, y, x - 40 * s * flip, y - 15 * s, x - 40 * s * flip, y + 15 * s, fin);
    tri(ctx, x - 2 * s, y - 12 * s, x + 10 * s, y - 24 * s, x + 14 * s, y - 10 * s, fin);
    circ(ctx, x + 14 * s * flip, y - 3 * s, 3.4 * s, '#112233');
    circ(ctx, x + 15.4 * s * flip, y - 4.4 * s, 1.3 * s, '#ffffff');
  };
  // clownfish (diff 1: stripes vanish)
  fish(180, 150, 1.1, '#f28a2e', '#e06a1e');
  if (!alt.has(1)) {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(180, 150, 29, 15.5, 0, 0, Math.PI * 2); ctx.clip();
    rect(ctx, 168, 132, 9, 36, '#ffffff'); rect(ctx, 192, 132, 8, 36, '#ffffff');
    ctx.restore();
  }
  fish(330, 104, 0.85, '#f2d03d', '#d9ae1e', -1);
  fish(452, 190, 0.95, '#4da8d8', '#2a7fa8', -1);
  // school (diff 2: one fish missing)
  [[96, 86], [140, 66], [186, 82], [120, 112], [228, 60]].forEach(([x, y], i) => {
    if (!(alt.has(2) && i === 3)) fish(x, y, 0.42, '#bfe3f2', '#7fc4de');
  });
  // turtle (diff 3: shell pattern changes)
  ell(ctx, 300, 268, 52, 34, '#5e8f4e');
  ell(ctx, 300, 264, 42, 26, '#6ea85e');
  if (alt.has(3)) {
    circ(ctx, 282, 256, 9, '#4a7340'); circ(ctx, 312, 272, 9, '#4a7340');
    circ(ctx, 318, 250, 7, '#4a7340');
  } else {
    ring(ctx, 300, 264, 15, '#4a7340', 3.5); ring(ctx, 300, 264, 24, '#4a7340', 3);
  }
  circ(ctx, 360, 258, 14, '#7ab56e'); circ(ctx, 365, 254, 2.6, '#112233');
  ell(ctx, 262, 296, 18, 9, '#7ab56e', 0.6); ell(ctx, 338, 296, 18, 9, '#7ab56e', -0.6);
  ell(ctx, 258, 244, 16, 8, '#7ab56e', -0.6);
  // starfish (diff 4: sixth arm)
  const star = (x, y, arms, c) => {
    ctx.fillStyle = c; ctx.beginPath();
    for (let i = 0; i < arms * 2; i++) {
      const a = -Math.PI / 2 + i * Math.PI / arms, rad = i % 2 ? 11 : 26;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    circ(ctx, x, y, 5, '#fff0d8');
  };
  star(238, 388, alt.has(4) ? 6 : 5, '#f28a4d');
  star(356, 402, 5, '#e4578e');
  // treasure chest (diff 5: lid opens, gold shows)
  rect(ctx, 452, 372, 64, 36, '#7a4a30');
  rect(ctx, 452, 372, 64, 8, '#5e3a26');
  if (alt.has(5)) {
    ctx.save(); ctx.translate(452, 372); ctx.rotate(-0.7);
    rrect(ctx, 0, -18, 64, 18, 8, '#8a5a36'); ctx.restore();
    circ(ctx, 470, 368, 8, '#ffd166'); circ(ctx, 488, 364, 9, '#f2c14e');
    circ(ctx, 504, 368, 8, '#ffd166');
  } else {
    rrect(ctx, 452, 354, 64, 20, 9, '#8a5a36');
  }
  rrect(ctx, 476, 378, 16, 18, 3, '#ffd166'); circ(ctx, 484, 386, 3.4, '#7a4a30');
  // bubbles (diff 6: column gone)
  if (!alt.has(6)) {
    [[206, 116], [214, 92], [204, 66], [216, 42]].forEach(([x, y], i) =>
      ring(ctx, x, y, 5 + i * 1.6, 'rgba(220,245,255,0.85)', 2));
  }
  // jellyfish (diff 7: turns blue)
  const jx = 492, jy = 84;
  ctx.fillStyle = alt.has(7) ? 'rgba(110,180,255,0.75)' : 'rgba(255,150,200,0.75)';
  ctx.beginPath(); ctx.arc(jx, jy, 26, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = alt.has(7) ? 'rgba(110,180,255,0.8)' : 'rgba(255,150,200,0.8)';
  ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(jx + i * 10, jy + 2);
    ctx.bezierCurveTo(jx + i * 10 - 8, jy + 22, jx + i * 10 + 8, jy + 36, jx + i * 10, jy + 54);
    ctx.stroke();
  }
  circ(ctx, jx - 8, jy - 12, 3, 'rgba(255,255,255,0.8)');
  // crab (diff 8: a claw missing)
  ell(ctx, 120, 392, 22, 14, '#d94f3d');
  line(ctx, 112, 384, 112, 378, '#d94f3d', 3); line(ctx, 128, 384, 128, 378, '#d94f3d', 3);
  circ(ctx, 112, 378, 4, '#112233'); circ(ctx, 128, 378, 4, '#112233');
  circ(ctx, 92, 376, 11, '#e4572e');
  if (!alt.has(8)) circ(ctx, 148, 376, 11, '#e4572e');
  for (let i = 0; i < 3; i++) {
    line(ctx, 102, 398 + i * 5, 84, 404 + i * 5, '#d94f3d', 3.5);
    line(ctx, 138, 398 + i * 5, 156, 404 + i * 5, '#d94f3d', 3.5);
  }
}

// ----------------------------------------------------------- Clockwork Library
function drawLibrary(ctx, alt) {
  sky(ctx, [[0, '#2c2138'], [1, '#453154']]);
  rect(ctx, 0, 356, SCENE_W, 64, '#4a3226');
  for (let x = 0; x < SCENE_W; x += 56)
    line(ctx, x, 356, x - 26, 420, 'rgba(30,18,12,0.55)', 3);
  const shelf = (x, y, w, seed) => {
    rect(ctx, x, y, w, 96, '#5e4030');
    rect(ctx, x + 6, y + 6, w - 12, 84, '#3a2a20');
    const r = rng(seed);
    const cols = ['#b5533c', '#2a6d8f', '#3f7d4e', '#c99a3d', '#7a4a9e', '#d96a4d', '#4d8f8a'];
    for (const rowY of [y + 12, y + 52]) {
      let bx = x + 10;
      while (bx < x + w - 22) {
        const bw = 9 + r() * 8, bh = 28 + r() * 8;
        rect(ctx, bx, rowY + 36 - bh, bw, bh, cols[Math.floor(r() * cols.length)]);
        rect(ctx, bx + 2, rowY + 36 - bh + 4, bw - 4, 2.4, 'rgba(246,236,217,0.75)');
        bx += bw + 2.5;
      }
      rect(ctx, x + 6, rowY + 36, w - 12, 5, '#5e4030');
    }
  };
  shelf(18, 60, 150, 11); shelf(392, 60, 150, 29);
  shelf(18, 196, 150, 47); shelf(392, 196, 150, 63);
  // arched window (diff 0: moon becomes a sun)
  ctx.fillStyle = '#1d1d42';
  ctx.beginPath();
  ctx.moveTo(226, 240); ctx.lineTo(226, 110);
  ctx.arc(280, 110, 54, Math.PI, 0);
  ctx.lineTo(334, 240); ctx.closePath(); ctx.fill();
  const r = rng(3);
  for (let i = 0; i < 26; i++)
    circ(ctx, 236 + r() * 88, 66 + r() * 160, 1.5, 'rgba(255,246,220,0.9)');
  if (alt.has(0)) {
    circ(ctx, 280, 116, 22, '#ffd166');
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      line(ctx, 280 + Math.cos(a) * 28, 116 + Math.sin(a) * 28,
           280 + Math.cos(a) * 38, 116 + Math.sin(a) * 38, '#ffd166', 4);
    }
  } else {
    circ(ctx, 296, 110, 19, '#f6ecd9'); circ(ctx, 286, 104, 16, '#1d1d42');
  }
  ctx.strokeStyle = '#8a6a4e'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(226, 240); ctx.lineTo(226, 110);
  ctx.arc(280, 110, 54, Math.PI, 0);
  ctx.lineTo(334, 240); ctx.stroke();
  line(ctx, 280, 58, 280, 240, '#8a6a4e', 4);
  line(ctx, 226, 168, 334, 168, '#8a6a4e', 4);
  // great clock (diff 1: hands move)
  circ(ctx, 280, 292, 40, '#f6ecd9'); ring(ctx, 280, 292, 40, '#8a6a4e', 7);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    line(ctx, 280 + Math.cos(a) * 30, 292 + Math.sin(a) * 30,
         280 + Math.cos(a) * 35, 292 + Math.sin(a) * 35, '#4a3226', 3);
  }
  if (alt.has(1)) {
    line(ctx, 280, 292, 280, 264, '#4a3226', 4.5);
    line(ctx, 280, 292, 300, 292, '#4a3226', 4.5);
  } else {
    line(ctx, 280, 292, 264, 274, '#4a3226', 4.5);
    line(ctx, 280, 292, 280, 262, '#4a3226', 4.5);
  }
  circ(ctx, 280, 292, 4.5, '#b5533c');
  // gears (diff 2: one vanishes)
  const gear = (x, y, rad, c) => {
    ctx.fillStyle = c;
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(i * Math.PI / 4);
      ctx.fillRect(-rad * 0.16, -rad * 1.18, rad * 0.32, rad * 0.42);
      ctx.restore();
    }
    circ(ctx, x, y, rad, c); circ(ctx, x, y, rad * 0.42, '#453154');
  };
  gear(196, 120, 24, '#c99a3d');
  if (!alt.has(2)) gear(238, 84, 16, '#a87f34');
  gear(368, 128, 20, '#c99a3d');
  // ladder (diff 3: a rung missing)
  line(ctx, 448, 356, 428, 196, '#8a6a4e', 6);
  line(ctx, 492, 356, 472, 196, '#8a6a4e', 6);
  for (let i = 0; i < 6; i++) {
    if (alt.has(3) && i === 2) continue;
    const t = i / 5;
    line(ctx, 448 - 20 * t, 340 - 128 * t, 492 - 20 * t, 340 - 128 * t, '#a87f5a', 5);
  }
  // reading table + lamp (diff 4: shade colour)
  rect(ctx, 96, 330, 130, 10, '#5e4030');
  rect(ctx, 106, 340, 10, 40, '#4a3226'); rect(ctx, 206, 340, 10, 40, '#4a3226');
  line(ctx, 140, 330, 140, 292, '#33333e', 5);
  tri(ctx, 116, 292, 164, 292, 152, 264, alt.has(4) ? '#b5533c' : '#2f7d5e');
  tri(ctx, 116, 292, 128, 264, 152, 264, alt.has(4) ? '#b5533c' : '#2f7d5e');
  circ(ctx, 140, 296, 26, 'rgba(255,217,138,0.28)');
  // open book (diff 5: text lines vanish)
  ctx.fillStyle = '#f6ecd9';
  ctx.beginPath();
  ctx.moveTo(186, 330); ctx.quadraticCurveTo(200, 320, 214, 328);
  ctx.quadraticCurveTo(228, 320, 242, 330); ctx.lineTo(242, 314);
  ctx.quadraticCurveTo(228, 306, 214, 313); ctx.quadraticCurveTo(200, 306, 186, 314);
  ctx.closePath(); ctx.fill();
  if (!alt.has(5)) {
    for (let i = 0; i < 3; i++) {
      line(ctx, 192, 316 + i * 5, 208, 314 + i * 5, '#9c8a72', 1.8);
      line(ctx, 220, 314 + i * 5, 236, 316 + i * 5, '#9c8a72', 1.8);
    }
  }
  // globe (diff 6: continents move)
  circ(ctx, 478, 322, 30, '#2a6d8f');
  if (alt.has(6)) {
    ell(ctx, 466, 312, 13, 9, '#3f9d5e', 0.4); ell(ctx, 492, 334, 11, 8, '#3f9d5e', -0.3);
  } else {
    ell(ctx, 470, 308, 10, 13, '#3f9d5e', 0.3); ell(ctx, 490, 330, 13, 9, '#3f9d5e', -0.4);
    circ(ctx, 462, 334, 6, '#3f9d5e');
  }
  ring(ctx, 478, 322, 30, '#8a6a4e', 3);
  line(ctx, 478, 352, 478, 368, '#8a6a4e', 5);
  tri(ctx, 458, 380, 498, 380, 478, 366, '#8a6a4e');
  // owl (diff 7: falls asleep)
  ell(ctx, 92, 178, 17, 21, '#8a6a4e');
  circ(ctx, 92, 160, 14, '#a87f5a');
  tri(ctx, 80, 150, 84, 138, 90, 148, '#8a6a4e');
  tri(ctx, 104, 150, 100, 138, 94, 148, '#8a6a4e');
  if (alt.has(7)) {
    line(ctx, 82, 160, 90, 160, '#3a2a20', 2.6);
    line(ctx, 94, 160, 102, 160, '#3a2a20', 2.6);
  } else {
    circ(ctx, 86, 160, 4.6, '#ffffff'); circ(ctx, 98, 160, 4.6, '#ffffff');
    circ(ctx, 86, 160, 2.4, '#222222'); circ(ctx, 98, 160, 2.4, '#222222');
  }
  tri(ctx, 88, 166, 96, 166, 92, 172, '#e4a13d');
  ell(ctx, 92, 184, 10, 13, '#c9a876');
  // candle (diff 8: flame out)
  rect(ctx, 352, 318, 14, 34, '#f6ecd9');
  rect(ctx, 346, 350, 26, 6, '#8a6a4e');
  if (!alt.has(8)) {
    circ(ctx, 359, 308, 22, 'rgba(255,184,77,0.22)');
    ell(ctx, 359, 306, 6, 11, '#ffb84d');
    ell(ctx, 359, 309, 3, 6, '#ffe9a3');
  }
  // stacked books (diff 9: top book colour)
  rect(ctx, 36, 372, 64, 14, '#2a6d8f');
  rect(ctx, 42, 358, 54, 14, '#b5533c');
  rect(ctx, 48, 344, 44, 14, alt.has(9) ? '#7a4a9e' : '#3f7d4e');
  rect(ctx, 52, 348, 36, 2.4, 'rgba(246,236,217,0.8)');
}

export const SCENES = [
  {
    id: 'harbor', name: 'Harbor Dawn', sub: 'First light over the quay',
    draw: drawHarbor,
    diffs: [
      { x: 408, y: 182, r: 68, label: 'the sun rides higher' },
      { x: 140, y: 140, r: 30, label: 'a gull is missing' },
      { x: 292, y: 268, r: 52, label: 'the sail turned teal' },
      { x: 280, y: 229, r: 30, label: 'the pennant is gone' },
      { x: 487, y: 368, r: 34, label: 'the barrel gained a red band' },
    ],
  },
  {
    id: 'market', name: 'Market Lane', sub: 'Stalls, bunting and one smug cat',
    draw: drawMarket,
    diffs: [
      { x: 281, y: 234, r: 52, label: 'the green awning turned purple' },
      { x: 196, y: 236, r: 40, label: 'the fish sign became a star' },
      { x: 280, y: 122, r: 36, label: 'one bunting flag changed colour' },
      { x: 374, y: 342, r: 44, label: 'the cat slipped away' },
      { x: 122, y: 380, r: 40, label: 'the chalkboard price changed' },
      { x: 390, y: 182, r: 32, label: 'a lantern went dark' },
    ],
  },
  {
    id: 'observatory', name: 'Observatory Garden', sub: 'Star charts and fireflies',
    draw: drawObservatory,
    diffs: [
      { x: 478, y: 66, r: 44, label: 'the crescent moon flipped' },
      { x: 168, y: 66, r: 30, label: 'a constellation star is missing' },
      { x: 440, y: 165, r: 86, label: 'the dome slit closed' },
      { x: 405, y: 288, r: 40, label: 'the tower window went dark' },
      { x: 128, y: 312, r: 52, label: 'the telescope swung around' },
      { x: 78, y: 342, r: 28, label: 'a red rose turned white' },
      { x: 352, y: 300, r: 30, label: 'an extra firefly appeared' },
    ],
  },
  {
    id: 'alpine', name: 'Alpine Station', sub: 'The 7:40 to Alpenrose',
    draw: drawAlpine,
    diffs: [
      { x: 280, y: 246, r: 34, label: 'the station clock moved' },
      { x: 280, y: 294, r: 52, label: 'the station was renamed' },
      { x: 352, y: 188, r: 44, label: 'the chimney smoke vanished' },
      { x: 495, y: 306, r: 42, label: 'the steam plume is gone' },
      { x: 318, y: 381, r: 62, label: 'the carriage stripe changed' },
      { x: 84, y: 360, r: 34, label: 'the snowman changed scarves' },
      { x: 402, y: 318, r: 40, label: 'one ski is missing' },
      { x: 152, y: 130, r: 36, label: 'a snowflake cluster appeared' },
    ],
  },
  {
    id: 'reef', name: 'Coral Reef', sub: 'Clownfish, a turtle and buried gold',
    draw: drawReef,
    diffs: [
      { x: 430, y: 382, r: 46, label: 'the anemone turned green' },
      { x: 180, y: 150, r: 46, label: 'the clownfish lost its stripes' },
      { x: 120, y: 112, r: 36, label: 'a school fish is missing' },
      { x: 300, y: 264, r: 52, label: 'the turtle shell pattern changed' },
      { x: 238, y: 388, r: 42, label: 'the starfish grew a sixth arm' },
      { x: 484, y: 362, r: 66, label: 'the treasure chest opened' },
      { x: 210, y: 80, r: 58, label: 'the bubble column vanished' },
      { x: 492, y: 104, r: 52, label: 'the jellyfish turned blue' },
      { x: 148, y: 376, r: 34, label: 'the crab lost a claw' },
    ],
  },
  {
    id: 'library', name: 'Clockwork Library', sub: 'Gears, globes and a wakeful owl',
    draw: drawLibrary,
    diffs: [
      { x: 280, y: 112, r: 52, label: 'the moon became a sun' },
      { x: 280, y: 292, r: 50, label: 'the great clock struck three' },
      { x: 238, y: 84, r: 34, label: 'a brass gear vanished' },
      { x: 460, y: 262, r: 44, label: 'a ladder rung is missing' },
      { x: 140, y: 278, r: 44, label: 'the lamp shade turned red' },
      { x: 214, y: 318, r: 42, label: 'the book page went blank' },
      { x: 478, y: 322, r: 46, label: 'the globe continents moved' },
      { x: 92, y: 164, r: 40, label: 'the owl fell asleep' },
      { x: 359, y: 312, r: 38, label: 'the candle went out' },
      { x: 70, y: 358, r: 44, label: 'the top book changed colour' },
    ],
  },
];
