/* =====================================================================
   2. RIG — a true 3-D body. Pelvis, three-part spine, collarbones, ball
   shoulders and hips, hinged elbows and knees, heels, balls and toes.
   Poses are authored as an animator thinks: where the hips and ribcage
   point, where each fist is, which foot carries the weight. The motion
   is then baked at 120 Hz: hips lead, limbs follow, feet stay locked to
   the road, and springs add drag, overshoot and recoil.
   Pose space: [forward, up, side]. Side A is the right-hand side.
   Angles: turn + = to side A, lean + = forward, tilt + = towards side A.
   ===================================================================== */
const BN = { s1: 18, s2: 22, s3: 24, nk: 25, hr: 15.5, sw: 17, sd: 5, ua: 37, fa: 34, hd: 8, hw: 8.5, th: 50, sh: 49, ank: 7.3, ball: 12.5, tip: 19.5, heel: 5.5, sole: 4.5, fr: 2.8 };
/* pose channels */
const Q_ = { pel: 0, che: 3, hed: 6, gA: 9, gB: 10, sq: 11, lk: 12, tA: 13, tB: 14, tn: 15, uA: 16, eA: 19, uB: 22, eB: 25, hA: 28, sA: 31, kA: 34, hB: 37, sB: 40, kB: 43, bA: 46, bB: 49 }, PN = 52;
/* body parts with their own timing: [from, to, seconds ahead of the fist, is a direction] */
const PARTS = [[0, 3, .042, 0], [3, 6, .02, 0], [6, 9, 0, 0], [9, 16, 0, 0], [16, 19, .012, 1], [19, 22, 0, 1], [22, 25, .012, 1], [25, 28, 0, 1], [28, 31, .016, 1], [31, 34, 0, 1], [34, 37, .01, 1], [37, 40, .016, 1], [40, 43, 0, 1], [43, 46, .01, 1], [46, 49, 0, 1], [49, 52, 0, 1]];

/* joints of a baked frame */
const HIP = 0, MID = 1, NECK = 2, HEAD = 3, SA = 4, EA = 5, WA = 6, HA = 7, SB = 8, EB = 9, WB = 10, HB = 11,
  PA = 12, KA = 13, AA = 14, TA = 15, PB = 16, KB = 17, AB = 18, TB = 19, FWD = 20, SIDE = 21, UP = 22, BA = 23, BB = 24, XTR = 25,
  LA_ = 26, HLA = 27, LB_ = 28, HLB = 29, LOW = 30, CF = 31, CS = 32, PF = 33, FNA = 34, FNB = 35, JN = 36, JF = JN * 3;

const v3 = (x, y, z) => [x, y, z], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = a => { const d = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/* frames: rows are forward, up, side in world axes x right, y up, z to the viewer */
const fr0 = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
function turnF(m, d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); for (let i = 0; i < 3; i++) { const f = m[i], k = m[6 + i]; m[i] = c * f + s * k; m[6 + i] = c * k - s * f; } return m; }
function leanF(m, d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); for (let i = 0; i < 3; i++) { const f = m[i], u = m[3 + i]; m[3 + i] = c * u + s * f; m[i] = c * f - s * u; } return m; }
function tiltF(m, d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); for (let i = 0; i < 3; i++) { const u = m[3 + i], k = m[6 + i]; m[3 + i] = c * u + s * k; m[6 + i] = c * k - s * u; } return m; }
const frameOf = (R, y, l, t) => turnF(tiltF(leanF(R.slice(), l), t), y);
const outF = (m, a, b, c) => [m[0] * a + m[3] * b + m[6] * c, m[1] * a + m[4] * b + m[7] * c, m[2] * a + m[5] * b + m[8] * c];
const intoF = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

/* two-bone solver: returns both bone directions */
function ik2(o, t, L1, L2, pole) {
  let dx = t[0] - o[0], dy = t[1] - o[1], dz = t[2] - o[2]; const d0 = Math.hypot(dx, dy, dz) || 1e-3, d = clamp(d0, Math.abs(L1 - L2) + 6, L1 + L2 - .25); dx /= d0; dy /= d0; dz /= d0;
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), q = pole[0] * dx + pole[1] * dy + pole[2] * dz; let px = pole[0] - dx * q, py = pole[1] - dy * q, pz = pole[2] - dz * q; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
  const u = [(dx * a + px * h) / L1, (dy * a + py * h) / L1, (dz * a + pz * h) / L1];
  return [u, [(dx * d - u[0] * L1) / L2, (dy * d - u[1] * L1) / L2, (dz * d - u[2] * L1) / L2]];
}
function spine(P, Ch, sq) { // joints above the pelvis: lumbar, thoracic, base of the neck
  const u1 = nrm([P[3] * .8 + Ch[3] * .2, P[4] * .8 + Ch[4] * .2, P[5] * .8 + Ch[5] * .2]), u2 = nrm([P[3] * .36 + Ch[3] * .64, P[4] * .36 + Ch[4] * .64, P[5] * .36 + Ch[5] * .64]), a = BN.s1 * sq, b = BN.s2 * sq, c = BN.s3 * sq;
  const l = [u1[0] * a, u1[1] * a, u1[2] * a], m = [l[0] + u2[0] * b, l[1] + u2[1] * b, l[2] + u2[2] * b]; return [l, m, [m[0] + Ch[3] * c, m[1] + Ch[4] * c, m[2] + Ch[5] * c]];
}
/* the shoulder girdle rides with the arm: it reaches forward in a punch and lifts overhead */
function shoulder(Ch, nk, sg, u, S = 1) { const f = u[0] > 0 ? 7.5 * u[0] : 4 * u[0], h = 9 * ss(.05, 1, u[1]) - 1.5 * clamp(-u[1]), w = BN.sw - 2.5 * Math.abs(u[0]), o = outF(Ch, f * S, (h - BN.sd) * S, sg * w * S); return [nk[0] + o[0], nk[1] + o[1], nk[2] + o[2]]; }
const elbowPole = (Ch, sg, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return outF(Ch, -.34, -c, sg * (s + .08)); };
const soleY = lam => BN.fr + BN.sole * Math.cos(lam * RAD) + BN.ball * Math.sin(lam * RAD);

