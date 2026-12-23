/* =====================================================================
   4. WORLD — virtual camera, ruined city, ground, structures
   Camera: focus point, dolly distance D = F/zoom (true parallax), orbit
   yaw, roll and an explicit horizon line for low / high angles.
   ===================================================================== */
const F0 = 1400; let F = F0; // F is the lens: short = wide angle, long = telephoto
const cam = { x: 0, y: -150, tz: 0, z: 1.4, hz: 60, r: 0, yaw: 0, D: 1000, HZ: 540, eye: -100, cy: 1, sy: 0 };
let PX = 0, PY = 0, PS = 1, PD = 0, PCL = false, ctx = null;
function setCam(c) {
  Object.assign(cam, { x: 0, y: -150, tz: 0, z: 1.4, hz: 60, r: 0, yaw: 0, f: F0 }, c); F = cam.f;
  cam.D = F / cam.z; cam.eye = Math.min(cam.y + cam.hz / cam.z, -9); cam.HZ = 540 + (cam.eye - cam.y) * cam.z; cam.cy = Math.cos(cam.yaw); cam.sy = Math.sin(cam.yaw);
}
function pj(X, Y, Z) {
  const dx = X - cam.x, dz = Z - cam.tz, xr = dx * cam.cy + dz * cam.sy; PD = -dx * cam.sy + dz * cam.cy;
  const q = cam.D + PD; PCL = q < 24; const s = F / (PCL ? 24 : q); PX = 960 + xr * s; PY = cam.HZ + (Y - cam.eye) * s; PS = s; return !PCL;
}
/* far scenery sits on a cylinder around the focus so orbits pan the whole city */
const CITY = 11000;
function pjFar(x, z) { const dz = z - cam.tz, q = cam.D + dz; if (q < 60) return false; const dx = wrap(x - cam.x + cam.yaw * dz, CITY); PS = F / q; PX = 960 + dx * PS; PY = cam.HZ - cam.eye * PS; PD = dx; return true; }

const SPR = {};
function glowSprite(c) {
  const k = 'g' + c.join(); if (SPR[k]) return SPR[k];
  const s = mkCanvas(128, 128), g = s.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, rgba(mixc(c, COL.w, .55), 1)); r.addColorStop(.12, rgba(mixc(c, COL.w, .2), .72)); r.addColorStop(.35, rgba(c, .28)); r.addColorStop(.65, rgba(c, .07)); r.addColorStop(1, rgba(c, 0));
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return SPR[k] = s;
}
function glow(x, y, r, c, a) { if (a <= .004 || r < .5) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glowSprite(c), x - r, y - r, r * 2, r * 2); }
function puffSprite(c, v) {
  const k = 'p' + c.join() + v; if (SPR[k]) return SPR[k];
  const s = mkCanvas(160, 160), g = s.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const a = h2(i, v + 3) * TAU, d = Math.pow(h2(i, v + 9), .7) * 42, r = 13 + 25 * h2(i, v + 5), x = 80 + Math.cos(a) * d, y = 80 + Math.sin(a) * d;
    const q = g.createRadialGradient(x, y, 0, x, y, r), l = .75 + .5 * h2(i, v) - (y - 80) / 260; q.addColorStop(0, rgba([c[0] * l, c[1] * l, c[2] * l], .16)); q.addColorStop(1, rgba(c, 0));
    g.fillStyle = q; g.fillRect(0, 0, 160, 160);
  }
  return SPR[k] = s;
}
function puff(x, y, r, c, a, v = 0, rot = 0) {
  if (a <= .004) return; ctx.globalAlpha = Math.min(1, a); const s = puffSprite(c, v & 3);
  if (!rot) { ctx.drawImage(s, x - r, y - r, r * 2, r * 2); return; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(s, -r, -r, r * 2, r * 2); ctx.restore();
}
const DUST = [92, 74, 78], SMOKE = [30, 24, 32], HAZE = [104, 58, 80];

function rockSprite(v) {
  const k = 'r' + v; if (SPR[k]) return SPR[k];
  const s = mkCanvas(64, 64), g = s.getContext('2d'), n = 7, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + h2(i, v) * .5, r = 17 + 13 * h2(i, v + 7); pts.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r * .82]); }
  /* broken concrete: a lit cap and shaded side facets around it */
  const cap = pts.map((p, i) => { const f = .34 + .3 * h2(i, v + 19); return [lerp(30, p[0], f), lerp(27, p[1], f)]; }), tri = (a, l) => { g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = g.strokeStyle = rgba(mixc([17, 13, 20], [116, 88, 94], l), 1); g.lineWidth = .8; g.fill(); g.stroke(); };
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2 - 32, my = (a[1] + b[1]) / 2 - 32, d = Math.hypot(mx, my) || 1; tri([a, b, cap[(i + 1) % n], cap[i]], clamp(.3 + .42 * (-my * .86 - mx * .4) / d + .14 * (h2(i, v + 29) - .5))); }
  tri(cap, .46); g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 9; i++) g.fillRect(20 + 22 * h2(i, v + 31), 18 + 24 * h2(i, v + 37), 1 + 2 * h2(i, v), 1.2);
  return SPR[k] = s;
}
function rock(x, y, r, v, rot, a = 1) { ctx.globalAlpha = a; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(rockSprite(v % 6), -r, -r, r * 2, r * 2); ctx.restore(); }

/* ---------------- buildings ---------------- */
const TIER = [ /* z range, front colour, foot (fog) colour, height range, width range */
  { z: [470, 700], c: [33, 35, 54], f: [70, 46, 64], h: [360, 860], w: [330, 560], n: 17 },
  { z: [1000, 1400], c: [49, 46, 70], f: [92, 54, 72], h: [520, 1280], w: [380, 680], n: 15 },
  { z: [2000, 2700], c: [72, 54, 78], f: [116, 60, 74], h: [700, 1750], w: [480, 860], n: 13 },
  { z: [3800, 4600], c: [98, 58, 74], f: [138, 64, 74], h: [900, 2500], w: [640, 1200], n: 11 }];
