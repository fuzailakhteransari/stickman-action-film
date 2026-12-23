/* =====================================================================
   7c. COMPOSITOR — the operator behind the camera, light, focus, impact frames, layers
   ===================================================================== */
if (!SHOTS.length || SHOTS[0].t > 0) throw new Error('72_shots.js: the first shot has to start at second 0');
if (SHOTS.length < 2 || SHOTS[SHOTS.length - 1].t < DUR) S(DUR + 1, 'end', () => ({})); // the last shot needs one behind it
SHOTS.forEach((s, i) => { s.i = i; if (i && s.t <= SHOTS[i - 1].t) throw new Error(`72_shots.js: shot '${s.name}' starts at ${s.t} s, not later than '${SHOTS[i - 1].name}' in front of it`); });
const shotAt = T => { let a = 0, b = SHOTS.length - 1; while (b - a > 1) { const m = (a + b) >> 1; SHOTS[m].t <= T ? a = m : b = m; } return a; };

const SHUTTER = 1 / 62; // exposure of one frame: everything that moves during it is smeared along its path
const post = {}, camNow = {}, camPrev = {}, CAMK = ['x', 'y', 'tz', 'z', 'yaw', 'D', 'HZ', 'eye', 'f', 'r'];
const whipAt = T => { if (VIEW.measure) return [0, 0, 0, 0]; let x = 0, y = 0, vx = 0, vy = 0; for (const w of WHIP) { const a = (T - w.t) / w.d; if (a <= -1 || a >= 1) continue; const e = a < 0 ? (1 + a) ** 3 : -((1 - a) ** 3), v = 3 * (1 - Math.abs(a)) ** 2 / w.d; x += w.x * e; y += w.y * e; vx += w.x * v; vy += w.y * v; } return [x, y, vx, vy]; };
/* the complete camera of shot i: framing, a hand-held operator, recoil from blows, a short push-in on contact */
function camState(i, T) {
  const s = SHOTS[i], n = SHOTS[i + 1], c = { x: 0, y: -150, tz: 0, z: 1.4, r: 0, yaw: 0, f: F0, hh: 4, mo: MOON, ...s.fn(T, clamp((T - s.t) / (n.t - s.t)), T - s.t) }, h = c.hh;
  let dx = h * (noise(T * 1.9, 11) + .35 * noise(T * 5.1, 12)), dy = h * (noise(T * 1.7, 13) + .35 * noise(T * 4.7, 14)), rl = h * .0006 * noise(T * 1.3, 15), zp = 0;
  for (const q of SHAKE) { const a = T - q.t; if (a < 0 || a > 1.4) continue; const e = q.amp * Math.exp(-q.decay * a), k = Math.sin(a * q.freq * TAU + .6) * e; dx += q.dir[0] * k + noise(a * 14, q.t) * e * .1; dy += q.dir[1] * k + noise(a * 13, q.t + 9) * e * .1; rl += k * .00045 * (q.dir[0] < 0 ? -1 : 1); }
  const tre = HOOK.tremor(T); dx += noise(T * 13, 1) * tre; dy += noise(T * 12, 2) * tre;
  for (const q of ZOOMP) { const a = T - q.t; if (a >= 0 && a < q.d) { const f = (1 - a / q.d) ** 2; zp += q.a * f; rl += (q.r || 0) * f; } }
  c.z *= 1 + zp; c.r += rl; c.dx = clamp(dx, -46, 46); c.dy = clamp(dy, -40, 40); if (TALL) { c.dx *= .72; c.dy *= .85; const o = FR[s.name]; if (o && o.r !== undefined) c.r += Array.isArray(o.r) ? lerp(o.r[0], o.r[1], EASE.ioS(clamp((T - s.t) / (n.t - s.t)))) : o.r; } if (c.eye === undefined) c.eye = c.y + (c.hz === undefined ? 60 : c.hz) / c.z; return c;
}
const useState = c => setCam({ ...c, hz: (c.eye - c.y) * c.z });
/* k = 0 the camera now, k = 1 the camera when the shutter opened */
function useCam(k) { for (const q of CAMK) cam[q] = k ? lerp(camNow[q], camPrev[q], k) : camNow[q]; F = cam.f; cam.cy = Math.cos(cam.yaw); cam.sy = Math.sin(cam.yaw); }
function direct(T) {
  const i = shotAt(T), w = whipAt(T), p = camState(i, T - SHUTTER), c = camState(i, T), v = post.v || (post.v = {});
  useState(p); for (const q of CAMK) camPrev[q] = cam[q]; useState(c); const dX = cam.x - camPrev.x, dZ = cam.tz - camPrev.tz, dD = cam.D - camPrev.D;
  v.A = -(dX * cam.cy + dZ * cam.sy); v.th = cam.yaw - camPrev.yaw; v.E = dD + dX * cam.sy - dZ * cam.cy; v.lf = 1 - camPrev.f / cam.f; v.hz = cam.HZ - camPrev.HZ; v.ey = cam.eye - camPrev.eye; v.r = cam.r - camPrev.r; v.dx = c.dx - p.dx; v.dy = c.dy - p.dy;
  let ca = 0; for (const q of CA) { const a = T - q.t; if (a >= 0 && a < q.d) ca += q.a * Math.pow(1 - a / q.d, 1.4); }
  c.x += w[0] / c.z * cam.cy; c.y += w[1] / c.z; if (w[0]) c.tz += w[0] / c.z * cam.sy; const ox = c.x - cam.x, oy = c.y - cam.y, oz = c.tz - cam.tz; useState(c); for (const q of CAMK) camNow[q] = cam[q]; camPrev.x += ox; camPrev.y += oy; camPrev.tz += oz; camPrev.HZ += cam.HZ - (540 + (c.eye - c.y + oy) * c.z);
  const z = c.z, dof = c.dof !== undefined ? c.dof : z < 2.2 ? 0 : z < 5 ? (z - 2.2) * 2.6 : Math.min(26, 7.3 + (z - 5) * 1.5), mbx = clamp(-w[2] * .0085, -330, 330), mby = clamp(-w[3] * .0085, -330, 330);
  Object.assign(post, { dx: c.dx, dy: c.dy, ca, rb: c.rb || 0, mb: [mbx, mby], shot: c, name: SHOTS[i].name, qf: c.qb || cam.D + 900, dof }); return c;
}
/* how far a motionless point at depth q slides across the frame during the exposure */
function camVel(px, py, q) { const v = post.v, s = F / q, rd = v.lf - v.E / q + v.th * (px - 960) / F; return [s * (v.A + v.th * (q - cam.D)) + (px - 960) * rd, v.hz - v.ey * s + (py - cam.HZ) * rd]; }