/* pose compiler: hands and feet are placed, the solver finds the joints */
function compile(o) {
  const p = new Float64Array(PN), h = o.h === undefined ? 100 : o.h, I = fr0(), hp = o.hp || [0, 0, 0], ch = o.ch || [0, 0, 0], hd = o.hd || [0, 0, 0], set = (i, v) => { for (let k = 0; k < v.length; k++) p[i + k] = v[k]; };
  set(0, hp); set(3, ch); set(6, hd); const g = o.g || [0, 0]; p[9] = g[0]; p[10] = g[1]; p[11] = o.sq || 1; p[12] = o.lk === undefined ? 1 : o.lk; p[15] = o.tn === undefined ? .8 : o.tn;
  const Pf = frameOf(I, hp[0], hp[1], hp[2]), Cf = frameOf(I, ch[0], ch[1], ch[2]), nk = spine(Pf, Cf, p[11])[2];
  for (const [sg, hand, fk, el, iu, bl, ib] of [[1, o.a, o.aa, o.ea, 16, o.sa, 46], [-1, o.b, o.bb, o.eb, 22, o.sb, 49]]) {
    let u, f;
    if (fk) { u = intoF(Cf, nrm(fk[0])); f = intoF(Cf, nrm(fk[1])); }
    else { const t = hand || [2, -8, sg * 22], pole = elbowPole(Cf, sg, el === undefined ? 28 : el); u = [0, -1, 0]; for (let k = 0; k < 3; k++) { const r = ik2(shoulder(Cf, nk, sg, u), t, BN.ua, BN.fa + BN.hd, pole); u = intoF(Cf, r[0]); f = intoF(Cf, r[1]); } }
    set(iu, u); set(iu + 3, f); set(ib, intoF(Cf, nrm(bl || outF(Cf, .8, .55, 0))));
  }
  const feet = [];
  for (const [sg, ft, fk, an, kp, ih, it] of [[1, o.FA, o.LA, o.la, o.ka, 28, 13], [-1, o.FB, o.LB, o.lb, o.kb, 37, 14]]) {
    const hj = outF(Pf, 0, -2, sg * BN.hw); let t, s, k;
    if (fk) { t = nrm(fk[0]); s = nrm(fk[1]); const b = [t[0] - s[0], t[1] - s[1], t[2] - s[2]]; k = fk[3] ? nrm(fk[3]) : Math.hypot(...b) > .24 ? nrm(b) : outF(Pf, 1, 0, 0); p[it] = fk[2] === undefined ? 38 : fk[2]; feet.push(null); }
    else if (an) { k = nrm(kp || outF(Pf, 1, .1, sg * .1)); const r = ik2(hj, an, BN.th, BN.sh, k); t = r[0]; s = r[1]; p[it] = (o.toe || [38, 38])[sg > 0 ? 0 : 1]; feet.push(null); }
    else { const q = ft || [sg > 0 ? -2 : 2, sg * 11, sg * 14, 0], yw = (q[2] || 0) * RAD, lam = q[3] || 0, tx = Math.cos(yw), tz = Math.sin(yw), bx = q[0] + tx * BN.ball, bz = q[1] + tz * BN.ball, c = Math.cos(lam * RAD); k = [tx, .12, tz + sg * .1]; const r = ik2(hj, [bx - tx * BN.ball * c, -h + soleY(lam), bz - tz * BN.ball * c], BN.th, BN.sh, k); t = r[0]; s = r[1]; p[it] = 60; feet.push([bx, bz, q[2] || 0, lam]); }
    set(ih, intoF(Pf, t)); set(ih + 3, intoF(Pf, s)); set(ih + 6, intoF(Pf, nrm(k)));
  }
  return { p, h, feet };
}
/* swap left and right */
function mirror(o) {
  const n = {}, m = v => v && [v[0], v[1], -v[2]], y = v => v && [-v[0], v[1], -v[2]], ft = v => v && [v[0], -v[1], -(v[2] || 0), v[3] || 0], lg = v => v && [m(v[0]), m(v[1]), v[2], v[3] && m(v[3])];
  for (const k of ['h', 'sq', 'lk', 'tn']) if (o[k] !== undefined) n[k] = o[k]; for (const k of ['hp', 'ch', 'hd']) if (o[k]) n[k] = y(o[k]);
  n.a = m(o.b); n.b = m(o.a); n.aa = lg(o.bb); n.bb = lg(o.aa); n.ea = o.eb; n.eb = o.ea; n.sa = m(o.sb); n.sb = m(o.sa); n.FA = ft(o.FB); n.FB = ft(o.FA); n.LA = lg(o.LB); n.LB = lg(o.LA); n.la = m(o.lb); n.lb = m(o.la); n.ka = m(o.kb); n.kb = m(o.ka); if (o.g) n.g = [o.g[1], o.g[0]]; if (o.toe) n.toe = [o.toe[1], o.toe[0]];
  for (const k in n) if (n[k] === undefined) delete n[k]; return n;
}
const LEGK = { FA: ['LA', 'la', 'ka'], LA: ['FA', 'la', 'ka'], la: ['FA', 'LA'], FB: ['LB', 'lb', 'kb'], LB: ['FB', 'lb', 'kb'], lb: ['FB', 'LB'], a: ['aa'], aa: ['a', 'ea'], b: ['bb'], bb: ['b', 'eb'] };
const POSE = {};
/* pose reference: 'name', '~name' (mirrored), or [name, {changes}] */
function poseSpec(q) { if (Array.isArray(q)) { const o = { ...poseSpec(q[0]) }; for (const k in q[1]) { for (const z of LEGK[k] || []) delete o[z]; o[k] = q[1][k]; } return o; } if (typeof q !== 'string') return q; const m = q[0] === '~', s = POSE[m ? q.slice(1) : q]; if (!s) throw new Error(`there is no pose '${q}', node tools/poses.mjs draws all of them`); const r = poseSpec(s); return m ? mirror(r) : r; }