const BUILD = [];
function paintBuilding(w, h, T, seed, broken, floorH) {
  const c = mkCanvas(w, h), g = c.getContext('2d'), R = i => h2(seed, i);
  const top = []; let x = 0, y = h * (broken ? .1 + .3 * R(1) : .02 + .06 * R(1)); const yl = y; let i = 5;
  top.push([0, y]);
  while (x < w) { const step = w * (broken ? .05 + .1 * R(i) : .16 + .3 * R(i)); x = Math.min(w, x + step); top.push([x, y]); if (x < w) { y = clamp(y + h * (broken ? (R(i + 40) - .46) * .2 : (R(i + 40) - .5) * .07), h * .01, h * .62); top.push([x - (broken ? step * .3 * R(i + 9) : 0), y]); } i++; }
  const yr = top[top.length - 1][1];
  const path = () => { g.beginPath(); g.moveTo(0, h); top.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(w, h); g.closePath(); };
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, rgba(mixc(T.c, [0, 0, 0], .12), 1)); q.addColorStop(.55, rgba(T.c, 1)); q.addColorStop(1, rgba(mixc(T.c, T.f, .8), 1));
  path(); g.fillStyle = q; g.fill(); g.save(); path(); g.clip();
  /* facade: floors, bays, windows (some blown right through) */
  const fl = floorH, bay = fl * (.8 + .5 * R(2)), style = Math.floor(R(3) * 3), dk = rgba(mixc(T.c, [0, 0, 0], .58), .9), lt = rgba(mixc(T.c, T.f, .5), .5);
  for (let yy = h - fl; yy > -fl; yy -= fl) {
    g.fillStyle = lt; g.fillRect(0, yy + fl * .9, w, Math.max(1, fl * .07));
    for (let xx = bay * .25; xx < w - bay * .4; xx += bay) {
      const k = R(xx * .37 + yy * 1.7);
      if (k < .07) continue; g.fillStyle = k > .93 ? rgba(mixc(T.c, T.f, 1.0), .95) : dk;
      if (style === 0) g.fillRect(xx, yy + fl * .22, bay * .52, fl * .5); else if (style === 1) g.fillRect(xx, yy + fl * .14, bay * .3, fl * .68); else g.fillRect(xx, yy + fl * .3, bay * .78, fl * .34);
      if (k > .55 && k < .6) { g.fillStyle = dk; g.fillRect(xx - bay * .1, yy, bay * .8, fl * 1.5); }
    }
  }
  for (let k = 0; k < 7; k++) { g.strokeStyle = rgba([0, 0, 0], .28); g.lineWidth = 1 + R(k + 80) * 2; g.beginPath(); let cx = R(k + 60) * w, cy = R(k + 70) * h; g.moveTo(cx, cy); for (let m = 0; m < 6; m++) { cx += (R(k * 9 + m) - .5) * w * .13; cy += R(k * 5 + m + 3) * h * .06; g.lineTo(cx, cy); } g.stroke(); }
  const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(255,120,110,.07)'); sh.addColorStop(.3, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  g.restore();
  /* broken floor slabs and rebar at the torn top, moonlit rim */
  if (broken) { g.strokeStyle = rgba(mixc(T.c, [0, 0, 0], .3), 1); g.lineWidth = Math.max(1, w * .005); for (let k = 0; k < 16; k++) { const p = top[1 + Math.floor(R(k + 120) * (top.length - 2))]; g.beginPath(); g.moveTo(p[0], p[1] + 4); g.quadraticCurveTo(p[0] + (R(k) - .5) * 10, p[1] - 10, p[0] + (R(k + 7) - .5) * 26, p[1] - 8 - R(k + 3) * h * .035); g.stroke(); } }
  g.strokeStyle = 'rgba(255,96,84,.42)'; g.lineWidth = Math.max(1, w * .004); g.beginPath(); top.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  const m = mkCanvas(Math.max(8, w >> 3), Math.max(8, h >> 3)); m.getContext('2d').drawImage(c, 0, 0, m.width, m.height);
  return { img: c, blur: m, yl: yl / h, yr: yr / h };
}
let TOWER_IMG = null;
function buildCity() {
  TIER.forEach((T, ti) => {
    const set = []; for (let k = 0; k < 6; k++) set.push(paintBuilding(300, [560, 640, 720, 760][ti], T, 11 + ti * 17 + k * 5, k % 3 !== 2, [40, 30, 22, 15][ti]));
    const rub = []; for (let k = 0; k < 3; k++) rub.push(paintBuilding(360, 190, T, 300 + ti * 11 + k, true, [40, 30, 22, 15][ti]));
    const step = CITY / T.n;
    for (let i = 0; i < T.n; i++) {
      const s = 700 + ti * 100 + i, z = rr(s, 1, ...T.z), w = rr(s, 2, ...T.w), h = rr(s, 3, ...T.h); let x = -CITY / 2 + (i + .5) * step + rr(s, 4, -.22, .22) * step;
      const gap = [430, 640, 960, 1450][ti]; if (Math.abs(x) < w / 2 + gap) x = (x < 0 ? -1 : 1) * (w / 2 + gap + 20 * h2(s, 8));
      if (ti === 0 && STAGE.tower && x < STAGE.tower.x1 + 220 && x > STAGE.tower.x0 - 300) continue; // room for the tower
      BUILD.push({ x, z, w, h, ti, s, dep: 160 + 200 * h2(s, 6), im: set[Math.floor(h2(s, 5) * 6)], rub: rub[Math.floor(h2(s, 7) * 3)], T });
    }
  });
  /* extra ruins lining the avenue in front of the fighters — opening glide only */
  for (let i = 0; i < 10; i++) { const s = 1500 + i, sd = i % 2 ? 1 : -1; BUILD.push({ x: sd * rr(s, 1, 520, 700), z: -2150 + i * 178, w: rr(s, 2, 330, 480), h: rr(s, 3, 480, 1050), ti: 0, s, dep: 140, im: BUILD[i % 9].im, rub: null, T: TIER[0], pro: 1 }); }
  BUILD.sort((a, b) => b.z - a.z);
  buildAir(); if (STAGE.tower) TOWER_IMG = paintBuilding(420, 2600, { c: [30, 26, 38], f: [58, 30, 38] }, 91, false, 44);
}
/* the dead city as seen from altitude: rows of roofs running out to the horizon */
const AIR = [];
function buildAir() {
  for (let k = 0; k < 14; k++) {
    const z = 4300 * Math.pow(1.2, k), wide = z * 1.9, W0 = 1400, px = W0 / wide, H = Math.ceil(1900 * px) + 6, c = mkCanvas(W0, H), g = c.getContext('2d'), f = 1 - Math.exp(-z / 17000), dp = Math.atan2(3100, z);
    let x = 0; for (let i = 0; x < W0 - 2; i++) {
      const s = k * 311 + i, w = Math.min(W0 - x, Math.max(3, rr(s, 1, 300, 720) * px)), h = Math.max(2, (h2(s, 9) > .82 ? rr(s, 2, 1000, 1500) : rr(s, 2, 260, 820)) * px * Math.cos(dp)), rf = Math.max(1, rr(s, 3, 260, 460) * px * Math.sin(dp)), y = H - h, l = rr(s, 4, .75, 1.2);
      const base = mixc([25, 25, 41], [74, 34, 46], f), foot = mixc([46, 30, 44], [98, 42, 52], f), q = g.createLinearGradient(0, y, 0, H); q.addColorStop(0, rgba([base[0] * l, base[1] * l, base[2] * l], 1)); q.addColorStop(1, rgba(foot, 1));
      const x1 = x + w * (w > 12 ? .9 : 1); g.fillStyle = q; g.fillRect(x, y, x1 - x, h); g.fillStyle = rgba(mixc([44 * l, 40 * l, 60 * l], [104, 48, 58], f), 1); g.beginPath(); g.moveTo(x, y + .5); g.lineTo(x + w * .06, y - rf); g.lineTo(x1 - w * .06, y - rf * rr(s, 5, .8, 1)); g.lineTo(x1, y + .5); g.fill();
      if (w > 14) { g.fillStyle = 'rgba(8,6,12,.5)'; const st = Math.max(3, 62 * px); for (let yy = y + st * .6; yy < H - 1; yy += st) for (let xx = x + st * .4; xx < x1 - st * .5; xx += st) if (h2(xx * 7 | 0, yy * 3 | 0) > .3) g.fillRect(xx, yy, st * .5, st * .46); if (h2(s, 6) > .5) { g.fillStyle = 'rgba(8,6,12,.55)'; g.fillRect(x + w * .3, y - rf * .7, w * .2, rf * .42); } }
      if (h2(s, 7) > .9) { const X = x + w / 2, Y = y - rf * .4, r = Math.max(4, 210 * px), e = g.createRadialGradient(X, Y, 0, X, Y, r); e.addColorStop(0, 'rgba(255,150,80,.75)'); e.addColorStop(.3, 'rgba(255,80,40,.26)'); e.addColorStop(1, 'rgba(255,60,30,0)'); g.fillStyle = e; g.fillRect(X - r, Y - r, r * 2, r * 2); }
      x += w;
    }
    AIR.push({ z, wide, c, H, px, off: h2(k, 88) * wide });
  }
}
const HIGH = -600;
function drawAir() {
  const al = ss(-1100, -1900, cam.eye); if (al <= 0) return;
  for (let k = AIR.length - 1; k >= 0; k--) { const a = AIR[k], s = F / (cam.D + a.z - cam.tz), y = cam.HZ - cam.eye * s, w = a.wide * s, h = a.H / a.px * s; if (y - h > VIEW.y + VIEW.h + 420 || y < VIEW.y - 500) continue; ctx.globalAlpha = al; let x = 960 + (a.off - wrap(cam.x - cam.yaw * (a.z - cam.tz), a.wide)) * s; while (x > -640) x -= w; for (; x < 2560; x += w) if (x + w > -640) ctx.drawImage(a.c, x, y - h, w + 1, h); }
  ctx.globalAlpha = 1;
}
/* what a film does to its buildings: STAGE.shaking, STAGE.falling, STAGE.razed */
function drawBuildings(T, tiers, pro) {
  const blurry = cam.z > 6.5, after = T > STAGE.razed, trem = STAGE.shaking(T);
  for (const b of BUILD) {
    if (!!b.pro !== !!pro || (b.ti < tiers[0] || b.ti > tiers[1]) || !pjFar(b.x, b.z)) continue;
    const s = PS, w = b.w * s; if (b.pro && cam.D + b.z - cam.tz < 90) continue;
    let h = b.h * s, im = b.im, X = PX, Y = PY + 2 * s, a = 1;
    if (after) { const near = T > STAGE.bare.t && Math.abs(b.x - STAGE.bare.x) < STAGE.bare.r && b.ti < 2; if (near) continue; im = b.rub; h = Math.min(h * .34, 420 * s * (1 + b.ti * .5)); }
    else { const c = STAGE.falling(b, T); if (c > 0) { h *= 1 - c * .62; Y += 3 * s * Math.sin(T * 60 + b.s) * bump(0, .2, .8, 1, c); } }
    if (trem) X += Math.sin(T * 47 + b.s * 9) * 2.4 * s * trem;
    if (X + w / 2 + 200 * s < -240 || X - w / 2 - 200 * s > 2160 || Y - h > VIEW.y + VIEW.h + 220) continue;
    if (b.pro) a = ss(90, 420, cam.D + b.z - cam.tz);
    ctx.globalAlpha = a;
    /* side wall, visible because the camera is not in front of the block */
    const xL = X - w / 2, xR = X + w / 2, left = xL > 960, right = xR < 960;
    if (left || right) {
      const s2 = F / (cam.D + b.z + b.dep - cam.tz), xe = left ? xL : xR, x2 = 960 + (xe - 960) / s * s2, y2 = cam.HZ - cam.eye * s2, fr = left ? im.yl : im.yr;
      ctx.fillStyle = rgba(mixc(b.T.c, left ? [90, 30, 34] : [0, 0, 0], left ? .16 : .32), 1); ctx.beginPath(); ctx.moveTo(xe, Y); ctx.lineTo(xe, Y - h * (1 - fr)); ctx.lineTo(x2, y2 - h / s * s2 * (1 - fr)); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill();
    }
    ctx.drawImage(blurry ? im.blur : im.img, xL, Y - h, w, h);
  }
  ctx.globalAlpha = 1;
}
/* fog banks drifting between the building rows */
function drawFog(T, z, a, seed) {
  const w = W(T); for (let i = 0; i < 6; i++) { if (!pjFar(-5500 + i * 1833 + w * (12 + seed * 5) + seed * 400, z)) continue; const r = 1250 * PS; if (PX + r < VIEW.x - NEAR || PX - r > VIEW.x + VIEW.w + NEAR) continue; ctx.globalAlpha = a; ctx.drawImage(puffSprite(HAZE, (i + seed) & 3), PX - r, PY - r * .5, r * 2, r * .72); }
}
const SMOKERS = [[-640, 760], [900, 520], [2150, 640], [-2600, 900], [1500, 1700], [-300, 2600], [3300, 800]];
function drawSmoke(T, zmin, zmax) {
  const w = W(T) + 40; SMOKERS.forEach((s, k) => {
    if (s[1] < zmin || s[1] >= zmax || !pjFar(s[0], s[1])) return; const X = PX, Y = PY, S = PS;
    for (let i = 0; i < 9; i++) { const f = (w * .055 + i / 9 + k * .13) % 1, r = (60 + 330 * f) * S; puff(X + (f * f * 420 + 30 * Math.sin(f * 7 + k)) * S, Y - f * 1300 * S, r, SMOKE, .5 * Math.sin(Math.PI * Math.min(1, f * 1.15)) * (1 - f * .3), i, f * 1.4 + i); }
  });
}

