/* =====================================================================
   5. FIGURES — silhouettes, eyes, cloth, auras, trails, blades
   ===================================================================== */
const HPI = Math.PI / 2;
/* round shapes are traced as polygons whose step follows their size on screen. A limb is one closed outline, run down
   one side and back up the other, which a graphics card fills many times faster than a pile of overlapping capsules */
let V0 = true; const vtx = (x, y) => { V0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); V0 = false; }, arcStep = r => Math.min(1.05, 1.6 / Math.sqrt(Math.max(1, r * KX)));
function turn(x, y, r, a0, a1) { const k = Math.max(1, Math.ceil((a1 - a0) / arcStep(r))), d = (a1 - a0) / k; for (let i = 0; i <= k; i++) vtx(x + Math.cos(a0 + d * i) * r, y + Math.sin(a0 + d * i) * r); }
function disc(x, y, r) { if (r <= 0) return; V0 = true; turn(x, y, r, 0, TAU - arcStep(r) * .7); ctx.closePath(); }
function tube(p) { // flat list x, y, r, x, y, r, …
  const n = p.length / 3, D = []; for (let i = 0; i < n - 1; i++) D.push(Math.atan2(p[i * 3 + 4] - p[i * 3 + 1], p[i * 3 + 3] - p[i * 3])); V0 = true;
  turn(p[0], p[1], p[2], D[0] + HPI, D[0] + HPI * 3);
  const joint = (i, a, b) => { const x = p[i * 3], y = p[i * 3 + 1], r = p[i * 3 + 2], d = wrap(b - a, TAU); if (d >= 0) turn(x, y, r, a, a + d); else { vtx(x + Math.cos(a) * r, y + Math.sin(a) * r); if (d < -.5) vtx(x, y); vtx(x + Math.cos(b) * r, y + Math.sin(b) * r); } };
  for (let i = 1; i < n - 1; i++) joint(i, D[i - 1] - HPI, D[i] - HPI); turn(p[n * 3 - 3], p[n * 3 - 2], p[n * 3 - 1], D[n - 2] - HPI, D[n - 2] + HPI); for (let i = n - 2; i > 0; i--) joint(i, D[i] + HPI, D[i - 1] + HPI); ctx.closePath();
  for (let i = 1; i < n - 1; i++) { const r = p[i * 3 + 2]; if (Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2]) < r * 1.15 || Math.hypot(p[i * 3 + 3] - p[i * 3], p[i * 3 + 4] - p[i * 3 + 1]) < r * 1.15) disc(p[i * 3], p[i * 3 + 1], r); } // foreshortened: the joint itself shows
}
function hull(p) { // the tight skin round a few discs
  let m = 0; for (let k = 2; k < p.length; k += 3) m = Math.max(m, p[k]); const n = clamp(Math.ceil(TAU / arcStep(m)) + 4, 14, 48); V0 = true; let w = -1;
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a); let b = 0, e = -1e9; for (let k = 0; k < p.length; k += 3) { const v = p[k] * c + p[k + 1] * q + p[k + 2]; if (v > e) { e = v; b = k; } } if (w >= 0 && b !== w) vtx(p[w] + c * p[w + 2], p[w + 1] + q * p[w + 2]); if (i < n) vtx(p[b] + c * p[b + 2], p[b + 1] + q * p[b + 2]); w = b; } ctx.closePath();
}
const cap = (x0, y0, r0, x1, y1, r1) => tube([x0, y0, r0, x1, y1, r1]);
const add = () => { ctx.globalCompositeOperation = 'lighter'; }, norm = () => { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; };

/* cloth: headband tails, belt and torn cape are simulated once as chains of weighted points (Verlet), so they
   lag, whip and settle after every turn, kick and landing; shockwaves and the storm push them too */
