/* =====================================================================
   3b. MOVES — the cast of two, strides, and the registry of hits
   Everything a choreography is written with: k() keys come from 20_rig.js, poses from 30_poses.js. Colour and size of
   the two are said by the film: PAINT and SIZE in 05_facts.js. The length of their blades stands here.
   ===================================================================== */
const STATURE = { z: [1, 1], v: [1.12, 1.14], ...(typeof SIZE === 'object' ? SIZE : {}) }; // height and thickness, a film says SIZE in 05_facts.js
const ZERO = new Char('ZERO', { S: STATURE.z[0], wd: STATURE.z[1], blade: 122, clock: HCLK });
const VOID = new Char('VOID', { S: STATURE.v[0], wd: STATURE.v[1], blade: 92, clock: WCLK });
ZERO.foe = VOID; VOID.foe = ZERO;

/* one sprint: feet strike the road, the body travels over them, then a long flight */
function run(ch, t0, t1, x0, x1, o = {}) {
  const dir = Math.sign(x1 - x0), S = ch.S, len = Math.abs(x1 - x0), n = o.n || Math.max(1, Math.round(len / 340 / S)), D = (t1 - t0) / n, L = 95 * S, sf = Math.min(.46, L * n / len), p = ch === VOID ? 'vrunA' : 'runA', y = ch === VOID ? 100 : 98, yaw = dir > 0 ? 0 : 180;
  for (let i = 0; i < n; i++) {
    const m = (i + (o.f || 0)) % 2 ? '~' : '', t = t0 + i * D, x = x0 + dir * len * i / n, q = { z: o.z || 0, yaw };
    ch.k(t, m + p, { x, ...q, ln: 0, cut: i === 0 && o.cut }).k(t + sf * D, m + p + 'o', { x: x + dir * L, ...q }).k(t + (sf + (1 - sf) * .5) * D, m + p + 'f', { x: x + dir * (L + (len / n - L) * .5), y: y * S, ...q });
  }
}
/* the same stride straight up a wall: the wall is the road */
function wallRun(ch, t0, t1, y0, y1, n) { const len = y1 - y0, D = (t1 - t0) / n, L = 95, sf = L * n / len; for (let i = 0; i < n; i++) { const m = i % 2 ? '~' : '', t = t0 + i * D, y = y0 + len * i / n, q = { nofoot: 1 }; const P = p => [m + p, { lk: .12 }]; ch.k(t, P('runA'), { x: STAGE.tower.x1 + 88, y, ...q }).k(t + sf * D, P('runAo'), { x: STAGE.tower.x1 + 93, y: y + L, ...q }).k(t + (sf + (1 - sf) * .5) * D, P('runAf'), { x: STAGE.tower.x1 + 99, y: y + (L + len / n) / 2, ...q }); } }
/* an unhurried walk along x (or into the distance) */
function walk(ch, t0, D, n, p0, dir, o = {}) { const L = 72 * ch.S, ax = o.z ? 'z' : 'x'; for (let i = 0; i <= n; i++) { const m = (i + (o.f || 0)) % 2 ? '~' : ''; const zz = j => o.w ? { z: o.w[j] } : {}; ch.k(t0 + i * D, o.c && o.c[i] || m + 'wkA', { [ax]: p0 + dir * L * i, i: 1, o: 1, ...zz(i * 2) }); if (i < n) ch.k(t0 + (i + .5) * D, o.p && o.p[i] || m + 'wkP', { [ax]: p0 + dir * L * (i + .5), ...zz(i * 2 + 1) }); } }

/* one registry drives freeze frames, contact, recoil, sparks, shake, light and sound */
const HITS = [];
const J_ = { HA, HB, FA: AA, FB: AB, EA, EB, KA, KB };
function hit(t, by, limb, tj, dir, o = {}) {
  const h = { t, by, limb, foe: by.foe, tj, dir, pw: .5, stop: .045, ...o };
  HITS.push(h); if (h.stop) STOPS.push({ t, d: h.stop });
  if (tj !== null && limb && limb[0] !== 'E' && limb[0] !== 'K') by.contacts.push({ t, limb, off: h.off !== undefined ? h.off : tj === HEAD ? 18 : tj === MID || tj === LOW || tj === NECK ? 13 : 6, pre: h.pre || .07, post: h.post || .14, tgt: T => typeof tj === 'function' ? tj(T) : by.foe.raw(T).J.slice(tj * 3, tj * 3 + 3) });
  h.at = () => h._p || (h._p = h.point ? h.point : by.pos(t, h.pj || (limb ? J_[limb] + (limb[0] === 'F' ? 1 : 0) : HIP)));
  const q = h.rc === undefined ? h.pw : h.rc; if (q) by.foe.jolts.push({ t: t + .001, a: dir, q }); if (h.back) by.jolts.push({ t: t + .001, a: [-dir[0], -dir[1]], q: h.back });
  return h;
}
const mid = (c, a, b) => T => { const J = c.raw(T).J; return [(J[a * 3] + J[b * 3]) / 2, (J[a * 3 + 1] + J[b * 3 + 1]) / 2, (J[a * 3 + 2] + J[b * 3 + 2]) / 2]; };

/* blades: the clash point is where the two swords really cross */
const blade = (t, dir, o) => { const h = hit(t, ZERO, null, null, dir, { pw: .55, stop: .04, snd: 'sword', col: 'w', sparks: 2, rc: .35, back: .35, ...o }); h.at = () => h._p || (h._p = crossing(t, o.vb)); return h; };
function crossing(t, vb) { // nearest points of ZERO's blade and one (or the mean of both) of VOID's
  const Z = ZERO.raw(t).J, V = VOID.raw(t).J, seg = (J, a, b) => [[J[a * 3], J[a * 3 + 1], J[a * 3 + 2]], [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]]], z = seg(Z, HA, BA); let best = null, bd = 1e9; for (const v of vb === 'A' ? [seg(V, HA, BA)] : vb === 'B' ? [seg(V, HB, BB)] : [seg(V, HA, BA), seg(V, HB, BB)]) for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { const p = mix3(z[0], z[1], i / 20), q = mix3(v[0], v[1], j / 20), d = Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] - q[2]) * .5); if (d < bd) { bd = d; best = mix3(p, q, .5); } } best.gap = bd; return best; }