/* ---------------- ground ---------------- */
const GCR = [], PUD = [], ROCKS = [];
function buildGround() {
  for (let i = 0; i < 70; i++) { let x = rr(i, 1, -2600, 3400), z = rr(i, 2, -330, 420), a = rr(i, 3, 0, TAU), p = [[x, z]]; const n = 5 + Math.floor(h2(i, 4) * 6); for (let k = 0; k < n; k++) { a += rr(i * 7 + k, 5, -.8, .8); x += Math.cos(a) * rr(i * 7 + k, 6, 22, 60); z += Math.sin(a) * rr(i * 7 + k, 7, 12, 34); p.push([x, z]); } GCR.push(p); }
  for (let i = 0; i < 16; i++) PUD.push({ x: rr(i, 11, -1700, 2900), z: rr(i, 12, -260, 330), rx: rr(i, 13, 50, 150), rz: rr(i, 14, 14, 36) });
  for (let i = 0; i < 230; i++) { const near = i < 26, r = 5 + 20 * Math.pow(h2(i, 23), 2.6); ROCKS.push({ x: rr(i, 21, -2300, 3300), z: near ? rr(i, 22, -330, -150) : rr(i, 22, 60, 430), r, v: i % 6, a: h2(i, 24) * TAU, h: h2(i, 25), w: rr(i, 26, -1.4, 1.4) }); }
  ROCKS.sort((a, b) => b.z - a.z);
}
/* every blow that reaches the ground: rubble hops and rolls, lamp posts whip, rain is thrown outwards */
const QUAKE = [], quake = (t, x, p, R) => { QUAKE.push({ t, x, p, R }); QUAKE.sort((a, b) => a.t - b.t); }; // second, place, strength, radius
const hopY = (v, a) => { const g = 1500, t1 = 2 * v / g; if (a < t1) return [v * a - .5 * g * a * a, a, t1]; const v2 = v * .32, b = a - t1, t2 = 2 * v2 / g; return b < t2 ? [v2 * b - .5 * g * b * b, t1 + b * .6, t1] : [0, t1 + t2 * .6, t1]; };
function rubble(r, T) { // [dx, height, dz, spin] after everything that has happened so far
  let dx = 0, y = 0, dz = 0, sp = 0; if (!r.q) r.q = QUAKE.map(q => { const X = r.x - q.x, Z = r.z, d = Math.hypot(X, Z * 1.4), k = q.p * Math.exp(-((d / q.R) ** 2) * 1.6) * (1.3 - r.r / 40) * (.6 + .8 * h2(r.v * 7 + r.x, q.t)); return k > .05 ? { t: q.t + d / 3400, v: 640 * k, sx: X / (d || 1) * 250 * k, sz: Z / (d || 1) * 110 * k, w: rr(r.x, q.t, -9, 9) * k } : null; }).filter(Boolean);
  for (const q of r.q) { if (T < q.t) break; const a = W(T) - W(q.t), h = hopY(q.v, a), e = (1 - Math.exp(-2.2 * h[1])) / 2.2; dx += q.sx * e; dz += q.sz * e; y += h[0]; sp += q.w * h[1]; } return [dx, y, dz, sp];
}
const sway = (x, z, T, s) => { let a = 0; for (const q of QUAKE) { if (T < q.t) break; const d = Math.hypot(x - q.x, z), b = W(T) - W(q.t) - d / 3000; if (b <= 0 || b > 5) continue; a += q.p * .34 * Math.exp(-d / 2600) * Math.exp(-1.15 * b) * Math.sin(b * (9 + 2 * h2(s, 3))) * Math.sign(x - q.x || 1); } return a; };
/* gravity fields that lift loose rubble */
const LIFT = []; // [curve of strength, x, radius, height]
const liftAt = (x, T) => { let s = 0; for (const l of LIFT) { const v = l[0](T); if (v > .001) s += v * l[3] * Math.exp(-(((x - l[1]) / l[2]) ** 2)); } return s; };
function drawRocks(T, front) {
  const w = W(T);
  for (const r of ROCKS) {
    if ((r.z < 0) !== front || STAGE.noRock(r, T, front)) continue;
    const L = liftAt(r.x, T) * (.25 + r.h * 1.3) * (1.25 - r.r / 26), H = rubble(r, T); if (!pj(r.x + H[0], -r.r * .45 - L - H[1] - (L > 1 ? 6 * Math.sin(w * 2 + r.a * 3) * Math.min(1, L / 30) : 0), r.z + H[2])) continue;
    const q = r.r * PS; if (PX < VIEW.x - q - NEAR || PX > VIEW.x + VIEW.w + q + NEAR || PY < VIEW.y - q - NEAR || PY > VIEW.y + VIEW.h + q + NEAR || q < .7) continue;
    rock(PX, PY, q * 1.25, r.v, r.a + H[3] + (L > 1 ? w * r.w * Math.min(1, L / 40) : 0));
  }
  ctx.globalAlpha = 1;
}
function quadG(x0, x1, z0, z1, y = 0) { // floor-aligned quad
  if (!pj(x0, y, z0)) return; ctx.moveTo(PX, PY); if (!pj(x1, y, z0)) return; ctx.lineTo(PX, PY); if (!pj(x1, y, z1)) return; ctx.lineTo(PX, PY); if (!pj(x0, y, z1)) return; ctx.lineTo(PX, PY); ctx.closePath();
}
function drawGround(T) {
  const far = mixc([84, 34, 45], [58, 24, 34], ss(-500, -1500, cam.eye)), H = cam.HZ, yq = q => H - cam.eye * F / q, y1 = Math.max(H + 40, yq(330)), g = ctx.createLinearGradient(0, H, 0, y1);
  for (const q of [40000, 9000, 5000, 3200, 2200, 1600, 1150, 800, 520, 330]) g.addColorStop(clamp((yq(q) - H) / (y1 - H)), rgba(mixc([19, 19, 31], far, 1 - Math.exp(-Math.max(0, q - 500) / 2300)), 1));
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(-1600, H, 5200, 5200);
  if (cam.eye < -1100) { drawAir(); return; }
  const vis = 1500 / cam.z + 500, x0 = Math.max(-2600, cam.x - vis), x1 = Math.min(3500, cam.x + vis);
  /* asphalt patches, kerb, lane markings */
  ctx.fillStyle = 'rgba(8,7,12,.28)'; ctx.beginPath(); for (let i = Math.floor(x0 / 260); i < x1 / 260; i++) { const s = i + 900; quadG(i * 260 + 60 * h2(s, 1), i * 260 + 120 + 120 * h2(s, 2), -200 + 260 * h2(s, 3), -120 + 330 * h2(s, 4)); } ctx.fill();
  ctx.fillStyle = 'rgba(120,84,88,.17)'; ctx.beginPath(); quadG(x0, x1, 306, 322); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); quadG(x0, x1, 296, 306); ctx.fill();
  ctx.fillStyle = 'rgba(196,176,172,.2)'; ctx.beginPath();
  for (let i = Math.floor(x0 / 170); i < x1 / 170; i++) { if (h2(i + 500, 6) < .3) continue; quadG(i * 170, i * 170 + 82 * (.5 + .5 * h2(i + 500, 7)), 118, 128); if (h2(i + 500, 8) > .4) quadG(i * 170 + 40, i * 170 + 40 + 74 * h2(i + 500, 9), -128, -119); }
  for (let i = 0; i < 16; i++) if (h2(i, 77) > .25) quadG(-5, 5, 380 + i * 190, 380 + i * 190 + 100); ctx.fill();
  /* puddles hold the moonlight */
  for (const p of PUD) { if (!pj(p.x, 0, p.z) || PX < -300 || PX > 2220) continue; const X = PX, Y = PY, s = PS, k = Math.min(1, -cam.eye * s / F * 1.6), rx = p.rx * s, ry = Math.max(1, p.rz * s * k); if (!SPR.pud) { const c = SPR.pud = mkCanvas(256, 128), g = c.getContext('2d'); for (const [f, x, a, b] of [['rgba(150,42,46,.22)', 128, 126, 62], ['rgba(255,120,104,.14)', 132, 76, 25]]) { g.fillStyle = f; g.beginPath(); g.ellipse(x, 64, a, b, 0, 0, TAU); g.fill(); } } ctx.drawImage(SPR.pud, X - rx, Y - ry, rx * 2, ry * 2); }
  ctx.fillStyle = 'rgba(4,3,8,.62)'; const lw = Math.max(.8, 2.1 * cam.z), all = [];
  for (const c of GCR) { if (c[0][0] < x0 - 200 || c[0][0] > x1 + 200) continue; const q = []; for (const p of c) { if (!pj(p[0], 0, p[1])) break; q.push([PX, PY]); } if (q.length > 1) all.push(q); }
  cracks(ctx, all, lw * 1.5);
}