const STRIP = [], CLOTH_HZ = 60;
class Strip {
  constructor(ch, anchor, n, L, w0, w1, o = {}) { Object.assign(this, { ch, anchor, n, L, w0, w1, g: 620, drag: 3.2, wind: 70, seed: STRIP.length * 1.7, ...o }); this.buf = new Float32Array((DUR * CLOTH_HZ + 2) * n * 3); STRIP.push(this); }
  bake() {
    const { ch, n, L, buf } = this, B = ch.buf, R = FPSB / CLOTH_HZ, NF = DUR * CLOTH_HZ + 1, p = new Float64Array(n * 3), q = new Float64Array(n * 3), S = ch.S, J = new Float64Array(JF); let dp = 1 / 120, lw = 0;
    const load = i => { const b = i * JF; for (let k = 0; k < JF; k++) J[k] = B[b + k]; };
    const step = (T, w, dw, still) => {
      const A = this.anchor(J), pw = ch === ZERO ? zPow(T) : vPow(T), up = Math.max(0, pw - .8) * 520 * (this.lift || 1), k = dw / dp, dm = Math.exp(-this.drag * dw), gust = this.wind * (1 + .7 * noise(w * .8, 3)) + (ch === VOID ? Math.max(0, pw - .8) * 240 : 0), sd = this.seed; let bx = 0, by = 0;
      if (!still) for (const Q of QUAKE) { const a = T - Q.t; if (a > .02 && a < .5) { const X = A[0] - Q.x, d = Math.hypot(X, A[1]) || 1, f = Q.p * 5200 * Math.exp(-a * 9) * Math.exp(-d / 900); bx += X / d * f; by += Math.min(0, A[1]) / d * f; } }
      for (let i = 1; i < n; i++) { const j = i * 3, fl = Math.sin(w * 13 - i * 1.25 + sd) * (26 + gust * .5) + 40 * noise(w * 2.4 + i * .3, sd); let vx = (p[j] - q[j]) / dp, vy = (p[j + 1] - q[j + 1]) / dp, vz = (p[j + 2] - q[j + 2]) / dp; vx = gust + fl + (vx - gust - fl) * dm + bx * dw; vy = -up * .35 + (vy + up * .35) * dm + (this.g - up * 1.5) * dw + by * dw; vz = fl * .5 + (vz - fl * .5) * dm; q[j] = p[j]; q[j + 1] = p[j + 1]; q[j + 2] = p[j + 2]; p[j] += vx * dw; p[j + 1] += vy * dw; p[j + 2] += vz * dw; }
      p[0] = A[0]; p[1] = A[1]; p[2] = A[2];
      for (let it = 0; it < 5; it++) for (let i = 1; i < n; i++) { const a = i * 3 - 3, b = i * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.hypot(dx, dy, dz) || 1e-6, e = (d - L) / d, wa = i === 1 ? 0 : .42, wb = 1 - wa; if (d < L * .8) continue; p[a] += dx * e * wa; p[a + 1] += dy * e * wa; p[a + 2] += dz * e * wa; p[b] -= dx * e * wb; p[b + 1] -= dy * e * wb; p[b + 2] -= dz * e * wb; }
      /* stay outside the ribcage and above the road */
      const hx = J[0], hy = J[1], hz = J[2], nx = J[6] - hx, ny = J[7] - hy, nz = J[8] - hz, nn = nx * nx + ny * ny + nz * nz || 1, rr0 = this.body * S; for (let i = 1; i < n; i++) { const j = i * 3; if (rr0) { const t = clamp(((p[j] - hx) * nx + (p[j + 1] - hy) * ny + (p[j + 2] - hz) * nz) / nn, -.1, 1), X = p[j] - hx - nx * t, Y = p[j + 1] - hy - ny * t, Z = p[j + 2] - hz - nz * t, d = Math.hypot(X, Y, Z) || 1; if (d < rr0) { const e = rr0 / d - 1; p[j] += X * e; p[j + 1] += Y * e; p[j + 2] += Z * e; } } if (p[j + 1] > -1.2) { p[j + 1] = -1.2; q[j] = lerp(q[j], p[j], .5); } }
      dp = dw;
    };
    for (let f = 0; f < NF; f++) for (let m = 0; m < R; m++) {
      const i = f * R + m; if (i >= NB) break; const T = i / FPSB, w = ch.clk.at(T); load(i);
      if (i === 0 || ch.cutAt[i] >= 0) { const A = this.anchor(J); for (let a = 0; a < n; a++) { p[a * 3] = q[a * 3] = A[0] - J[CF * 3] * a * L * .5; p[a * 3 + 1] = q[a * 3 + 1] = A[1] + a * L * .8; p[a * 3 + 2] = q[a * 3 + 2] = A[2] - J[CF * 3 + 2] * a * L * .5; } dp = 1 / 120; for (let a = 0; a < 60; a++) step(T, w - .5 + a / 120, 1 / 120, true); }
      else { const dw = w - lw; if (dw > 2e-5) step(T, w, dw); } lw = w;
      if (m === 0) for (let k = 0; k < n * 3; k++) buf[f * n * 3 + k] = p[k];
    }
  }
  at(T) { // points at T, pinned exactly to the body as drawn
    const n = this.n, x = clamp(T, 0, DUR - .001) * CLOTH_HZ, i = x | 0, c = this.ch.cutBefore(T + 1 / CLOTH_HZ), b = this.buf; let f = x - i, a = i; if (c > i / CLOTH_HZ) { if (c <= T) { a = Math.min(i + 1, DUR * CLOTH_HZ); } f = 0; }
    const P = [], o = a * n * 3, A = this.anchor(this.ch.raw(T).J); let ox = 0, oy = 0, oz = 0; for (let k = 0; k < n; k++) { const q = o + k * 3, r = q + (f ? n * 3 : 0), X = lerp(b[q], b[r], f), Y = lerp(b[q + 1], b[r + 1], f), Z = lerp(b[q + 2], b[r + 2], f); if (!k) { ox = A[0] - X; oy = A[1] - Y; oz = A[2] - Z; } const e = 1 - k / (n - 1); P.push([X + ox * e, Y + oy * e, Z + oz * e]); } return P;
  }
}
for (const k of [-1, 1]) new Strip(ZERO, J => [J[9] - J[60] * 14 + J[66] * 4 + J[63] * 3 * k, J[10] - J[61] * 14 + J[67] * 4 + J[64] * 3 * k, J[11] - J[62] * 14 + J[68] * 4 + J[65] * 3 * k], 11, 10.4 + k * .9, 6, 2.2, { drag: 3 + k * .5, wind: 95 + 20 * k, body: 0 });
for (const k of [-1, 1]) new Strip(ZERO, J => [J[0] + J[PF * 3] * 8.5 + k * 1.5 * J[PF * 3 + 2], J[1] - 4 + J[PF * 3 + 1] * 8, J[2] + J[PF * 3 + 2] * 8.5 - k * 1.5 * J[PF * 3]], 6, 8.4 + k * .8, 5, 3.2, { drag: 4.5, wind: 24, g: 900, body: 6, belt: 1, lift: .5 });
for (let k = 0; k < 5; k++) { const f = k / 4; new Strip(VOID, J => [lerp(J[SA * 3], J[SB * 3], f) - J[CF * 3] * 7, lerp(J[SA * 3 + 1], J[SB * 3 + 1], f) - 3 - J[CF * 3 + 1] * 7, lerp(J[SA * 3 + 2], J[SB * 3 + 2], f) - J[CF * 3 + 2] * 7], 9, 13.4 + 3.4 * h2(k, 5), 13, 2.4, { drag: 3.6 + h2(k, 6), wind: 60 + 40 * h2(k, 7), g: 700, body: 9, lift: .2 + .12 * k }); }
function clothStrip(pts, w0, w1, fill, rim, ra) {
  const q = []; for (const p of pts) { if (!pj(p[0], p[1], p[2])) return; q.push([PX, PY, PS]); } const n = q.length - 1, lw = ra > 0 ? Math.min(2.6, .7 + .35 * q[0][2]) * .5 : 0;
  const N = q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d, lerp(w0, w1, i / n) * p[2] * .5]; });
  const path = e => { const L = [], M = []; q.forEach((p, i) => { const h = Math.max(.2, N[i][2] + e); L.push([p[0] + N[i][0] * h, p[1] + N[i][1] * h]); M.push([p[0] - N[i][0] * h, p[1] - N[i][1] * h]); }); const z = q[n], t = [z[0] + N[n][1] * e, z[1] - N[n][0] * e]; ctx.beginPath(); safe(L[0][0], L[0][1]); ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(L[i - 1][0], L[i - 1][1], (L[i - 1][0] + L[i][0]) / 2, (L[i - 1][1] + L[i][1]) / 2); ctx.lineTo(t[0], t[1]); for (let i = n; i > 0; i--) ctx.quadraticCurveTo(M[i][0], M[i][1], (M[i][0] + M[i - 1][0]) / 2, (M[i][1] + M[i - 1][1]) / 2); ctx.lineTo(M[0][0], M[0][1]); ctx.closePath(); ctx.fill(); };
  if (ra > 0) { ctx.fillStyle = rgba(rim, ra); path(lw); } ctx.fillStyle = fill; path(-lw);
}
/* behind = -1 draws what hangs on the far side of the body, 1 what hangs on the near side */
function drawCloth(ch, T, o, side) {
  const J = ch.raw(T).J, a = o.a === undefined ? 1 : o.a; pj(J[0], J[1], J[2]); const dh = PD; pj(J[9], J[10], J[11]); const dn = PD; ctx.globalAlpha = a; if (ch === VOID) { drawCape(T, o, side, dn); ctx.globalAlpha = 1; return; }
  for (const q of STRIP) { if (q.ch !== ch) continue; const P = q.at(T), m = P[q.belt ? 3 : 2]; pj(m[0], m[1], m[2]); const near = PD < (q.belt ? dh - 1 : dn - (ch === ZERO ? 9 : 2)); if (near !== (side > 0)) continue; clothStrip(P, q.w0, q.w1, q.belt ? o.belt || o.cloth : o.cloth || (ch === ZERO ? dye('z', '#0b1a33') : dye('v', '#13060b')), o.rim, o.ra * (ch === ZERO ? .75 : .5)); }
  ctx.globalAlpha = 1;
}

