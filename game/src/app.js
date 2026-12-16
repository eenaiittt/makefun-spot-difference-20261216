// Twin Atlas — the game shell: screens, input, scoring and modes.
//
// 144 procedurally grown scenes across 24 worlds, 1,368 hidden differences
// and 6,289 painted objects (counted exactly by censusAtlas in
// worldgen.js). Beyond the campaign atlas there is a daily challenge (one
// seed per calendar day, the same puzzle for everyone), an endless chain,
// a collectible album of all 36 object kinds, a blink-compare overlay, a
// magnifier, hints, combos, star ratings and saved progress. Panels are
// pre-painted once per scene; frames only blit them and draw markers.

import { WORLDS, KINDS, KIND_IDS, SCENES_PER_WORLD, difficultyLabel } from './atlas.js';
import { growScene, censusAtlas } from './worldgen.js';
import { paintPanel, paintMarker } from './paint.js';
import { dailySeed, hashSeed, Rng } from './prng.js';
import * as sound from './sound.js';

const W = 1280;
const H = 800;
const PANEL = 572;
const LEFT_X = 36;
const RIGHT_X = W - 36 - PANEL;
const PANEL_Y = 118;
const CENSUS = censusAtlas();

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const store = {
  read() {
    try { return JSON.parse(localStorage.getItem('twin-atlas') || '{}'); } catch { return {}; }
  },
  write(data) {
    try { localStorage.setItem('twin-atlas', JSON.stringify(data)); } catch { /* private mode */ }
  },
};
const save = Object.assign({ stars: {}, album: {}, cleared: 0, bestEndless: 0 }, store.read());

const state = {
  screen: 'cover',
  mode: 'campaign',
  scene: null,
  leftImg: null,
  rightImg: null,
  found: 0,
  misses: 0,
  hintsLeft: 3,
  hintAt: null,
  combo: 0,
  score: 0,
  chainScore: 0,
  startedAt: 0,
  elapsed: 0,
  blink: false,
  magnifier: false,
  mouse: { x: -99, y: -99 },
  cursor: { x: W / 2, y: H / 2, active: false },
  particles: [],
  message: '',
  messageUntil: 0,
  buttons: [],
  endlessRound: 0,
  shot: null,
};

function say(text) {
  if (statusEl) statusEl.textContent = text;
}

function persist() {
  store.write(save);
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function roundRect(x, y, w, h, r, fill, strokeColor) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (strokeColor) { ctx.strokeStyle = strokeColor; ctx.lineWidth = 2; ctx.stroke(); }
}

function text(str, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function button(id, x, y, w, h, label, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  roundRect(x, y, w, h, 14, opts.fill || (hover ? '#ffb35c' : '#f2a541'), 'rgba(0,0,0,0.18)');
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 21, opts.color || '#33220c');
  state.buttons.push({ id, x, y, w, h });
}