/* dead street lamps recede down the avenue and give the road its depth */
const LAMPS = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (h2(i, s + 40) > .16) LAMPS.push({ x: s * 330, z: 400 + i * 330, s, h: h2(i, s + 50) > .75 ? 170 : 350, t: rr(i, s + 60, -.09, .09) });
LAMPS.reverse();
const WRECK = []; for (let i = 0; i < 90; i++) { const row = i % 5, z = [2900, 2100, 1500, 1050, 760][row] + rr(i, 1, -120, 120), w = rr(i, 2, 60, 210), n = 5 + Math.floor(3 * h2(i, 3)), p = []; for (let k = 0; k < n; k++) p.push([lerp(-w * .9, w * .9, (k + .5 * h2(i, k + 5)) / (n - .5)), rr(i, k + 20, 6, 30) * (1 + (h2(i, k + 40) > .8 ? 1.6 : 0)) * (1.2 - Math.abs(k / (n - 1) - .5))]); WRECK.push({ x: lerp(-5200, 6400, (i + h2(i, 4)) / 90), z, w, p }); }
WRECK.sort((a, b) => b.z - a.z);
function drawProps(T) {
  if (cam.eye < -1100) return; ctx.lineCap = 'round';
  for (const l of LAMPS) { if (!pjFar(l.x, l.z) || PX < -200 || PX > 2120) continue; const s = PS, X = PX, Y = PY, f = 1 - Math.exp(-(cam.D + l.z) / 2600); ctx.strokeStyle = rgba(mixc([14, 11, 18], [112, 44, 50], f), 1); ctx.lineWidth = Math.max(1, 8 * s); const sw = l.t + sway(l.x, l.z, T, l.z + l.s), tx = X + Math.sin(sw) * l.h * s, ty = Y - Math.cos(sw) * l.h * s; ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(X + Math.sin(l.t) * l.h * .5 * s, Y - l.h * .5 * s, tx, ty); if (l.h > 200) { ctx.quadraticCurveTo(tx - l.s * 8 * s, ty - 26 * s, tx - l.s * 74 * s, ty - 18 * s); } ctx.stroke(); }
  /* low wreckage breaks up the flat distance */
  for (const w of WRECK) { if (!pjFar(w.x, w.z) || PX < -400 || PX > 2320) continue; const X = PX, Y = PY + 3 * PS, s = PS, f = 1 - Math.exp(-(cam.D + w.z) / 2300); ctx.fillStyle = rgba(mixc([13, 10, 17], [84, 34, 45], f * .84), 1); outline([[X - w.w * s, Y], ...w.p.map(p => [X + p[0] * s, Y - p[1] * s]), [X + w.w * s, Y]]); ctx.fill(); }
  if (TALL) { const al = ss(-140, -400, cam.eye) * (1 - ss(-900, -1100, cam.eye)); if (al > .01) { const q = ctx.createLinearGradient(0, cam.HZ - 620, 0, cam.HZ + 6); for (const [o, a] of [[0, 0], [.45, .22], [.8, .68], [1, 1]]) q.addColorStop(o, `rgba(116,52,64,${a})`); ctx.globalAlpha = al; ctx.fillStyle = q; ctx.fillRect(-1600, cam.HZ - 620, 5200, 626); ctx.globalAlpha = 1; } } // a tall frame shows more far ground: haze joins it to the sky
  /* mist lying along the horizon */
  const H = cam.HZ; if (H > VIEW.y - 200 && H < VIEW.y + VIEW.h + 220) { const g = ctx.createLinearGradient(0, H - 90, 0, H + 70); g.addColorStop(0, 'rgba(122,46,52,0)'); g.addColorStop(.56, 'rgba(128,54,64,.26)'); g.addColorStop(1, 'rgba(122,46,52,0)'); ctx.fillStyle = g; ctx.fillRect(-1600, H - 90, 5200, 160); }
}

