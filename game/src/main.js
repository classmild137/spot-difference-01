// Twinlight Atelier — a spot-the-difference game in six hand-drawn scenes.
// Two near-identical pictures sit side by side; ring every difference on
// either picture before the clock or your hearts run out. Hints pulse a ring
// and name a quadrant, streaks multiply the score, a loupe follows the mouse,
// and the keyboard can play the whole game on its own. Plain canvas, no
// library, no network, no assets — it plays from file://.
//
// ?selftest=1 diffs every pair of pictures pixel by pixel and proves the
// twins only differ inside the declared difference radii.
// ?shot=cover|market|reef|library stages a screenshot through the real
// marking rule (used for the entry's screenshots/).

import { SCENES, SCENE_W, SCENE_H } from './scenes.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

const MODES = {
  relaxed: { label: 'Relaxed', hearts: 5, hints: 5, seconds: 0, mult: 1, missCost: 0 },
  classic: { label: 'Classic', hearts: 3, hints: 3, seconds: 240, mult: 2, missCost: 10 },
  expert:  { label: 'Expert',  hearts: 2, hints: 1, seconds: 150, mult: 3, missCost: 20 },
};

const store = {
  load() {
    try { return JSON.parse(localStorage.getItem('twinlight') || '{}'); }
    catch { return {}; }
  },
  save(data) {
    try { localStorage.setItem('twinlight', JSON.stringify(data)); } catch { /* private mode */ }
  },
};
const saved = store.load();
saved.best = saved.best || {};
saved.stars = saved.stars || {};
saved.unlocked = Math.max(1, saved.unlocked || 1);

const G = {
  scene: 0,
  mode: 'classic',
  found: new Set(),
  hearts: 3, hints: 3, timeLeft: 240, score: 0, streak: 0, bestStreak: 0,
  phase: 'play', // play | paused | complete | over
  message: '', messageUntil: 0,
  hintIdx: -1, hintUntil: 0,
  missMarks: [], // {x, y, side, until}
  cursor: { x: SCENE_W / 2, y: SCENE_H / 2, side: 0, active: false },
  mouse: { x: -1, y: -1, side: -1 },
  loupe: false,
  muted: false,
  startedAt: 0,
  shotMode: false,
  lastTick: performance.now(),
};

// Layout: header, two framed pictures, footer ledger.
const PANEL = { y: 118, w: 560, h: 420 };
const PANEL_X = [36, 1280 - 36 - 560];
const ALT_ALL = (scene) => new Set(scene.diffs.map((_, i) => i));

// Offscreen renders of the current pair, repainted on scene change.
const picA = document.createElement('canvas');
const picB = document.createElement('canvas');
picA.width = picB.width = SCENE_W;
picA.height = picB.height = SCENE_H;
function paintPictures() {
  const scene = SCENES[G.scene];
  scene.draw(picA.getContext('2d'), new Set());
  scene.draw(picB.getContext('2d'), ALT_ALL(scene));
}

// ------------------------------------------------------------------- sound
let audio = null;
function tone(freq, dur = 0.12, type = 'sine', gain = 0.08, delay = 0) {
  if (G.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* no audio device */ }
}
const sfx = {
  find: (streak) => { tone(660 + streak * 60, 0.14); tone(990 + streak * 60, 0.18, 'sine', 0.06, 0.07); },
  miss: () => tone(160, 0.2, 'triangle', 0.09),
  hint: () => { tone(880, 0.1); tone(1174, 0.14, 'sine', 0.06, 0.09); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.08, i * 0.11)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.26, 'triangle', 0.08, i * 0.14)),
};

