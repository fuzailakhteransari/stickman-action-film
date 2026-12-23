// The pose lab: fighters on a plain stage, without camera, light or effects. Fix the body language here first; a pose that is
// hard to read as a black figure on grey will not be saved by effects.
//   node tools/poses.mjs --list                          names in the pose library
//   node tools/poses.mjs guardA 'jab*' '~cross'          pose sheet, side view and three-quarter view (~ = mirrored, all = everything)
//   node tools/poses.mjs --try "['guardA',{ch:[20,-10,0]}]"   a pose you are still writing (same notation as in the choreography)
//   node tools/poses.mjs --strip 23.9:24.9:.04           motion strip of the real choreography
// options for strips: --view side|front|q|n|top (add Z or V to follow one fighter, for example frontV)  --zoom 2.2  --cols 6  --width 320
// options for sheets: --scale 1.4 (bigger cells)       both: --out file.png
import fs from 'node:fs'; import path from 'node:path'; import { openFilm } from './lib/open.mjs'; import { args, OUT } from './lib/project.mjs';
const LAB = `(() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#c9ccd4'; g.fillRect(0, 0, w, h); return [c, g]; };
  const LOOK = { z: { rim: [20, 110, 200], ra: 1, body: '#0c121c', T: 0 }, v: { rim: [205, 20, 34], ra: 1, body: '#160609', T: 0 } };
  /* one window onto the plain stage: floor grid with lines every 100 units, then whatever fn draws */
  function cell(g, x, y, w, h, c, fn) {
    const k = w / 1920, was = ctx; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.setTransform(k, 0, 0, k, x, y + (h - 1080 * k) / 2); ctx = g; setCam(c); if (c.eye !== undefined) { cam.eye = c.eye; cam.HZ = 540 + (cam.eye - cam.y) * cam.z; }
    const X0 = Math.round(cam.x / 100) * 100, seg = (a, b) => { if (pj(...a)) { g.moveTo(PX, PY); if (pj(...b)) g.lineTo(PX, PY); } }; g.strokeStyle = 'rgba(60,64,80,.35)'; g.lineWidth = 2; g.beginPath(); for (let i = -14; i <= 14; i++) seg([X0 + i * 100, 0, -150], [X0 + i * 100, 0, 250]); for (let z = -150; z <= 250; z += 100) seg([X0 - 1400, 0, z], [X0 + 1400, 0, z]); g.stroke(); fn(); g.restore(); ctx = was;
  }
  function eyes(ch, J) { const r = BN.hr * ch.S; for (const s of [1, -1]) { const v = [0, 1, 2].map(i => J[60 + i] * .86 + J[63 + i] * .38 * s + J[66 + i] * .12); if (!pj(J[9] + v[0] * r, J[10] + v[1] * r, J[11] + v[2] * r)) continue; const d = PD, X = PX, Y = PY, q = PS; pj(J[9], J[10], J[11]); if (d < PD + 2) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, 2.6 * q, 0, TAU); ctx.fill(); } } }
  function both(T) {
    const L = []; for (const c of [ZERO, VOID]) { if (!c.buf) continue; const J = c.raw(T).J; pj(J[0], J[1], J[2]); L.push([PD, c, J]); } L.sort((p, q) => q[0] - p[0]);
    for (const [, c, J] of L) {
      let sub = 7; const lo = Math.max(T - .016, c.cutBefore(T), 0); for (let i = 1; i < sub; i++) if (!project(c.sample(lerp(T, lo, i / (sub - 1))).J, PRS[i])) sub = 0; drawFig(c, J, { ...(c === ZERO ? LOOK.z : LOOK.v), sub }); eyes(c, J);
      for (const [h, b, on] of c === ZERO ? [[HA, BA, zSword(T)]] : [[HA, BA, vSword(T)], [HB, BB, vSword(T)]]) if (on > .1 && pj(J[h * 3], J[h * 3 + 1], J[h * 3 + 2])) { const x = PX, y = PY; if (!pj(J[b * 3], J[b * 3 + 1], J[b * 3 + 2])) continue; ctx.strokeStyle = c === ZERO ? '#06c' : '#c02'; ctx.lineWidth = 5 * PS; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(PX, PY); ctx.stroke(); }
    }
  }
  const send = async c => { const b = await new Promise(r => c.toBlob(r)); await fetch('/save?name=lab', { method: 'POST', body: b }); };
  return {
    names: () => Object.keys(POSE),
    async sheet(list, scale) { // each entry: [label, pose]
      const cols = Math.min(Math.round(6 / scale), list.length), w = Math.round(316 * scale), h = Math.round(250 * scale), [c, g] = mk(cols * w, Math.ceil(list.length / cols) * h);
      list.forEach(([label, pose], i) => {
        const v = /^~?v/.test(label), who = v ? new Char('V', { S: VOID.S, wd: VOID.wd, blade: VOID.bl, clock: WCLK }) : new Char('Z', { S: ZERO.S, wd: ZERO.wd, blade: ZERO.bl, clock: WCLK }), y = poseSpec(pose).y; who.lookAt = () => [260, -150, 0]; who.k(0, pose, { x: 0, yaw: 0, ...(y ? { y } : {}) }); who.build(); who.bake({ R: null }, false, 3); // a second of springs is not needed for a still pose
        const J = who.sample(.01).J, x = i % cols * w, yy = Math.floor(i / cols) * h, cy = J[1] - 4, draw = () => { drawFig(v ? Object.assign(Object.create(VOID), who) : who, J, v ? LOOK.v : LOOK.z); eyes(who, J); };
        cell(g, x, yy, w * .56, h, { x: 0, y: cy, z: 9, f: 6000, hz: 120, yaw: 0, eye: cy - 30 }, draw); cell(g, x + w * .56, yy, w * .44, h, { x: 0, y: cy, z: 9 * .56 / .44 * .85, f: 6000, hz: 120, yaw: 1.05, eye: cy - 70 }, draw); g.fillStyle = '#000'; g.font = '13px sans-serif'; g.fillText(label, x + 6, yy + 15); g.strokeStyle = '#889'; g.strokeRect(x, yy, w, h);
      }); await send(c);
    },
    async strip(T, view, zoom, cols, w) {
      const h = Math.round(w * .62), [c, g] = mk(cols * w, Math.ceil(T.length / cols) * h), yaw = view.startsWith('front') ? 1.4 : view.startsWith('q') ? .6 : view.startsWith('n') ? -.6 : 0;
      T.forEach((t, i) => { const A = ZERO.raw(t).J, B = VOID.raw(t).J, far = Math.hypot(A[0] - B[0], A[1] - B[1]) > 700, f = view.includes('Z') || far && !view.includes('V') ? A : view.includes('V') ? B : null, p = [0, 1, 2].map(k => f ? f[k] : (A[k] + B[k]) / 2), x = i % cols * w, y = Math.floor(i / cols) * h; cell(g, x, y, w, h, { x: p[0], y: p[1] - 6, tz: p[2], z: zoom, f: 3200, hz: 60, yaw, eye: p[1] - (view.startsWith('top') ? 420 : 40) }, () => both(t)); g.fillStyle = '#000'; g.font = '12px sans-serif'; g.fillText(t.toFixed(3), x + 4, y + 13); g.strokeStyle = '#99a'; g.strokeRect(x, y, w, h); }); await send(c);
    }
  };
})()`;
const a = args(['list']), out = path.resolve(a.out || path.join(OUT, a.strip ? 'strip.png' : 'poses.png')), f = await openFilm({ silent: true, debug: true });
try {
  await f.page.eval(c => { window.LAB = FILM.run(c); }, LAB); const names = await f.page.eval(() => LAB.names());
  if (a.list) { console.log(names.join(' ')); process.exitCode = 0; }
  else {
    if (a.strip) { const [t0, t1, d = .04] = a.strip.split(':').map(Number), T = []; for (let t = t0; t <= t1 + 1e-6; t += d) T.push(+t.toFixed(4)); await f.page.eval((T, v, z, c, w) => LAB.strip(T, v, z, c, w), T, a.view || 'side', +(a.zoom || 2.2), Math.min(+(a.cols || 6), T.length), +(a.width || 320)); console.log(`${T.length} frames: ${out}`); }
    else {
      const list = a._.flatMap(n => n === 'all' ? names.map(k => [k, k]) : n.endsWith('*') ? names.filter(k => k.startsWith(n.slice(0, -1).replace(/^~/, ''))).map(k => n[0] === '~' ? ['~' + k, '~' + k] : [k, k]) : [[n, n]]); if (a.try) list.push([/^\W*~?v/.test(a.try) ? 'v (yours)' : 'yours', new Function('return ' + a.try)()]);
      const lost = list.filter(([, p]) => typeof p === 'string' && !names.includes(p.replace(/^~/, ''))).map(p => p[0]); if (lost.length) throw new Error('not in the library: ' + lost.join(' ') + '   (names: --list)'); if (!list.length) throw new Error('Name at least one pose, or use --list, --try or --strip.');
      await f.page.eval((l, s) => LAB.sheet(l, s), list, +(a.scale || 1)); console.log(`${list.length} poses: ${out}`);
    }
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, f.saved.lab);
  }
  if (f.page.errors.length) console.log('page errors:\n' + f.page.errors.slice(0, 5).join('\n'));
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await f.close(); }