/* ---------------- time: slow motion and impact freezes --------------- */
const STOPS = [];              // {t, d}
const SLOW = [];               // [t0, t1, speed, ramp, only the world?]
const WN = 240;
class Clock {
  constructor(hero) { this.hero = hero; this.T = new Float32Array((DUR + 3) * WN); }
  build() { let w = 0; const N = this.T.length; for (let i = 0; i < N; i++) { const T = i / WN; let s = 1; for (const q of SLOW) if (!(this.hero && q[4])) s = Math.min(s, lerp(1, q[2], bump(q[0], q[0] + q[3], q[1] - q[3], q[1], T))); for (const h of STOPS) if (T >= h.t && T < h.t + h.d) s = Math.min(s, .025); this.T[i] = w; w += s / WN; } }
  at(T) { const x = clamp(T, 0, DUR + 2.9) * WN, i = x | 0; return lerp(this.T[i], this.T[i + 1] || this.T[i], x - i); }
}
const WCLK = new Clock(false), HCLK = new Clock(true), W = T => WCLK.at(T);
const buildClock = () => { WCLK.build(); HCLK.build(); };
const worldSpeed = T => (W(T + .004) - W(T - .004)) / .008;
function Winv(w) { const t = WCLK.T; let a = 0, b = t.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= w) a = m; else b = m; } return a / WN + (t[b] > t[a] ? (w - t[a]) / (t[b] - t[a]) / WN : 0); }

/* ---------------- animation curves ----------------------------------- */
/* tangents flow through passing keys and flatten at extremes; a "hit" key arrives at full speed */
class Curve {
  constructor(n) { this.n = n; this.k = []; }
  add(w, v, o = {}) { this.k.push({ w, v, e: o.e, i: o.i, o: o.o, arc: o.arc || 0, cut: !!o.cut }); }
  build() {
    const K = this.k, n = this.n; for (let q = 0; q < K.length; q++) {
      const b = K[q], a = !b.cut && K[q - 1], c = K[q + 1] && !K[q + 1].cut && K[q + 1], m = new Float64Array(n); b.mi = m; b.mo = m;
      const din = a ? new Float64Array(n) : null, dou = c ? new Float64Array(n) : null; let ha = 0, hc = 0, li = 0, lo = 0, ct = 0;
      if (a) { ha = Math.max(1e-4, b.w - a.w); for (let j = 0; j < n; j++) { din[j] = (b.v[j] - a.v[j]) / ha; li += din[j] * din[j]; } } if (c) { hc = Math.max(1e-4, c.w - b.w); for (let j = 0; j < n; j++) { dou[j] = (c.v[j] - b.v[j]) / hc; lo += dou[j] * dou[j]; } }
      if (a && c) { for (let j = 0; j < n; j++) ct += din[j] * dou[j]; li = Math.sqrt(li); lo = Math.sqrt(lo); if (ct > 1e-9) { const co = ct / (li * lo), cap = 2.2 * Math.min(li, lo) * co; let l = 0; for (let j = 0; j < n; j++) { m[j] = (din[j] * hc + dou[j] * ha) / (ha + hc); l += m[j] * m[j]; } l = Math.sqrt(l) || 1; const s = Math.min(1, cap / l); for (let j = 0; j < n; j++) m[j] *= s; } }
      if (b.i !== undefined && a) b.mi = din.map(d => d * b.i); if (b.o !== undefined && c) b.mo = dou.map(d => d * b.o);
    }
  }
  at(w, out, off, hint = 0) {
    const K = this.k, n = this.n; let i = hint; if (i >= K.length || K[i].w > w) i = 0; while (i + 1 < K.length && K[i + 1].w <= w) i++;
    const a = K[i], b = K[i + 1]; if (!b || b.cut || w <= a.w) { for (let j = 0; j < n; j++) out[off + j] = a.v[j]; return i; }
    const h = b.w - a.w, u = (w - a.w) / h;
    if (b.e) { const f = EASE[b.e](u); for (let j = 0; j < n; j++) out[off + j] = a.v[j] + (b.v[j] - a.v[j]) * f; }
    else { const u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * h, h2 = 3 * u2 - 2 * u3, h3 = (u3 - u2) * h; for (let j = 0; j < n; j++) out[off + j] = h0 * a.v[j] + h1 * a.mo[j] + h2 * b.v[j] + h3 * b.mi[j]; }
    if (b.arc) out[off] += 4 * b.arc * u * (1 - u); return i;
  }
}
const near360 = (v, ref) => v + 360 * Math.round((ref - v) / 360);

