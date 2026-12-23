/* =====================================================================
   7b. TALL FRAMING: the same film as native 9:16 (only used when TALL is on)
   A window on the picture plane, measured for every film frame from where the fighters really are.
   Its values are smoothed inside each shot and never across a cut.

   FR: directions per shot name; a shot without an entry is framed automatically round both fighters.
     who   'z' ZERO, 'v' VOID or a letter of HOOK.points: who has to be inside the window (default 'zv')
     w     window width in master units, a number or [from, to]; wmax: automatic width, but never wider than this
     cx cy centre, fixed or [from, to]; dx: shift towards the direction of travel
     an    how far down the window the subject sits (.5 = middle); r: extra camera roll, number or [from, to]
     sx sy sw  smoothing in frames for x, y and width (defaults 7, 10, 20; small = follows fast)
   ===================================================================== */
const TABLE = !TALL ? null : (() => {
  const N = DUR * 60 + 1, raw = []; VIEW.measure = 1;
  /* 1. where are the first twenty joints of everybody who matters, in master-frame units? */
  const pts = (J, out) => { const co = Math.cos(cam.r), si = Math.sin(cam.r); for (let j = 0; j < Math.min(20, J.length / 3); j++) { if (!pj(J[j * 3], J[j * 3 + 1], J[j * 3 + 2])) continue; const x = PX - 960, y = PY - 540; out.push([960 + x * co - y * si, 540 + x * si + y * co]); } };
  for (let i = 0; i < N; i++) {
    const T = Math.min(i / 60, DUR - .001), si = shotAt(T); ZERO.memo.clear(); VOID.memo.clear(); direct(T); const o = FR[SHOTS[si].name] || {}, P = [], who = o.who || 'zv';
    if (T < CREDITS) { if (who.includes('z') && zVis(T)) pts(ZERO.raw(T).J, P); if (who.includes('v') && vVis(T)) pts(VOID.raw(T).J, P); for (const w in HOOK.points) if (who.includes(w)) for (const J of HOOK.points[w](T)) pts(J, P); }
    const inn = P.filter(p => p[0] > 20 && p[0] < 1900 && p[1] > 60 && p[1] < 1020); let b = null;
    if (inn.length) { b = [1e9, 1e9, -1e9, -1e9]; for (const p of inn) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); } }
    raw.push({ si, b, z: cam.z, f: cam.f, yaw: cam.yaw });
  }
  VIEW.measure = 0;
  /* 2. shot by shot: wanted centre and width, then a gaussian over time */
  const tab = [], G = (arr, a, b, i, sg) => { let s = 0, w = 0; const R = Math.ceil(sg * 3); for (let k = Math.max(a, i - R); k <= Math.min(b, i + R); k++) { const g = Math.exp(-((k - i) ** 2) / (2 * sg * sg)); s += arr[k] * g; w += g; } return s / w; };
  for (let a = 0; a < N;) {
    let e = a; while (e + 1 < N && raw[e + 1].si === raw[a].si) e++; const o = FR[SHOTS[raw[a].si].name] || {}, X = {}, Y = {}, Wd = {}, An = {}; let last = [960, 540, 900];
    for (let i = a; i <= e; i++) if (raw[i].b) { const b = raw[i].b; last = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 900]; break; }
    for (let i = a; i <= e; i++) {
      const b = raw[i].b, f = (i - a) / Math.max(1, e - a), pick = v => Array.isArray(v) ? lerp(v[0], v[1], EASE.ioS(f)) : v;
      if (b) last = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max((b[2] - b[0]) * 1.14 + 150, (b[3] - b[1]) * 1.3)];
      let w = clamp(last[2], 780, o.wmax || 1900); w = lerp(w, 940, ss(4.7, 6.4, raw[i].z)); w = o.w !== undefined ? pick(o.w) : w;
      X[i] = (o.cx !== undefined ? pick(o.cx) : lerp(last[0], 960, .5 * ss(6.5, 10, raw[i].z))) + pick(o.dx || 0); Y[i] = o.cy !== undefined ? pick(o.cy) : last[1]; Wd[i] = w;
    }
    /* the width only opens as far as the widest moment nearby, so it never pumps */
    const wide = {}; for (let i = a; i <= e; i++) { let m = 0; for (let k = Math.max(a, i - 15); k <= Math.min(e, i + 15); k++) m = Math.max(m, Wd[k]); wide[i] = m; }
    let mx = 0; for (let i = a; i <= e; i++) mx += X[i]; mx /= e - a + 1; for (let i = a; i <= e; i++) An[i] = lerp(lerp(.56, .63, inv(1000, 1700, wide[i])), .47, ss(3.8, 5.6, raw[i].z));
    for (let i = a; i <= e; i++) {
      const u = (i - a) / Math.max(1, e - a), w = G(wide, a, e, i, o.sw || 20), h = w * 16 / 9, cx = clamp(G(X, a, e, i, o.sx || 7), w / 2 - 80, 2000 - w / 2), cy = G(Y, a, e, i, o.sy || 10), an = o.an !== undefined ? (Array.isArray(o.an) ? lerp(o.an[0], o.an[1], EASE.ioS(u)) : o.an) : G(An, a, e, i, 14);
      const mo = SHOTS[raw[i].si].fn(Math.min(i / 60, DUR - .001), u, (i - a) / 60).mo || MOON;
      tab.push({ x: cx - w / 2, y: cy - h * an, w, h, mx: mx + clamp((mo[0] - 960) * .42, -w * .3, w * .3) + (raw[i].yaw - raw[Math.round((a + e) / 2)].yaw) * raw[i].f, my: .14 * w, mr: clamp(w / 1000, .9, 1.7) });
    }
    a = e + 1;
  }
  return tab;
})();
/* the end card stands in the middle of the master frame: 1080 x 1920 units round (960, 540), so x 420 to 1500 and y -420 to 1500 are visible */
function frameTall(T) { Object.assign(VIEW, T >= CREDITS ? { x: 420, y: -420, w: 1080, h: 1920 } : TABLE[clamp(Math.round(T * 60), 0, TABLE.length - 1)]); }
