// Twin Atlas — painting.
//
// Everything is drawn with canvas paths at play time: no image files, no
// fonts to load, nothing fetched. A panel is painted once into an
// offscreen canvas when a scene starts (sky, backdrop silhouettes, floor,
// then every object back-to-front), and each frame after that is two
// drawImage calls plus markers and particles — which is how the densest
// scene stays far inside the 16.7ms frame budget. Objects are small
// parametric drawings: kind + palette colours + variant + flip, so the
// same 36 kinds dress differently in every one of the 24 worlds.

import { Rng } from './prng.js';

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function box(ctx, x, y, w, h, fill, r = 0) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function stroke(ctx, points, color, width) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Ambient particles: stars, snow, bubbles, fireflies, petals. */
function sparkles(ctx, theme, seed, w, h, u) {
  const rng = new Rng(seed).fork('sparkle');
  const count = theme.sparkle === 'stars' ? 90 : 46;
  for (let i = 0; i < count; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h * 0.92);
    const r = rng.range(0.14, 0.42) * u;
    if (theme.sparkle === 'bubbles') {
      ctx.beginPath();
      ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (theme.sparkle === 'fireflies') {
      circle(ctx, x, y, r * 2.1, 'rgba(255,230,150,0.28)');
      circle(ctx, x, y, r, 'rgba(255,240,180,0.95)');
    } else if (theme.sparkle === 'petals') {
      ellipse(ctx, x, y, r * 1.6, r, 'rgba(255,255,255,0.5)');
    } else {
      circle(ctx, x, y, r, theme.sparkle === 'snow' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.85)');
    }
  }
}