/* the cape: one sheet hung between five simulated chains, torn upward from the hem along the seams */
const TEAR = [4.4, 6.2, 5.0, 6.6], TIP = [7.1, 8, 7.4, 7.9, 6.9];
function drawCape(T, o, side, dn) {
  const P = STRIP.filter(q => q.ch === VOID).map(q => q.at(T)), Q = []; pj(P[2][3][0], P[2][3][1], P[2][3][2]); if ((PD < dn - 2) !== (side > 0)) return;
  for (const p of P) { const q = []; for (const v of p) { if (!pj(v[0], v[1], v[2])) return; q.push([PX, PY, PS]); } Q.push(q); }
  const s = Q[2][0][2], c = o.cloth || dye('v', '#12060b'), at = (q, r) => { const n = q.length - 1, i = Math.min(n - 1, Math.max(0, r | 0)), f = r - i, a = q[Math.max(0, i - 1)], b = q[i], d = q[i + 1], e = q[Math.min(n, i + 2)], w = k => .5 * (2 * b[k] + (d[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * f * f + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * f * f * f); return [w(0), w(1)]; };
  const path = (k, w) => { // w widens the panel all round
    const a = Q[k], b = Q[k + 1], n = TEAR[k], ea = TIP[k], eb = TIP[k + 1], out = (p, o) => { const d = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1; return [p[0] + (p[0] - o[0]) / d * w, p[1] + (p[1] - o[1]) / d * w]; }, A = at(a, n), B = at(b, n), m = out([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], (u => [(u[0][0] + u[1][0]) / 2, (u[0][1] + u[1][1]) / 2])([at(a, n - 1), at(b, n - 1)])), ta = out(at(a, ea), at(a, ea - .8)), tb = out(at(b, eb), at(b, eb - .8)), ca = at(a, (n + ea) / 2), cb = at(b, (n + eb) / 2), h = .34, st = s > 2.6 ? .5 : 1;
    const p0 = out(a[0], b[0]); ctx.beginPath(); safe(p0[0], p0[1]); ctx.moveTo(p0[0], p0[1]); for (let x = st; x < ea - .2; x += st) ctx.lineTo(...out(at(a, x), at(b, Math.min(x, eb)))); ctx.lineTo(ta[0], ta[1]); ctx.quadraticCurveTo(lerp(ca[0], cb[0], h), lerp(ca[1], cb[1], h), m[0], m[1]); ctx.quadraticCurveTo(lerp(cb[0], ca[0], h), lerp(cb[1], ca[1], h), tb[0], tb[1]); for (let x = Math.ceil((eb - .2) / st - 1) * st; x > 0; x -= st) ctx.lineTo(...out(at(b, x), at(a, Math.min(x, ea)))); const p1 = out(b[0], a[0]); ctx.lineTo(p1[0], p1[1]); ctx.closePath(); ctx.fill();
  };
  const seam = .75 * s; if (o.ra) { ctx.fillStyle = rgba(o.rim, o.ra * .72); for (let k = 0; k < 4; k++) path(k, seam + Math.min(1.7, .6 + .25 * s)); }
  for (let k = 0; k < 4; k++) { ctx.fillStyle = o.cloth ? c : dye('v', k % 2 ? '#0d0408' : '#160810'); path(k, seam); }
}

/* when wind throws the cape up in front of the face, the head is painted again so it never disappears */
function skullOver(ch, T, J, o) {
  const R = BN.hr * ch.S; if (!pj(J[9], J[10], J[11])) return false; const X = PX, Y = PY, s = PS, D = PD, r = R * s; let hit = 0; for (const q of STRIP) if (q.ch === ch) for (const v of q.at(T)) if (pj(v[0], v[1], v[2]) && Math.hypot(PX - X, PY - Y) < r * 1.5) hit++;
  if (!hit) return false; for (const j of [EA, WA, HA, EB, WB, HB]) if (pj(J[j * 3], J[j * 3 + 1], J[j * 3 + 2]) && PD < D && Math.hypot(PX - X, PY - Y) < r * 1.7) return false;
  if (!project(J, PR0)) return false; G_ = PR0; GK = ch.S * ch.wd; const rim = Math.min(1.5 * s, 1.5 + .36 * s); for (const [c, e] of [[rgba(o.rim, o.ra), rim], ['#090307', 0]]) { ctx.fillStyle = c; ctx.beginPath(); safe(X, Y); BODY.skull(e, ch.S, true); ctx.fill(); } return true;
}

/* eyes act: ap opens and closes the lids, an slants the brow from tired to furious */
const mood = (T, ks) => { let i = 0; while (i + 1 < ks.length && ks[i + 1][0] <= T) i++; const a = ks[i], b = ks[i + 1]; if (!b) return [a[1], a[2]]; const u = ss(Math.max(a[0], b[0] - (b[3] || .16)), b[0], T); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
function eyes(ch, J, it, col, T, md) {
  if (it <= .01) return; const r = BN.hr * ch.S, hx = J[9], hy = J[10], hz = J[11]; pj(hx, hy, hz); const hd = PD, s = PS, [ap, an] = md || [1, 1];
  const at = (ph, v) => { const c = Math.cos(ph), q = Math.sin(ph); pj(hx + (J[60] * c + J[63] * q + J[66] * v) * r * .97, hy + (J[61] * c + J[64] * q + J[67] * v) * r * .97, hz + (J[62] * c + J[65] * q + J[68] * v) * r * .97); return [PX, PY, PD - hd]; };
  for (const sg of [1, -1]) {
    const i = at(sg * .16, .05 - .11 * an), o = at(sg * .78, .05 + .15 * an), m = at(sg * .46, .06), vis = clamp((.34 * r - m[2]) / (.4 * r)); if (vis <= 0) continue;
    const dx = o[0] - i[0], dy = o[1] - i[1], len = Math.hypot(dx, dy) || 1; let nx = -dy / len, ny = dx / len; if (ny > 0) { nx = -nx; ny = -ny; } const h = r * s * .2 * ap, tp = lerp(1.05, .42, clamp(an)), bt = lerp(.8, 1.15, clamp(an));
    ctx.globalAlpha = Math.min(1, it) * vis; ctx.beginPath(); ctx.moveTo(i[0], i[1]); ctx.quadraticCurveTo(m[0] + nx * h * tp, m[1] + ny * h * tp, o[0], o[1]); ctx.quadraticCurveTo(m[0] - nx * h * bt, m[1] - ny * h * bt, i[0], i[1]); ctx.closePath();
    if (s > 7) { const g = ctx.createRadialGradient(m[0], m[1], 0, m[0], m[1], len * .62); g.addColorStop(0, '#fff'); g.addColorStop(.35, rgba(mixc(col, COL.w, .72), 1)); g.addColorStop(1, rgba(col, 1)); ctx.fillStyle = g; } else ctx.fillStyle = rgba(mixc(col, COL.w, .78), 1);
    ctx.fill(); if (s < 7) { ctx.strokeStyle = rgba(col, .9); ctx.lineWidth = .7 * s; ctx.stroke(); }
    add(); glow(m[0], m[1], r * s * (s > 7 ? .7 : .85) * (.7 + .3 * it), col, (s > 7 ? .26 : .36) * it * vis);
    if (s > 7) { ctx.globalAlpha = .26 * it * vis; ctx.drawImage(glowSprite(col), m[0] - r * s * 2.2, m[1] - r * s * .035, r * s * 4.4, r * s * .07); }
    norm();
  }
}
function eyeTrail(ch, T, it, col) {
  if (it < .2 || cam.z > 5) return; const cut = ch.cutBefore(T), q = []; for (let i = 0; i < 9; i++) { const t = T - i * .011; if (t < cut) break; const J = ch.at(t).J; if (!pj(J[9] + (J[60] * .9 - .3 * J[62]) * 15, J[10] + J[61] * 14 + 1, J[11] + J[62] * 14)) return; q.push([PX, PY]); }
  if (q.length < 3) return; const d = Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]); if (d < 26) return; add(); taper(q, 1.9 * cam.z, rgba(mixc(col, COL.w, .3), 1), clamp(d / 160) * it * .5); norm();
}
/* one tapering stroke through a list of points, without beads at the joints */
let BUNDLE = null;
function taper(q, w, c, a) {
  const L = [], M = []; let ox = 0, oy = 0; for (let i = 0; i < q.length; i++) { const p0 = q[Math.max(0, i - 1)], p1 = q[Math.min(q.length - 1, i + 1)], d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); let nx = d < .5 ? ox : -(p1[1] - p0[1]) / d, ny = d < .5 ? oy : (p1[0] - p0[0]) / d; if (nx * ox + ny * oy < 0) { nx = -nx; ny = -ny; } ox = nx; oy = ny; const h = w * (1 - i / (q.length - 1)); L.push([q[i][0] + nx * h, q[i][1] + ny * h]); M.push([q[i][0] - nx * h, q[i][1] - ny * h]); }
  const P = L.concat(M.reverse()), wide = w * KX > 2.6;
  if (BUNDLE && !wide) { const al = Math.round(a * 8) / 10, k = c + al; if (al > 0) (BUNDLE.get(k) || BUNDLE.set(k, { c, al, all: [] }).get(k)).all.push(P); return; }
  if (wide) { const e = q[q.length - 1], g = ctx.createLinearGradient(q[0][0], q[0][1], e[0], e[1]); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); ctx.globalAlpha = a; ctx.fillStyle = g; } else { ctx.globalAlpha = a * .8; ctx.fillStyle = c; }
  outline(P); ctx.fill();
}
/* bundle(() => { for (...) taper(...); }): thin trails painted inside are collected and share one outline for every colour and strength,
   which is safe (see outline() in 10_core.js) and faster than painting them one by one */