function background(top = '#1d2b4f', bottom = '#3d2d6b') {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const rng = new Rng('cover-stars');
  for (let i = 0; i < 110; i++) {
    ctx.beginPath();
    ctx.arc(rng.range(0, W), rng.range(0, H), rng.range(0.8, 2.2), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  }
}

// ---- scene lifecycle -------------------------------------------------

function startScene(mode, world, scene, seedOverride) {
  state.mode = mode;
  state.scene = growScene(world, scene, seedOverride);
  state.leftImg = paintPanel(state.scene, state.scene.objects, PANEL);
  state.rightImg = paintPanel(state.scene, state.scene.twin, PANEL);
  state.found = 0;
  state.misses = 0;
  state.hintsLeft = 3;
  state.hintAt = null;
  state.combo = 0;
  state.score = 0;
  state.startedAt = performance.now();
  state.elapsed = 0;
  state.blink = false;
  state.particles = [];
  state.screen = 'play';
  say(`${state.scene.theme.name}, scene ${scene + 1}. Find ${state.scene.differences.length} differences.`);
}

function startDaily() {
  const day = new Date().toISOString().slice(0, 10);
  const seed = dailySeed(day);
  startScene('daily', seed % WORLDS.length, 3 + (seed % 3), seed);
  state.message = `Daily challenge · ${day}`;
  state.messageUntil = performance.now() + 2600;
}

function startEndless() {
  state.endlessRound = 1;
  state.chainScore = 0;
  const seed = hashSeed(`endless/${Date.now()}/${Math.random()}`);
  startScene('endless', seed % WORLDS.length, Math.min(5, state.endlessRound), seed);
}

function nextScene() {
  const { world, scene } = state.scene;
  if (state.mode === 'endless') {
    state.endlessRound++;
    state.chainScore += state.score;
    save.bestEndless = Math.max(save.bestEndless, state.chainScore);
    persist();
    const seed = hashSeed(`endless/${Date.now()}/${state.endlessRound}/${Math.random()}`);
    startScene('endless', seed % WORLDS.length, Math.min(5, 1 + state.endlessRound), seed);
  } else if (state.mode === 'daily') {
    state.screen = 'cover';
  } else if (scene + 1 < SCENES_PER_WORLD) {
    startScene('campaign', world, scene + 1);
  } else if (world + 1 < WORLDS.length) {
    startScene('campaign', world + 1, 0);
  } else {
    state.screen = 'atlas';
  }
}

function starsFor() {
  const par = 45 + state.scene.differences.length * 16;
  let stars = 1;
  if (state.elapsed < par && state.misses <= 3) stars = 2;
  if (state.elapsed < par * 0.62 && state.misses === 0 && state.hintsLeft === 3) stars = 3;
  return stars;
}

function clearScene() {
  const timeBonus = Math.max(0, 600 - Math.floor(state.elapsed) * 2);
  state.score += timeBonus;
  const stars = starsFor();
  if (state.mode === 'campaign') {
    const key = `${state.scene.world}-${state.scene.scene}`;
    if (!save.stars[key]) save.cleared++;
    save.stars[key] = Math.max(save.stars[key] || 0, stars);
  }
  persist();
  sound.clearSound();
  state.screen = 'cleared';
  say(`Scene cleared with ${stars} stars. Score ${state.score}.`);
}

function burst(x, y, color) {
  for (let i = 0; i < 26; i++) {
    const ang = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 170;
    state.particles.push({
      x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - 60,
      life: 0.75, color,
    });
  }
}

function panelPoint(px, py) {
  // Returns {side, x, y} in 0..100 panel space, or null outside both.
  for (const [side, ox] of [['left', LEFT_X], ['right', RIGHT_X]]) {
    if (px >= ox && px <= ox + PANEL && py >= PANEL_Y && py <= PANEL_Y + PANEL) {
      return { side, x: ((px - ox) / PANEL) * 100, y: ((py - PANEL_Y) / PANEL) * 100 };
    }
  }
  return null;
}

function clickAt(px, py) {
  for (const b of state.buttons) {
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      press(b.id);
      return;
    }
  }
  if (state.screen !== 'play') return;
  const point = panelPoint(px, py);
  if (!point) return;
  const diff = state.scene.differences.find(
    (d) => !d.found && Math.hypot(d.x - point.x, d.y - point.y) <= d.r,
  );
  if (diff) {
    diff.found = true;
    state.found++;
    state.combo++;
    state.score += 100 + (state.combo - 1) * 25;
    save.album[diff.kind] = (save.album[diff.kind] || 0) + 1;
    persist();
    sound.foundSound(state.combo);
    const ox = point.side === 'left' ? LEFT_X : RIGHT_X;
    burst(ox + (diff.x / 100) * PANEL, PANEL_Y + (diff.y / 100) * PANEL, '#ffd166');
    say(`Found ${state.found} of ${state.scene.differences.length}. ${state.scene.differences.length - state.found} remain.`);
    if (state.found === state.scene.differences.length) {
      setTimeout(clearScene, 650);
    }
  } else {
    state.misses++;
    state.combo = 0;
    state.score = Math.max(0, state.score - 25);
    sound.missSound();
    burst(px, py, '#ff7b6b');
  }
}