/* radial fissures opened by impacts or power; they stay on the ground */
const FISS = [];
/* o.grow, o.hot: curves for a crack that opens slowly or keeps glowing */
function fissure(t, x, z, R, n, seed, col, life, o) { const rays = []; for (let i = 0; i < n; i++) { let a = i / n * TAU + rr(seed, i, -.25, .25), d = R * .06, p = [[x + Math.cos(a) * d, z + Math.sin(a) * d * .62, 0]]; const L = R * rr(seed, i + 40, .55, 1.1), k = 7; for (let j = 1; j <= k; j++) { a += rr(seed * 3 + i, j, -.34, .34); d = L / k; const q = p[j - 1]; p.push([q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d * .62, j / k]); if (h2(seed + i * 7, j) > .62) { const b = a + (h2(seed + i, j + 5) > .5 ? .8 : -.8); rays.push([[...p[j]], [p[j][0] + Math.cos(b) * d * 1.3, p[j][1] + Math.sin(b) * d * .8, Math.min(1, j / k + .22)]]); } } rays.push(p); } FISS.push({ t, x, z, R, rays, col, life, ...o }); }
function cracks(g, all, w) { // all cracks of one colour in one outline
  if (!all.length) return; g.beginPath(); safe(...all[0][0], g); for (const q of all) crack(g, q, w); g.fill();
}
function crack(g, q, w) { // a crack is one thin polygon that runs out to a point
  const n = q.length - 1, L = [], M = []; q.forEach((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = w * (.62 - .42 * i / n) / d; L.push(p[0] - (b[1] - a[1]) * h, p[1] + (b[0] - a[0]) * h); M.push(p[0] + (b[1] - a[1]) * h, p[1] - (b[0] - a[0]) * h); });
  g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); for (let i = M.length - 2; i >= 0; i -= 2) g.lineTo(M[i], M[i + 1]); g.closePath();
}
function drawFissures(T) {
  if (cam.eye < -1100) return;
  for (const f of FISS) {
    if (T < f.t || T > STAGE.cleared && f.t < STAGE.cleared - 5.9) continue; if (Math.abs(f.x - cam.x) > 1500 / cam.z + f.R) continue;
    const a = W(T) - W(f.t), gr = f.grow ? f.grow(T) : EASE.outC(clamp(a / .28)), hot = f.hot ? f.hot(T) : Math.max(0, 1 - a / f.life);
    if (gr === 1 && cam.z < 1.05 && pj(f.x, 0, f.z)) {
      const X = PX, Y = PY, q = 240 / f.R, e = f.R * .6, P = (x, z) => { pj(f.x + x, 0, f.z + z); return [PX, PY]; }, a0 = P(-e, 0), a1 = P(e, 0), b0 = P(0, -e), b1 = P(0, e), k = 1 / (2 * e * q);
      const lay = (v, c, w) => { const id = 'f' + f.t + v; if (!SPR[id]) { const m = SPR[id] = mkCanvas(640, 400), g = m.getContext('2d'); g.fillStyle = c; cracks(g, f.rays.map(r => r.map(p => [320 + (p[0] - f.x) * q, 200 - (p[1] - f.z) * q])), Math.max(1.2, w * q)); } ctx.drawImage(SPR[id], -320, -200); };
      ctx.save(); ctx.transform((a1[0] - a0[0]) * k, (a1[1] - a0[1]) * k, (b0[0] - b1[0]) * k, (b0[1] - b1[1]) * k, X, Y); ctx.globalAlpha = 1; lay(0, 'rgba(3,2,6,.85)', 5.2); if (hot > .01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hot * (.75 + .25 * noise(T * 22, f.t)); lay(1, rgba(mixc(f.col, COL.w, .45), 1), 3); } ctx.restore(); ctx.globalCompositeOperation = 'source-over'; continue;
    }
    const st = f.R * cam.z < 90 ? 2 : 1, shape = f.rays.filter((r, k) => k % st === 0).map(r => { const q = []; for (const p of r) { if (p[2] > gr || !pj(p[0], 0, p[1])) break; q.push([PX, PY]); } return q; }).filter(q => q.length > 1 && q.some(p => p[0] > -60 && p[0] < 1980 && p[1] < 1000)),
      draw = w => cracks(ctx, shape, w);
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(3,2,6,.85)'; draw(Math.max(1, 4.6 * cam.z));
    if (hot > .01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hot * (.75 + .25 * noise(T * 22, f.t)); ctx.fillStyle = rgba(mixc(f.col, COL.w, .45), 1); draw(Math.max(.8, 2.6 * cam.z)); ctx.globalCompositeOperation = 'source-over'; }
  }
  ctx.globalAlpha = 1;
}
/* plates of road thrown up round an impact: they tilt, rock back and stay there */
const PLATES = [];
function buckle(t, x, z, R, n, seed, k = 1) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rr(seed, i, -.16, .16), d = R * rr(seed, i + 20, .86, 1.12), w = TAU / n * d * rr(seed, i + 40, .36, .52), l = R * rr(seed, i + 60, .3, .5), up = rr(seed, i + 80, 16, 40) * k; PLATES.push({ t: t + .02 * h2(seed, i + 9), x: x + Math.cos(a) * d, z: z + Math.sin(a) * d * .66, c: Math.cos(a), s: Math.sin(a), w, l, up, h: h2(seed, i + 99) }); } PLATES.sort((a, b) => b.z - a.z); }