function bundle(fn) {
  BUNDLE = new Map(); fn(); const B = BUNDLE; BUNDLE = null;
  for (const { c, al, all } of B.values()) { ctx.globalAlpha = al; ctx.fillStyle = c; ctx.beginPath(); safe(...all[0][0]); for (const P of all) { for (let i = 0; i < P.length; i++) i ? ctx.lineTo(P[i][0], P[i][1]) : ctx.moveTo(P[0][0], P[0][1]); ctx.closePath(); } ctx.fill(); }
}

/* the body: tapered limbs drawn far to near, each with its own rim so crossing limbs stay readable.
   Fast limbs are drawn several times across the shutter, which gives true directional motion blur. */
const SKIPJ = new Uint8Array(JN); for (const j of [FWD, SIDE, UP, XTR, CF, CS, PF, FNA, FNB]) SKIPJ[j] = 1;
const mkProj = () => ({ x: new Float64Array(JN), y: new Float64Array(JN), s: new Float64Array(JN), d: new Float64Array(JN), J: null });
const PR0 = mkProj(), PRS = Array.from({ length: 9 }, mkProj);
function project(J, q) { q.J = J; for (let i = 0; i < JN; i++) { if (SKIPJ[i]) continue; if (!pj(J[i * 3], J[i * 3 + 1], J[i * 3 + 2])) return false; q.x[i] = PX; q.y[i] = PY; q.s[i] = PS; q.d[i] = PD; } return true; }
let G_ = PR0, GK = 1;
const L_c = (i, r0, j, r1, e) => cap(G_.x[i], G_.y[i], r0 * GK * G_.s[i] + e, G_.x[j], G_.y[j], r1 * GK * G_.s[j] + e);
function polyC(p) { let c = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; c += a[0] * b[1] - b[0] * a[1]; } if (c < 0) p.reverse(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); }
const BODY = {
  arm(s, e, S) { // shoulder, elbow, wrist, then a real fist or an open hand
    const fl = s === SA ? FNA : FNB, J = G_.J, gr = J[s === SA ? 76 : 77], x = G_.x, y = G_.y, q = G_.s, m = s + 1, w = s + 2, h = s + 3, k = GK, fist = gr < .5, p = [x[s], y[s], 5.8 * k * q[s] + e, x[m], y[m], 4.35 * k * q[m] + e, lerp(x[m], x[w], .3), lerp(y[m], y[w], .3), 4.8 * k * q[m] + e, x[w], y[w], (fist ? 3.5 : 3.4) * k * q[w] + e];
    if (fist) { p.push(lerp(x[w], x[h], .16), lerp(y[w], y[h], .16), 4.4 * k * q[w] + e, x[h], y[h], 5.7 * k * q[h] + e); tube(p); return; } tube(p);
    /* open hand: fingers follow the forearm, or stand up when the palm pushes forward */
    { const k = clamp(gr - 1), d = [J[fl * 3], J[fl * 3 + 1], J[fl * 3 + 2]], up = [J[UP * 3] * .2, -1, J[UP * 3 + 2] * .2], f = nrm([d[0] * (1 - k) + up[0] * k + d[0] * .25 * k, d[1] * (1 - k) + up[1] * k, d[2] * (1 - k) + up[2] * k]), h = (s + 3) * 3, w = (s + 2) * 3, bx = lerp(J[w], J[h], .7), by = lerp(J[w + 1], J[h + 1], .7), bz = lerp(J[w + 2], J[h + 2], .7); L_c(s + 2, 3.6, s + 3, 3.9, e);
    const X = G_.x[s + 3], Y = G_.y[s + 3], q = G_.s[s + 3]; if (!pj(bx + f[0] * 13 * S, by + f[1] * 13 * S, bz + f[2] * 13 * S)) return; cap(X, Y, 4.2 * GK * q + e, PX, PY, 2 * GK * PS + e); const sd = s === SA ? 1 : -1; if (pj(bx + (f[0] * 5 - J[CS * 3] * 6 * sd) * S, by + (f[1] * 5 - 4) * S, bz + (f[2] * 5 - J[CS * 3 + 2] * 6 * sd) * S)) cap(X, Y, 2.6 * GK * q + e, PX, PY, 1.8 * GK * PS + e); }
  },
  leg(s, e) { // thigh, calf, ankle, heel, ball and toes
    const b = s === PA ? LA_ : LB_, h = b + 1, x = G_.x, y = G_.y, q = G_.s, m = s + 1, a = s + 2, t = s + 3, k = GK; tube([x[s], y[s], 7.9 * k * q[s] + e, x[m], y[m], 5.3 * k * q[m] + e, lerp(x[m], x[a], .3), lerp(y[m], y[a], .3), 5.7 * k * lerp(q[m], q[a], .3) + e, x[a], y[a], 3.6 * k * q[a] + e]);
    hull([x[a], y[a], 3.7 * k * q[a] + e, x[h], y[h], 3 * k * q[h] + e, x[b], y[b], 3 * k * q[b] + e]); tube([x[b], y[b], 3 * k * q[b] + e, x[t], y[t], 2.1 * k * q[t] + e]);
  },
  torso(e, S, hv) { // ribcage tapering to the waist: wide from the front, slim in profile
    const x = G_.x, y = G_.y, q = G_.s, k = GK, c = (i, r) => [x[i], y[i], r * k * q[i] + e]; hull([...c(SA, 5.7), ...c(SB, 5.7), ...c(LOW, 5.5)]); hull([...c(PA, 6.8), ...c(PB, 6.8), ...c(LOW, 5.5)]); tube([...c(HIP, 7.2), ...c(LOW, 6.4), ...c(MID, 7.4), ...c(NECK, 6.6)]); tube([...c(NECK, 5), ...c(HEAD, 4.9)]); BODY.skull(e, S, hv);
  },
  skull(e, S, hv) {
    const J = G_.J, r = BN.hr * S, R = r * G_.s[HEAD] + e, X = G_.x[HEAD], Y = G_.y[HEAD]; disc(X, Y, R);
    if (pj(J[9] + (J[60] * .2 - J[66] * .42) * r, J[10] + (J[61] * .2 - J[67] * .42) * r, J[11] + (J[62] * .2 - J[68] * .42) * r)) disc(PX, PY, r * .7 * PS + e);
    if (hv) for (const sg of [1, -1]) { const p = [[.6, .5, .2], [.84, -.12, .55], [1.78, -.6, .84]].map(q => { pj(J[9] + (J[66] * q[0] + J[60] * q[1] + J[63] * q[2] * sg) * r, J[10] + (J[67] * q[0] + J[61] * q[1] + J[64] * q[2] * sg) * r, J[11] + (J[68] * q[0] + J[62] * q[1] + J[65] * q[2] * sg) * r); return [PX, PY]; }); if (e) { const cx = (p[0][0] + p[1][0] + p[2][0]) / 3, cy = (p[0][1] + p[1][1] + p[2][1]) / 3; for (const q of p) { const d = Math.hypot(q[0] - cx, q[1] - cy) || 1; q[0] += (q[0] - cx) / d * e * 1.7; q[1] += (q[1] - cy) / d * e * 1.7; } } polyC(p); }
  }
};
function drawFig(ch, J, o) {
  if (!project(J, PR0)) return; G_ = PR0; const S = ch.S, hv = ch === VOID, q = PR0; GK = S * ch.wd * (o.fat || 1); const a = o.a === undefined ? 1 : o.a;
  if (o.flat) { const e = o.e || 0; ctx.globalAlpha = a; ctx.fillStyle = o.flat; ctx.beginPath(); safe(q.x[HIP], q.y[HIP]); BODY.arm(SA, e, S); BODY.arm(SB, e, S); BODY.leg(PA, e); BODY.leg(PB, e); BODY.torso(e, S, hv); ctx.fill(); ctx.globalAlpha = 1; return; }
  const rim = Math.min(1.5 * q.s[HIP], 1.5 + .36 * q.s[HIP]) * (o.rw || 1), td = (q.d[HIP] + q.d[NECK]) / 2, parts = [[td, 0], [(q.d[EA] + q.d[WA]) / 2, 1, SA], [(q.d[EB] + q.d[WB]) / 2, 1, SB], [(q.d[KA] * 1.4 + q.d[AA] * .6) / 2, 2, PA], [(q.d[KB] * 1.4 + q.d[AB] * .6) / 2, 2, PB]].sort((x, y) => y[0] - x[0]);
  const lx = (o.lx || 0) * rim * .5, ly = (o.ly === undefined ? -.35 : o.ly) * rim * .5, far = rgba(mixc(o.rim, [10, 6, 14], .38), o.ra), sub = o.sub || 0; let seen = false; ctx.globalAlpha = a;
  const shape = (p, e) => p[1] === 0 ? BODY.torso(e, S, hv) : p[1] === 1 ? BODY.arm(p[2], e, S) : BODY.leg(p[2], e);
  for (const p of parts) {
    const back = !seen && p[1] !== 0, rc = back ? far : rgba(o.rim, o.ra), rw = rim * (back ? .8 : 1); if (p[1] === 0) seen = true;
    if (sub > 1) smear(p, shape, sub, o, a, rim);
    const jx = q.x[p[1] ? p[2] : HIP], jy = q.y[p[1] ? p[2] : HIP]; ctx.fillStyle = rc; ctx.beginPath(); safe(jx, jy); shape(p, rw); ctx.fill(); ctx.fillStyle = o.body; ctx.save(); ctx.translate(-lx, -ly); ctx.beginPath(); safe(jx, jy); shape(p, 0); ctx.fill(); ctx.restore();
    if (!back && p[1]) { ctx.fillStyle = o.body; ctx.beginPath(); safe(jx, jy); if (p[1] === 1) L_c(p[2], 5, NECK, 5.2, 0); else L_c(p[2], 6.4, HIP, 6.2, 0); ctx.fill(); }
  }
  if (ch === ZERO) { /* headband: the visible half of a ring round the skull */
    const r = BN.hr * S, h = HEAD, X = q.x[h], Y = q.y[h], R = r * q.s[h] + rim * .5, L = [], M = [], n = q.s[h] > 5 ? 28 : 16; for (let i = 0; i <= n; i++) { const ph = Math.PI + i / n * TAU, cc = Math.cos(ph), kk = Math.sin(ph); pj(J[9] + (J[60] * cc + J[63] * kk) * r * .95 + J[66] * r * .42, J[10] + (J[61] * cc + J[64] * kk) * r * .95 + J[67] * r * .42, J[11] + (J[62] * cc + J[65] * kk) * r * .95 + J[68] * r * .42); if (PD > q.d[h] + r * .16) { if (L.length > 1) break; L.length = M.length = 0; continue; } for (const [v, o] of [[.56, L], [.26, M]]) { const w = Math.sqrt(1 - v * v) * r * 1.02; pj(J[9] + (J[60] * cc + J[63] * kk) * w + J[66] * r * v, J[10] + (J[61] * cc + J[64] * kk) * w + J[67] * r * v, J[11] + (J[62] * cc + J[65] * kk) * w + J[68] * r * v); const d = Math.hypot(PX - X, PY - Y), f = d > R ? R / d : 1; o.push([X + (PX - X) * f, Y + (PY - Y) * f]); } }
    if (L.length > 1) { ctx.fillStyle = o.band || dye('z', '#17345e'); ctx.beginPath(); safe(L[0][0], L[0][1]); L.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); M.reverse().forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill(); }
  }
  if (q.s[HEAD] > 7) { /* close-up shading on the head */ const X = q.x[HEAD], Y = q.y[HEAD], R = BN.hr * S * q.s[HEAD], g = ctx.createRadialGradient(X - R * .1, Y + R * .1, R * .62, X, Y, R); g.addColorStop(0, rgba(o.rim, 0)); g.addColorStop(1, rgba(o.rim, .34 * Math.min(1, o.ra + .2))); ctx.save(); ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(X - R, Y - R, R * 2, R * 2); ctx.restore(); }
  if (o.vein > .02) { /* energy running through the limbs */
    add(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const v = Math.min(1, o.vein), u = q.s[HIP] * S;
    for (const [n, c] of [[MID, SA, EA, WA, HA], [MID, SB, EB, WB, HB], [HIP, PA, KA, AA, TA], [HIP, PB, KB, AB, TB], [HIP, MID, NECK]].entries()) {
      const P = [], D = [0]; for (let i = 0; i < c.length; i++) { P.push([q.x[c[i]], q.y[c[i]]]); if (i) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); } const L = D[D.length - 1], at = f => { let d = clamp(f) * L, i = 1; while (i < D.length - 1 && D[i] < d) i++; const k = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)]; };
      ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.globalAlpha = a * v * .07; ctx.strokeStyle = rgba(o.rim, 1); ctx.lineWidth = 2.2 * u; ctx.stroke();
      for (let m = 0; m < 1; m++) { const f = (o.T * 1.5 + n * .37 + m * .5) % 1 * 1.35, e = v * Math.sin(Math.PI * clamp(f / 1.35)); ctx.beginPath(); for (let i = 0; i <= 5; i++) { const p = at(f - .16 + .16 * i / 5); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.globalAlpha = a * e * .26; ctx.strokeStyle = rgba(o.rim, 1); ctx.lineWidth = 2.4 * u; ctx.stroke(); ctx.globalAlpha = a * e * .55; ctx.strokeStyle = rgba(mixc(o.rim, COL.w, .7), 1); ctx.lineWidth = .6 * u; ctx.stroke(); }
    } norm();
  }
  ctx.globalAlpha = 1;
}
/* directional blur of one limb: earlier shutter positions fade out behind the leading edge */
const lite = p => { const x = G_.x, y = G_.y, q = G_.s, k = GK, c = (i, r) => [x[i], y[i], r * k * q[i]], j = p[2]; if (p[1] === 0) { hull([...c(SA, 5.6), ...c(SB, 5.6), ...c(LOW, 5.6)]); hull([...c(PA, 6.7), ...c(PB, 6.7), ...c(LOW, 5.6)]); disc(x[HEAD], y[HEAD], BN.hr * q[HEAD] * k); } else tube(p[1] === 1 ? [...c(j, 5.6), ...c(j + 1, 4.5), ...c(j + 2, 3.7), ...c(j + 3, 5.5)] : [...c(j, 7.6), ...c(j + 1, 5.5), ...c(j + 2, 3.7), ...c(j + 3, 2.5)]); };
function smear(p, shape, n, o, a, rim) {
  const ends = p[1] === 0 ? [HEAD, NECK, HIP] : [p[2] + 1, p[2] + 3], w = 5 * GK * PR0.s[HIP]; let D = 0; for (const j of ends) D = Math.max(D, Math.hypot(PRS[n - 1].x[j] - PR0.x[j], PRS[n - 1].y[j] - PR0.y[j])); if (D < w * .9) return; const st = Math.max(1, Math.floor(n / Math.min(n, Math.ceil(D / (w * .55))))), al = clamp(D / (w * 5)) * (p[1] === 0 ? .3 : .5), dk = o.body[0] === '#' ? [1, 3, 5].map(i => parseInt(o.body.slice(i, i + 2), 16)) : [8, 5, 10];
  for (let i = n - 1; i > 0; i -= st) { const f = 1 - i / n; G_ = PRS[i]; const a1 = al * (.05 + .3 * f * f), a2 = .08 + .26 * f, A = 1 - (1 - a1) * (1 - a2); ctx.globalAlpha = a * A; ctx.fillStyle = rgba(mixc(dk, o.rim, a1 * (1 - a2) / A), 1); ctx.beginPath(); safe(G_.x[p[1] ? p[2] : HIP], G_.y[p[1] ? p[2] : HIP]); lite(p); ctx.fill(); } G_ = PR0; ctx.globalAlpha = a;
}