/* lights reach the scenery only (source-atop leaves the sky layer alone) */
function lighting(T, box) {
  const L = []; for (const l of LGT) if (T >= l.t0 && T < l.t1) { const q = l.fn(T); if (q[5] > .01) L.push(q); }
  const zp = zPow(T), vp = vPow(T), zj = ZERO.raw(T).J, vj = VOID.raw(T).J; if (zVis(T) && zp > .1) L.push([zj[3], zj[4], zj[5], 420 + 260 * zp, COL.z, .34 * zp]); if (vVis(T) && vp > .1) L.push([vj[3], vj[4], vj[5], 420 + 260 * vp, COL.v, .34 * vp]);
  ctx.globalCompositeOperation = 'source-atop'; L.sort((a, b) => b[5] * b[3] - a[5] * a[3]);
  for (const q of L.slice(0, box ? box[2] - box[0] > 1500 ? 2 : 3 : 7)) { if (!pj(q[0], q[1], q[2])) continue; const r = q[3] * PS; if (PX + r < VIEW.x - EDGE || PX - r > VIEW.x + VIEW.w + EDGE || PY + r < VIEW.y - EDGE || PY - r > VIEW.y + VIEW.h + EDGE) continue; ctx.globalAlpha = Math.min(.5, q[5] * .33); const k = 'l' + q[4].map(v => v >> 3).join(); if (!SPR[k]) { const s = mkCanvas(96, 96), g = s.getContext('2d'), d = g.createRadialGradient(48, 48, 0, 48, 48, 48); d.addColorStop(0, rgba(q[4], .95)); d.addColorStop(.25, rgba(q[4], .5)); d.addColorStop(.6, rgba(q[4], .14)); d.addColorStop(1, rgba(q[4], 0)); g.fillStyle = d; g.fillRect(0, 0, 96, 96); SPR[k] = s; }
    if (!box) { ctx.drawImage(SPR[k], PX - r, PY - r, r * 2, r * 2); continue; } // only where the walls stand
    const x0 = Math.max(PX - r, box[0]), y0 = Math.max(PY - r, box[1]), x1 = Math.min(PX + r, box[2]), y1 = Math.min(PY + r, box[3]), u = 48 / r; if (x1 > x0 && y1 > y0) ctx.drawImage(SPR[k], (x0 - PX + r) * u, (y0 - PY + r) * u, (x1 - x0) * u, (y1 - y0) * u, x0, y0, x1 - x0, y1 - y0); }
  /* cloud lightning brushes every roof line */
  const sk = skyFlash(T); if (sk[0] > .02) { ctx.globalAlpha = Math.min(.5, sk[0] * .42); ctx.fillStyle = 'rgb(150,170,220)'; ctx.fillRect(-1600, -2800, 5200, 6800); }
  norm();
}
function skyFlash(T) { let v = 0, x = .5; for (const f of SKYF) { const a = T - f[0]; if (a >= 0 && a < .6) { const k = f[1] * Math.exp(-a * 7) * (.6 + .4 * Math.cos(a * 70)); if (k > v) { v = k; x = f[2]; } } } return [v, x]; }