function useHint() {
  if (state.screen !== 'play' || state.hintsLeft <= 0) return;
  const remaining = state.scene.differences.filter((d) => !d.found);
  if (!remaining.length) return;
  state.hintsLeft--;
  state.score = Math.max(0, state.score - 50);
  state.hintAt = { diff: remaining[0], until: performance.now() + 2400 };
  sound.hintSound();
}

function press(id) {
  sound.clickSound();
  if (id === 'play') state.screen = 'atlas';
  else if (id === 'daily') startDaily();
  else if (id === 'endless') startEndless();
  else if (id === 'album') state.screen = 'album';
  else if (id === 'cover') state.screen = 'cover';
  else if (id === 'atlas') state.screen = 'atlas';
  else if (id === 'hint') useHint();
  else if (id === 'blink') state.blink = !state.blink;
  else if (id === 'lens') state.magnifier = !state.magnifier;
  else if (id === 'mute') sound.setMuted(!sound.isMuted());
  else if (id === 'next') nextScene();
  else if (id === 'replay') startScene(state.mode, state.scene.world, state.scene.scene, state.scene.seed);
  else if (id.startsWith('world-')) {
    const world = Number(id.slice(6));
    const firstOpen = [0, 1, 2, 3, 4, 5].find((s) => !save.stars[`${world}-${s}`]) ?? 0;
    startScene('campaign', world, firstOpen);
  } else if (id.startsWith('scene-')) {
    const [, w, s] = id.split('-').map(Number);
    startScene('campaign', w, s);
  }
}

// ---- screens ----------------------------------------------------------

function statChip(x, y, big, small) {
  roundRect(x, y, 212, 86, 16, 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.25)');
  text(big, x + 106, y + 30, 36, '#ffd166');
  text(small, x + 106, y + 63, 16, '#e8ecff', 'center', 600);
}

function drawCover(now) {
  background();
  text('TWIN ATLAS', W / 2, 74, 76, '#ffffff');
  text('Two pictures. One is lying. Find every difference.', W / 2, 128, 25, '#cdd8ff', 'center', 600);
  // A live preview pair from the first world, markers already on two finds.
  if (!state.preview) {
    state.previewScene = growScene(0, 4);
    state.preview = [
      paintPanel(state.previewScene, state.previewScene.objects, 400),
      paintPanel(state.previewScene, state.previewScene.twin, 400),
    ];
  }
  const pw = 400;
  const px = [W / 2 - pw - 14, W / 2 + 14];
  for (let side = 0; side < 2; side++) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px[side], 162, pw, 300, 18);
    ctx.clip();
    ctx.drawImage(state.preview[side], px[side], 162 - 28, pw, pw);
    ctx.restore();
    roundRect(px[side], 162, pw, 300, 18, null, 'rgba(255,255,255,0.5)');
    for (const diff of state.previewScene.differences.slice(0, 3)) {
      paintMarker(ctx, px[side] + (diff.x / 100) * pw, 134 + (diff.y / 100) * pw, 21, Math.sin(now / 300));
    }
  }
  text('3 of 11 found · 8 remain', W / 2, 486, 21, '#ffd166');
  const stats = [
    [String(CENSUS.scenes), 'procedural scenes'],
    [String(CENSUS.worlds), 'painted worlds'],
    [CENSUS.differences.toLocaleString('en-US'), 'hidden differences'],
    [CENSUS.objects.toLocaleString('en-US'), 'painted objects'],
  ];
  stats.forEach(([big, small], i) => statChip(150 + i * 232, 516, big, small));
  button('play', 240, 642, 240, 62, 'Open the Atlas');
  button('daily', 520, 642, 240, 62, 'Daily Challenge');
  button('endless', 800, 642, 240, 62, 'Endless Chain');
  button('album', 520, 714, 240, 42, `Album · ${Object.keys(save.album).length}/${KIND_IDS.length} kinds`, { size: 18, fill: 'rgba(255,255,255,0.14)', color: '#e8ecff' });
  text(`Progress: ${save.cleared}/${CENSUS.scenes} scenes cleared · best endless ${save.bestEndless}`, W / 2, 776, 16, '#9fb0e8', 'center', 600);
}

