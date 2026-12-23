/* =====================================================================
   6. EFFECTS — closed-form particles; every one is triggered by an action
   ===================================================================== */
const FX = [], LGT = [], SHK = [], SHAKE = [], CA = [], ZOOMP = [], SPEED = [], INK = [], SKYF = []; // SKYF: cloud lightning [T, strength, place 0..1]
const fx = (t0, life, L, fn, film) => FX.push({ t0, t1: film ? t0 + life : Winv(W(t0) + life), L, fn, life, film, w0: W(t0) });
const light = (t0, t1, fn) => LGT.push({ t0, t1, fn });
const PT = p => typeof p === 'function' ? p() : p;
const shake = (t, amp, dir = [0, 1], decay = 9, freq = 15) => { const l = Math.hypot(dir[0], dir[1]) || 1; SHAKE.push({ t, amp, dir: [dir[0] / l, dir[1] / l], decay: Math.min(decay, 8), freq: Math.min(freq, 9) }); };
const shock = (t, pos, R, life, amp) => SHK.push({ t, pos, R, life, amp });

/* a straight streak is four corners: far cheaper than a stroked line with round ends */
function dash(x0, y0, x1, y1, w) { const d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d * w * .5, uy = (y1 - y0) / d * w * .5; ctx.beginPath(); ctx.moveTo(x0 - uy - ux * .4, y0 + ux - uy * .4); ctx.lineTo(x0 + uy - ux * .4, y0 - ux - uy * .4); ctx.lineTo(x1 + uy * .5 + ux, y1 - ux * .5 + uy); ctx.lineTo(x1 - uy * .5 + ux, y1 + ux * .5 + uy); ctx.fill(); }
function sparks(t, pos, dir, o) {
  const { n = 20, sp = 900, spread = .7, col = COL.z, life = .5, g = 900, w = 2, floor = true, seed = t * 97 } = o, base = Math.atan2(dir[1], dir[0]);
  fx(t, life, 1, (T, a) => {
    const p = PT(pos), Q = []; add();
    for (let i = 0; i < n; i++) { const l = life * rr(seed, i, .4, 1); if (a > l) continue; const an = base + (h2(seed, i + 100) + h2(seed, i + 200) - 1) * spread * 1.6, v = sp * rr(seed, i + 300, .25, 1), k = 4.2, at = x => { const e = (1 - Math.exp(-k * x)) / k; let y = p[1] + Math.sin(an) * v * e + .5 * g * x * x; if (floor && y > 0) y = -y * .3; return [p[0] + Math.cos(an) * v * e, y, p[2] + rr(seed, i + 400, -60, 60) * x * 2]; }; const q = at(a), r = at(Math.max(0, a - .04 * (1 - a / l) - .006)); if (!pj(q[0], q[1], q[2])) continue; const x = PX, y = PY; if (!pj(r[0], r[1], r[2])) continue; Q.push([x, y, PX, PY]); }
    const f = 1 - a / life, lw = w * Math.min(cam.z, 1.3 + .25 * cam.z) * (.4 + .6 * f); ctx.globalAlpha = Math.min(1, f * 1.5) * .5; ctx.fillStyle = rgba(col, 1); for (const q of Q) dash(q[0], q[1], q[2], q[3], lw * 1.7); ctx.globalAlpha = Math.min(1, f * 1.8); ctx.fillStyle = rgba(mixc(col, COL.w, .75), 1); for (const q of Q) dash(q[0], q[1], q[2], q[3], lw * .8); norm();
  });
}
function star(t, pos, dir, r, col, film = .1) {
  fx(t, film, 1, (T, a, u) => { const p = PT(pos); if (!pj(p[0], p[1], p[2])) return; const X = PX, Y = PY, s = PS, R = r * s * (.45 + .75 * EASE.outC(u)), b = Math.atan2(dir[1], dir[0]); add(); ctx.globalAlpha = 1 - u * .8; outline(Array.from({ length: 18 }, (_, i) => { const an = b + i / 18 * TAU, al = Math.abs(Math.cos(an - b)), q = i % 2 ? R * .2 * (1 - u) : R * (.4 + .75 * al * al + .35 * h2(i, t * 31)); return [X + Math.cos(an) * q, Y + Math.sin(an) * q]; })); ctx.fillStyle = rgba(mixc(col, COL.w, .8), 1); ctx.fill(); glow(X, Y, R * 1.05, col, .5 * (1 - u)); norm(); }, true);
}
function ring(t, pos, o) {
  const { R = 260, life = .45, col = COL.w, w = 9, amp = 26, sq = 1, rot = 0, line = 0 } = o; if (amp) shock(t, pos, R * 1.15, life * 1.1, amp); if (!line) return;
  fx(t, life, 1, (T, a, u) => { const p = PT(pos); if (!pj(p[0], p[1], p[2])) return; const r = R * EASE.outC(u) * PS, f = 1 - u; add(); for (const [k, c, al] of [[1, col, .4], [.35, mixc(col, COL.w, .7), .8]]) { ctx.globalAlpha = f * al * line; ctx.strokeStyle = rgba(c, 1); ctx.lineWidth = w * k * f * PS + .4; ctx.beginPath(); ctx.ellipse(PX, PY, r, r * sq, rot, 0, TAU); ctx.stroke(); } norm(); });
}
function groundRing(t, x, z, o) {
  const { R = 700, life = .8, col = COL.v, w = 12, dust = 16, amp = 30 } = o; if (amp) shock(t, [x, -20, z], R, life, amp);
  fx(t, life, 0, (T, a, u) => { const r = R * EASE.outC(u), f = 1 - u; ctx.beginPath(); let on = false; for (let i = 0; i <= 44; i++) { const an = i / 44 * TAU; if (!pj(x + Math.cos(an) * r, 0, z + Math.sin(an) * r * .7)) { on = false; continue; } on ? ctx.lineTo(PX, PY) : ctx.moveTo(PX, PY); on = true; } add(); ctx.globalAlpha = f * f * .3; ctx.strokeStyle = rgba(col, 1); ctx.lineWidth = w * f * cam.z; ctx.stroke(); ctx.globalAlpha = f * f * .5; ctx.strokeStyle = rgba(mixc(col, COL.w, .5), 1); ctx.lineWidth = w * .18 * f * cam.z; ctx.stroke(); norm(); });
  if (dust) dustRing(t, x, z, { R: R * .8, n: dust, life: life * 2.2 });
}
function dustRing(t, x, z, o) { const { R = 300, n = 14, life = 1.5, size = 46, col = DUST, a: al = .5, up = 60 } = o, sd = t * 13; for (const L of [0, 1]) fx(t, life, L, (T, a, u) => { const e = EASE.outC(Math.min(1, u * 1.15)); for (let i = 0; i < n; i++) { const an = i / n * TAU + h2(i, sd), zz = Math.sin(an); if ((zz < 0) !== (L === 1)) continue; const d = R * e * rr(sd, i, .6, 1.05); if (!pj(x + Math.cos(an) * d, -8 - up * u * h2(i, sd + 4), z + zz * d * .55)) continue; puff(PX, PY, size * (.6 + 1.9 * u) * PS * rr(sd, i + 40, .7, 1.3), col, al * (1 - u) * (1 - u) * Math.min(1, u * 14), i, u * 2 + i); } norm(); }); }
function dustPuff(t, pos, o) { const { n = 8, life = 1.2, size = 40, vx = 0, vy = -40, sp = 90, col = DUST, a: al = .5, L = 1 } = o, sd = t * 17 + 3; fx(t, life, L, (T, a, u) => { const p = PT(pos), e = (1 - Math.exp(-3 * a)) / 3; for (let i = 0; i < n; i++) { const an = h2(i, sd) * TAU; if (!pj(p[0] + rr(sd, i + 31, -1, 1) * size * 1.3 + (vx * rr(sd, i + 5, .3, 1.1) + Math.cos(an) * sp) * e, Math.min(-4, p[1] + rr(sd, i + 33, -1, .6) * size * .8 + (vy * rr(sd, i + 9, .4, 1.3) + Math.sin(an) * sp * .5) * e), p[2] + rr(sd, i + 12, -30, 30))) continue; puff(PX, PY, size * (.5 + 1.8 * Math.sqrt(u)) * PS * rr(sd, i + 20, .7, 1.3), col, al * (1 - u) * Math.min(1, u * 16), i, u * 2.5 + i); } norm(); }); }
function debris(t, pos, o) { const { n = 20, sp = 420, up = 620, life = 2.6, size = 9, dir = 0, sx = 30 } = o, sd = t * 23 + 1; fx(t, life, 1, (T, a) => { const p = PT(pos); for (let i = 0; i < n; i++) { const r = vBall(-up * rr(sd, i, .3, 1.1), a, Math.min(-3, p[1])), tt = r[1], x = p[0] + rr(sd, i + 60, -sx, sx) + (dir * sp * .8 + (h2(sd, i + 100) - .5) * 2 * sp) * (1 - Math.exp(-1.1 * tt)) / 1.1, z = p[2] + rr(sd, i + 140, -150, 150) * Math.min(1, tt), q = size * rr(sd, i + 180, .35, 1.4); if (!pj(x, Math.min(0, r[0]) - q * .5, z)) continue; const f = 1 - ss(life * .75, life, a); rock(PX, PY, q * 1.4 * PS, i, i + tt * rr(sd, i + 220, -12, 12), f); } norm(); }); }
function flash(t, pos, r, col, life = .22, film = true) { fx(t, life, 1, (T, a, u) => { const p = PT(pos); if (!pj(p[0], p[1], p[2])) return; add(); glow(PX, PY, Math.min(r * PS, 330 + r * .4) * (.7 + .5 * u), col, (1 - u) * .85); norm(); }, film); light(t, t + life * 1.5, T => { const p = PT(pos); return [p[0], p[1], p[2], r * 3.4, col, 1 - inv(t, t + life * 1.5, T)]; }); }
function zaps(t, pos, o) { const { n = 5, R = 150, life = .26, col = COL.z, w = 1.8, dir = null } = o, a0 = dir ? Math.atan2(dir[1], dir[0]) : 0; fx(t, life, 1, (T, a, u) => { const p = PT(pos); if (!pj(p[0], p[1], p[2])) return; const X = PX, Y = PY, s = PS, sd = flick(T, t * 7); for (let i = 0; i < n; i++) { const an = dir ? a0 + (h2(sd, i) - .5) * 1.5 : i / n * TAU + h2(sd, i), l = R * s * rr(sd, i + 9, dir ? .3 : .5, 1.1); bolt(X, Y, X + Math.cos(an) * l, Y + Math.sin(an) * l, sd + i, w * s * (1 - u * .6), col, 1 - u, 1); } }, true); }
function boom(t, pos, r, col = [255, 96, 60]) { flash(t, pos, r * 1.6, col, .3); ring(t, pos, { R: r * 1.9, life: .5, col, w: 8, amp: 0 }); fx(t, .9, 1, (T, a, u) => { const p = PT(pos); for (let i = 0; i < 7; i++) { const an = h2(i, t) * TAU, d = r * .7 * EASE.outC(u) * h2(i, t + 2); if (!pj(p[0] + Math.cos(an) * d, Math.min(-5, p[1] + Math.sin(an) * d - 40 * u), p[2])) continue; puff(PX, PY, r * (.5 + .7 * u) * PS, u < .3 ? [150, 60, 48] : [52, 34, 40], .6 * (1 - u), i, i + u); } norm(); }); sparks(t, pos, [0, -1], { n: 18, sp: 760, spread: 2, col, life: .5 }); }