/* anything well outside the focal plane is drawn small, spread over its blur circle there, and enlarged once with a
   cubic filter: a real lens blur for performers at the price of a few postage stamps */
const SOFT = Array.from({ length: 12 }, () => mkCanvas(4, 4)); let softN = 0;
function soften(r, draw, B) {
  const m = ctx, k0 = KX, t = m.getTransform(), W0 = m.canvas.width, H0 = m.canvas.height, s = clamp(2.7 / (r * k0), .09, .5), X = [], Y = []; for (const [x, y] of [[B[0], B[1]], [B[2], B[1]], [B[0], B[3]], [B[2], B[3]]]) { X.push(t.a * x + t.c * y + t.e); Y.push(t.b * x + t.d * y + t.f); }
  const pad = r * k0 + 3 / s, x0 = Math.max(-pad, Math.min(...X) - pad), y0 = Math.max(-pad, Math.min(...Y) - pad), x1 = Math.min(W0 + pad, Math.max(...X) + pad), y1 = Math.min(H0 + pad, Math.max(...Y) + pad); if (x1 <= x0 || y1 <= y0) return;
  const cw = Math.ceil(W0 * .5) + 40, ch = Math.ceil(H0 * .5) + 40, w = Math.min(cw, Math.ceil((x1 - x0) * s)), h = Math.min(ch, Math.ceil((y1 - y0) * s)), take = () => { const c = SOFT[softN++ % SOFT.length]; if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w + 3, h + 3); return [c, g]; }, [c, a] = take(), [e, b] = take(); a.setTransform(t.a * s, t.b * s, t.c * s, t.d * s, (t.e - x0) * s, (t.f - y0) * s); ctx = a; KX = k0 * s; draw(); ctx = m; KX = k0;
  const n = 10, R = r * k0 * s; b.globalCompositeOperation = 'lighter'; b.globalAlpha = 1.02 / n; for (let i = 0; i < n; i++) { const an = i * 2.39996, d = Math.sqrt((i + .5) / n) * R; b.drawImage(c, 0, 0, w, h, Math.cos(an) * d, Math.sin(an) * d, w, h); }
  m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.imageSmoothingQuality = 'high'; m.drawImage(e, 0, 0, w, h, x0, y0, w / s, h / s); m.restore();
}
/* the part of the picture a performer can touch, cloth and glow included; null when out of frame */
const BOXJ = [HEAD, NECK, SA, SB, EA, EB, HA, HB, HIP, KA, KB, AA, AB, TA, TB];
function reach(J, m) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const i of BOXJ) { if (!pj(J[i * 3], J[i * 3 + 1], J[i * 3 + 2])) return [VIEW.x - 400, VIEW.y - 400, VIEW.x + VIEW.w + 400, VIEW.y + VIEW.h + 400]; const e = m * PS; a = Math.min(a, PX - e); b = Math.min(b, PY - e); c = Math.max(c, PX + e); d = Math.max(d, PY + e); } const g = 60 + (TALL ? 1700 : 1100) * Math.abs(Math.sin(cam.r)) + Math.abs(post.dx) + Math.abs(post.dy); return c < VIEW.x - g || a > VIEW.x + VIEW.w + g || d < VIEW.y + BARS - g || b > VIEW.y + VIEW.h - BARS + g ? null : [a, b, c, d]; }
const defocus = (J, x) => { pj(J[0], J[1], J[2]); const q = cam.D + PD; return post.dof * Math.abs(PD) / Math.max(q, 60) * (PD < -120 ? 4.5 : 1) + (x || 0) * 24; }; // the near side of the focal plane melts fastest