function drawPlates(T, front) {
  if (cam.eye < -1100 || T > STAGE.cleared) return;
  for (const p of PLATES) {
    if (T < p.t || (p.z < 0) !== front || Math.abs(p.x - cam.x) > 1200 / cam.z + 300) continue; const a = W(T) - W(p.t), q = 1 + .5 * Math.exp(-7 * a) * Math.cos(a * 24) - 1.5 * Math.exp(-26 * a), u = p.up * q, zc = .66;
    const at = (f, g, y) => pj(p.x + p.c * f - p.s * g, y, p.z + (p.s * f + p.c * g) * zc), P = [[-p.l * .5, -p.w, -u], [-p.l * .5 - 6, p.w * .2, -u * 1.12], [-p.l * .42, p.w, -u * .84], [p.l * .5, p.w * .9, 0], [p.l * .56, -p.w * .9, 0]], S = []; let ok = true; for (const v of P) { ok = at(...v) && ok; S.push([PX, PY]); } if (!ok) continue; const B = [0, 1, 2].map(i => { at(P[i][0], P[i][1], 4); return [PX, PY]; });
    ctx.fillStyle = '#120d15'; outline([S[0], S[1], S[2], B[2], B[1], B[0]]); ctx.fill();
    const l = .78 + .3 * p.h + .22 * p.c; ctx.fillStyle = rgba([44 * l, 36 * l, 46 * l], 1); ctx.strokeStyle = 'rgba(150,104,106,.4)'; ctx.lineWidth = Math.max(.6, .8 * cam.z); outline(S); ctx.fill(); ctx.stroke();
  }
}
/* the crater a fall leaves behind: STAGE.crater */
const CRPTS = Array.from({ length: 30 }, (_, i) => 1 + .13 * (h2(i, 91) - .5) * 2);
function drawCrater(T) {
  const R = STAGE.crater(T); if (R < 2 || T > STAGE.cleared || Math.abs(cam.x) > 1500 / cam.z + 500) return;
  const ring = (k, y) => { const p = []; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, r = R * k * CRPTS[i]; if (!pj(Math.cos(a) * r, y, Math.sin(a) * r * .62)) break; p.push([PX, PY]); } p.length > 2 ? outline(p) : ctx.beginPath(); };
  ring(1.1, 0); ctx.fillStyle = 'rgba(70,46,52,.55)'; ctx.fill(); pj(0, 0, 0); const cy = PY, s = PS;
  const g = ctx.createLinearGradient(0, cy - R * .4 * s, 0, cy + R * .4 * s); g.addColorStop(0, '#3b272f'); g.addColorStop(.45, '#17111a'); g.addColorStop(1, '#0a080d'); ring(1, 0); ctx.fillStyle = g; ctx.fill();
  ring(.66, 24); ctx.fillStyle = '#1d161f'; ctx.fill(); ring(.34, 30); ctx.fillStyle = 'rgba(8,6,10,.6)'; ctx.fill();
  ctx.strokeStyle = 'rgba(150,84,84,.35)'; ctx.lineWidth = 1.6 * s; ring(1, 0); ctx.stroke();
}
function drawCraterRim(T, front) {
  const R = STAGE.crater(T); if (R < 2 || T > STAGE.cleared) return;
  for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + h2(i, 61) * .2, z = Math.sin(a) * R * .66; if ((z < 0) !== front || (front && T > STAGE.rimOpen && Math.abs(Math.cos(a) * R) < 95)) continue; const q = rr(i, 62, 11, 32), L = liftAt(0, T) * h2(i, 64) * .6; if (!pj(Math.cos(a) * R * 1.05, -q * .3 - L, z)) continue; rock(PX, PY, q * PS, i, h2(i, 63) * TAU + W(T) * (L > 2 ? .5 : 0)); }
  ctx.globalAlpha = 1;
}