// ------------------------------------------------------------------ rules
function say(msg, ms = 2600) {
  G.message = msg;
  G.messageUntil = performance.now() + ms;
  statusEl.textContent = msg;
}
function startScene(index, mode = G.mode) {
  G.scene = index; G.mode = mode;
  const m = MODES[mode];
  G.found = new Set();
  G.hearts = m.hearts; G.hints = m.hints;
  G.timeLeft = m.seconds; G.score = 0; G.streak = 0; G.bestStreak = 0;
  G.phase = 'play'; G.hintIdx = -1; G.missMarks = [];
  G.startedAt = performance.now();
  paintPictures();
  const scene = SCENES[index];
  say(`${scene.name}: ring ${scene.diffs.length} differences.`, 3200);
}
function quadrant(d) {
  const v = d.y < SCENE_H / 2 ? 'upper' : 'lower';
  const h = d.x < SCENE_W / 2 ? 'left' : 'right';
  return `${v} ${h}`;
}
function markAt(x, y, side) {
  if (G.phase !== 'play') return 'idle';
  const scene = SCENES[G.scene];
  // Nearest declared difference whose ring contains the point.
  let best = -1, bestDist = Infinity;
  scene.diffs.forEach((d, i) => {
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best >= 0 && G.found.has(best)) {
    say('Already ringed — that one is in the ledger.');
    return 'already';
  }
  if (best >= 0) {
    G.found.add(best);
    G.streak += 1;
    G.bestStreak = Math.max(G.bestStreak, G.streak);
    const gained = Math.round((100 + 25 * (G.streak - 1)) * MODES[G.mode].mult);
    G.score += gained;
    sfx.find(G.streak);
    const left = scene.diffs.length - G.found.size;
    say(left === 0
      ? `Found: ${scene.diffs[best].label}. That was the last one!`
      : `Found: ${scene.diffs[best].label}. +${gained} · ${left} to find.`);
    if (left === 0) completeScene();
    return 'found';
  }
  // A miss.
  G.streak = 0;
  G.hearts -= 1;
  G.timeLeft = Math.max(0, G.timeLeft - MODES[G.mode].missCost);
  G.missMarks.push({ x, y, side, until: performance.now() + 900 });
  sfx.miss();
  say(G.hearts > 0
    ? `Not a difference. ${G.hearts} ${G.hearts === 1 ? 'heart' : 'hearts'} left.`
    : 'Not a difference — and that was the last heart.');
  if (G.hearts <= 0) gameOver('Out of hearts');
  return 'miss';
}
function useHint() {
  if (G.phase !== 'play') return 'idle';
  const scene = SCENES[G.scene];
  const remaining = scene.diffs.map((d, i) => i).filter((i) => !G.found.has(i));
  if (!remaining.length) return 'none';
  if (G.hints <= 0) { say('No hints left in this mode.'); return 'empty'; }
  G.hints -= 1;
  G.hintIdx = remaining[0];
  G.hintUntil = performance.now() + 2400;
  G.streak = 0;
  sfx.hint();
  say(`Hint: look in the ${quadrant(scene.diffs[G.hintIdx])} of the picture. ${G.hints} hints left.`);
  return 'hint';
}
function completeScene() {
  G.phase = 'complete';
  const scene = SCENES[G.scene];
  const timeBonus = MODES[G.mode].seconds ? Math.round(G.timeLeft) * 2 : 0;
  G.score += timeBonus;
  const stars = G.hearts >= MODES[G.mode].hearts ? 3 : G.hearts >= 2 ? 2 : 1;
  saved.stars[scene.id] = Math.max(saved.stars[scene.id] || 0, stars);
  saved.best[scene.id] = Math.max(saved.best[scene.id] || 0, G.score);
  saved.unlocked = Math.min(SCENES.length, Math.max(saved.unlocked, G.scene + 2));
  store.save(saved);
  sfx.win();
  say(`${scene.name} complete — ${G.score} points, ${stars} star${stars > 1 ? 's' : ''}.`, 6000);
}
function gameOver(why) {
  G.phase = 'over';
  sfx.lose();
  const scene = SCENES[G.scene];
  say(`${why}. ${G.found.size} of ${scene.diffs.length} ringed — the rest are shown.`, 6000);
}

// ---------------------------------------------------------------- drawing
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function txt(str, x, y, size, color, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function heart(x, y, s, filled) {
  ctx.fillStyle = filled ? '#e4576e' : 'rgba(228,87,110,0.22)';
  ctx.beginPath();
  ctx.moveTo(x, y + 8 * s);
  ctx.bezierCurveTo(x - 13 * s, y - 4 * s, x - 6 * s, y - 13 * s, x, y - 5 * s);
  ctx.bezierCurveTo(x + 6 * s, y - 13 * s, x + 13 * s, y - 4 * s, x, y + 8 * s);
  ctx.fill();
}
function star(x, y, s, filled) {
  ctx.fillStyle = filled ? '#ffd166' : 'rgba(255,209,102,0.2)';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 ? 0.45 : 1) * s;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

function drawPanel(side, now) {
  const x = PANEL_X[side], y = PANEL.y;
  rr(x - 8, y - 8, PANEL.w + 16, PANEL.h + 16, 14, '#241a3e', '#57497e');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, PANEL.w, PANEL.h, 8); ctx.clip();
  ctx.drawImage(side === 0 ? picA : picB, x, y);
  const scene = SCENES[G.scene];
  // Found rings on both pictures.
  for (const i of G.found) {
    const d = scene.diffs[i];
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(x + d.x, y + d.y, Math.min(d.r, 34), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,0.45)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(x + d.x, y + d.y, Math.min(d.r, 34) + 4, 0, Math.PI * 2); ctx.stroke();
  }
  // On game over, reveal what was missed in rose.
  if (G.phase === 'over') {
    scene.diffs.forEach((d, i) => {
      if (G.found.has(i)) return;
      ctx.strokeStyle = '#ff7a9e'; ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(x + d.x, y + d.y, Math.min(d.r, 34), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    });
  }
  // Hint pulse.
  if (G.hintIdx >= 0 && now < G.hintUntil) {
    const d = scene.diffs[G.hintIdx];
    const pulse = 30 + 12 * Math.sin(now / 160);
    ctx.strokeStyle = 'rgba(125,240,200,0.95)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(x + d.x, y + d.y, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(125,240,200,0.4)';
    ctx.beginPath(); ctx.arc(x + d.x, y + d.y, pulse + 12, 0, Math.PI * 2); ctx.stroke();
  }
  // Miss marks.
  for (const m of G.missMarks) {
    if (m.side !== side || now > m.until) continue;
    ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + m.x - 11, y + m.y - 11); ctx.lineTo(x + m.x + 11, y + m.y + 11);
    ctx.moveTo(x + m.x + 11, y + m.y - 11); ctx.lineTo(x + m.x - 11, y + m.y + 11);
    ctx.stroke();
  }
  // Keyboard ring cursor.
  if (G.cursor.active && G.cursor.side === side && G.phase === 'play') {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(x + G.cursor.x, y + G.cursor.y, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x + G.cursor.x, y + G.cursor.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  txt(side === 0 ? 'ORIGINAL' : 'THE TWIN', x + 6, y - 24, 15, '#b8a8d8', 'left', 'bold');
}

function drawLoupe() {
  if (!G.loupe || G.mouse.side < 0 || G.phase !== 'play') return;
  const side = G.mouse.side;
  const px = PANEL_X[side], py = PANEL.y;
  const sx = G.mouse.x - px, sy = G.mouse.y - py;
  if (sx < 0 || sy < 0 || sx > PANEL.w || sy > PANEL.h) return;
  const R = 74, zoom = 2.1, src = R / zoom;
  ctx.save();
  ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, R, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(side === 0 ? picA : picB,
    Math.max(0, sx - src), Math.max(0, sy - src), src * 2, src * 2,
    G.mouse.x - R, G.mouse.y - R, R * 2, R * 2);
  ctx.restore();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(G.mouse.x - 12, G.mouse.y); ctx.lineTo(G.mouse.x + 12, G.mouse.y);
  ctx.moveTo(G.mouse.x, G.mouse.y - 12); ctx.lineTo(G.mouse.x, G.mouse.y + 12);
  ctx.stroke();
}

const buttons = [];
function button(id, x, y, w, h, label, active = false, disabled = false) {
  buttons.push({ id, x, y, w, h, disabled });
  rr(x, y, w, h, 9,
     disabled ? 'rgba(87,73,126,0.25)' : active ? '#57497e' : 'rgba(87,73,126,0.45)',
     active ? '#ffd166' : 'rgba(184,168,216,0.5)');
  txt(label, x + w / 2, y + h / 2 + 1, 16,
      disabled ? '#7a6ea0' : active ? '#ffe9b8' : '#e8def8', 'center', active ? 'bold' : '');
}

function draw(now) {
  buttons.length = 0;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#17102a'); bg.addColorStop(1, '#241a3e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  const scene = SCENES[G.scene];
  txt('TWINLIGHT ATELIER', 36, 34, 30, '#ffe9b8', 'left', 'bold');
  txt(`${scene.name} — ${scene.sub}`, 36, 66, 18, '#b8a8d8');

  // Scene tabs.
  SCENES.forEach((s, i) => {
    const x = 700 + i * 92;
    const locked = i >= saved.unlocked && !G.shotMode;
    button(`scene:${i}`, x, 16, 84, 38,
           locked ? `${i + 1} 🔒` : `${i + 1} ${'★'.repeat(saved.stars[s.id] || 0)}`,
           i === G.scene, locked);
  });
  // Mode tabs.
  Object.entries(MODES).forEach(([id, m], i) => {
    button(`mode:${id}`, 700 + i * 184, 62, 176, 34, `${m.label} ×${m.mult}`, id === G.mode);
  });

  drawPanel(0, now);
  drawPanel(1, now);
  drawLoupe();

  // Footer: counter, pips, hearts, hints, clock, score, streak.
  const fy = 578;
  rr(28, fy, W - 56, 64, 12, 'rgba(36,26,62,0.85)', '#57497e');
  const left = scene.diffs.length - G.found.size;
  txt(`${left}`, 58, fy + 26, 34, '#ffd166', 'center', 'bold');
  txt('TO FIND', 58, fy + 50, 12, '#b8a8d8', 'center', 'bold');
  scene.diffs.forEach((d, i) => {
    const x = 116 + i * 30;
    ctx.fillStyle = G.found.has(i) ? '#ffd166' : 'rgba(184,168,216,0.3)';
    ctx.beginPath(); ctx.arc(x, fy + 32, 9, 0, Math.PI * 2); ctx.fill();
    if (G.found.has(i)) txt('✓', x, fy + 33, 13, '#241a3e', 'center', 'bold');
  });
  const hx = 116 + scene.diffs.length * 30 + 26;
  for (let i = 0; i < MODES[G.mode].hearts; i++)
    heart(hx + i * 30, fy + 32, 1.15, i < G.hearts);
  txt(`Hints ${G.hints}`, hx + MODES[G.mode].hearts * 30 + 18, fy + 32, 18, '#7df0c8');
  if (MODES[G.mode].seconds) {
    const t = Math.max(0, Math.ceil(G.timeLeft));
    const label = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    txt(label, 920, fy + 32, 26, t <= 30 ? '#ff7a9e' : '#e8def8', 'center', 'bold');
  } else {
    txt('∞', 920, fy + 32, 26, '#e8def8', 'center', 'bold');
  }
  txt(`Score ${G.score}`, 1010, fy + 24, 20, '#ffe9b8', 'left', 'bold');
  txt(G.streak > 1 ? `Streak ×${G.streak}` : `Best ${saved.best[scene.id] || 0}`,
      1010, fy + 48, 15, G.streak > 1 ? '#7df0c8' : '#b8a8d8');

  button('hint', 36, 656, 150, 40, `Hint (H) · ${G.hints}`, false, G.hints <= 0 || G.phase !== 'play');
  button('loupe', 198, 656, 150, 40, `Loupe (Z)${G.loupe ? ' on' : ''}`, G.loupe);
  button('pause', 360, 656, 150, 40, G.phase === 'paused' ? 'Resume (P)' : 'Pause (P)');
  button('restart', 522, 656, 150, 40, 'Restart (R)');
  button('sound', 684, 656, 150, 40, G.muted ? 'Sound off (M)' : 'Sound on (M)', !G.muted);
  if (G.phase === 'complete' && G.scene < SCENES.length - 1)
    button('next', 920, 656, 200, 40, 'Next scene →', true);
  txt('Click a difference on either picture · arrows + Enter · 1–6 scenes',
      1244, 676, 14, '#8a7ab0', 'right');

  // Message line.
  if (G.message && now < G.messageUntil) {
    ctx.font = "19px Georgia, 'Times New Roman', serif";
    const w = ctx.measureText(G.message).width + 36;
    rr(W / 2 - w / 2, 84, w, 32, 16, 'rgba(23,16,42,0.92)', '#57497e');
    txt(G.message, W / 2, 101, 19, '#ffe9b8', 'center');
  }

  // Overlays.
  if (G.phase === 'paused' || G.phase === 'complete' || G.phase === 'over') {
    ctx.fillStyle = 'rgba(16,10,32,0.62)';
    ctx.fillRect(0, PANEL.y - 16, W, PANEL.h + 32);
    const title = G.phase === 'paused' ? 'Paused'
      : G.phase === 'complete' ? `${scene.name} complete!` : 'The twin keeps its secrets…';
    txt(title, W / 2, 300, 44, '#ffe9b8', 'center', 'bold');
    if (G.phase === 'complete') {
      const stars = saved.stars[scene.id] || 1;
      for (let i = 0; i < 3; i++) star(W / 2 - 52 + i * 52, 356, 24, i < stars);
      txt(`Score ${G.score} · best streak ×${Math.max(1, G.bestStreak)} · ${G.hearts} hearts to spare`,
          W / 2, 402, 20, '#e8def8', 'center');
      txt(G.scene < SCENES.length - 1 ? 'Press Enter for the next scene, R to replay.'
                                      : 'Every scene complete — you are a true twin-spotter. R to replay.',
          W / 2, 438, 17, '#b8a8d8', 'center');
    } else if (G.phase === 'over') {
      txt(`${G.found.size} of ${scene.diffs.length} differences ringed. The dashed rings show the rest.`,
          W / 2, 356, 20, '#e8def8', 'center');
      txt('Press R to try again.', W / 2, 392, 17, '#b8a8d8', 'center');
    } else {
      txt('Press P to resume.', W / 2, 352, 19, '#e8def8', 'center');
    }
  }
}

// ------------------------------------------------------------------- loop
function frame(now) {
  const dt = Math.min(0.1, (now - G.lastTick) / 1000);
  G.lastTick = now;
  if (G.phase === 'play' && MODES[G.mode].seconds && !G.shotMode) {
    G.timeLeft -= dt;
    if (G.timeLeft <= 0) { G.timeLeft = 0; gameOver('Time up'); }
  }
  draw(now);
  requestAnimationFrame(frame);
}

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fit);
fit();

function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (W / rect.width),
    y: (ev.clientY - rect.top) * (H / rect.height),
  };
}
canvas.addEventListener('pointermove', (ev) => {
  const p = toGame(ev);
  G.mouse.x = p.x; G.mouse.y = p.y;
  G.mouse.side = PANEL_X.findIndex((x) =>
    p.x >= x && p.x <= x + PANEL.w && p.y >= PANEL.y && p.y <= PANEL.y + PANEL.h);
});
canvas.addEventListener('pointerdown', (ev) => {
  const p = toGame(ev);
  for (const b of buttons) {
    if (!b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id);
      return;
    }
  }
  const side = PANEL_X.findIndex((x) =>
    p.x >= x && p.x <= x + PANEL.w && p.y >= PANEL.y && p.y <= PANEL.y + PANEL.h);
  if (side >= 0) {
    G.cursor.active = false;
    markAt(p.x - PANEL_X[side], p.y - PANEL.y, side);
  }
});
function pressButton(id) {
  if (id.startsWith('scene:')) {
    const i = Number(id.slice(6));
    if (i < saved.unlocked || G.shotMode) startScene(i);
  } else if (id.startsWith('mode:')) {
    startScene(G.scene, id.slice(5));
  } else if (id === 'hint') useHint();
  else if (id === 'loupe') { G.loupe = !G.loupe; say(G.loupe ? 'Loupe on — hover a picture to magnify it.' : 'Loupe off.'); }
  else if (id === 'pause') togglePause();
  else if (id === 'restart') startScene(G.scene);
  else if (id === 'sound') { G.muted = !G.muted; say(G.muted ? 'Sound off.' : 'Sound on.'); }
  else if (id === 'next') startScene(Math.min(SCENES.length - 1, G.scene + 1));
}
function togglePause() {
  if (G.phase === 'play') { G.phase = 'paused'; say('Paused.'); }
  else if (G.phase === 'paused') { G.phase = 'play'; say('Resumed.'); }
}
addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key >= '1' && key <= '6') {
    const i = Number(key) - 1;
    if (i < saved.unlocked || G.shotMode) startScene(i);
    return;
  }
  if (key === 'h') useHint();
  else if (key === 'p') togglePause();
  else if (key === 'r') startScene(G.scene);
  else if (key === 'z') pressButton('loupe');
  else if (key === 'm') pressButton('sound');
  else if (key === 'enter') {
    if (G.phase === 'complete' && G.scene < SCENES.length - 1) startScene(G.scene + 1);
    else if (G.cursor.active) markAt(G.cursor.x, G.cursor.y, G.cursor.side);
  } else if (key.startsWith('arrow')) {
    ev.preventDefault();
    G.cursor.active = true;
    const step = ev.shiftKey ? 28 : 10;
    if (key === 'arrowleft') {
      G.cursor.x -= step;
      if (G.cursor.x < 0 && G.cursor.side === 1) { G.cursor.side = 0; G.cursor.x = SCENE_W - 10; }
    }
    if (key === 'arrowright') {
      G.cursor.x += step;
      if (G.cursor.x > SCENE_W && G.cursor.side === 0) { G.cursor.side = 1; G.cursor.x = 10; }
    }
    if (key === 'arrowup') G.cursor.y -= step;
    if (key === 'arrowdown') G.cursor.y += step;
    G.cursor.x = Math.max(6, Math.min(SCENE_W - 6, G.cursor.x));
    G.cursor.y = Math.max(6, Math.min(SCENE_H - 6, G.cursor.y));
  }
});