/* branching lightning ------------------------------------------------- */
function boltPts(x0, y0, x1, y1, seed, amp) { let p = [[x0, y0], [x1, y1]]; const d = Math.hypot(x1 - x0, y1 - y0); let k = amp * d; const n = d < 60 ? 3 : d < 300 ? 4 : 5; for (let g = 0; g < n; g++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = (h2(seed + g * 31, i) - .5) * k; q.push([(a[0] + b[0]) / 2 - (b[1] - a[1]) / l * o, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * o], b); } p = q; k *= .55; } return p; }
function bolt(x0, y0, x1, y1, seed, w, c, a, branch = 2, amp = .28) {
  if (a <= .01) return; const p = boltPts(x0, y0, x1, y1, seed, amp), d = Math.hypot(x1 - x0, y1 - y0); add(); ctx.lineJoin = 'bevel'; ctx.lineCap = 'butt';
  if (w > 1.3) { const st = p.length > 12 ? 2 : 1; ctx.beginPath(); for (let i = 0; i < p.length; i += st) i ? ctx.lineTo(p[i][0], p[i][1]) : ctx.moveTo(p[0][0], p[0][1]); ctx.globalAlpha = a * .34; ctx.strokeStyle = rgba(c, 1); ctx.lineWidth = w * 2.6; ctx.stroke(); }
  ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.globalAlpha = a; ctx.strokeStyle = rgba(mixc(c, COL.w, .8), 1); ctx.lineWidth = w; ctx.stroke(); norm();
  for (let b = 0; b < branch; b++) { const i = 2 + Math.floor(h2(seed, b + 50) * (p.length - 5)), q = p[i]; if (!q) continue; const an = Math.atan2(y1 - y0, x1 - x0) + rr(seed, b + 60, -.95, .95), l = d * rr(seed, b + 70, .14, .34); bolt(q[0], q[1], q[0] + Math.cos(an) * l, q[1] + Math.sin(an) * l, seed * 3 + b + 7, w * .55, c, a * .65, branch > 2 ? 1 : 0, amp); }
}
const flick = (T, s) => Math.floor(T * 18) * 13 + s;