/* ---------------- destructible structures ---------------- */
function vBall(vy, a, y0) { const g = 1500, tl = (-vy + Math.sqrt(vy * vy - 2 * g * y0)) / g; if (a < tl) return [y0 + vy * a + .5 * g * a * a, a]; const a2 = a - tl, vb = -(vy + g * tl) * .3, tb = -2 * vb / g; return a2 < tb ? [vb * a2 + .5 * g * a2 * a2, tl + a2 * .55] : [0, tl + tb * .55]; }
const crossT = (ch, x, a, b) => { let lo = a, hi = b; const s = Math.sign(ch.raw(b).st.x - ch.raw(a).st.x); for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; (ch.raw(m).st.x - x) * s < 0 ? lo = m : hi = m; } return hi; };
class Slab {
  constructor(x, w, h, z0, z1, seed, t, dir) { Object.assign(this, { x, w, h, z0, z1, seed, t, dir }); this.nx = Math.max(2, Math.round(w / 30)); this.ny = Math.round(h / 34); this.cells = []; const cw = w / this.nx, chh = h / this.ny;
    for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) { const s = seed * 100 + j * 13 + i; const top = j === 0 && h2(s, 1) > .45; if (top) continue; this.cells.push({ x: x - w / 2 + (i + .5) * cw, y: -h + (j + .5) * chh, r: Math.max(cw, chh) * .72, s, stub: j >= this.ny - 2 && h2(s, 2) > .25, p: [[-.5, -.5], [rr(s, 60, -.2, .2), -.5], [.5, -.5], [.5, rr(s, 61, -.2, .2)], [.5, .5], [rr(s, 62, -.2, .2), .5], [-.5, .5], [-.5, rr(s, 63, -.2, .2)]].map((q, k) => [q[0] * cw * rr(s, k + 5, 1.02, 1.24), q[1] * chh * rr(s, k + 14, 1.02, 1.24)]), hole: j > 0 && j < this.ny - 2 && (i + seed) % 2 === 0 && j % 3 === 1 }); } }
  draw(T) {
    if (Math.abs(this.x - cam.x) > 1500 / cam.z + this.w + 500 || cam.eye < -900 || T > STAGE.cleared) return false;
    const broke = T >= this.t, a = broke ? W(T) - W(this.t) : 0, B = this.box = [1e9, 1e9, -1e9, -1e9], see = r => { B[0] = Math.min(B[0], PX - r); B[1] = Math.min(B[1], PY - r); B[2] = Math.max(B[2], PX + r); B[3] = Math.max(B[3], PY + r); };
    /* depth face */
    const xe = cam.x > this.x ? this.x + this.w / 2 : this.x - this.w / 2, hh = broke ? 52 : this.h * .94;
    ctx.fillStyle = cam.x > this.x ? '#6d4a52' : '#2b2027'; const D = []; let ok = true; const at = (y, z) => { ok = pj(xe, y, z) && ok; D.push([PX, PY]); }; at(0, this.z0); at(-hh, this.z0); for (let k = 1; k <= 5; k++) at(-hh * (broke ? .5 + .6 * h2(this.seed, k) : 1 - .1 * h2(this.seed, k)), lerp(this.z0, this.z1, k / 5)); at(0, this.z1); if (ok) { outline(D); ctx.fill(); }
    ctx.lineWidth = Math.max(.6, 1.1 * cam.z);
    for (const c of this.cells) {
      let x = c.x, y = c.y, z = this.z0, rot = 0;
      if (broke && !c.stub) { const s = c.s, f = Math.exp(-(((c.y + 130) / 150) ** 2)), v = rr(s, 21, 160, 520) + 620 * f, r = vBall(-rr(s, 22, 60, 420) - 160 * f, a, c.y + 8); x += this.dir * v * (1 - Math.exp(-r[1] * 1.5)) / 1.5; y = Math.min(r[0], 0) - c.r * .3; z += rr(s, 23, -70, 190) * Math.min(1, a * 2); rot = rr(s, 24, -9, 9) * r[1]; }
      if (!pj(x, y, z)) continue; if (PX < -120 || PX > 2040) continue; const q = PS; if (broke && !c.stub && q < .7 && c.s % 5 < 3) continue; see(c.r * 2.4 * q); const co = Math.cos(rot) * q, si = Math.sin(rot) * q, X = PX, Y = PY;
      const l = 1 + (broke ? .3 : .12) * (h2(c.s, 3) - .5) - (c.y + this.h) / this.h * .34, face = () => outline(c.p.map(p => [X + p[0] * co - p[1] * si, Y + p[0] * si + p[1] * co]));
      if (broke && !c.stub) { rock(X, Y, c.r * rr(c.s, 26, .75, 1.55) * q * (q < .7 ? 1.25 : 1), c.s, rot, 1); ctx.globalAlpha = 1; if (q > .8 && h2(c.s, 5) > .72) { ctx.strokeStyle = '#1b141a'; ctx.lineWidth = Math.max(.8, 2 * q); ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(X + co * c.r * 1.2, Y + si * c.r * 1.2, X + co * c.r * 1.9 - si * c.r * .7, Y + si * c.r * 1.9 + co * c.r * .7); ctx.stroke(); } continue; }
      ctx.fillStyle = rgba([92 * l, 70 * l, 78 * l], 1); face(); ctx.fill();
      { if (q > .8) { ctx.strokeStyle = 'rgba(20,14,20,.34)'; ctx.stroke(); } if (c.hole && !broke) { const a = c.r * .5 * q; ctx.fillStyle = '#1a1219'; ctx.fillRect(X - a, Y - a * 1.2, a * 2, a * 2.4); ctx.fillStyle = 'rgba(190,130,130,.35)'; ctx.fillRect(X - a, Y + a * 1.2, a * 2, Math.max(1, 2 * q)); } if (c.y - c.r < -this.h * .9 || c.stub && broke) { ctx.strokeStyle = 'rgba(226,150,140,.5)'; ctx.lineWidth = Math.max(.8, 1.8 * q); ctx.beginPath(); for (let k = 0; k < 3; k++) { const p = c.p[k], px = X + p[0] * co - p[1] * si, py = Y + p[0] * si + p[1] * co; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); } }
    }
    if (!broke) { ctx.strokeStyle = '#241c25'; ctx.lineWidth = 2.4 * cam.z; ctx.beginPath(); for (let k = 0; k < 4; k++) { pj(this.x + rr(this.seed, k + 70, -.45, .45) * this.w, -this.h * .95, this.z0); const X = PX, Y = PY, s = PS; ctx.moveTo(X, Y); ctx.quadraticCurveTo(X + 4 * s, Y - 20 * s, X + rr(this.seed, k + 75, -16, 16) * s, Y - rr(this.seed, k + 80, 20, 46) * s); } ctx.stroke(); }
    return true;
  }
}
const SLABS = []; // standing walls that burst: new Slab(x, width, height, z0, z1, seed, T, direction)