// --------------------------------------------------------------- self-test
// Render each scene both ways and diff pixel by pixel: every changed pixel
// must lie inside a declared difference radius, and every declared
// difference must actually change a healthy number of pixels.
function selfTest() {
  const results = [];
  for (const scene of SCENES) {
    const a = document.createElement('canvas'); a.width = SCENE_W; a.height = SCENE_H;
    const b = document.createElement('canvas'); b.width = SCENE_W; b.height = SCENE_H;
    scene.draw(a.getContext('2d'), new Set());
    scene.draw(b.getContext('2d'), ALT_ALL(scene));
    const da = a.getContext('2d').getImageData(0, 0, SCENE_W, SCENE_H).data;
    const db = b.getContext('2d').getImageData(0, 0, SCENE_W, SCENE_H).data;
    const perDiff = scene.diffs.map(() => 0);
    let outside = 0, changed = 0;
    for (let y = 0; y < SCENE_H; y++) {
      for (let x = 0; x < SCENE_W; x++) {
        const o = (y * SCENE_W + x) * 4;
        if (da[o] === db[o] && da[o + 1] === db[o + 1] && da[o + 2] === db[o + 2]) continue;
        changed++;
        let inside = false;
        scene.diffs.forEach((d, i) => {
          if (Math.hypot(x - d.x, y - d.y) <= d.r) { inside = true; perDiff[i]++; }
        });
        if (!inside) outside++;
      }
    }
    results.push({
      scene: scene.id, diffs: scene.diffs.length, changed, outside,
      minPerDiff: Math.min(...perDiff),
      ok: outside === 0 && Math.min(...perDiff) >= 40,
    });
  }
  window.__selftest = results;
  document.title = results.every((r) => r.ok) ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  console.log('SELFTEST', JSON.stringify(results));
}

// Screenshot staging: play the real marking rule so rings, counter, ledger
// and streak in the shot are exactly what a player would see.
function stageShot(name) {
  G.shotMode = true;
  const plan = {
    cover:   { scene: 0, finds: [0, 2] },
    market:  { scene: 1, finds: [0, 1, 3], hint: true },
    reef:    { scene: 4, finds: [1, 3, 5, 7] },
    library: { scene: 5, finds: [0, 1, 4, 6, 7] },
  }[name] || { scene: 0, finds: [0, 2] };
  startScene(plan.scene, 'classic');
  G.timeLeft = 197;
  for (const i of plan.finds) {
    const d = SCENES[G.scene].diffs[i];
    markAt(d.x, d.y, i % 2);
  }
  if (plan.hint) useHint();
  G.messageUntil = performance.now() + 60000;
}

startScene(0);
if (params.has('selftest')) { G.shotMode = true; selfTest(); }
else if (params.has('shot')) stageShot(params.get('shot'));
requestAnimationFrame(frame);

// Exposed for headless verification (not used by the game itself).
window.__twinlight = { G, SCENES, markAt, useHint, startScene };