const moonX = () => VIEW.mx === null ? 960 + wrap(post.shot.mo[0] - 960 + cam.yaw * F, 8800) : VIEW.mx;
function drawFighter(ch, T) {
  const z = ch === ZERO, J = ch.at(T).J, p = z ? zPow(T) : vPow(T), u = z ? zUlt(T) : vUlt(T), col = z ? COL.z : COL.v;
  const own = HOOK.look(ch, T), inside = own.inside;
  /* sub-frame poses, each seen through the camera of that instant: a tracked body stays sharp, its limbs streak */
  let sub = 7; const lo = Math.max(T - SHUTTER, ch.cutBefore(T), 0); for (let i = 1; i < sub; i++) { const t = lerp(T, lo, i / (sub - 1)); useCam((T - t) / SHUTTER); if (!project(ch.sample(t).J, PRS[i])) { sub = 0; break; } } useCam(0);
  if (cam.z < 8 && !inside) aura(ch, T, p, !z);
  const moon = z ? [122, 128, 158] : [170, 70, 74], rim = inside ? dye('z', [16, 84, 210]) : mixc(moon, z ? mixc(COL.z, COL.w, u * .4) : col, clamp(p * 1.5 + .08)), ra = clamp(.62 + p * .5); pj(J[3], J[4], J[5]);
  const lx = clamp((moonX() - PX) / 700, -1, 1), dis = own.gone || 0, body = z ? (u > .5 && !inside ? dye('z', '#071426') : '#05070d') : '#090307';
  const cl = { rim, ra, a: 1 - dis, cloth: z ? rgba(mixc(dye('z', [12, 24, 48]), dye('z', [20, 84, 150]), clamp(p * .6)), 1) : undefined, belt: z ? rgba(mixc(dye('z', [17, 32, 60]), dye('z', [26, 100, 176]), clamp(p * .6)), 1) : undefined };
  drawCloth(ch, T, cl, -1);
  drawFig(ch, J, { T, rim, ra, body, a: 1 - dis, lx, sub, rw: 1 + .35 * u, vein: inside ? 0 : z ? Math.max(u * .95, p > .55 ? (p - .55) * .7 : 0) : u * .75, band: rgba(mixc(dye('z', [26, 42, 74]), dye('z', [44, 140, 230]), clamp(p * .7)), 1) });
  const ec = z ? (u > .5 ? dye('z', [190, 236, 255]) : COL.z) : COL.v, ei = z ? zEye(T) : vEye(T); eyeTrail(ch, T, ei, ec); eyes(ch, J, ei * (1 - dis), ec, T, mood(T, z ? zMood : vMood)); drawCloth(ch, T, cl, 1); if (!z && !dis && skullOver(ch, T, J, cl)) eyes(ch, J, ei, ec, T, mood(T, vMood));
  if (z) drawBlade(ch, T, HA, BA, zSword(T), COL.z, .07); else { const v = vSword(T); drawBlade(ch, T, HA, BA, v, COL.v, .065); drawBlade(ch, T, HB, BB, v, COL.v, .065); }
}
/* a faint streak follows only the limb that lands a heavy blow */
function trails(T) {
  for (const h of HITS) { if (!h.limb || h.pw < .5) continue; const a = T - h.t; if (a < -.1 || a > h.stop + .07) continue; const j = J_[h.limb] + (h.limb[0] === 'F' ? 1 : 0); ribbon(h.by, T, j, .075, 5 + 7 * h.pw, h.by === ZERO ? COL.z : COL.v, .2 + .3 * h.pw); }
  for (const q of STREAK) if (T > q[0] && T < q[1]) ribbon(ZERO, T, q[2], .08, 7, COL.z, .5);
}