/* aura: glow, rising tongues sampled from where the body was, crawling arcs */
function aura(ch, T, p, dark) {
  if (p <= .03) return; const cut = ch.cutBefore(T), J0 = ch.at(T).J; if (!pj(J0[3], J0[4], J0[5])) return; const s = PS, S = ch.S, c = dark ? COL.v : COL.z, ct = ch.tm(T) + (ch === ZERO ? 0 : 5), cx = PX, cy = PY, ult = p > 1.05;
  add(); glow(cx, cy, 140 * S * s * (1 + .3 * p), c, .13 * Math.min(1.6, p) + .02 * noise(T * 9)); norm();
  const n = Math.round(ult ? 7 + 12 * Math.min(1.5, p) : 4 + 9 * p);
  for (let i = 0; i < n; i++) {
    const f = (ct * (1.7 + .5 * h2(i, 3)) + h2(i, 1)) % 1, cyc = Math.floor(ct * (1.7 + .5 * h2(i, 3)) + h2(i, 1)), age = f * .42, lag = Math.round(age / .03) * .03, J = ch.raw(Math.max(T - lag, cut, 0)).J, j = [HIP, MID, NECK, HEAD, EA, EB, KA, KB, HA, HB, AA, AB][Math.floor(h2(i, cyc) * 12)];
    if (!pj(J[j * 3] + rr(i, cyc + 2, -9, 9) * S + 14 * Math.sin(ct * 5 + i) * f, J[j * 3 + 1] - (110 + 150 * p * h2(i, cyc + 4)) * f, J[j * 3 + 2])) continue; const r = (17 + 12 * p) * S * PS * (1 - f * .75), a = Math.sin(Math.PI * Math.min(1, f * 1.4 + .12)) * Math.min(.9, .16 + .42 * p);
    if (dark && i % 3 === 0) { puff(PX, PY, r * 1.5, [16, 3, 8], a * .8, i, f * 3); continue; }
    add(); ctx.globalAlpha = a * .52; ctx.drawImage(glowSprite(dark ? COL.v : i % 4 ? COL.z : COL.zd), PX - r * .55, PY - r * 1.9, r * 1.1, r * 3.1); norm();
  }
  const arcs = dark ? (ult ? 1 : 0) : Math.round(clamp(p, 0, 1) * 2), sd = flick(T, dark ? 90 : 40);
  for (let i = 0; i < arcs; i++) { if (h2(sd, i + 20) > .72) continue; const a = 3 + Math.floor(h2(sd, i) * 17), q = J0; if (!pj(q[a * 3], q[a * 3 + 1], q[a * 3 + 2])) continue; const x = PX, y = PY, an = h2(sd, i + 3) * TAU, l = rr(sd, i + 5, 20, ult ? 78 : 52) * S * s; bolt(x, y, x + Math.cos(an) * l, y + Math.sin(an) * l * .8, sd + i, .85 * s, c, .75, 0); }
}

