/* =====================================================================
   1. CORE — maths, easing, deterministic randomness, glyph lettering
   Everything on screen is a pure function of film time, so scrubbing,
   pausing and slow playback always show exactly the same frame.
   ===================================================================== */
/* FORMAT: the same scenes can be framed 16:9 (default) or 9:16. VIEW is the part of the picture plane that ends up on screen, in
   units of the 1920 x 1080 master frame. window.FILM_OPTIONS (set before the page runs) or ?format=tall in the address choose it:
   tall = 9:16, fine = offline quality for video, grain = film grain, yuv = video export, silent = do not load sound, debug = FILM.run */
const OPT = Object.assign({}, typeof window === 'undefined' ? 0 : window.FILM_OPTIONS), TALL = !!OPT.tall || typeof location !== 'undefined' && /[?&]format=tall\b/.test(location.search);
const VIEW = { x: 0, y: 0, w: 1920, h: 1080, mx: null, my: 0, mr: 1, measure: 0 };
const EDGE = TALL ? 200 : 100, NEAR = TALL ? 60 : 0, BARS = TALL ? 0 : 138, SPAN = TALL ? 2300 : 900; // culling margins; BARS = height of the cinema bars
const TAU = Math.PI * 2, RAD = Math.PI / 180, VW = 1920, VH = 1080;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const ss = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const h2 = (a, b) => hash(a * 57.31 + b * 131.77 + 0.5);
const rr = (seed, i, a, b) => a + (b - a) * h2(seed, i);
const noise = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h2(i, s), h2(i + 1, s), u) * 2 - 1; };
const wrap = (x, p) => { x = (x + p / 2) % p; return (x < 0 ? x + p : x) - p / 2; };
const bump = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x));

const EASE = {
  lin: t => t,
  inQ: t => t * t, outQ: t => 1 - (1 - t) * (1 - t), io: t => t * t * (3 - 2 * t),
  inC: t => t * t * t, outC: t => 1 - Math.pow(1 - t, 3),
  ioC: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  inE: t => t <= 0 ? 0 : Math.pow(2, 9 * t - 9), outE: t => t >= 1 ? 1 : 1 - Math.pow(2, -9 * t),
  ioS: t => .5 - .5 * Math.cos(Math.PI * t),
  back: t => { const c = 1.9; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; },
  anti: t => { const c = 1.5; return (c + 1) * t * t * t - c * t * t; },
  hold: t => t >= 1 ? 1 : 0
};
/* scalar automation curve: C([t,v,ease],...) → f(T) */
const C = (...k) => T => {
  if (T <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (T < k[i][0]) {
    const a = k[i - 1], b = k[i];
    return lerp(a[1], b[1], (EASE[b[2]] || EASE.io)((T - a[0]) / (b[0] - a[0])));
  }
  return k[k.length - 1][1];
};
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* FILLED OUTLINES THAT CAN CRASH THE GRAPHICS CARD. Chrome's graphics library (Skia) paints small shapes with 100 commands or fewer in a way
   that can bring down the graphics process: the picture freezes for most of a second and every painted picture is lost. Measured in
   Chrome 159 on an Intel chip with random shapes: outlines that cross themselves 1 in 50,000, hair-thin tapering ones 1 in a million,
   convex and solid ones, bands and strokes none in millions. One scene can paint 10,000 shapes a second, so rare is not enough.
   Longer outlines are painted another way, which never failed: safe() adds a point of zero size a hundred times. That way costs more, so
   outline(points) asks first whether the shape is risky, and many thin shapes of one colour share one outline: cracks(), bundle(). */
let KX = 1; // pixels of the canvas per unit of the 1920 x 1080 frame, set before anything is painted
const safe = (x, y, g = ctx) => { g.moveTo(x, y); for (let i = 0; i < 100; i++) g.lineTo(x, y); };
const risky = p => { // p: the points [x, y] of a closed outline. Is it thinner than 2.5 pixels, or does it cross itself?
  const n = p.length; if (n > 99) return false; let A = 0, L = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); } if (Math.abs(A) * KX < 2.5 * L) return true;
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % n]; if (side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0) return true; } return false;
};
/** path of a closed shape from its points, ready for fill(): the way to paint every polygon of your own */
const outline = (p, g = ctx) => { g.beginPath(); if (risky(p)) safe(p[0][0], p[0][1], g); for (let i = 0; i < p.length; i++) i ? g.lineTo(p[i][0], p[i][1]) : g.moveTo(p[0][0], p[0][1]); g.closePath(); };
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* COLOURS OF THE FIGHTERS. PAINT in 05_facts.js names one colour for each. All the others of theirs (cloth, beam, title, impact frames) were
   mixed for the first blue and red. dye('z', colour) moves such a colour from the first to the new one, so everything follows; with the
   first colours it returns what it got. Write new colours of a fighter the same way, as if he were still blue ('z') or red ('v'). */
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2; return [d ? (x === r ? (g - b) / d + 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6 / 6 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const unhsl = (h, s, l) => [0, 8, 4].map(n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); });
const TURN = Object.fromEntries(Object.entries({ z: [64, 196, 255], v: [255, 34, 48] }).map(([who, first]) => { const a = hsl(first), b = hsl(PAINT[who]); return [who, String(first) === String(PAINT[who]) ? null : { from: a[0], to: b[0], s: Math.min(1, b[1] / a[1]) }]; }));
const TURNED = new Map(), dye = (who, c) => {
  const t = TURN[who], key = who + c; if (!t) return c; if (TURNED.has(key)) return TURNED.get(key); const hex = c[0] === '#', q = hex ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : typeof c === 'string' ? c.match(/[\d.]+/g).map(Number) : c;
  const [h, s, l] = hsl(q), n = unhsl((t.to + .4 * ((h - t.from + 1.5) % 1 - .5) + 1) % 1, s * t.s, l), r = hex ? '#' + n.map(v => v.toString(16).padStart(2, '0')).join('') : typeof c === 'string' ? `rgba(${n},${q[3] ?? 1})` : n; TURNED.set(key, r); return r;
};
const COL = {
  z: PAINT.z, zh: dye('z', [190, 238, 255]), zd: dye('z', [20, 92, 255]),
  v: PAINT.v, vh: dye('v', [255, 150, 130]), vd: dye('v', [150, 4, 24]), w: [255, 255, 255]
};