/* speed lines --------------------------------------------------------- */
function speedLines(T) {
  for (const s of SPEED) { if (T < s.t0 || T > s.t1) continue; const al = s.a * bump(s.t0, s.t0 + .06, s.t1 - .08, s.t1, T), fr = Math.floor(T * 30); add(); ctx.lineCap = 'butt';
    if (s.rad) { ctx.strokeStyle = 'rgba(190,226,255,1)'; for (let i = 0; i < 46; i++) { const an = h2(i, fr) * TAU, r = rr(fr, i, 520, 820), l = rr(fr, i + 60, 160, 620); ctx.globalAlpha = al * rr(fr, i + 120, .1, .5); ctx.lineWidth = rr(fr, i + 180, 1.5, 7); ctx.beginPath(); const vx = VIEW.x + VIEW.w / 2, vy = VIEW.y + VIEW.h / 2, ax = TALL ? VIEW.w / 1650 : 1, ay = TALL ? VIEW.h / 1500 : .7; ctx.moveTo(vx + Math.cos(an) * r * ax, vy + Math.sin(an) * r * ay); ctx.lineTo(vx + Math.cos(an) * (r + l) * ax, vy + Math.sin(an) * (r + l) * ay); ctx.stroke(); } }
    else { const c = Math.cos(s.ang), q = Math.sin(s.ang); ctx.strokeStyle = 'rgba(214,220,240,1)'; for (let i = 0; i < (TALL ? 46 : 34); i++) { const o = rr(fr, i, -1, 1), off = Math.sign(o) * (TALL ? VIEW.h * (.17 + .36 * Math.abs(o)) : 190 + 520 * Math.abs(o)), x = VIEW.x + VIEW.w / 2 + rr(fr, i + 40, -1100, 1100) * c - off * q, y = VIEW.y + VIEW.h / 2 + rr(fr, i + 40, -1100, 1100) * q + off * c, l = rr(fr, i + 80, 180, 720); ctx.globalAlpha = al * rr(fr, i + 120, .08, .42); ctx.lineWidth = rr(fr, i + 160, 1, 4.5); ctx.beginPath(); ctx.moveTo(x - c * l / 2, y - q * l / 2); ctx.lineTo(x + c * l / 2, y + q * l / 2); ctx.stroke(); } } norm(); }
}
/* a dark column close to the lens sweeps across and hides the cut */
const WIPES = [];
function wipes(T) { for (const w of WIPES) { const a = (T - w.t) / w.d; if (a <= -1 || a >= 1) continue; const X = VIEW.x + VIEW.w / 2 - w.s * a * 2300, g = ctx.createLinearGradient(X - 1330, 0, X + 1330, 0); g.addColorStop(0, 'rgba(4,3,8,0)'); g.addColorStop(.16, 'rgba(4,3,8,1)'); g.addColorStop(.84, 'rgba(4,3,8,1)'); g.addColorStop(1, 'rgba(4,3,8,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(X - 1330, VIEW.y - 20, 2660, VIEW.h + 40); } }

/* impact frames: two to four drawn frames, cropped in on the contact and brushed along the line of force */
const INKSEQ = { 1: [['pos', .034], ['col', .07]], 2: [['neg', .034], ['col', .055]], 3: [['col', .036]] };
function inkState(T) {
  const own = HOOK.ink(T); if (own) return own;
  for (const q of INK) { const a = T - q.t; if (a < 0 || a > .1) continue; for (const [k, e] of INKSEQ[q.mode]) if (a < e) return { h: q.h, k }; } return null;
}
function brush(x, y, an, len, w, seed, dry = .3) { // one loaded stroke: bristles that start and lift at different points
  const c = Math.cos(an), s = Math.sin(an), n = Math.max(3, Math.round(w / 4.5)), bend = rr(seed, 900, -.05, .05) * len; ctx.beginPath(); safe(x, y);
  for (let i = 0; i < n; i++) { const o = (i / (n - 1) - .5) * w, e = 1 - Math.abs(i / (n - 1) - .5) * 1.1, a = -len * .5 + len * dry * h2(seed, i) * (1.2 - e), b = len * .5 - len * dry * (h2(seed, i + 40)) * (1.6 - e), hw = w / n * (.55 + .4 * h2(seed, i + 80)), at = (q, k) => [x + c * q - s * (o * (1 + .25 * k) + bend * (1 - 4 * (q / len) ** 2)), y + s * q + c * (o * (1 + .25 * k) + bend * (1 - 4 * (q / len) ** 2))]; const P = [at(a, 0), at(lerp(a, b, .3), 0), at(lerp(a, b, .7), .5), at(b, 1)]; ctx.moveTo(P[0][0], P[0][1]); const N = [-s * hw, c * hw]; ctx.lineTo(P[1][0] + N[0], P[1][1] + N[1]); ctx.lineTo(P[2][0] + N[0] * .9, P[2][1] + N[1] * .9); ctx.lineTo(P[3][0], P[3][1]); ctx.lineTo(P[2][0] - N[0] * .9, P[2][1] - N[1] * .9); ctx.lineTo(P[1][0] - N[0], P[1][1] - N[1]); ctx.closePath(); } ctx.fill();
}
function drawInk(T, k, base) {
  const h = k.h, p = h.at(), red = h.by === VOID, tint = red ? COL.v : COL.z, sd = Math.floor(T * 60) * 3 + (h.t * 10 | 0), sx = h.dir[0] < 0 ? -1 : 1, an = Math.atan2(h.dir[1], h.dir[0]);
  const bg = k.k === 'pos' ? '#f3f0ea' : k.k === 'neg' ? '#050409' : red ? dye('v', '#6d0612') : dye('z', '#06365f'), ln = k.k === 'pos' ? '#07060b' : '#f7f8ff', body = k.k === 'neg' ? '#f7f8ff' : '#050409';
  /* tighter, tilted crop that throws the contact point off centre */
  const c = { ...post.shot }; useCam(0); let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; const inc = (x, y, m) => { bx0 = Math.min(bx0, x - m); bx1 = Math.max(bx1, x + m); by0 = Math.min(by0, y - m); by1 = Math.max(by1, y + m); }; for (const ch of [VOID, ZERO]) if (ch === VOID ? vVis(T) : zVis(T)) { const J = ch.raw(T).J; for (const j of [HEAD, NECK, EA, EB, HIP]) if (pj(J[j * 3], J[j * 3 + 1], J[j * 3 + 2])) inc(PX, PY, j === HEAD ? 26 * PS : 8 * PS); } pj(p[0], p[1], p[2]); inc(PX, PY, 20 * PS);
  const z = k.fin ? 1.12 : clamp(Math.min(1560 / (bx1 - bx0), (TALL ? 1300 : 700) / (by1 - by0)), .85, 1.6), ux = ((bx0 + bx1) / 2 - 960) / cam.z, uy = ((by0 + by1) / 2 - 540) / cam.z; c.z = cam.z * z; c.x = cam.x + ux * cam.cy; c.tz = cam.tz + ux * cam.sy; c.y = cam.y + uy; c.r = cam.r + (k.fin ? .04 : .1) * -sx; c.eye = Math.min(cam.eye, -9); useState(c); post.dx = post.dy = 0; if (TALL) { VIEW.w = clamp((bx1 - bx0) * z * 1.3 + 190, 940, 1560); VIEW.h = VIEW.w * 16 / 9; VIEW.x = 960 - VIEW.w / 2; VIEW.y = 540 - VIEW.h * .5; } base();
  ctx.globalAlpha = 1; ctx.fillStyle = bg; ctx.fillRect(-1600, -2800, 5200, 6800); pj(p[0], p[1], p[2]); const X = PX, Y = PY;
  if (k.k === 'col') { const g = ctx.createRadialGradient(X, Y, 40, X, Y, 1000); g.addColorStop(0, rgba(mixc(tint, COL.w, .55), .95)); g.addColorStop(.28, rgba(tint, .75)); g.addColorStop(1, rgba(tint, 0)); ctx.fillStyle = g; ctx.fillRect(-1600, -2800, 5200, 6800); }
  /* force lines: heavy brush along the blow, thin wedges closing in from the edge */
  ctx.fillStyle = ln; for (let i = TALL ? -3 : 0; i < (TALL ? 12 : 9); i++) { const o = (i - 4) * 118 + rr(sd, i + 5, -46, 46), far = Math.min(1, Math.abs(o) / 420); if (Math.abs(o) < 60) continue; ctx.globalAlpha = k.k === 'col' ? .8 : 1; brush(X + sx * rr(sd, i, -260, 420) - Math.sin(an) * o, Y + Math.cos(an) * o, an + rr(sd, i + 60, -.05, .05), rr(sd, i + 20, 900, 2100), lerp(7, 46, far) * rr(sd, i + 30, .5, 1.2), sd + i, .42); }
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + h2(sd, i) * .13, al = Math.abs(Math.cos(a - an)), r0 = rr(sd, i + 90, 520, 820) + 260 * al, w = rr(sd, i + 180, .003, .016); ctx.beginPath(); ctx.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); const far = TALL ? 3400 : 2400; ctx.lineTo(X + Math.cos(a - w) * far, Y + Math.sin(a - w) * far); ctx.lineTo(X + Math.cos(a + w) * far, Y + Math.sin(a + w) * far); ctx.fill(); }
  ctx.globalAlpha = 1; if (cam.eye > -400) { pj(p[0], 0, 0); ctx.fillStyle = body; const gy = PY + 4; brush(960, gy + 13, 0, 3000, 26, sd + 77, .1); ctx.fillRect(-1600, gy + 22, 5200, 3400); }
  /* figures as cut-outs with a clean edge */
  for (const ch of [VOID, ZERO]) { if (ch === VOID ? !vVis(T) : !zVis(T)) continue; const J = ch.at(T).J, at = ch === h.by, fc = k.k === 'neg' && at && !k.fin ? rgba(mixc(tint, COL.w, .12), 1) : body, ed = k.k === 'col' ? '#f7f8ff' : bg, fl = { cloth: fc, belt: fc, rim: [0, 0, 0], ra: 0 }; drawFig(ch, J, { flat: ed, e: k.k === 'col' ? 3.4 : 6 }); drawCloth(ch, T, fl, -1); drawFig(ch, J, { flat: fc }); drawCloth(ch, T, fl, 1); if (!k.fin && k.k !== 'neg') eyes(ch, J, 1, ch === ZERO ? COL.z : COL.v, T, mood(T, ch === ZERO ? zMood : vMood)); }
  /* contact: a torn burst stretched along the force, then ink thrown ahead of it */
  const R = (k.fin ? 210 : 120) * (.8 + .4 * h.pw); for (const [q, f] of [[1, k.fin || k.k === 'neg' ? (k.k === 'neg' ? '#f7f8ff' : '#07060b') : rgba(tint, 1)], [.58, k.k === 'neg' ? '#050409' : '#ffffff']]) { ctx.fillStyle = f; outline(Array.from({ length: 28 }, (_, i) => { const a = an + i / 28 * TAU, al = Math.cos(a - an), r = (i % 2 ? .24 : .42 + .5 * h2(i, sd) + (al > 0 ? .8 : .35) * al * al) * R * q; return [X + Math.cos(a) * r, Y + Math.sin(a) * r]; })); ctx.fill(); }
  ctx.fillStyle = ln; for (let i = 0; i < 20; i++) { const a = an + rr(sd, i + 200, -.55, .55), d = rr(sd, i + 230, 130, 760), r = rr(sd, i + 260, 2, 13) * (1 - d / 1100), l = r * rr(sd, i + 290, 1, 4.5); ctx.save(); ctx.translate(X + Math.cos(a) * d, Y + Math.sin(a) * d); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, l, r, 0, 0, TAU); ctx.fill(); ctx.restore(); }
}