/** Two silhouette layers whose shape depends on the world's backdrop. */
function backdrop(ctx, theme, seed, w, h, u) {
  const rng = new Rng(seed).fork('backdrop');
  const layers = [
    { color: theme.far, base: h * 0.66, amp: h * 0.16 },
    { color: theme.near, base: h * 0.78, amp: h * 0.13 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    if (theme.backdrop === 'roofs') {
      let x = 0;
      ctx.lineTo(0, layer.base);
      while (x < w) {
        const bw = rng.range(7, 13) * u;
        const bh = rng.range(0.35, 1) * layer.amp * 1.7;
        ctx.lineTo(x, layer.base - bh);
        ctx.lineTo(x + bw * 0.5, layer.base - bh - 1.6 * u);
        ctx.lineTo(x + bw, layer.base - bh);
        ctx.lineTo(x + bw, layer.base);
        x += bw;
      }
    } else if (theme.backdrop === 'peaks') {
      let x = 0;
      ctx.lineTo(0, layer.base);
      while (x < w) {
        const pw = rng.range(11, 19) * u;
        ctx.lineTo(x + pw * 0.5, layer.base - rng.range(0.6, 1.25) * layer.amp * 1.6);
        ctx.lineTo(x + pw, layer.base);
        x += pw;
      }
    } else {
      // hills, dunes and waves are all rolling curves at different tempos
      const tempo = theme.backdrop === 'waves' ? 0.055 : theme.backdrop === 'dunes' ? 0.02 : 0.032;
      const phase = rng.range(0, 9);
      for (let x = 0; x <= w; x += 4) {
        const y = layer.base - Math.abs(Math.sin(x * tempo / u * 6 + phase)) * layer.amp;
        ctx.lineTo(x, y);
      }
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
  }
}

/** The floor band and its pattern: grass tufts, cobbles, craters... */
function floor(ctx, theme, seed, w, h, u) {
  const top = h * 0.8;
  const grad = ctx.createLinearGradient(0, top, 0, h);
  grad.addColorStop(0, theme.ground);
  grad.addColorStop(1, theme.groundDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, top, w, h - top);
  const rng = new Rng(seed).fork('floor');
  for (let i = 0; i < 130; i++) {
    const x = rng.range(0, w);
    const y = rng.range(top + 2, h - 2);
    const s = rng.range(0.3, 0.9) * u * (0.5 + (y - top) / (h - top));
    if (theme.floor === 'grass' || theme.floor === 'leaves') {
      stroke(ctx, [[x, y], [x - s * 0.4, y - s], [x, y], [x + s * 0.4, y - s * 1.1]], theme.groundDark, 1.4);
    } else if (theme.floor === 'cobble') {
      ellipse(ctx, x, y, s * 1.5, s * 0.55, 'rgba(255,255,255,0.14)');
    } else if (theme.floor === 'crater') {
      ellipse(ctx, x, y, s * 1.8, s * 0.6, 'rgba(0,0,0,0.22)');
      ellipse(ctx, x, y - s * 0.18, s * 1.3, s * 0.4, 'rgba(255,255,255,0.10)');
    } else if (theme.floor === 'water') {
      stroke(ctx, [[x - s * 1.6, y], [x - s * 0.5, y - s * 0.4], [x + s * 0.6, y], [x + s * 1.6, y - s * 0.4]], 'rgba(255,255,255,0.4)', 1.6);
    } else {
      ellipse(ctx, x, y, s * 1.4, s * 0.45, 'rgba(255,255,255,0.35)');
    }
  }
}

/** Soft contact shadow under grounded objects. */
function shadow(ctx, u) {
  ellipse(ctx, 0, 4.4 * u, 4.2 * u, 0.9 * u, 'rgba(0,0,0,0.18)');
}

/**
 * Draw one object centred on the origin. `u` is one panel unit in pixels
 * (panel width / 100); the caller has already translated, scaled by the
 * object's size and mirrored if needed. Colours come from the object, so a
 * recolor mutation is simply a different `color` arriving here.
 */
function paintObject(ctx, obj, theme, u) {
  const c = obj.color;
  const a = obj.accent;
  const ink = theme.ink;
  switch (obj.kind) {
    case 'pine':
      shadow(ctx, u);
      box(ctx, -0.55 * u, 2.2 * u, 1.1 * u, 2.2 * u, '#7a4a2d', 0.3 * u);
      tri(ctx, -3.6 * u, 2.6 * u, 3.6 * u, 2.6 * u, 0, -1.4 * u, c);
      tri(ctx, -2.9 * u, 0.4 * u, 2.9 * u, 0.4 * u, 0, -3.4 * u, c);
      tri(ctx, -2.1 * u, -1.8 * u, 2.1 * u, -1.8 * u, 0, -5.6 * u, c);
      circle(ctx, 0, -5.6 * u, 0.55 * u, a);
      break;
    case 'oak':
      shadow(ctx, u);
      box(ctx, -0.6 * u, 0.6 * u, 1.2 * u, 3.8 * u, '#7a4a2d', 0.4 * u);
      circle(ctx, -2.2 * u, -1.6 * u, 2.5 * u, c);
      circle(ctx, 2.2 * u, -1.6 * u, 2.5 * u, c);
      circle(ctx, 0, -3.6 * u, 2.9 * u, c);
      circle(ctx, -1.4 * u, -3 * u, 0.55 * u, a);
      circle(ctx, 1.6 * u, -2.2 * u, 0.55 * u, a);
      circle(ctx, 0.2 * u, -4.6 * u, 0.55 * u, a);
      break;
    case 'palm':
      shadow(ctx, u);
      stroke(ctx, [[0, 4.4 * u], [0.7 * u, 0], [1.6 * u, -3.4 * u]], '#8a5a33', 1.1 * u);
      for (let i = 0; i < 6; i++) {
        const ang = Math.PI * (0.08 + i * 0.17);
        stroke(ctx, [[1.6 * u, -3.6 * u], [1.6 * u + Math.cos(ang) * 3.4 * u, -3.6 * u - Math.sin(ang) * 2.2 * u + 0.8 * u]], c, 0.85 * u);
      }
      circle(ctx, 1.2 * u, -3.1 * u, 0.6 * u, a);
      circle(ctx, 2.1 * u, -3 * u, 0.6 * u, a);
      break;
    case 'flower':
      stroke(ctx, [[0, 4.4 * u], [0, -0.6 * u]], '#3f7d4a', 0.55 * u);
      ellipse(ctx, -1.3 * u, 2.4 * u, 1.5 * u, 0.6 * u, '#4c9959');
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        circle(ctx, Math.cos(ang) * 1.9 * u, -2.2 * u + Math.sin(ang) * 1.9 * u, 1.45 * u, c);
      }
      circle(ctx, 0, -2.2 * u, 1.35 * u, a);
      break;
    case 'mushroom':
      shadow(ctx, u);
      box(ctx, -1.1 * u, -0.4 * u, 2.2 * u, 4.6 * u, '#f6ead6', 0.8 * u);
      ctx.beginPath();
      ctx.arc(0, -0.2 * u, 4 * u, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      circle(ctx, -1.8 * u, -2.2 * u, 0.7 * u, '#ffffff');
      circle(ctx, 1.2 * u, -3 * u, 0.55 * u, '#ffffff');
      circle(ctx, 2.4 * u, -1.4 * u, 0.5 * u, a);
      break;
    case 'rock':
      shadow(ctx, u);
      ctx.beginPath();
      ctx.moveTo(-4 * u, 4.2 * u);
      ctx.lineTo(-3 * u, -0.6 * u);
      ctx.lineTo(-0.6 * u, -3.2 * u);
      ctx.lineTo(2.4 * u, -2.2 * u);
      ctx.lineTo(4 * u, 1.4 * u);
      ctx.lineTo(3.4 * u, 4.2 * u);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      tri(ctx, -0.6 * u, -3.2 * u, 2.4 * u, -2.2 * u, 0.4 * u, 0.6 * u, a);
      break;
    case 'cactus':
      shadow(ctx, u);
      box(ctx, -1.2 * u, -4.6 * u, 2.4 * u, 9 * u, c, 1.1 * u);
      box(ctx, -3.4 * u, -2.4 * u, 1.5 * u, 3.6 * u, c, 0.7 * u);
      box(ctx, 2 * u, -3.4 * u, 1.5 * u, 4.2 * u, c, 0.7 * u);
      circle(ctx, 0, -5 * u, 0.9 * u, a);
      break;
    case 'coral':
      shadow(ctx, u);
      for (const [dx, hgt] of [[-2.4, 5.4], [-0.8, 7.2], [0.9, 6.2], [2.5, 4.6]]) {
        stroke(ctx, [[dx * u, 4.4 * u], [dx * u * 1.15, (4.4 - hgt) * u]], c, 1.15 * u);
        circle(ctx, dx * u * 1.15, (4.4 - hgt) * u, 0.75 * u, a);
      }
      break;
    case 'crystal':
      shadow(ctx, u);
      tri(ctx, -2.6 * u, 4.4 * u, -0.4 * u, 4.4 * u, -1.6 * u, -3.6 * u, c);
      tri(ctx, -0.4 * u, 4.4 * u, 2.2 * u, 4.4 * u, 0.7 * u, -5.4 * u, a);
      tri(ctx, 1.8 * u, 4.4 * u, 3.8 * u, 4.4 * u, 3 * u, -1.8 * u, c);
      circle(ctx, 0.7 * u, -5.9 * u, 0.45 * u, '#ffffff');
      break;
    case 'pumpkin':
      shadow(ctx, u);
      ellipse(ctx, 0, 0.8 * u, 4.1 * u, 3.6 * u, c);
      ellipse(ctx, 0, 0.8 * u, 2.2 * u, 3.6 * u, 'rgba(0,0,0,0.10)');
      box(ctx, -0.45 * u, -3.6 * u, 0.9 * u, 1.5 * u, '#3f7d4a', 0.3 * u);
      tri(ctx, -2.2 * u, -0.6 * u, -0.9 * u, -0.6 * u, -1.55 * u, 0.7 * u, ink);
      tri(ctx, 0.9 * u, -0.6 * u, 2.2 * u, -0.6 * u, 1.55 * u, 0.7 * u, ink);
      stroke(ctx, [[-2 * u, 2.4 * u], [-0.7 * u, 3.1 * u], [0.7 * u, 2.4 * u], [2 * u, 3.1 * u]], ink, 0.5 * u);
      break;
    case 'snowman':
      shadow(ctx, u);
      circle(ctx, 0, 2.2 * u, 2.9 * u, '#ffffff');
      circle(ctx, 0, -1.9 * u, 2 * u, '#ffffff');
      circle(ctx, -0.7 * u, -2.3 * u, 0.28 * u, ink);
      circle(ctx, 0.7 * u, -2.3 * u, 0.28 * u, ink);
      tri(ctx, 0, -1.8 * u, 2.2 * u, -1.45 * u, 0, -1.25 * u, '#e8873a');
      box(ctx, -2 * u, -4.4 * u, 4 * u, 0.7 * u, c, 0.3 * u);
      box(ctx, -1.3 * u, -6.2 * u, 2.6 * u, 1.9 * u, c, 0.3 * u);
      circle(ctx, 0, 1.2 * u, 0.35 * u, a);
      circle(ctx, 0, 2.6 * u, 0.35 * u, a);
      break;
    case 'cloud':
      ellipse(ctx, -2 * u, 0.6 * u, 2.6 * u, 1.7 * u, '#ffffff');
      ellipse(ctx, 1.8 * u, 0.6 * u, 2.8 * u, 1.8 * u, '#ffffff');
      ellipse(ctx, 0, -0.9 * u, 2.7 * u, 2.1 * u, '#ffffff');
      circle(ctx, -1 * u, -0.2 * u, 0.32 * u, ink);
      circle(ctx, 1.1 * u, -0.2 * u, 0.32 * u, ink);
      stroke(ctx, [[-0.8 * u, 0.9 * u], [0, 1.5 * u], [0.9 * u, 0.9 * u]], ink, 0.32 * u);
      circle(ctx, -2.4 * u, 0.7 * u, 0.55 * u, c);
      circle(ctx, 2.6 * u, 0.7 * u, 0.55 * u, c);
      break;
    case 'sun':
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        stroke(ctx, [[Math.cos(ang) * 3.1 * u, Math.sin(ang) * 3.1 * u], [Math.cos(ang) * 4.7 * u, Math.sin(ang) * 4.7 * u]], a, 0.8 * u);
      }
      circle(ctx, 0, 0, 3 * u, c);
      circle(ctx, -1 * u, -0.4 * u, 0.34 * u, ink);
      circle(ctx, 1 * u, -0.4 * u, 0.34 * u, ink);
      stroke(ctx, [[-1.1 * u, 0.9 * u], [0, 1.7 * u], [1.1 * u, 0.9 * u]], ink, 0.4 * u);
      break;
    case 'moon':
      circle(ctx, 0, 0, 3.4 * u, c);
      circle(ctx, 1.7 * u, -1 * u, 2.9 * u, theme.sky[0]);
      circle(ctx, -1.8 * u, 1.2 * u, 0.5 * u, a);
      circle(ctx, -0.6 * u, -1.9 * u, 0.4 * u, a);
      break;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = (i % 2 === 0 ? 4.4 : 1.9) * u;
        const x = Math.cos(ang) * r;
        const y = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      circle(ctx, 0, 0, 0.8 * u, a);
      break;
    case 'planet':
      circle(ctx, 0, 0, 3 * u, c);
      ellipse(ctx, -1 * u, -1 * u, 1.1 * u, 0.7 * u, a);
      ellipse(ctx, 1.2 * u, 1.1 * u, 1.3 * u, 0.8 * u, a);
      ctx.beginPath();
      ctx.ellipse(0, 0.4 * u, 5 * u, 1.35 * u, -0.32, 0, Math.PI * 2);
      ctx.strokeStyle = a;
      ctx.lineWidth = 0.85 * u;
      ctx.stroke();
      break;
    case 'bird':
      ellipse(ctx, 0, 0.4 * u, 2.9 * u, 2 * u, c);
      circle(ctx, 2.3 * u, -1.3 * u, 1.5 * u, c);
      tri(ctx, 3.6 * u, -1.5 * u, 5 * u, -1 * u, 3.6 * u, -0.6 * u, a);
      circle(ctx, 2.6 * u, -1.6 * u, 0.3 * u, ink);
      ellipse(ctx, -0.4 * u, 0.2 * u, 1.8 * u, 1.1 * u, a);
      tri(ctx, -2.6 * u, 0, -4.8 * u, -1.2 * u, -4.4 * u, 1.2 * u, a);
      break;
    case 'butterfly':
      ellipse(ctx, -2.2 * u, -1.4 * u, 2.2 * u, 1.6 * u, c);
      ellipse(ctx, 2.2 * u, -1.4 * u, 2.2 * u, 1.6 * u, c);
      ellipse(ctx, -1.9 * u, 1.5 * u, 1.8 * u, 1.3 * u, a);
      ellipse(ctx, 1.9 * u, 1.5 * u, 1.8 * u, 1.3 * u, a);
      ellipse(ctx, 0, 0, 0.55 * u, 2.6 * u, ink);
      stroke(ctx, [[0, -2.4 * u], [-1.6 * u, -4.2 * u]], ink, 0.3 * u);
      stroke(ctx, [[0, -2.4 * u], [1.6 * u, -4.2 * u]], ink, 0.3 * u);
      break;
    case 'fish':
      ellipse(ctx, -0.4 * u, 0, 3.4 * u, 2 * u, c);
      tri(ctx, 2.6 * u, 0, 5 * u, -2.2 * u, 5 * u, 2.2 * u, a);
      circle(ctx, -2.2 * u, -0.5 * u, 0.42 * u, ink);
      tri(ctx, -0.4 * u, -1.7 * u, 1.2 * u, -3.2 * u, 1.6 * u, -1.4 * u, a);
      stroke(ctx, [[-1.2 * u, -1.7 * u], [-1.7 * u, 0], [-1.2 * u, 1.7 * u]], a, 0.45 * u);
      break;
    case 'shell':
      shadow(ctx, u);
      ctx.beginPath();
      ctx.arc(0, 2.4 * u, 3.9 * u, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        stroke(ctx, [[0, 2.4 * u], [i * 1.7 * u, (2.4 - Math.sqrt(Math.max(0, 15.2 - (i * 1.7) ** 2))) * u]], a, 0.4 * u);
      }
      box(ctx, -4 * u, 2.2 * u, 8 * u, 1 * u, a, 0.45 * u);
      break;
    case 'house':
      shadow(ctx, u);
      box(ctx, -3.2 * u, -0.6 * u, 6.4 * u, 5 * u, '#f6ead6', 0.3 * u);
      tri(ctx, -4 * u, -0.6 * u, 4 * u, -0.6 * u, 0, -4.6 * u, c);
      box(ctx, -0.9 * u, 1.2 * u, 1.8 * u, 3.2 * u, a, 0.7 * u);
      box(ctx, -2.7 * u, 0.6 * u, 1.5 * u, 1.5 * u, '#ffe9a8', 0.2 * u);
      box(ctx, 1.4 * u, 0.6 * u, 1.5 * u, 1.5 * u, '#ffe9a8', 0.2 * u);
      box(ctx, 2 * u, -4.4 * u, 1.1 * u, 2.2 * u, '#9a6a4a', 0.2 * u);
      break;
    case 'tower':
      shadow(ctx, u);
      box(ctx, -2 * u, -3.4 * u, 4 * u, 7.8 * u, '#cfd6dd', 0.3 * u);
      for (let i = -1; i <= 1; i++) box(ctx, i * 1.7 * u - 0.6 * u, -4.8 * u, 1.2 * u, 1.5 * u, '#cfd6dd', 0.2 * u);
      tri(ctx, -2.7 * u, -4.6 * u, 2.7 * u, -4.6 * u, 0, -7.4 * u, c);
      box(ctx, -0.8 * u, 1.4 * u, 1.6 * u, 3 * u, a, 0.7 * u);
      box(ctx, -0.65 * u, -2.4 * u, 1.3 * u, 1.6 * u, '#ffe9a8', 0.6 * u);
      break;
    case 'castle':
      shadow(ctx, u);
      box(ctx, -4.4 * u, -1 * u, 8.8 * u, 5.4 * u, '#cfd6dd', 0.3 * u);
      box(ctx, -4.6 * u, -4.6 * u, 2.4 * u, 8.8 * u, '#bcc7d1', 0.3 * u);
      box(ctx, 2.2 * u, -4.6 * u, 2.4 * u, 8.8 * u, '#bcc7d1', 0.3 * u);
      tri(ctx, -5.1 * u, -4.6 * u, -1.7 * u, -4.6 * u, -3.4 * u, -7.6 * u, c);
      tri(ctx, 1.7 * u, -4.6 * u, 5.1 * u, -4.6 * u, 3.4 * u, -7.6 * u, c);
      box(ctx, -1.2 * u, 0.8 * u, 2.4 * u, 3.6 * u, a, 1 * u);
      circle(ctx, 0, -2.6 * u, 0.8 * u, '#ffe9a8');
      break;
    case 'lamp':
      shadow(ctx, u);
      box(ctx, -0.35 * u, -2.6 * u, 0.7 * u, 7 * u, ink, 0.3 * u);
      circle(ctx, 0, -3.6 * u, 2.5 * u, 'rgba(255,225,150,0.35)');
      circle(ctx, 0, -3.6 * u, 1.55 * u, c);
      tri(ctx, -1.9 * u, -4.9 * u, 1.9 * u, -4.9 * u, 0, -6.6 * u, a);
      box(ctx, -1.3 * u, 4 * u, 2.6 * u, 0.7 * u, ink, 0.3 * u);
      break;
    case 'boat':
      tri(ctx, -4.4 * u, 2.2 * u, 4.4 * u, 2.2 * u, 3 * u, 4.4 * u, c);
      box(ctx, -4.4 * u, 2.2 * u, 8.8 * u, 0.9 * u, a, 0.3 * u);
      stroke(ctx, [[0, 2.2 * u], [0, -5.4 * u]], ink, 0.5 * u);
      tri(ctx, 0.5 * u, -5.2 * u, 0.5 * u, 1.6 * u, 3.9 * u, 1.6 * u, '#ffffff');
      tri(ctx, -0.5 * u, -4.4 * u, -0.5 * u, 1.6 * u, -3.3 * u, 1.6 * u, a);
      tri(ctx, 0, -5.4 * u, 2 * u, -4.8 * u, 0, -4.2 * u, c);
      break;
    case 'rocket':
      ellipse(ctx, 0, -1 * u, 2 * u, 4.4 * u, '#eef2f5');
      tri(ctx, -2 * u, -3.4 * u, 2 * u, -3.4 * u, 0, -6.6 * u, c);
      circle(ctx, 0, -1.6 * u, 1.05 * u, a);
      tri(ctx, -1.9 * u, 1.4 * u, -4 * u, 4.4 * u, -1.7 * u, 4 * u, c);
      tri(ctx, 1.9 * u, 1.4 * u, 4 * u, 4.4 * u, 1.7 * u, 4 * u, c);
      tri(ctx, -1 * u, 3.4 * u, 1 * u, 3.4 * u, 0, 6.2 * u, '#ffb35c');
      break;
    case 'balloon':
      ellipse(ctx, 0, -2.2 * u, 3.4 * u, 4 * u, c);
      ellipse(ctx, 0, -2.2 * u, 1.6 * u, 4 * u, a);
      stroke(ctx, [[-2.2 * u, 1 * u], [-1.2 * u, 3.4 * u]], ink, 0.32 * u);
      stroke(ctx, [[2.2 * u, 1 * u], [1.2 * u, 3.4 * u]], ink, 0.32 * u);
      box(ctx, -1.4 * u, 3.3 * u, 2.8 * u, 1.9 * u, '#9a6a4a', 0.3 * u);
      break;
    case 'kite':
      tri(ctx, 0, -5 * u, 3.2 * u, -0.8 * u, 0, -0.8 * u, c);
      tri(ctx, 0, -5 * u, -3.2 * u, -0.8 * u, 0, -0.8 * u, a);
      tri(ctx, 0, 3.6 * u, 3.2 * u, -0.8 * u, 0, -0.8 * u, a);
      tri(ctx, 0, 3.6 * u, -3.2 * u, -0.8 * u, 0, -0.8 * u, c);
      stroke(ctx, [[0, 3.6 * u], [1.2 * u, 5.6 * u], [-0.6 * u, 7.4 * u]], ink, 0.3 * u);
      circle(ctx, 0.9 * u, 5.2 * u, 0.5 * u, c);
      circle(ctx, -0.4 * u, 6.8 * u, 0.5 * u, a);
      break;
    case 'car':
      shadow(ctx, u);
      box(ctx, -4.6 * u, -0.4 * u, 9.2 * u, 2.9 * u, c, 1 * u);
      box(ctx, -2.9 * u, -3 * u, 5.6 * u, 2.9 * u, c, 1.1 * u);
      box(ctx, -2.3 * u, -2.6 * u, 2.2 * u, 1.9 * u, '#cfeef7', 0.4 * u);
      box(ctx, 0.4 * u, -2.6 * u, 2.2 * u, 1.9 * u, '#cfeef7', 0.4 * u);
      circle(ctx, -2.9 * u, 2.6 * u, 1.35 * u, ink);
      circle(ctx, 2.9 * u, 2.6 * u, 1.35 * u, ink);
      circle(ctx, -2.9 * u, 2.6 * u, 0.6 * u, a);
      circle(ctx, 2.9 * u, 2.6 * u, 0.6 * u, a);
      circle(ctx, 4.3 * u, 0.7 * u, 0.5 * u, '#ffe9a8');
      break;
    case 'tent':
      shadow(ctx, u);
      tri(ctx, -4.8 * u, 4.4 * u, 4.8 * u, 4.4 * u, 0, -4.2 * u, c);
      tri(ctx, -1.7 * u, 4.4 * u, 1.7 * u, 4.4 * u, 0, -0.8 * u, a);
      tri(ctx, 0, -4.2 * u, 2.1 * u, -3.6 * u, 0, -3 * u, a);
      stroke(ctx, [[0, -4.2 * u], [0, -5.4 * u]], ink, 0.35 * u);
      break;
    case 'umbrella':
      shadow(ctx, u);
      ctx.beginPath();
      ctx.arc(0, -0.8 * u, 4.6 * u, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -0.8 * u, 2.4 * u, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = a;
      ctx.fill();
      stroke(ctx, [[0, -0.8 * u], [0, 4.2 * u], [1.2 * u, 4.8 * u]], ink, 0.5 * u);
      break;
    case 'windmill':
      shadow(ctx, u);
      tri(ctx, -2.2 * u, 4.4 * u, 2.2 * u, 4.4 * u, 1.1 * u, -2.6 * u, '#f6ead6');
      tri(ctx, -2.2 * u, 4.4 * u, -1.1 * u, -2.6 * u, 1.1 * u, -2.6 * u, '#e8d8bc');
      box(ctx, -0.8 * u, 1.6 * u, 1.6 * u, 2.8 * u, a, 0.6 * u);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + 0.5;
        const bx = Math.cos(ang) * 4.1 * u;
        const by = -3.4 * u + Math.sin(ang) * 4.1 * u;
        stroke(ctx, [[0, -3.4 * u], [bx, by]], ink, 0.45 * u);
        box(ctx, bx - 0.85 * u, by - 0.85 * u, 1.7 * u, 1.7 * u, c, 0.3 * u);
      }
      circle(ctx, 0, -3.4 * u, 0.65 * u, a);
      break;
    case 'lighthouse':
      shadow(ctx, u);
      tri(ctx, -2.1 * u, 4.4 * u, 2.1 * u, 4.4 * u, 1.4 * u, -3.6 * u, '#ffffff');
      box(ctx, -1.85 * u, 0.6 * u, 3.7 * u, 1.7 * u, c, 0.2 * u);
      box(ctx, -1.6 * u, -2.6 * u, 3.2 * u, 1.5 * u, c, 0.2 * u);
      box(ctx, -1.5 * u, -5.2 * u, 3 * u, 1.7 * u, '#ffe9a8', 0.3 * u);
      tri(ctx, -2 * u, -5.2 * u, 2 * u, -5.2 * u, 0, -7 * u, a);
      tri(ctx, 1.5 * u, -4.4 * u, 6.4 * u, -5.8 * u, 6.4 * u, -3 * u, 'rgba(255,233,168,0.45)');
      break;
    case 'signpost':
      shadow(ctx, u);
      box(ctx, -0.4 * u, -4.4 * u, 0.8 * u, 8.8 * u, '#8a5a33', 0.3 * u);
      box(ctx, -0.4 * u, -4.6 * u, 4.6 * u, 1.5 * u, c, 0.4 * u);
      tri(ctx, 4.2 * u, -4.6 * u, 5.6 * u, -3.85 * u, 4.2 * u, -3.1 * u, c);
      box(ctx, -4.2 * u, -2.4 * u, 3.8 * u, 1.5 * u, a, 0.4 * u);
      tri(ctx, -4.2 * u, -2.4 * u, -5.6 * u, -1.65 * u, -4.2 * u, -0.9 * u, a);
      circle(ctx, 0, -5 * u, 0.6 * u, c);
      break;
    case 'bridge':
      shadow(ctx, u);
      ctx.beginPath();
      ctx.arc(0, 4.6 * u, 5.2 * u, Math.PI * 1.08, Math.PI * 1.92);
      ctx.strokeStyle = c;
      ctx.lineWidth = 1.5 * u;
      ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        const x = i * 2.1 * u;
        const y = 4.6 * u - Math.sqrt(Math.max(0, (5.2 * u) ** 2 - x * x));
        stroke(ctx, [[x, y], [x, y - 1.9 * u]], a, 0.5 * u);
        circle(ctx, x, y - 2.2 * u, 0.5 * u, a);
      }
      break;
    case 'igloo':
      shadow(ctx, u);
      ctx.beginPath();
      ctx.arc(0, 4.2 * u, 4.4 * u, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      stroke(ctx, [[-4.2 * u, 1.6 * u], [4.2 * u, 1.6 * u]], '#cfe4f0', 0.4 * u);
      stroke(ctx, [[-3.4 * u, -1.2 * u], [3.4 * u, -1.2 * u]], '#cfe4f0', 0.4 * u);
      box(ctx, -1.1 * u, 1.2 * u, 2.2 * u, 3 * u, c, 1 * u);
      circle(ctx, 2.8 * u, -2.6 * u, 0.55 * u, a);
      break;
    default:
      circle(ctx, 0, 0, 3.4 * u, c);
      circle(ctx, 0, 0, 1.6 * u, a);
  }
  if (obj.stripe) {
    // The stripe mutation: a bold sash across the object, impossible to
    // miss once seen, easy to overlook in a crowded field.
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 4.6 * u, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(-0.6);
    box(ctx, -5.4 * u, -0.85 * u, 10.8 * u, 1.7 * u, a, 0);
    ctx.restore();
  }
}

/**
 * Paint one whole picture (left field or right twin) into a fresh canvas
 * of `size` pixels square. Called once per scene, never per frame.
 */
export function paintPanel(scene, objects, size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const u = size / 100;
  const theme = scene.theme;
  const sky = ctx.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, theme.sky[0]);
  sky.addColorStop(1, theme.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size, size);
  sparkles(ctx, theme, scene.seed, size, size, u);
  backdrop(ctx, theme, scene.seed, size, size, u);
  floor(ctx, theme, scene.seed, size, size, u);
  const sorted = objects.filter((o) => !o.gone).slice().sort((p, q) => p.y - q.y);
  for (const obj of sorted) {
    ctx.save();
    ctx.translate(obj.x * u, obj.y * u);
    ctx.scale((obj.flip ? -1 : 1) * obj.s, obj.s);
    paintObject(ctx, obj, theme, u);
    ctx.restore();
  }
  return canvas;
}

/** A found-difference marker: ring, check tick and a soft glow. */
export function paintMarker(ctx, x, y, r, pulse) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * (1 + pulse * 0.06), 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = Math.max(3, r * 0.16);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * (1 + pulse * 0.06), 0, Math.PI * 2);
  ctx.strokeStyle = '#1faa59';
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.stroke();
  stroke(ctx, [[x - r * 0.42, y + r * 0.02], [x - r * 0.12, y + r * 0.36], [x + r * 0.48, y - r * 0.38]], '#1faa59', Math.max(2.5, r * 0.14));
  ctx.restore();
}