function drawAtlas() {
  background('#173a3a', '#1d2b4f');
  text('THE ATLAS', W / 2, 52, 48, '#ffffff');
  text('24 worlds · 6 scenes each · later scenes hide more differences', W / 2, 92, 20, '#cdd8ff', 'center', 600);
  WORLDS.forEach((world, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 44 + col * 202;
    const y = 122 + row * 142;
    const hover = state.mouse.x >= x && state.mouse.x <= x + 186 && state.mouse.y >= y && state.mouse.y <= y + 126;
    const grad = ctx.createLinearGradient(x, y, x, y + 126);
    grad.addColorStop(0, world.sky[0]);
    grad.addColorStop(1, world.ground);
    roundRect(x, y, 186, 126, 16, grad, hover ? '#ffd166' : 'rgba(255,255,255,0.35)');
    const lum = parseInt(world.sky[0].slice(1, 3), 16) + parseInt(world.sky[0].slice(3, 5), 16) + parseInt(world.sky[0].slice(5, 7), 16);
    const ink = lum > 420 ? '#1c2438' : '#f4f6ff';
    const soft = lum > 420 ? 'rgba(28,36,56,0.78)' : 'rgba(244,246,255,0.85)';
    text(world.name, x + 93, y + 28, 18.5, ink);
    text(world.tag, x + 93, y + 52, 13, soft, 'center', 600);
    let stars = 0;
    for (let s = 0; s < SCENES_PER_WORLD; s++) stars += save.stars[`${i}-${s}`] || 0;
    text(`★ ${stars}/18`, x + 93, y + 82, 19, lum > 420 ? '#b8730c' : '#ffd166');
    text(`${[0, 1, 2, 3, 4, 5].filter((s) => save.stars[`${i}-${s}`]).length}/6 scenes · 7–12 diffs`, x + 93, y + 108, 13.5, soft, 'center', 700);
    state.buttons.push({ id: `world-${i}`, x, y, w: 186, h: 126 });
  });
  button('cover', 520, 716, 240, 52, '←  Back');
}

function drawAlbum() {
  background('#2d1d4f', '#173a3a');
  const collected = Object.keys(save.album).length;
  text('THE ALBUM', W / 2, 52, 48, '#ffffff');
  text(`${collected} of ${KIND_IDS.length} object kinds collected — find a difference on a kind to collect it`, W / 2, 92, 20, '#cdd8ff', 'center', 600);
  KIND_IDS.forEach((kind, i) => {
    const col = i % 9;
    const row = Math.floor(i / 9);
    const x = 52 + col * 132;
    const y = 126 + row * 128;
    const got = save.album[kind] || 0;
    roundRect(x, y, 118, 112, 14, got ? 'rgba(255,209,102,0.20)' : 'rgba(255,255,255,0.07)', got ? '#ffd166' : 'rgba(255,255,255,0.2)');
    text(got ? '◆' : '◇', x + 59, y + 38, 34, got ? '#ffd166' : '#7c8ab8');
    text(KINDS[kind], x + 59, y + 72, 16, got ? '#ffffff' : '#9fb0e8');
    text(got ? `found ×${got}` : 'not yet', x + 59, y + 93, 13, '#cdd8ff', 'center', 600);
  });
  button('cover', 520, 716, 240, 52, '←  Back');
}