/* ---------------- a performer ---------------------------------------- */
const FPSB = 120, NB = DUR * FPSB + 3;
class Char {
  constructor(name, o) { this.name = name; this.S = o.S; this.wd = o.wd; this.bl = o.blade; this.clk = o.clock; this.keys = []; this.contacts = []; this.over = []; this.jolts = []; this.memo = new Map(); this.breath = o.breath || (() => 1); this.lookAt = null; this.buf = null; }
  /* pose key. x, z, y (pelvis height), yaw, ln, tl, tw hold unless given; air:1 leaves the flight path alone; pin:'A' walks the body over a planted foot */
  k(t, pose, o = {}) { this.keys.push({ t, pose, ...o }); return this; }
  build() {
    const K = this.keys, S = this.S; K.forEach((k, i) => { k.n = i; }); K.sort((a, b) => a.t - b.t || a.n - b.n);
    const ex = []; for (const k of K) if (k.d) ex.push({ t: k.t - k.d, hold: 1, n: k.n - .5 }); for (const e of ex) K.push(e); K.sort((a, b) => a.t - b.t || a.n - b.n);
    const R = this.R = { x: new Curve(1), z: new Curve(1), y: new Curve(1), yaw: new Curve(1), ln: new Curve(1), tl: new Curve(1), tw: new Curve(1) }; this.C = PARTS.map(p => new Curve(p[1] - p[0])); this.cuts = [];
    let pv = { x: 0, z: 0, y: 100, yaw: 0, ln: 0, tl: 0, tw: 0, pose: null, feet: [null, null] }; this.F = []; const cache = new Map();
    for (const k of K) {
      if (k.pose !== undefined && !k.hold) { const id = typeof k.pose === 'string' ? k.pose : null; k.c = id && cache.get(id) || compile(poseSpec(k.pose)); if (id) cache.set(id, k.c); } else k.c = pv.pose; const w = k.w = this.clk.at(k.t), cut = k.cut || k.tp; if (cut) this.cuts.push(k.t);
      const r = {}, open = k.air || k.hold; r.yaw = k.turn !== undefined ? pv.yaw + k.turn : k.yaw !== undefined ? (cut ? k.yaw : near360(k.yaw, pv.yaw)) : pv.yaw; r.ln = k.flip !== undefined ? pv.ln + k.flip : k.ln !== undefined ? (cut ? k.ln : near360(k.ln, pv.ln)) : cut ? 0 : pv.ln; r.tl = k.roll !== undefined ? pv.tl + k.roll : k.tl !== undefined ? (cut ? k.tl : near360(k.tl, pv.tl)) : cut ? 0 : pv.tl; r.tw = k.twist !== undefined ? pv.tw + k.twist : k.tw !== undefined ? near360(k.tw, pv.tw) : pv.tw;
      const cy = Math.cos(r.yaw * RAD), sy = Math.sin(r.yaw * RAD), feet = k.c.feet; r.x = k.dx !== undefined ? pv.x + k.dx : k.x !== undefined ? k.x : pv.x; r.z = k.z !== undefined ? k.z : pv.z; r.y = k.y !== undefined ? k.y : (feet[0] || feet[1]) && !k.nofoot || !pv.pose ? k.c.h * S : pv.y;
      if (k.pin && !cut) { const i = k.pin === 'A' ? 0 : 1, q = feet[i], l = pv.feet[i]; if (q && l) { r.x = l[0] - S * (q[0] * cy - q[1] * sy); r.z = l[1] + S * (q[0] * sy + q[1] * cy); } }
      /* foot plan: keep a planted foot where it is unless the pose asks for a real step */
      const lk = [0, 1].map(i => { const q = feet[i]; if (!q || k.nofoot) return null; const X = r.x + S * (q[0] * cy - q[1] * sy), Z = r.z - S * (q[0] * sy + q[1] * cy), l = pv.feet[i]; const st = k.step && k.step.includes('AB'[i]), mv = l && !cut && !k.sk && !st && Math.hypot(X - l[0], Z - l[1]) < (k.keep === undefined ? 15 : k.keep) * S; return mv ? [l[0], l[1], q[2] + r.yaw, q[3]] : [X, Z, q[2] + r.yaw, q[3]]; });
      if (k.hold) { lk[0] = pv.feet[0]; lk[1] = pv.feet[1]; }
      this.F.push({ w, t: k.t, cut, sk: !!k.sk, L: lk, sw: k.sw, x: r.x, z: r.z });
      const op = { cut, i: k.i, o: k.o }; if (k.hit) { op.i = k.hit === 1 ? 1.75 : k.hit; op.o = k.o === undefined ? .25 : k.o; } if (k.st) { op.i = 0; op.o = 0; }
      const ro = (c, given, e) => { if (open && !given && !cut && !k.hold) return; R[c].add(w, [r[c]], { cut, e: e || undefined, i: k.ri, o: k.ro, arc: c === 'y' ? k.arc : 0 }); };
      if (!k.hold || !k.air) { ro('x', k.x !== undefined || k.dx !== undefined || k.pin, k.ex); ro('z', k.z !== undefined || k.pin, k.ez || k.ex); ro('y', k.y !== undefined || k.land, k.ey); ro('yaw', k.yaw !== undefined || k.turn !== undefined, k.er); ro('ln', k.ln !== undefined || k.flip !== undefined, k.er); ro('tl', k.tl !== undefined || k.roll !== undefined, k.er); ro('tw', k.tw !== undefined || k.twist !== undefined, k.er); }
      if (!k.root) this.C.forEach((c, i) => c.add(w, k.c.p.slice(PARTS[i][0], PARTS[i][1]), { ...op, e: k.e }));
      if (open) { for (const c in R) { const q = R[c].k[R[c].k.length - 1]; if (!(k[c] !== undefined || (c === 'yaw' && k.turn !== undefined) || (c === 'ln' && k.flip !== undefined) || (c === 'tl' && k.roll !== undefined) || (c === 'tw' && k.twist !== undefined) || (c === 'x' && k.dx !== undefined))) r[c] = q ? q.v[0] : r[c]; } }
      pv = { ...r, pose: k.root ? pv.pose || k.c : k.c, feet: lk };
    }
    for (const c in R) R[c].build(); this.C.forEach(c => c.build()); this.hint = {};
  }
  rootAt(w, o) { const R = this.R, h = this.hint; for (const c of ['x', 'z', 'y', 'yaw', 'ln', 'tl', 'tw']) { h[c] = R[c].at(w, _t1, 0, h[c]); o[c] = _t1[0]; } return o; }
  /* simulate the whole film once; every later question about this body is a table lookup */
  bake(foe, useContacts, N = NB) {
    const S = this.S, buf = this.buf || (this.buf = new Float32Array(NB * JF)), aux = this.aux || (this.aux = new Float32Array(NB * 4)), p = new Float64Array(PN), sp = this.sp = {}, hc = this.C.map(() => 0), fr = {}, lim = (BN.th + BN.sh) * S * .9985, cutAt = this.cutAt = new Float32Array(NB).fill(-1);
    for (const c of this.cuts) { const i = Math.ceil(c * FPSB - 1e-6); cutAt[i] = c; } let fi = 0, lastW = -1, pvx = null, vel = [0, 0, 0], acc = [0, 0, 0]; this.err = []; const jl = this.jolts.map(j => ({ ...j, w: this.clk.at(j.t) })).sort((a, b) => a.w - b.w); let ji = 0;
    for (let i = 0; i < N; i++) {
      const T = Math.min(i / FPSB, DUR + .02), w = this.clk.at(T), dw = lastW < 0 ? 0 : w - lastW; lastW = w; const cutNow = cutAt[i] >= 0 || i === 0, F = this.F; while (fi + 1 < F.length && F[fi + 1].w <= w && F[fi + 1].t <= T + 1e-6) fi++;
      const lo = F[fi].cut ? F[fi].w : -1e9; let nextCut = 1e9; for (let q = fi + 1; q < Math.min(F.length, fi + 14); q++) if (F[q].cut) { nextCut = F[q].w - 1e-4; break; }
      for (let c = 0; c < PARTS.length; c++) hc[c] = this.C[c].at(Math.min(w + PARTS[c][2], nextCut), p, PARTS[c][0], hc[c]);
      this.rootAt(w, fr); fr.p = p; fr.T = T; fr.w = w; for (const o of this.over) if (T >= o[0] && T < o[1]) o[2](T, fr, this);
      if (cutNow) { for (const k in sp) delete sp[k]; pvx = null; vel = [0, 0, 0]; acc = [0, 0, 0]; }
      /* whole-body momentum, used to drag head, ribcage and loose limbs */
      const X = [fr.x, fr.y, -fr.z]; if (pvx && dw > 1e-5) { const nv = [(X[0] - pvx[0]) / dw, (X[1] - pvx[1]) / dw, (X[2] - pvx[2]) / dw], k = Math.min(1, dw * 60); for (let j = 0; j < 3; j++) { const a = clamp((nv[j] - vel[j]) / dw, -14000, 14000); acc[j] += (a - acc[j]) * k; vel[j] = nv[j]; } } pvx = X; const inert = cutNow || i < 2 ? [0, 0, 0] : acc;
      const R = frameOf(fr0(), 0, 0, 0); turnF(R, fr.yaw); leanF(R, fr.ln); tiltF(R, fr.tl); turnF(R, fr.tw); const af = intoF(R, inert);
      while (ji < jl.length && jl[ji].w <= w) { const q = jl[ji++], d = intoF(R, [q.a[0], -q.a[1], 0]), kick = (k, v) => { const s = sp[k] || (sp[k] = { x: [0, 0, 0], v: [0, 0, 0] }); for (let j = 0; j < 3; j++) s.v[j] += v[j] * q.q; }; kick('che', [d[2] * 300, d[0] * 420, d[2] * 420]); kick('hed', [d[2] * -500, d[0] * -900 - d[1] * 700, d[2] * -700]); kick('pel', [0, d[0] * -160, 0]); kick('root', [q.a[0] * 60, -q.a[1] * 60, 0]); }
      const spr = (k, f, z, dr) => { const s = sp[k] || (sp[k] = { x: [0, 0, 0], v: [0, 0, 0] }), o = TAU * f, n = Math.max(1, Math.ceil(dw * 240)), h = dw / n; for (let q = 0; q < n; q++) for (let j = 0; j < 3; j++) { s.v[j] += (-(s.x[j] - (dr ? dr[j] : 0)) * o * o - 2 * z * o * s.v[j]) * h; s.x[j] += s.v[j] * h; } return s.x; };
      const br = this.breath(T), bq = Math.sin(this.clk.at(T) * 2.1 + (S > 1.05 ? 2 : 0)), rl = 1 - p[15] * .5;
      const sP = spr('pel', 3.4, .5), sC = spr('che', 3.8, .42, [0, clamp(-af[0] * .0011, -11, 11), clamp(-af[2] * .0011, -11, 11)]), sH = spr('hed', 5, .36, [0, clamp(-af[0] * .0016, -20, 20), clamp(-af[2] * .0014, -16, 16)]), sR = spr('root', 2.4, .75);
      const Pf = frameOf(R, p[0] + sP[0], p[1] + sP[1], p[2] + sP[2]), Cf = frameOf(R, p[3] + sC[0], p[4] + sC[1] - bq * .9 * br, p[5] + sC[2]), sq = p[11] * (1 + .006 * bq * br);
      let hx = fr.x + sR[0], hy = fr.y + sR[1] + bq * .5 * br, hz = -(fr.z + sR[2]);
      /* feet: which are planted, where, and how a step travels */
      const a = F[fi], b = F[fi + 1], seg = b && !b.cut ? b.w - a.w : 0, u = seg > 1e-6 ? clamp((w - a.w) / seg) : 0, foot = [0, 1].map(q => {
        const l = a.L[q], m = seg ? b.L[q] : null; if (!seg) return l ? { x: l[0], z: l[1], y: l[2], lam: l[3], wt: 1, up: 0 } : null; if (!l && !m) return null; const e = u * u * (3 - 2 * u);
        if (l && m) { const D = Math.hypot(m[0] - l[0], m[1] - l[1]); if (D < .6) return { x: l[0], z: l[1], y: lerp(l[2], near360(m[2], l[2]), e), lam: lerp(l[3], m[3], e), wt: 1, up: 0 };
          if (b.sk) { const dX = b.x - a.x, dZ = b.z - a.z, f = Math.abs(dX) + Math.abs(dZ) > 1 ? (Math.abs(dX) > Math.abs(dZ) ? (fr.x - a.x) / dX : (fr.z - a.z) / dZ) : u; return { x: lerp(l[0], m[0], f), z: lerp(l[1], m[1], f), y: lerp(l[2], near360(m[2], l[2]), e), lam: lerp(l[3], m[3], e), wt: 1, up: 0, slide: 1 }; }
          let s0 = .06, s1 = .9; const o = q ? 0 : 1, om = b.L[o] && a.L[o] && Math.hypot(b.L[o][0] - a.L[o][0], b.L[o][1] - a.L[o][1]) > .6; if (om) { const dx = b.x - a.x, dz = b.z - a.z, lead = (l[0] - a.L[o][0]) * dx + (l[1] - a.L[o][1]) * dz > 0; if (lead) { s0 = 0; s1 = .56; } else { s0 = .42; s1 = .98; } } if (b.sw) { s0 = b.sw[0]; s1 = b.sw[1]; }
          const g = clamp((u - s0) / (s1 - s0)), ge = g * g * (3 - 2 * g), mv = g > 0 && g < 1; return { x: lerp(l[0], m[0], ge), z: lerp(l[1], m[1], ge), y: lerp(l[2], near360(m[2], l[2]), ge), lam: mv ? lerp(38, m[3], ge) * Math.min(1, g * 5) + l[3] * (1 - Math.min(1, g * 5)) : g ? m[3] : l[3], wt: 1, up: clamp(D * .2, 5, 34) * 4 * g * (1 - g), step: 1 }; }
        const el = u * seg, rm = (1 - u) * seg; if (l) return { x: l[0], z: l[1], y: l[2], lam: l[3] + 34 * ss(0, .09, el), wt: 1 - ss(0, Math.min(.1, seg * .45), el), up: 0 }; return { x: m[0], z: m[1], y: m[2], lam: m[3] + 26 * ss(0, .06, rm), wt: 1 - ss(0, Math.min(.075, seg * .4), rm), up: 0 };
      });
      const anks = foot.map(f => { if (!f) return null; const y = f.y * RAD, tx = Math.cos(y), tz = Math.sin(y); f.tx = tx; f.tz = tz; f.at = lam => { const c = Math.cos(lam * RAD); return [f.x - tx * BN.ball * c * S, soleY(lam) * S + f.up, -f.z - tz * BN.ball * c * S]; }; return f; });
      /* the pelvis can only be as high as the planted legs allow; heels rise first */
      for (let q = 0; q < 2; q++) { const f = anks[q]; if (!f || f.wt < .98) continue; const o = outF(Pf, 0, -2 * S, (q ? -1 : 1) * BN.hw * S); for (let n = 0; n < 7; n++) { const A = f.at(f.lam), dx = hx + o[0] - A[0], dy = hy + o[1] - A[1], dz = hz + o[2] - A[2]; if (dx * dx + dy * dy + dz * dz <= lim * lim || f.lam > 52) break; f.lam += 8; } const A = f.at(f.lam), dx = hx + o[0] - A[0], dz = hz + o[2] - A[2], v = lim * lim - dx * dx - dz * dz, top = A[1] + Math.sqrt(Math.max(400, v)) - o[1]; if (hy > top) hy = top; }
      const sj = spine(Pf, Cf, sq * S), J = i * JF, P0 = [hx, hy, hz], pt = (j, v) => { buf[J + j * 3] = v[0]; buf[J + j * 3 + 1] = -v[1]; buf[J + j * 3 + 2] = -v[2]; }, add = (o, v, l = 1) => [o[0] + v[0] * l, o[1] + v[1] * l, o[2] + v[2] * l];
      const nk = add(P0, sj[2]), tone = p[15], out = {};
      /* loose limbs behave like weighted rods pulled towards the pose by muscle */
      const rod = (k, t, base, L, tn) => {
        const s = sp['d' + k]; if (!s || dw <= 0 && !s.b) { sp['d' + k] = { x: t.slice(), v: [0, 0, 0], t: t.slice(), b: base.slice(), bv: [0, 0, 0], a: [0, 0, 0] }; return t; } if (dw <= 1e-7) return nrm(mix3(s.x, t, ss(.82, 1, tn)));
        for (let j = 0; j < 3; j++) { const nv = (base[j] - s.b[j]) / dw; s.a[j] += (clamp((nv - s.bv[j]) / dw, -16000, 16000) - s.a[j]) * Math.min(1, dw * 70); s.bv[j] = nv; s.b[j] = base[j]; }
        const f = lerp(1.6, 12, tn), z = lerp(.28, .72, tn), o = TAU * f, n = Math.max(1, Math.ceil(dw * 240)), h = dw / n, g = (1 - ss(.2, .75, tn)), tv = [(t[0] - s.t[0]) / dw, (t[1] - s.t[1]) / dw, (t[2] - s.t[2]) / dw]; s.t = t.slice();
        for (let q = 0; q < n; q++) { for (let j = 0; j < 3; j++) { const ex = -(s.a[j] * .75 + (j === 1 ? 1100 * g : 0)) / L; s.v[j] += ((t[j] - s.x[j]) * o * o - 2 * z * o * (s.v[j] - tv[j] * .62) + ex) * h; } for (let j = 0; j < 3; j++) s.x[j] += s.v[j] * h; const d = nrm(s.x), r = dot3(s.v, d); for (let j = 0; j < 3; j++) { s.x[j] = d[j]; s.v[j] -= d[j] * r; } }
        return nrm(mix3(s.x, t, ss(.82, 1, tn)));
      };
      /* arms */
      for (const [sg, iu, sj0, wn] of [[1, 16, SA, 'A'], [-1, 22, SB, 'B']]) {
        const ul = [p[iu], p[iu + 1], p[iu + 2]], shp = shoulder(Cf, nk, sg, nrm(ul), S); let U = rod('u' + wn, nrm(outF(Cf, ...ul)), shp, 52 * S, tone), el = add(shp, U, BN.ua * S), V = rod('f' + wn, nrm(outF(Cf, p[iu + 3], p[iu + 4], p[iu + 5])), el, 46 * S, tone); let hd = add(el, V, (BN.fa + BN.hd) * S); const L2 = (BN.fa + BN.hd) * S;
        if (useContacts) for (const c of this.contacts) if (c.limb === 'H' + wn && T > c.t - c.pre && T < c.t + c.post) { const g = ss(c.t - c.pre, c.t, T) * (1 - ss(c.t + c.post * .4, c.t + c.post, T)), t = c.tgt(T), tg = [t[0], -t[1], -t[2]], dv = nrm([tg[0] - shp[0], tg[1] - shp[1], tg[2] - shp[2]]), rr0 = c.off === undefined ? 6 : c.off, tt = add(tg, dv, -rr0 * S); if (Math.abs(T - c.t) < .5 / FPSB) this.err.push([c.t, c.limb, Math.max(0, Math.hypot(tt[0] - shp[0], tt[1] - shp[1], tt[2] - shp[2]) - BN.ua * S - L2), Math.hypot(tt[0] - hd[0], tt[1] - hd[1], tt[2] - hd[2])]); const r = ik2(shp, mix3(hd, tt, g), BN.ua * S, L2, [U[0] - V[0] * .98, U[1] - V[1] * .98 - .02, U[2] - V[2] * .98]); U = r[0]; V = r[1]; el = add(shp, U, BN.ua * S); hd = add(el, V, L2); }
        if (hd[1] < 5 * S && fr.y < 90 * S) { const r = ik2(shp, [hd[0], 5 * S, hd[2]], BN.ua * S, L2, [U[0] - V[0], Math.max(U[1] - V[1], .2), U[2] - V[2]]); U = r[0]; V = r[1]; el = add(shp, U, BN.ua * S); hd = add(el, V, L2); }
        const bi = sg > 0 ? 46 : 49, bd = rod('b' + wn, nrm(outF(Cf, p[bi], p[bi + 1], p[bi + 2])), hd, 60 * S, Math.max(.86, tone)); pt(sj0, shp); pt(sj0 + 1, el); pt(sj0 + 2, add(el, V, BN.fa * S)); pt(sj0 + 3, hd); pt(sg > 0 ? BA : BB, add(hd, bd, this.bl * S)); pt(sg > 0 ? FNA : FNB, V); out['h' + wn] = hd;
      }
      /* legs */
      let low = 1e9;
      const legs = [[1, 28, PA, 'A', 13, 0], [-1, 37, PB, 'B', 14, 1]].map(([sg, it, pj0, wn, itoe, q]) => {
        const hp = add(P0, outF(Pf, 0, -2 * S, sg * BN.hw * S)), f = anks[q], wt = f ? f.wt : 0; let t = nrm(outF(Pf, p[it], p[it + 1], p[it + 2])), s = nrm(outF(Pf, p[it + 3], p[it + 4], p[it + 5])), kn = nrm(outF(Pf, p[it + 6], p[it + 7], p[it + 8]));
        const tt = wt > .98 ? 1 : lerp(tone, 1, wt); t = rod('t' + wn, t, hp, 70 * S, tt); s = rod('s' + wn, s, add(hp, t, BN.th * S), 60 * S, tt); let an = add(add(hp, t, BN.th * S), s, BN.sh * S); const fk = an.slice(); let toe = null;
        if (wt > 0) { const A = f.at(f.lam), tk = nrm([f.tx, .12, f.tz]); an = mix3(an, A, wt); const bend = [t[0] - s[0], t[1] - s[1], t[2] - s[2]], pole = nrm(mix3(Math.hypot(...bend) > .2 ? nrm(bend) : kn, tk, wt)); const r = ik2(hp, an, BN.th * S, BN.sh * S, pole); t = r[0]; s = r[1]; kn = pole; const c = Math.cos(f.lam * RAD), sn = Math.sin(f.lam * RAD); toe = [f.tx * c, -sn, f.tz * c]; }
        if (useContacts) for (const c of this.contacts) if (c.limb === 'F' + wn && T > c.t - c.pre && T < c.t + c.post) { const g = ss(c.t - c.pre, c.t, T) * (1 - ss(c.t + c.post * .4, c.t + c.post, T)), tg0 = c.tgt(T), tg = [tg0[0], -tg0[1], -tg0[2]], dv = nrm([tg[0] - hp[0], tg[1] - hp[1], tg[2] - hp[2]]), tz = add(tg, dv, -(c.off === undefined ? 10 : c.off) * S); if (Math.abs(T - c.t) < .5 / FPSB) this.err.push([c.t, c.limb, Math.max(0, Math.hypot(tz[0] - hp[0], tz[1] - hp[1], tz[2] - hp[2]) - lim), Math.hypot(tz[0] - an[0], tz[1] - an[1], tz[2] - an[2])]); an = mix3(add(add(hp, t, BN.th * S), s, BN.sh * S), tz, g); const bd = [t[0] - s[0], t[1] - s[1], t[2] - s[2]], r = ik2(hp, an, BN.th * S, BN.sh * S, Math.hypot(...bd) > .08 ? bd : kn); t = r[0]; s = r[1]; }
        let ky = add(hp, t, BN.th * S); an = add(ky, s, BN.sh * S); if (wt < 1 && an[1] < BN.ank * S && fr.y < 100 * S + 20) { const r = ik2(hp, [an[0], BN.ank * S, an[2]], BN.th * S, BN.sh * S, kn); t = r[0]; s = r[1]; ky = add(hp, t, BN.th * S); an = add(ky, s, BN.sh * S); }
        /* ankle and toes: pointed or flexed in the air, flat or on the ball on the road */
        const b2 = [t[0] - s[0], t[1] - s[1], t[2] - s[2]]; let fw = Math.hypot(...b2) > .3 ? nrm(b2) : kn; const q1 = dot3(fw, s); fw = nrm([fw[0] - s[0] * q1, fw[1] - s[1] * q1, fw[2] - s[2] * q1]); const an2 = p[itoe] * RAD, air = [s[0] * Math.cos(an2) + fw[0] * Math.sin(an2), s[1] * Math.cos(an2) + fw[1] * Math.sin(an2), s[2] * Math.cos(an2) + fw[2] * Math.sin(an2)]; const td = toe ? nrm(mix3(air, toe, ss(0, .7, wt))) : air; let sl = [s[0] - td[0] * dot3(s, td), s[1] - td[1] * dot3(s, td), s[2] - td[2] * dot3(s, td)]; if (Math.hypot(...sl) < .05) sl = [-fw[0], -fw[1], -fw[2]]; sl = nrm(sl);
        const bs = add(an, sl, BN.sole * S), bl = add(bs, td, BN.ball * S), tp = add(bs, td, BN.tip * S), he = add(bs, td, -BN.heel * S); pt(pj0, hp); pt(pj0 + 1, ky); pt(pj0 + 2, an); pt(pj0 + 3, tp); pt(q ? LB_ : LA_, bl); pt(q ? HLB : HLA, he); return Math.min(bl[1], tp[1], he[1], ky[1] - 2 * S) - BN.fr * S;
      });
      /* head: eyes stay on the opponent for as long as the neck allows, then whip round to find him again */
      const hb = add(nk, outF(Cf, 3 * S, BN.nk * S * .9, 0)); let want = [p[6], p[7], p[8]]; const lk = p[12]; if (lk > .01) { let g = this.lookAt && this.lookAt(T); if (!g) { const q = foe.R ? foe.rootAt(foe.clk.at(T), _fr) : null; g = q ? [q.x, -(q.y + 70 * foe.S), q.z] : [0, -160, 0]; } const d = intoF(Cf, [g[0] - hb[0], -g[1] - hb[1], -g[2] - hb[2]]), yw = clamp(Math.atan2(d[2], d[0]) / RAD, -78, 78), pi = clamp(Math.atan2(-d[1], Math.hypot(d[0], d[2])) / RAD, -48, 44); want = [p[6] + yw * lk, p[7] + pi * lk, p[8]]; }
      const hs = sp.look || (sp.look = { x: want.slice(), v: [0, 0, 0] }); { const o = TAU * 5.2, n = Math.max(1, Math.ceil(dw * 240)), h = dw / n; for (let q = 0; q < n; q++) for (let j = 0; j < 3; j++) { hs.v[j] += ((want[j] - hs.x[j]) * o * o - 2 * .88 * o * hs.v[j]) * h; hs.x[j] += hs.v[j] * h; } }
      const Hf = tiltF(leanF(turnF(Cf.slice(), hs.x[0] + sH[0]), hs.x[1] + sH[1]), hs.x[2] + sH[2]), nd = nrm([Cf[3] * .5 + Hf[3] * .5, Cf[4] * .5 + Hf[4] * .5, Cf[5] * .5 + Hf[5] * .5]), hc3 = add(add(nk, nd, BN.nk * S * sq), outF(Cf, 2.5 * S, 0, 0));
      pt(HIP, P0); pt(LOW, add(P0, sj[0])); pt(MID, add(P0, sj[1])); pt(NECK, nk); pt(HEAD, hc3); pt(FWD, Hf.slice(0, 3)); pt(UP, Hf.slice(3, 6)); pt(SIDE, Hf.slice(6, 9)); pt(CF, Cf.slice(0, 3)); pt(CS, Cf.slice(6, 9)); pt(PF, Pf.slice(0, 3));
      buf[J + 75] = fr.yaw * RAD; buf[J + 76] = p[9]; buf[J + 77] = p[10];
      /* nothing sinks into the road */
      low = Math.min(...legs, hc3[1] - BN.hr * S, nk[1] - 7 * S, P0[1] - 7.5 * S, buf[J + EA * 3 + 1] * -1 - 4 * S, buf[J + EB * 3 + 1] * -1 - 4 * S, P0[1] + sj[1][1] - 7 * S); const planted = foot.some(f => f && f.wt > .9);
      let lift = low < 0 ? -low : 0; if (planted) lift = 0; const prev = sp.lift || (sp.lift = { v: lift }); prev.v = lift > prev.v ? lift : lerp(prev.v, lift, Math.min(1, dw * 30)); lift = planted ? 0 : prev.v; if (lift > 0) for (let j = 0; j < JN; j++) { if (j >= 20 && j < 23 || j === XTR || j >= 31) continue; buf[J + j * 3 + 1] -= lift; }
      aux[i * 4] = fr.x; aux[i * 4 + 1] = -Math.max(0, hy + lift - 100 * S); aux[i * 4 + 2] = fr.z; aux[i * 4 + 3] = foot.reduce((s, f, q) => s | (f && f.wt > .98 && !f.step ? 1 << q : 0) | (f && f.slide ? 4 : 0), 0);
    }
  }
  cutBefore(t) { let r = -1; for (const c of this.cuts) { if (c > t) break; r = c; } return r; }
  tm(T) { return this.clk.at(T); }
  sample(T) {
    const x = clamp(T, 0, DUR) * FPSB, i = x | 0, c = this.cutAt[i + 1], b = this.buf, J = new Float64Array(JF); let f = x - i, a = i; if (c >= 0) { a = T >= c - 1e-6 ? i + 1 : i; f = 0; }
    const p = a * JF, q = p + JF; for (let k = 0; k < JF; k++) J[k] = b[p + k] + (b[q + k] - b[p + k]) * f; const s = this.aux; return { J, st: { x: lerp(s[a * 4], s[a * 4 + 4], f), y: lerp(s[a * 4 + 1], s[a * 4 + 5], f), z: lerp(s[a * 4 + 2], s[a * 4 + 6], f), feet: s[a * 4 + 3] } };
  }
  raw(T) { const k = Math.round(T * 6000); let r = this.memo.get(k); if (!r) { r = this.sample(T); this.memo.set(k, r); } return r; }
  at(T) { return this.raw(T); }
  pos(T, j) { const J = this.raw(T).J; return [J[j * 3], J[j * 3 + 1], J[j * 3 + 2]]; }
  vel(T, j, d = .012) { const a = this.pos(Math.max(T - d, this.cutBefore(T), 0), j), b = this.pos(T, j); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d]; }
  smooth(T, win, j = HIP) { let x = 0, y = 0, z = 0; for (let i = -3; i <= 3; i++) { const q = this.sampleJ(clamp(T + i * win / 3, 0, DUR), j); x += q[0]; y += q[1]; z += q[2]; } return [x / 7, y / 7, z / 7]; }
  sampleJ(T, j) { const x = clamp(T, 0, DUR) * FPSB, i = x | 0, c = this.cutAt[i + 1], b = this.buf; let f = x - i, a = i; if (c >= 0) { a = T >= c - 1e-6 ? i + 1 : i; f = 0; } const p = a * JF + j * 3, q = p + JF; return [b[p] + (b[q] - b[p]) * f, b[p + 1] + (b[q + 1] - b[p + 1]) * f, b[p + 2] + (b[q + 2] - b[p + 2]) * f]; }
}
const _t1 = new Float64Array(4), _fr = {};