/* ---------- every registered hit expands into the same physical response ---------- */
for (const h of HITS) {
  const p = () => h.at(), c = h.col === 'r' ? COL.v : h.col === 'w' ? [255, 232, 214] : h.col === 'b' || h.by === ZERO ? COL.z : COL.v, k = h.pw, t = h.t, sw = h.snd === 'sword' ? .55 : 1;
  star(t, p, h.dir, (17 + 23 * k) * sw, c, .034 + h.stop * .4); flash(t, p, (20 + 26 * k) * sw, c, .06 + h.stop * .4);
  if (h.sparks === 2) { for (const s of [1, -1]) sparks(t, p, [s, -.35], { n: 22, sp: 1100, spread: .5, col: s > 0 ? COL.v : COL.z, life: .5, w: 1.7, floor: false }); }
  else sparks(t, p, h.dir, { n: 7 + 15 * k | 0, sp: 800 + 900 * k, spread: .34 + .26 * k, col: c, life: .24 + .24 * k, w: 1.4 + .8 * k });
  if (h.ring) ring(t, p, { R: 100 + 170 * k, life: .24 + .16 * k, col: c, w: 3 + 4 * k, amp: (14 + 24 * k) * (sw < 1 ? .45 : 1), sq: Math.abs(h.dir[0]) > .7 ? 1 : .9 });
  if (h.zap) zaps(t, p, { n: 1 + 2 * k | 0, R: 76 + 64 * k, life: .13 + .09 * k, w: 1.5, dir: h.dir });
  if (h.ground) { groundRing(t, h.at()[0], 0, { R: 260 + 200 * k, life: .5, col: c, dust: 12, amp: 0 }); debris(t, () => [h.at()[0], 0, 0], { n: 14, sp: 300, up: 480, size: 7 }); }
  shake(t + h.stop, (k > .8 ? 26 : 15) * k, h.kick || h.dir, 7.5, k > .8 ? 7 : 8.5); CA.push({ t, a: k * .9, d: .12 + h.stop }); if (k > .5) ZOOMP.push({ t, a: .07 * k, d: .2 + h.stop, r: (h.dir[0] < 0 ? 1 : -1) * .022 * k });
  if (h.frame) INK.push({ t, h, mode: h.frame });
}