function drawPlay(now) {
  const scene = state.scene;
  background('#1d2b4f', '#2d1d4f');
  const total = scene.differences.length;
  const remain = total - state.found;
  const modeLabel = state.mode === 'daily' ? 'Daily Challenge'
    : state.mode === 'endless' ? `Endless · round ${state.endlessRound}`
    : `${scene.theme.name} · scene ${scene.scene + 1}/6 · ${difficultyLabel(scene.scene)}`;
  text(modeLabel, 36, 40, 27, '#ffffff', 'left');
  text(scene.theme.tag, 36, 72, 17, '#9fb0e8', 'left', 600);
  // The counter the whole game turns on, impossible to miss.
  roundRect(W / 2 - 150, 14, 300, 76, 18, 'rgba(255,209,102,0.16)', '#ffd166');
  text(`${state.found} found · ${remain} remain`, W / 2, 42, 29, '#ffd166');
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(W / 2 - (total - 1) * 13 + i * 26, 72, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found ? '#1faa59' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  text(`⏱ ${fmtTime(state.elapsed)}`, W - 36, 36, 24, '#ffffff', 'right');
  text(`Score ${state.score}${state.combo > 1 ? ` · combo ×${state.combo}` : ''}`, W - 36, 68, 19, '#cdd8ff', 'right', 600);

  const blinkOn = state.blink && Math.floor(now / 420) % 2 === 0;
  for (const [img, ox] of [[state.leftImg, LEFT_X], [state.rightImg, RIGHT_X]]) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, PANEL_Y, PANEL, PANEL, 16);
    ctx.clip();
    ctx.drawImage(img, ox, PANEL_Y);
    if (blinkOn && ox === RIGHT_X) ctx.drawImage(state.leftImg, ox, PANEL_Y);
    ctx.restore();
    roundRect(ox, PANEL_Y, PANEL, PANEL, 16, null, 'rgba(255,255,255,0.55)');
    for (const diff of scene.differences) {
      if (!diff.found) continue;
      paintMarker(ctx, ox + (diff.x / 100) * PANEL, PANEL_Y + (diff.y / 100) * PANEL, Math.max(17, diff.r * PANEL / 100), Math.sin(now / 280));
    }
    if (state.hintAt && now < state.hintAt.until) {
      const d = state.hintAt.diff;
      const pulse = 1 + Math.sin(now / 90) * 0.25;
      ctx.beginPath();
      ctx.arc(ox + (d.x / 100) * PANEL, PANEL_Y + (d.y / 100) * PANEL, 34 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff5d8f';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  if (state.magnifier) drawLens();
  if (state.cursor.active) {
    strokeCross(state.cursor.x, state.cursor.y);
  }
  button('hint', 36, 712, 190, 52, `Hint (${state.hintsLeft})`, { size: 19 });
  button('blink', 246, 712, 210, 52, state.blink ? 'Blink: ON' : 'Blink compare', { size: 19 });
  button('lens', 476, 712, 210, 52, state.magnifier ? 'Lens: ON' : 'Magnifier', { size: 19 });
  button('atlas', 706, 712, 170, 52, 'Atlas', { size: 19 });
  button('mute', 896, 712, 150, 52, sound.isMuted() ? 'Muted' : 'Sound', { size: 19 });
  button('cover', 1066, 712, 178, 52, 'Menu', { size: 19 });
  text('Click either picture · H hint · B blink · M magnifier · arrows + Enter for keyboard play', W / 2, 782, 15, '#9fb0e8', 'center', 600);
  if (now < state.messageUntil) {
    roundRect(W / 2 - 260, 96, 520, 44, 14, 'rgba(20,26,52,0.88)', '#ffd166');
    text(state.message, W / 2, 119, 20, '#ffd166');
  }
}

function strokeCross(x, y) {
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.moveTo(x - 26, y); ctx.lineTo(x - 8, y);
  ctx.moveTo(x + 8, y); ctx.lineTo(x + 26, y);
  ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 8);
  ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 26);
  ctx.stroke();
}

function drawLens() {
  const { x, y } = state.mouse;
  const point = panelPoint(x, y);
  if (!point) return;
  const img = point.side === 'left' ? state.leftImg : state.rightImg;
  const R = 105;
  const zoom = 2.1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - R, y - R, R * 2, R * 2);
  const sx = (point.x / 100) * PANEL;
  const sy = (point.y / 100) * PANEL;
  ctx.drawImage(img, sx - R / zoom, sy - R / zoom, (R * 2) / zoom, (R * 2) / zoom, x - R, y - R, R * 2, R * 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.stroke();
}