/* motion ribbons and blades ------------------------------------------- */
function ribbon(ch, T, j, dur, w, col, a) {
  const cut = ch.cutBefore(T), n = 12, q = []; for (let i = 0; i <= n; i++) { const t = T - dur * i / n; if (t < cut) break; const J = ch.at(t).J; if (!pj(J[j * 3], J[j * 3 + 1], J[j * 3 + 2])) break; q.push([PX, PY, PS]); }
  if (q.length < 3 || Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 14) return; add();
  for (const [ww, c, al] of [[1, col, .42], [.4, mixc(col, COL.w, .75), .6]]) { ctx.beginPath(); safe(q[0][0], q[0][1]); const R = []; for (let i = 0; i < q.length; i++) { const p0 = q[Math.max(0, i - 1)], p1 = q[Math.min(q.length - 1, i + 1)], d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, wd = w * ww * q[i][2] * (1 - i / (q.length - 1)), nx = -(p1[1] - p0[1]) / d * wd, ny = (p1[0] - p0[0]) / d * wd; i ? ctx.lineTo(q[i][0] + nx, q[i][1] + ny) : ctx.moveTo(q[i][0] + nx, q[i][1] + ny); R.push([q[i][0] - nx, q[i][1] - ny]); } R.reverse().forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.globalAlpha = a * al; ctx.fillStyle = rgba(c, 1); ctx.fill(); } norm();
}
/* a swing is an arc: samples are joined by curves, never by straight chords */
const arcs = q => { const o = [], n = q.length - 1; for (let i = 0; i < n; i++) for (let m = 0; m < 2; m++) { const f = m / 2, a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(n, i + 2)], v = []; for (let k = 0; k < 5; k++) v.push(.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); v.push(b[5]); o.push(v); } o.push(q[n]); return o; };
function drawBlade(ch, T, h, tip, on, col, trail = .1) {
  if (on <= .02) return; let q = []; const cut = ch.cutBefore(T), n = 9, grow = t => { const J = ch.at(t).J, a = pj(J[h * 3], J[h * 3 + 1], J[h * 3 + 2]), x = PX, y = PY, s = PS; pj(J[tip * 3], J[tip * 3 + 1], J[tip * 3 + 2]); return [x, y, lerp(x, PX, on), lerp(y, PY, on), s, a]; };
  for (let i = 0; i <= n; i++) { const t = T - trail * i / n; if (t < cut) break; q.push(grow(t)); } if (!q.length || !q[0][5]) return; add(); if (q.length > 4) q = arcs(q);
  if (q.length > 2 && Math.hypot(q[0][2] - q[q.length - 1][2], q[0][3] - q[q.length - 1][3]) > 26) { ctx.fillStyle = rgba(col, 1); for (const [r0, r1, al] of [[.3, .72, .1], [.72, .92, .22], [.92, 1, .34]]) for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], sh = i / q.length * .3 * (1 - r0); ctx.globalAlpha = al * Math.pow(1 - i / q.length, 1.7); const e = [[a, r0 + sh], [a, r1], [b, r1], [b, r0 + sh]].map(([v, f]) => [lerp(v[0], v[2], f), lerp(v[1], v[3], f)]); outline(e); ctx.fill(); } }
  const [x0, y0, x1, y1, s] = q[0], d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, fl = 1 + .12 * noise(T * 30, h);
  for (const [w, c, a] of [[9.5, col, .3], [5, col, .8], [2.3, mixc(col, COL.w, .92), 1]]) { const e = w * s * fl * .5; ctx.globalAlpha = a; ctx.fillStyle = rgba(c, 1); ctx.beginPath(); safe(x0, y0); ctx.moveTo(x0 - nx * e, y0 - ny * e); ctx.lineTo(lerp(x0, x1, .8) - nx * e * .85, lerp(y0, y1, .8) - ny * e * .85); ctx.lineTo(x1, y1); ctx.lineTo(lerp(x0, x1, .8) + nx * e * .85, lerp(y0, y1, .8) + ny * e * .85); ctx.lineTo(x0 + nx * e, y0 + ny * e); ctx.fill(); }
  glow((x0 + x1) / 2, (y0 + y1) / 2, d * .62, col, .2); norm();
}

/* afterimages: dashes, teleports, godspeed ----------------------------- */
const AFTER = [];
const after = (ch, t, life, a = .5, hold = 0) => AFTER.push({ ch, t, life, a, hold });
const ghosts = (chs, a, b, d, life, al) => { for (let t = a; t < b; t += d) for (const c of chs) after(c, t, life, al); };
function drawAfter(T) {
  add(); for (const g of AFTER) { if (g.t > T) break; if (T > g.t + g.life + g.hold) continue; const u = clamp((T - g.t - g.hold) / g.life); if (T - g.t < .012 && !g.hold && g.a < .8 || g.ch === post.shot.no) continue; const c = g.ch === ZERO ? COL.z : COL.v; drawFig(g.ch, g.ch.raw(g.t).J, { flat: rgba(mixc(c, COL.w, .15 * (1 - u)), 1), a: g.a * Math.pow(1 - u, 1.6) }); add(); } norm();
}

for (const q of STRIP) q.bake(); // cloth is simulated once, on the finished performance