/* Hand-drawn angular capitals, stroked: identical on every machine. [width, stroke, stroke ...], 0 is the top line, 1 the base line.
   Small letters are drawn as capitals, accents are left out; a sign that has no drawing here is reported by tools/check.mjs. */
const GLYPH = {
  T: [.62, [[0, 0], [.62, 0]], [[.31, 0], [.31, 1]]], H: [.58, [[0, 0], [0, 1]], [[.58, 0], [.58, 1]], [[0, .5], [.58, .5]]],
  E: [.5, [[.5, 0], [0, 0], [0, 1], [.5, 1]], [[0, .5], [.42, .5]]], L: [.48, [[0, 0], [0, 1], [.48, 1]]],
  A: [.66, [[0, 1], [.33, 0], [.66, 1]], [[.13, .68], [.53, .68]]],
  S: [.54, [[.54, 0], [.1, 0], [0, .1], [0, .4], [.1, .5], [.44, .5], [.54, .6], [.54, .9], [.44, 1], [0, 1]]],
  I: [0, [[0, 0], [0, 1]]], M: [.72, [[0, 1], [0, 0], [.36, .56], [.72, 0], [.72, 1]]],
  P: [.54, [[0, 1], [0, 0], [.44, 0], [.54, .1], [.54, .44], [.44, .54], [0, .54]]],
  O: [.58, [[.1, 0], [.48, 0], [.58, .1], [.58, .9], [.48, 1], [.1, 1], [0, .9], [0, .1], [.1, 0], [.2, 0]]],
  W: [.84, [[0, 0], [.2, 1], [.42, .34], [.64, 1], [.84, 0]]], R: [.55, [[0, 1], [0, 0], [.44, 0], [.54, .1], [.54, .42], [.44, .52], [0, .52]], [[.28, .52], [.55, 1]]],
  N: [.58, [[0, 1], [0, 0], [.58, 1], [.58, 0]]], B: [.56, [[0, .5], [.44, .5], [.52, .42], [.52, .08], [.44, 0], [0, 0], [0, 1], [.46, 1], [.56, .9], [.56, .6], [.46, .5]]],
  D: [.58, [[0, 0], [.4, 0], [.58, .18], [.58, .82], [.4, 1], [0, 1], [0, 0], [.1, 0]]], Y: [.62, [[0, 0], [.31, .5], [.62, 0]], [[.31, .5], [.31, 1]]],
  '.': [0, [[0, .93], [0, 1.0]]], ' ': [.34],
  C: [.54, [[.54, 0], [.1, 0], [0, .1], [0, .9], [.1, 1], [.54, 1]]], F: [.5, [[.5, 0], [0, 0], [0, 1]], [[0, .5], [.42, .5]]],
  G: [.58, [[.56, 0], [.1, 0], [0, .1], [0, .9], [.1, 1], [.48, 1], [.58, .9], [.58, .52], [.32, .52]]], J: [.46, [[.46, 0], [.46, .9], [.36, 1], [.1, 1], [0, .9], [0, .74]]],
  K: [.56, [[0, 0], [0, 1]], [[.54, 0], [0, .56]], [[.17, .384], [.56, 1]]], Q: [.58, [[.1, 0], [.48, 0], [.58, .1], [.58, .9], [.48, 1], [.1, 1], [0, .9], [0, .1], [.1, 0], [.2, 0]], [[.34, .74], [.62, 1.06]]],
  U: [.58, [[0, 0], [0, .9], [.1, 1], [.48, 1], [.58, .9], [.58, 0]]], V: [.64, [[0, 0], [.32, 1], [.64, 0]]], X: [.6, [[0, 0], [.6, 1]], [[.6, 0], [0, 1]]], Z: [.56, [[0, 0], [.56, 0], [0, 1], [.56, 1]]],
  0: [.54, [[.1, 0], [.44, 0], [.54, .1], [.54, .9], [.44, 1], [.1, 1], [0, .9], [0, .1], [.1, 0], [.2, 0]]], 1: [.24, [[0, .2], [.24, 0], [.24, 1]]],
  2: [.54, [[0, 0], [.44, 0], [.54, .1], [.54, .4], [.44, .5], [.1, .5], [0, .6], [0, 1], [.54, 1]]], 3: [.54, [[0, 0], [.44, 0], [.54, .1], [.54, .42], [.46, .5], [.54, .58], [.54, .9], [.44, 1], [0, 1]], [[.14, .5], [.46, .5]]],
  4: [.58, [[.44, 1], [.44, 0], [0, .7], [.58, .7]]], 5: [.54, [[.52, 0], [0, 0], [0, .46], [.44, .46], [.54, .56], [.54, .9], [.44, 1], [0, 1]]],
  6: [.54, [[.48, 0], [.1, 0], [0, .1], [0, .9], [.1, 1], [.44, 1], [.54, .9], [.54, .58], [.44, .48], [0, .48]]], 7: [.54, [[0, 0], [.54, 0], [.2, 1]]],
  8: [.54, [[.1, .48], [.02, .4], [.02, .1], [.12, 0], [.42, 0], [.52, .1], [.52, .4], [.44, .48], [.1, .48], [0, .58], [0, .9], [.1, 1], [.44, 1], [.54, .9], [.54, .58], [.44, .48], [.34, .48]]],
  9: [.54, [[.06, 1], [.44, 1], [.54, .9], [.54, .1], [.44, 0], [.1, 0], [0, .1], [0, .42], [.1, .52], [.54, .52]]],
  ',': [.06, [[.06, .93], [.06, 1], [0, 1.14]]], '!': [0, [[0, 0], [0, .72]], [[0, .93], [0, 1]]], '?': [.5, [[0, 0], [.4, 0], [.5, .1], [.5, .38], [.4, .48], [.25, .48], [.25, .72]], [[.25, .93], [.25, 1]]],
  '-': [.3, [[0, .5], [.3, .5]]], ':': [0, [[0, .3], [0, .37]], [[0, .93], [0, 1]]], "'": [0, [[0, 0], [0, .2]]], '/': [.4, [[.4, 0], [0, 1]]], '+': [.4, [[0, .5], [.4, .5]], [[.2, .3], [.2, .7]]],
  '&': [.62, [[.62, 1], [.1, .26], [.1, .1], [.2, 0], [.34, 0], [.44, .1], [.44, .24], [0, .64], [0, .9], [.1, 1], [.34, 1], [.62, .6]]], '(': [.16, [[.16, -.04], [0, .14], [0, .86], [.16, 1.04]]], ')': [.16, [[0, -.04], [.16, .14], [.16, .86], [0, 1.04]]]
};
const LOST = new Set(), letter = ch => GLYPH[ch] || GLYPH[ch.normalize('NFKD')[0].toUpperCase()] || (LOST.add(ch), null);
function textWidth(str, h, gap) { let w = 0; for (const ch of str) w += (letter(ch) ? letter(ch)[0] : .4) * h + gap; return w - gap; }
function strokeText(g, str, x, y, h, gap) { // builds one path, caller strokes
  g.beginPath();
  for (const ch of str) {
    const G = letter(ch); if (!G) { x += .4 * h + gap; continue; }
    for (let i = 1; i < G.length; i++) G[i].forEach((p, k) => k ? g.lineTo(x + p[0] * h, y + p[1] * h) : g.moveTo(x + p[0] * h, y + p[1] * h));
    x += G[0] * h + gap;
  }
}