function drawCleared(now) {
  drawPlay(now);
  state.buttons = []; // the overlay owns the clicks now, not the HUD beneath
  ctx.fillStyle = 'rgba(12,16,38,0.72)';
  ctx.fillRect(0, 0, W, H);
  roundRect(W / 2 - 330, 190, 660, 400, 26, '#fdf6ec', '#f2a541');
  const stars = starsFor();
  text('★'.repeat(stars) + '☆'.repeat(3 - stars), W / 2, 268, 74, '#f2a541');
  text('Scene cleared!', W / 2, 338, 46, '#33220c');
  text(`${state.scene.theme.name} · ${state.scene.differences.length} differences found in ${fmtTime(state.elapsed)}`, W / 2, 386, 21, '#6b5636', 'center', 600);
  text(`Score ${state.score} · misses ${state.misses} · hints used ${3 - state.hintsLeft}`, W / 2, 424, 21, '#6b5636', 'center', 600);
  text(`Atlas progress ${save.cleared}/${CENSUS.scenes} scenes · album ${Object.keys(save.album).length}/${KIND_IDS.length} kinds`, W / 2, 458, 19, '#6b5636', 'center', 600);
  button('next', W / 2 - 320, 500, 200, 58, state.mode === 'endless' ? 'Next round →' : 'Next scene →');
  button('replay', W / 2 - 100, 500, 200, 58, '↻ Replay');
  button('atlas', W / 2 + 120, 500, 200, 58, 'Atlas');
}

// ---- input and main loop ----------------------------------------------

function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  state.mouse = toCanvas(event);
  state.cursor.active = false;
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toCanvas(event);
  state.mouse = p;
  clickAt(p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  const step = event.shiftKey ? 42 : 16;
  if (event.key === 'ArrowLeft') { state.cursor.x -= step; state.cursor.active = true; }
  else if (event.key === 'ArrowRight') { state.cursor.x += step; state.cursor.active = true; }
  else if (event.key === 'ArrowUp') { state.cursor.y -= step; state.cursor.active = true; }
  else if (event.key === 'ArrowDown') { state.cursor.y += step; state.cursor.active = true; }
  else if (event.key === 'Enter' || event.key === ' ') clickAt(state.cursor.x, state.cursor.y);
  else if (event.key === 'h' || event.key === 'H') useHint();
  else if (event.key === 'b' || event.key === 'B') state.blink = !state.blink;
  else if (event.key === 'm' || event.key === 'M') state.magnifier = !state.magnifier;
  else if (event.key === 'Escape') state.screen = 'cover';
  else return;
  event.preventDefault();
});

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.screen === 'play' && !state.shot) state.elapsed = (now - state.startedAt) / 1000;
  state.buttons = [];
  if (state.screen === 'cover') drawCover(now);
  else if (state.screen === 'atlas') drawAtlas();
  else if (state.screen === 'album') drawAlbum();
  else if (state.screen === 'play') drawPlay(now);
  else if (state.screen === 'cleared') drawCleared(now);
  // Particles ride above every screen.
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5 * Math.max(0, p.life), 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  requestAnimationFrame(frame);
}

// Screenshot states (?shot=cover|play|atlas|cleared): deterministic scenes
// with some differences already found, so the cover shows markers, several
// still unfound, and the remaining counter — exactly what a player sees.
function setupShot(name) {
  state.shot = name;
  if (name === 'atlas') {
    for (let w = 0; w < 9; w++) for (let s = 0; s < 6; s++) save.stars[`${w}-${s}`] = 2 + ((w + s) % 2);
    state.screen = 'atlas';
  } else if (name === 'play') {
    startScene('campaign', 1, 4);
    state.elapsed = 83;
    state.score = 475;
    state.combo = 3;
    for (const diff of state.scene.differences.slice(0, 4)) {
      diff.found = true;
      state.found++;
    }
  } else if (name === 'cleared') {
    startScene('campaign', 2, 5);
    state.elapsed = 141;
    state.score = 1780;
    for (const diff of state.scene.differences) diff.found = true;
    state.found = state.scene.differences.length;
    save.cleared = 37;
    state.screen = 'cleared';
  } else if (name === 'album') {
    for (const kind of KIND_IDS.slice(0, 21)) save.album[kind] = 3;
    state.screen = 'album';
  } else {
    save.cleared = 37;
    for (const kind of KIND_IDS.slice(0, 21)) save.album[kind] = 3;
    state.screen = 'cover';
  }
}

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) setupShot(shotName);
say('Twin Atlas. Open the atlas, take the daily challenge, or start an endless chain.');
requestAnimationFrame(frame);