const WCRACK = []; // damage on the tower's face: { t, y, z, R radius, k rays, n seed }
function drawTower(T) {
  const t = STAGE.tower; if (!t || T > t.until || cam.x > t.x1 + 2320 + 900 / cam.z) return;
  const col = ['#94616c', '#523848'];
  /* right wall — the surface ZERO runs up */
  if (cam.x > t.x1 || cam.yaw) {
    pj(t.x1, 0, Math.max(t.z0, cam.tz - cam.D + 60)); const zn = Math.max(t.z0, cam.tz - cam.D + 60), a = [PX, PY]; pj(t.x1, -t.h, zn); const b = [PX, PY]; pj(t.x1, -t.h, t.z1); const c = [PX, PY]; pj(t.x1, 0, t.z1); const d = [PX, PY];
    const g = ctx.createLinearGradient(a[0], 0, d[0] + (d[0] === a[0] ? 1 : 0), 0); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath(); ctx.fill();
    const y0 = Math.floor((cam.y - SPAN / cam.z) / 62), y1 = Math.ceil((cam.y + SPAN / cam.z) / 62);
    for (let k = Math.max(y0, -59); k < Math.min(0, y1); k++) for (let j = 0; j < 5; j++) {
      const s = k * 7 + j + 900, za = lerp(t.z0, t.z1, (j + .2) / 5), zb = lerp(t.z0, t.z1, (j + .8) / 5); if (h2(s, 1) < .08) continue; if (za < zn) continue; const lit = h2(s, 2) > .9;
      ctx.fillStyle = 'rgba(214,140,136,.2)'; ctx.beginPath(); pj(t.x1, k * 62 + 49, za); ctx.moveTo(PX, PY); pj(t.x1, k * 62 + 54, za); ctx.lineTo(PX, PY); pj(t.x1, k * 62 + 54, zb); ctx.lineTo(PX, PY); pj(t.x1, k * 62 + 49, zb); ctx.lineTo(PX, PY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = lit ? '#8a4a4c' : '#150f1a'; ctx.beginPath(); pj(t.x1, k * 62 + 14, za); ctx.moveTo(PX, PY); pj(t.x1, k * 62 + 48, za); ctx.lineTo(PX, PY); pj(t.x1, k * 62 + 48, zb); ctx.lineTo(PX, PY); pj(t.x1, k * 62 + 14, zb); ctx.lineTo(PX, PY); ctx.closePath(); ctx.fill();
    }
  }
  /* floor bands, then the damage his landing and every footfall leave behind */
  if (cam.x > t.x1 || cam.yaw) {
    const zn = Math.max(t.z0, cam.tz - cam.D + 60); ctx.fillStyle = 'rgba(20,12,20,.4)'; ctx.beginPath(); for (let k = Math.max(-59, Math.floor((cam.y - SPAN / cam.z) / 62)); k < Math.min(0, Math.ceil((cam.y + SPAN / cam.z) / 62)); k++) { pj(t.x1, k * 62, zn); ctx.moveTo(PX, PY); pj(t.x1, k * 62 + 5, zn); ctx.lineTo(PX, PY); pj(t.x1, k * 62 + 5, t.z1); ctx.lineTo(PX, PY); pj(t.x1, k * 62, t.z1); ctx.lineTo(PX, PY); } ctx.fill();
    for (const q of WCRACK) { if (T < q.t || Math.abs(q.y - cam.y) > SPAN / cam.z + q.R) continue; const g = EASE.outC(clamp((T - q.t) / .09)), at = (a, d) => pj(t.x1 + .5, q.y + Math.sin(a) * d, Math.max(zn, q.z + Math.cos(a) * d * .8));
      ctx.fillStyle = 'rgba(12,7,13,.92)'; outline(Array.from({ length: 11 }, (_, i) => { at(i / 11 * TAU, q.R * .3 * g * rr(q.n, i, .6, 1.25)); return [PX, PY]; })); ctx.fill();
      for (const [c, w, o] of [['rgba(226,160,152,.35)', 1.6, 2.2], ['rgba(8,5,10,.95)', 2.6, 0]]) { ctx.strokeStyle = c; ctx.lineWidth = Math.max(.8, w * Math.min(3, cam.z) * (q.R > 80 ? 1 : .6)); ctx.beginPath(); for (let i = 0; i < q.k; i++) { let a = i / q.k * TAU + h2(q.n, i + 30); at(a, q.R * .22 * g); ctx.moveTo(PX + o, PY + o); for (let m = 1; m <= 4; m++) { a += rr(q.n + i, m, -.3, .3); at(a, q.R * g * m / 4 * rr(q.n, i + 50, .55, 1.05)); ctx.lineTo(PX + o, PY + o); } if (q.R > 80) { at(a + .5, q.R * g * .8); ctx.lineTo(PX + o, PY + o); } } ctx.stroke(); } }
  }
  if (!pj((t.x0 + t.x1) / 2, 0, t.z0)) return; const w = (t.x1 - t.x0) * PS, h = t.h * PS; pj(t.x1, 0, t.z0); if (PX > -300) { ctx.globalAlpha = 1; ctx.drawImage(TOWER_IMG.img, PX - w, PY - h, w, h); }
}
/* out-of-focus foreground: lamp posts, rebar, hanging cable */
const FG = [];
function buildFG() {
  const im = [0, 1, 2].map(k => { const c = mkCanvas(40, 150), g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#050409'; g.lineCap = 'round';
    if (k === 0) { g.lineWidth = 5; g.beginPath(); g.moveTo(20, 150); g.lineTo(18, 26); g.quadraticCurveTo(18, 8, 34, 10); g.stroke(); g.fillRect(28, 7, 11, 5); }
    if (k === 1) { g.fillRect(6, 92, 28, 58); g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(8 + i * 5, 95); g.quadraticCurveTo(8 + i * 5 + rr(i, 3, -6, 6), 60, 6 + i * 5 + rr(i, 4, -10, 10), rr(i, 5, 20, 62)); g.stroke(); } }
    if (k === 2) { g.beginPath(); g.moveTo(2, 150); g.lineTo(6, 70); g.lineTo(16, 58); g.lineTo(20, 84); g.lineTo(33, 76); g.lineTo(38, 150); g.fill(); }
    const b = mkCanvas(20, 75); b.getContext('2d').drawImage(c, 0, 0, 20, 75); return b; });
  for (let i = 0; i < 22; i++) FG.push({ x: -1700 + i * 230 + rr(i, 1, -60, 60), z: rr(i, 2, -430, -300), h: i % 2 ? rr(i, 3, 30, 52) : rr(i, 3, 380, 470), im: im[i % 2 ? 2 : 0], f: h2(i, 4) > .5 ? 1 : -1 });
}
function drawFG() { ctx.globalAlpha = .96; for (const f of FG) { if (cam.D + f.z < 120 || !pj(f.x, 0, f.z)) continue; const h = f.h * PS, w0 = h * (f.h > 200 ? .27 : .62), mv = Math.abs(camVel(PX, PY, F / PS)[0]), w = w0 + mv; if (PX < VIEW.x - NEAR - w || PX > VIEW.x + VIEW.w + NEAR + w) continue; ctx.globalAlpha = .96 * Math.max(.3, w0 / w); ctx.save(); ctx.translate(PX, PY); ctx.scale(f.f, 1); ctx.drawImage(f.im, -w / 2, -h, w, h); ctx.restore(); } ctx.globalAlpha = 1; }