/* compose one frame: scenery and performers go to separate layers so the lens can treat them differently -- */
const blank = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, g.canvas.width, g.canvas.height); };
function compose(b, g, T) {
  const kb = b.canvas.width / VIEW.w, k = g.canvas.width / VIEW.w, view = (q, s) => { const co = Math.cos(cam.r) * s, si = Math.sin(cam.r) * s; q.setTransform(co, si, -si, co, (960 + post.dx - VIEW.x) * s - 960 * co + 540 * si, (540 + post.dy - VIEW.y) * s - 960 * si - 540 * co); };
  ZERO.memo.clear(); VOID.memo.clear(); ctx = g; KX = k; const c = direct(T); blank(g); softN = 0; post.ink = 0; post.bg = 0;
  if (T >= CREDITS) { g.setTransform(k, 0, 0, k, -VIEW.x * k, -VIEW.y * k); HOOK.card(T); post.ink = 1; return; }
  const ink = inkState(T); if (ink) { post.ink = 1; drawInk(T, ink, () => { KX = g.canvas.width / VIEW.w; view(g, KX); }); g.setTransform(k, 0, 0, k, 0, 0); return; }
  /* 1. scenery */
  post.bg = 1; blank(b); ctx = b; KX = kb; view(b, kb); const hi = cam.eye < HIGH; if (hi) drawGround(T);
  drawSmoke(T, 1500, 9999); drawBuildings(T, [2, 3]); drawFog(T, 1900, .5, 1); drawBuildings(T, [1, 1]); drawSmoke(T, 700, 1500); drawFog(T, 850, .42, 2); drawBuildings(T, [0, 0]); drawSmoke(T, 0, 700);
  if (!hi) drawGround(T); drawProps(T); drawFog(T, 380, .3, 3); drawCrater(T); drawFissures(T); if (c.pro) drawBuildings(T, [0, 0], true); drawTower(T); drawCraterRim(T, false); drawRocks(T, false); drawPlates(T, false); if (c.qb) for (const s of SLABS) s.draw(T);
  lighting(T);
  /* 2. performers, structures beside them and everything the blows throw about */
  ctx = g; KX = k; view(g, k); if (!c.qb) { const B = [1e9, 1e9, -1e9, -1e9]; for (const s of SLABS) if (s.draw(T)) { const q = s.box; B[0] = Math.min(B[0], q[0]); B[1] = Math.min(B[1], q[1]); B[2] = Math.max(B[2], q[2]); B[3] = Math.max(B[3], q[3]); } if (B[2] > B[0]) lighting(T, TALL ? [Math.max(VIEW.x - 60, B[0]), Math.max(VIEW.y - 60, B[1]), Math.min(VIEW.x + VIEW.w + 60, B[2]), Math.min(VIEW.y + VIEW.h + 60, B[3])] : [Math.max(-40, B[0]), Math.max(100, B[1]), Math.min(1960, B[2]), Math.min(980, B[3])]); }
  const lay = L => { for (const f of FX) if (f.L === L && T >= f.t0 && T < f.t1) { const a = f.film ? T - f.t0 : W(T) - f.w0; if (a >= 0 && a <= f.life) f.fn(T, a, a / f.life); } norm(); };
  lay(0); drawAfter(T); trails(T);
  const act = []; if (vVis(T) && c.no !== VOID) act.push([VOID, 0, VOID.raw(T).J, c.vb]); if (zVis(T)) act.push([ZERO, 0, ZERO.raw(T).J, c.zb]); for (const q of HOOK.extras(T)) act.push([null, q.draw, q.J, 0]);
  for (const a of act) { pj(a[2][0], a[2][1], a[2][2]); a[4] = PD; } act.sort((a, b) => b[4] - a[4]);
  for (const a of act) { const B = reach(a[2], a[0] ? 190 : 95); if (!B) continue; const r = defocus(a[2], a[3]), f = () => a[0] ? drawFighter(a[0], T) : a[1](); r > 3.4 ? soften(r, f, B) : f(); }
  drawPlates(T, true); drawCraterRim(T, true); lay(1); drawRocks(T, true); drawMotes(T); drawRain(T); if (c.fg) drawFG();
  g.setTransform(k, 0, 0, k, -VIEW.x * k, -VIEW.y * k); HOOK.insert(T, c); speedLines(T); wipes(T); HOOK.title(T);
}