/* ---------- painted energy: storms, orbs, beams, a hole in space ---------- */
/* orbiting matter: the streaks are painted once, face-on, into five rings; each ring then turns at its own speed, inner ones fastest */
const RINGS = {}; function ringSet(sd, n, q) {
  const k = sd + '|' + n; if (RINGS[k]) return RINGS[k]; const RN = 5, Z = n > 120 ? 1024 : 512, set = Array.from({ length: RN }, () => mkCanvas(Z, Z)), G = set.map(c => { const g = c.getContext('2d'); g.translate(Z / 2, Z / 2); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; return g; });
  for (let i = 0; i < n; i++) { const f = Math.sqrt(h2(i, sd)), g = G[Math.min(RN - 1, f * RN | 0)], r = lerp(q, 1, f) * Z * .46, a0 = h2(i, sd + 1) * TAU, l = rr(sd, i + 9, .1, .62) * (1.2 - .5 * f), wd = rr(sd, i + 300, 1, 3.6) * Z * .46 / (n > 120 ? 440 : 135); g.strokeStyle = rgba(i % 5 === 0 ? COL.vh : i % 3 ? COL.v : COL.vd, 1); for (let m = 0; m < 5; m++) { g.globalAlpha = (.14 + .15 * m) * rr(sd, i + 600, .4, 1); g.lineWidth = Math.max(.8, wd * (.4 + .15 * m)); g.beginPath(); g.ellipse(0, 0, r, r * rr(sd, i + 900, .92, 1.08), 0, a0 + l * m / 5, a0 + l * (m + 1.04) / 5); g.stroke(); } }
  return RINGS[k] = set;
}
function swirl(X, Y, s, g, w, r0, r1, n, sq, tilt, sd, al) {
  const set = ringSet(sd, n, n > 120 ? .12 : r0 / r1), R = r1 * s / .92; if (R < 2 || R > 5200) return; add(); ctx.save(); ctx.translate(X, Y); ctx.rotate(tilt); ctx.scale(1, sq);
  const RN = set.length, Z = set[0].width, q = n > 120 ? .12 : r0 / r1, lay = (k, from) => { for (let i = from; i < RN; i++) { const u = Math.min(.5, .5 * lerp(q, 1, (i + 1) / RN) * .92 * 1.09 + .012); ctx.save(); ctx.rotate(w * lerp(5.2, 1.6, (i + .5) / RN)); ctx.globalAlpha = Math.min(1, al * g * k); ctx.drawImage(set[i], Z * (.5 - u), Z * (.5 - u), Z * u * 2, Z * u * 2, -R * u * 2, -R * u * 2, R * u * 4, R * u * 4); ctx.restore(); } }; // each ring is cut to its own size
  lay(.8, 0); ctx.beginPath(); ctx.rect(-R, 0, R * 2, R); ctx.clip(); lay(.55, 1); ctx.restore(); norm(); // the near half is brighter
}
function chargeOrb(X, Y, R, T, col, sd, a = 1) { puff(X, Y, R * 1.5, mixc(col, [0, 0, 0], .88), .85 * a, sd, T * 5); add(); glow(X, Y, R * 3.4, col, .4 * a); glow(X, Y, R * 1.3, mixc(col, COL.w, .5), a); if (R < 60) bundle(() => { for (let i = 0; i < 7; i++) { const f = (T * 2.1 + i / 7) % 1, an = i * 2.4 + sd + f * 1.5, d = R * (5.4 * (1 - f) + 1), q = []; for (let e = 0; e <= 5; e++) q.push([X + Math.cos(an - e * .09) * (d + e * R * .12), Y + Math.sin(an - e * .09) * (d + e * R * .12)]); taper(q, Math.max(.6, R * .055), rgba(mixc(col, COL.w, .35), 1), a * f * .9); } }); norm(); }
function drawOrb(p, r, T, sd, vel, col = COL.v) {
  if (!pj(p[0], p[1], p[2])) return; const X = PX, Y = PY, s = PS, R = r * s; if (X < -400 || X > 2320) return; let ux = 1, uy = 0;
  if (vel) { pj(p[0] - vel[0] * .06, p[1] - vel[1] * .06, p[2] - (vel[2] || 0) * .06); const L = Math.hypot(X - PX, Y - PY) || 1; ux = (X - PX) / L; uy = (Y - PY) / L; add();
    for (let i = 0; i < 9; i++) { const o = (i - 4) / 4 * .92, l = Math.min(L * 1.2, R * 6) * rr(sd, i, .35, 1.1) * (1.1 - Math.abs(o) * .5), w = R * rr(sd, i + 9, .04, .15), x = X - uy * o * R - ux * R * .25, y = Y + ux * o * R - uy * R * .25, g = ctx.createLinearGradient(x, y, x - ux * l, y - uy * l); g.addColorStop(0, rgba(i % 2 ? col : mixc(col, COL.w, .4), .7)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - uy * w, y + ux * w); ctx.lineTo(x - ux * l, y - uy * l); ctx.lineTo(x + uy * w, y - ux * w); ctx.fill(); } norm(); }
  /* a black core whose leading edge burns: one bright disc, one dark disc set back inside it */
  add(); glow(X, Y, R * 2.2, col, .42); norm(); const k = .07 + .012 * Math.sin(T * 40 + sd), g = ctx.createLinearGradient(X + ux * R, Y + uy * R, X - ux * R, Y - uy * R); g.addColorStop(0, rgba(mixc(col, COL.w, .82), 1)); g.addColorStop(.3, rgba(mixc(col, COL.w, .3), 1)); g.addColorStop(1, rgba(mixc(col, [0, 0, 0], .35), 1)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.fill();
  ctx.fillStyle = '#080104'; ctx.beginPath(); ctx.arc(X - ux * R * k, Y - uy * R * k, R * (.965 - k), 0, TAU); ctx.fill();
}
/* VOID throws one: it leaves hand j at tf, reaches tgt at tt and bursts at tEnd */
const vHand = (T, j) => { const J = VOID.raw(T).J; return [J[j * 3] + 26, J[j * 3 + 1], J[j * 3 + 2]]; };
const shot = (tf, j, tgt, tt, tEnd, end) => { let v; const get = () => v || (v = (() => { const a = vHand(tf, j), b = PT(tgt), w = W(tt) - W(tf); return { a, v: [(b[0] - a[0]) / w, (b[1] - a[1]) / w, (b[2] - a[2]) / w], w0: W(tf) }; })()); const pos = T => { const g = get(), a = W(T) - g.w0; return [g.a[0] + g.v[0] * a, g.a[1] + g.v[1] * a, g.a[2] + g.v[2] * a]; }; fx(tf, tEnd - tf, 1, T => { if (T < tEnd) drawOrb(pos(T), 17, T, tf * 7, get().v); }, true); light(tf, tEnd, T => [...pos(T), 380, COL.v, .8]); flash(tf, () => vHand(tf, j), 120, COL.v, .16); if (end) boom(tEnd, () => { const p = pos(tEnd); return [p[0], Math.min(-20, p[1]), p[2]]; }, end); return { pos, get }; };
const zHead = T => { const J = ZERO.raw(T).J; return [J[9], J[10], J[11]]; };
/* VOID's sphere is a hole: matter is torn round it on a leaning disc, brighter on the side that turns towards us */
function hole(X, Y, R, T, sd, a = 1) {
  const s = R / 30, tilt = -.42, front = () => { ctx.save(); ctx.translate(X, Y); ctx.rotate(tilt); ctx.beginPath(); ctx.rect(-R * 9, 0, R * 18, R * 9); ctx.restore(); ctx.save(); ctx.clip(); };
  puff(X, Y, R * 2.6, [14, 2, 6], .8 * a, sd, T * 2); add(); glow(X, Y, R * 5.4, COL.v, .5 * a); ctx.save(); ctx.translate(X, Y); ctx.rotate(tilt); ctx.scale(1, .3); glow(0, 0, R * 4.4, COL.v, .75 * a); glow(0, 0, R * 2.4, COL.vh, .55 * a); ctx.restore(); norm(); swirl(X, Y, s, 1.7, T * 2.2, 33, 128, 96, .3, tilt, sd, a);
  ctx.fillStyle = '#040103'; ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.fill(); add(); for (let i = 0; i < 16; i++) { const an = 2.2 + i / 16 * 3.1, f = Math.sin(i / 15 * Math.PI); ctx.globalAlpha = a * (.12 + .8 * f); ctx.strokeStyle = rgba(f > .55 ? COL.vh : COL.v, 1); ctx.lineWidth = Math.max(.7, R * (.03 + .14 * f)); ctx.beginPath(); ctx.arc(X, Y, R * 1.02, an, an + .24); ctx.stroke(); } norm();
  front(); swirl(X, Y, s, 1.7, T * 2.2, 33, 128, 96, .3, tilt, sd, a); ctx.restore();
}
/* beams */
function beam(a, b, r, col, T, sd, al = 1, free = 0) { // a jet: it leaves the palms narrow, opens, and its light falls off softly to the sides
  if (r < .3 || !pj(a[0], a[1], a[2])) return; const x0 = PX, y0 = PY, s0 = PS; if (!pj(b[0], b[1], b[2])) return; const x1 = PX, y1 = PY, s1 = PS, d = Math.hypot(x1 - x0, y1 - y0); if (d < 4) return; const ux = (x1 - x0) / d, uy = (y1 - y0) / d, nx = -uy, ny = ux; r *= lerp(1, .5, ss(1.2, 3, cam.z));
  const n = Math.max(8, Math.min(40, d / 30 | 0)), open = Math.min(d * .5, r * s0 * 5), W = q => r * lerp(s0, s1, q / d) * (.2 + .8 * Math.sqrt(clamp(q / open))) * (free ? 1 - free + free * Math.sqrt(clamp((d - q) / (r * s1 * 6))) : 1), pt = (q, o) => [x0 + ux * q + nx * o, y0 + uy * q + ny * o]; const thin = r * s0 < 17; add();
  for (const [k, w, aa, j] of [[2.7, 0, .055, .4], [2.15, 0, .07, .34], [1.7, 0, .1, .3], [1.34, .05, .14, .26], [1.04, .15, .2, .22], [.8, .35, .3, .2], [.6, .6, .42, .18], [.42, .85, .7, .16], [.26, 1, 1, .14]].filter((q, i) => !thin || i % 2 === 0)) { const O = []; for (const sg of [1, -1]) for (let i = 0; i <= n; i++) { const q = (sg > 0 ? i : n - i) / n * d, o = W(q) * k * (1 + j * noise(q * .016 - T * 34, sd + sg * 3 + k * 7) + j * .5 * noise(q * .05 - T * 61, sd + sg + k * 3)), p = pt(q, o * sg); O.push(p); } outline(O); ctx.globalAlpha = aa * al; ctx.fillStyle = rgba(mixc(col, COL.w, w), 1); ctx.fill(); }
  bundle(() => { const m = Math.min(thin ? 12 : 34, 12 + d / 46 | 0); for (let i = 0; i < m; i++) { const h = (h2(i, sd) + T * rr(sd, i + 60, 2.8, 5.4)) % 1.25, t0 = Math.max(0, h - rr(sd, i + 120, .1, .34)), h1 = Math.min(1, h); if (t0 >= h1 - .01) continue; const o = rr(sd, i + 180, -1, 1), v = o * (.35 + 1.1 * Math.abs(o)), c = i % 3 ? mixc(col, COL.w, .55) : COL.w, q = []; for (let e = 0; e <= 4; e++) { const f = lerp(h1, t0, e / 4) * d; q.push(pt(f, v * W(f) * (1 + .12 * noise(f * .01 - T * 9, i)))); } taper(q, Math.max(.8, r * s0 * rr(sd, i + 300, .025, .1)), rgba(c, 1), al * rr(sd, i + 240, .35, .95)); }
  /* spray thrown back over the hands */ const g = flick(T, 71 + sd); for (let i = 0; i < (thin ? 4 : 8); i++) { const sg = i % 2 ? 1 : -1, l = r * s0 * rr(g, i, .9, 3), an = rr(g, i + 20, .5, 1.7), bd = rr(g, i + 30, .4, 1.3), q = []; for (let e = 0; e <= 5; e++) { const f = e / 5, A = (an + bd * f) * sg, D = l * f; q.push([x0 + (ux * Math.cos(A) + nx * Math.sin(A)) * D, y0 + (uy * Math.cos(A) + ny * Math.sin(A)) * D]); } taper(q, r * s0 * rr(g, i + 40, .03, .08), rgba(mixc(col, COL.w, .4), 1), .6 * al); } }); norm();
}
/* the body of the collision, computed per pixel once: two colours wound into each other round a white seam */
let PLASMA = null; const plasma = () => PLASMA || (PLASMA = [0, 1, 2].map(v => { const Z = dye('z', [24, 150, 255]), V = dye('v', [255, 26, 52]);
  const N = 176, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, k = y - j, a = f * f * (3 - 2 * f), b = k * k * (3 - 2 * k); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b); }, fb = (x, y) => .55 * vn(x, y) + .3 * vn(x * 2.1 + 7, y * 2.1 + 3) + .15 * vn(x * 4.3 + 1, y * 4.3 + 9);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, w = (y + .5) / N * 2 - 1, p = Math.hypot(u, w); if (p >= 1) continue;
    const a = Math.atan2(w, u) + 2.6 * (1 - p) * (1 - p), sx = Math.cos(a) * p, sy = Math.sin(a) * p, n = fb(sx * 3 + v * 11 + 20, sy * 3 + 20), m = fb(sx * 5 + n * 3 + 40, sy * 5 + v * 7 + 40), side = ss(-.16, .16, sx + (n - .5) * .9), seam = Math.exp(-((sx + (n - .5) * .9) ** 2) / .012), fil = Math.pow(1 - Math.abs(2 * m - 1), 5), rim = Math.pow(p, 7), core = Math.exp(-p * p / .11);
    const W = clamp(core * 1.1 + seam * .75 * (1 - p * .5) + fil * .5 + rim * .35), I = clamp(.3 + .5 * m + rim * .7 + core + seam * .6), q = (y * N + x) * 4, A = 1 - ss(.94, 1, p);
    d[q] = lerp(lerp(Z[0], V[0], side), 255, W) * I; d[q + 1] = lerp(lerp(Z[1], V[1], side), 250, W) * I; d[q + 2] = lerp(lerp(Z[2], V[2], side), 255, W) * I; d[q + 3] = 255 * A;
  }
  g.putImageData(im, 0, 0); return c;
}));
/* a wall of dust that rolls outwards over the ground from x */
const ROUND = Array.from({ length: 76 }, (_, i) => i / 76 * TAU).sort((a, b) => Math.sin(b) - Math.sin(a));
function groundBlast(T, u, x) { /* a rolling wall of dust with the light behind it */ const r = 200 + 5200 * EASE.outQ(u); for (const [k, al, hh] of [[.78, .34, .6], [1, .8, 1]]) for (const [i, an] of ROUND.entries()) { if (!pj(x + Math.cos(an) * r * k * rr(51, i, .95, 1.04), -(50 + r * .045 * h2(i, 52)) * hh, Math.sin(an) * r * k)) continue; puff(PX, PY, (150 + .085 * r) * PS * rr(53, i, .7, 1.45), [255, 246, 243], al * (1 - .5 * u), i, u * 2.4 + i); } norm(); }
/* teleports: ZERO collapses to a line of light and unfolds somewhere else. k is his key (tp: 1), or { t, gone: 1 } when he only vanishes */
function teleport(k) { const t = k.t, a = () => { const J = ZERO.raw(t - .004).J; return [J[3], J[4], J[5]]; }, b = () => { const J = ZERO.raw(t + .004).J; return [J[3], J[4], J[5]]; }; const slit = (p, d) => fx(t, d, 1, (T, q, u) => { const P = p(); if (!pj(P[0], P[1], P[2])) return; add(); const w = 150 * PS * (1 - u * .5), h = 7 * PS * (1 - u) * (1 - u); ctx.globalAlpha = (1 - u); ctx.drawImage(glowSprite(COL.z), PX - h * 1.4, PY - w * .5, h * 2.8, w); ctx.drawImage(glowSprite(COL.zh), PX - h * .5, PY - w * .4, h, w * .8); norm(); }, true); slit(a, .11); sparks(t, a, [0, -1], { n: 12, sp: 420, spread: 2, col: COL.z, life: .35, w: 1.2 }); if (!k.gone) { slit(b, .09); zaps(t, b, { n: 3, R: 90, life: .14, w: 1.2 }); } light(t, t + .25, T => [...a(), 460, COL.z, 1 - inv(t, t + .25, T)]); if (!(k.y > 120)) dustPuff(t, () => { const p = a(); return [p[0], -6, 0]; }, { n: 5, size: 26, a: .3, life: .8 }); }
