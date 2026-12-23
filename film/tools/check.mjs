// node tools/check.mjs [draw] [body] [sound] [licences]      no name = everything (about a minute). Run it after every larger change.
//   draw      paints the whole film small, every .1 s, and reports every exception, page error and outline that could crash the graphics card
//   body      blows that do not reach their target, feet that slide or sink, joints that jerk without a reason
//   sound     does the mixing desk run; hits without a sound, sounds without a file, blows built from the same layers, recordings used too often (--unused: which are never used)
//   licences  every sound file has a source and a licence that allows posting
// FAIL = must be fixed. note = look at it: --strip and --view in tools/poses.mjs show the moment, often it is intended.
import { openFilm } from './lib/open.mjs'; import { json } from './lib/project.mjs'; import { cueSheet } from './lib/cuesheet.mjs'; import { spawnSync } from 'node:child_process'; import path from 'node:path'; import { ROOT } from './lib/project.mjs';
const want = process.argv.slice(2).filter(a => !a.startsWith('--')), on = n => !want.length || want.includes(n); let bad = 0; const fail = m => { bad++; console.log('FAIL  ' + m); }, note = m => console.log('note  ' + m), ok = m => console.log('ok    ' + m);

/* runs in the page: finds filled outlines that can crash the graphics card and are not guarded, see outline() in src/engine/10_core.js:
   100 commands or fewer, not convex, and either crossing themselves or thinner than 2.5 pixels */
const CROSS = `(() => {
  const P = CanvasRenderingContext2D.prototype, bad = window.__cross = {}; let sub = null, n = 0;
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), convex = q => { let s = 0, w = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], c = q[(i + 2) % q.length], v = side(a, b, c); if (Math.abs(v) > 1e-6) { if (s && Math.sign(v) !== s) return false; s = Math.sign(v); w += Math.atan2(v, (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])); } } return Math.abs(w) < 6.4; };
  const crosses = subs => { const S = []; subs.forEach((q, k) => q.forEach((p, i) => S.push([p, q[(i + 1) % q.length], k, i, q.length]))); for (let i = 0; i < S.length; i++) { const [a, b, k, m, L] = S[i], x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]); for (let j = i + 1; j < S.length; j++) { const [c, d, l, o] = S[j]; if (k === l && (o - m === 1 || o - m === L - 1)) continue; if (Math.min(c[0], d[0]) > x1 || Math.max(c[0], d[0]) < x0 || Math.min(c[1], d[1]) > y1 || Math.max(c[1], d[1]) < y0) continue; if (side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6) return true; } } return false; };
  const thin = (subs, m) => { let A = 0, L = 0; for (const c of subs) { let s = 0; c.forEach((p, i) => { const e = c[(i + 1) % c.length]; s += p[0] * e[1] - e[0] * p[1]; L += Math.hypot(e[0] - p[0], e[1] - p[1]); }); A += Math.abs(s); } return A * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) < 2.4 * L; };
  const arc = (x, y, rx, ry, ro, a, b) => { const c = Math.cos(ro || 0), s = Math.sin(ro || 0); for (let i = 0; i <= 12; i++) { const t = a + (b - a) * i / 12, u = Math.cos(t) * rx, v = Math.sin(t) * ry; sub.at(-1).push([x + u * c - v * s, y + u * s + v * c]); } };
  const see = { beginPath() { sub = [[]]; n = -1; }, moveTo(x, y) { sub.push([[x, y]]); }, lineTo(x, y) { if (n < 101) sub.at(-1).push([x, y]); }, quadraticCurveTo(a, b, x, y) { const p = sub.at(-1).at(-1) || [a, b]; for (let i = 1; i < 5; i++) { const t = i / 4, u = 1 - t; sub.at(-1).push([u * u * p[0] + 2 * u * t * a + t * t * x, u * u * p[1] + 2 * u * t * b + t * t * y]); } }, bezierCurveTo(a, b, c, d, x, y) { const p = sub.at(-1).at(-1) || [a, b]; for (let i = 1; i < 7; i++) { const t = i / 6, u = 1 - t; sub.at(-1).push([u ** 3 * p[0] + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * x, u ** 3 * p[1] + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * y]); } }, arc(x, y, r, a, b) { arc(x, y, r, r, 0, a, b); }, ellipse(x, y, r, q, o, a, b) { arc(x, y, r, q, o, a, b); }, rect(x, y, w, h) { sub.push([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); } };
  for (const k in see) { const o = P[k]; P[k] = function (...a) { if (k === 'beginPath' || sub) { see[k](...a); n++; } return o.apply(this, a); }; }
  const fill = P.fill; P.fill = function (...a) { if (sub && n <= 100 && n > 3 && this.canvas.width * this.canvas.height >= 16384) { const q = sub.filter(c => c.length > 2); if (q.length && !q.every(convex) && (thin(q, this.getTransform()) || crosses(q))) { const w = new Error().stack.split('\\n').slice(2, 9).map(s => (s.match(/at (?:Object\\.)?([\\w.$]+) /) || [])[1]).filter(s => s && !/^(Array|forEach|path|fn|compose|draw)/.test(s)).slice(0, 2).join(' in ') || 'an fx() function', b = bad[w] ||= [0, 0]; b[0]++; b[1] = b[1] || window.__T; } } return fill.apply(this, a); };
})()`;
async function draw() {
  const part = async (i, n) => {
    const f = await openFilm({ silent: true, debug: true, size: { width: 640, height: 360 } }); try {
      const r = await f.page.eval(async (i, n, cross) => { eval(cross); FILM.setLevel(4); const bad = {}, D = FILM.duration, st = .1, a = D * i / n, b = D * (i + 1) / n; let c = 0; for (let T = a; T < b; T += st) { window.__T = +T.toFixed(2); try { FILM.draw(T); } catch (e) { const k = e.message + '  ' + (e.stack || '').split('\n').slice(1, 3).map(q => q.trim().split(' ')[1]).join(' < '); (bad[k] ||= []).push(+T.toFixed(2)); } if (++c % 20 === 0) await new Promise(r => setTimeout(r)); } return { c, bad, lost: FILM.run('[...LOST]'), cross: Object.entries(window.__cross) }; }, i, n, CROSS); return { ...r, errors: f.page.errors };
    } finally { await f.close(); }
  }, R = await Promise.all([part(0, 2), part(1, 2)]), all = R.flatMap(r => [...Object.entries(r.bad).map(([k, v]) => `${k}   (${v.length} frames, first ${v[0]} s, last ${v.at(-1)} s)`), ...r.errors, ...(r.lost.length ? [`letters without a drawing, left blank: ${r.lost.join(' ')}   (add them to GLYPH in src/engine/10_core.js)`] : [])]);
  all.length ? all.slice(0, 12).forEach(fail) : ok(`drawing: ${R[0].c + R[1].c} frames without an error`);
  const cross = {}; for (const [k, [n, t]] of R.flatMap(r => r.cross)) { const c = cross[k] ||= [0, t]; c[0] += n; } Object.entries(cross).slice(0, 12).forEach(([k, [n, t]]) => fail(`risky outline without a guard: ${k}, ${n} times, first at ${t} s   (paint it with outline(points), or put safe(x, y) after beginPath(): it can crash the graphics card)`)); if (!Object.keys(cross).length) ok('outlines: none that could crash the graphics card');
}

const BODY = `(() => {
  const out = { miss: [], slide: [], sink: [], jerk: [], hits: HITS.length }, NAME = { [HA]: 'hand A', [HB]: 'hand B', [AA]: 'foot A', [AB]: 'foot B', [EA]: 'elbow A', [EB]: 'elbow B', [KA]: 'knee A', [KB]: 'knee B', [HEAD]: 'head', [NECK]: 'neck', [TA]: 'toes A', [TB]: 'toes B' }, r2 = v => +v.toFixed(2);
  for (const ch of [ZERO, VOID]) {
    for (const e of ch.err) out.miss.push([ch.name, r2(+e[0]), String(e[1]), r2(e[2]), r2(e[3])]);
    const near = t => HITS.some(h => Math.abs(h.t - t) < .14) || ch.cuts.some(c => Math.abs(c - t) < .06) || ch.keys.some(k => k.hit && Math.abs(k.t - t) < .08), sk = t => ch.F.some(f => f.sk && Math.abs(f.t - t) < .5), wall = t => STAGE.onWall.some(w => w[0] === ch && t > w[1] - .1 && t < w[2] + .1);
    /* a foot on the ground must not travel */
    for (const an of [AA, AB]) { let run = null; const end = () => { if (run && run.d > 14 * ch.S && !run.sk) out.slide.push([ch.name, NAME[an], r2(run.t), r2(run.t1), Math.round(run.d)]); run = null; };
      let p = null; for (let i = 0; i < DUR * 60; i++) { const t = i / 60, J = ch.raw(t).J, q = [J[an * 3], J[an * 3 + 1], J[an * 3 + 2]], low = Math.abs(-q[1] - 7.3 * ch.S) < 1.4 * ch.S, moved = p ? Math.hypot(q[0] - p[0], q[2] - p[2]) : 0; if (low && p && p.low && Math.abs(q[1] - p[1]) < 1.6 && moved > .5 && ch.cutBefore(t) < t - .02 && !wall(t)) { run ||= { t, d: 0 }; run.d += moved; run.t1 = t; run.sk ||= sk(t); } else end(); q.low = low; p = q; } end(); }
    /* below the road, outside a crater */
    let deep = null; for (let i = 0; i < DUR * 30; i++) { const t = i / 30, J = ch.raw(t).J; let m = 0, j = 0; for (const n of [HA, HB, AA, AB, TA, TB, HEAD, HIP]) if (J[n * 3 + 1] > m) { m = J[n * 3 + 1]; j = n; } if (m > 5 * ch.S && STAGE.crater(t) < 5) { if (!deep) out.sink.push(deep = [ch.name, NAME[j] || 'hip', r2(t), r2(t), Math.round(m)]); deep[3] = r2(t); deep[4] = Math.max(deep[4], Math.round(m)); } else deep = null; }
    /* sudden change of speed of a joint against the hip, away from every hit and cut */
    let p = null, v0 = null; const L = []; for (let i = 0; i < DUR * 60; i++) { const t = i / 60, J = ch.raw(t).J, c = Float64Array.from(J.slice(0, 57)); if (ch.cutBefore(t) > t - .05) { p = v0 = null; } if (p) { const v = c.map((x, k) => x - p[k]); if (v0) for (const n of [HA, HB, AA, AB, KA, KB, EA, EB, HEAD]) { const q = [0, 1, 2].map(a => v[n * 3 + a] - v[a] - v0[n * 3 + a] + v0[a]), m = Math.hypot(...q); if (m > 26 * ch.S && !near(t)) L.push([m, t, n]); } v0 = v; } p = c; }
    L.sort((a, b) => b[0] - a[0]); const seen = []; for (const e of L) { if (seen.some(s => Math.abs(s - e[1]) < .15)) continue; seen.push(e[1]); out.jerk.push([ch.name, NAME[e[2]], r2(e[1]), Math.round(e[0])]); if (seen.length > 3) break; }
  } return out;
})()`;
async function body() {
  const f = await openFilm({ silent: true, debug: true, size: { width: 640, height: 360 } }); let o; try { o = await f.page.eval(c => FILM.run(c), BODY); if (f.page.errors.length) fail(f.page.errors[0]); } finally { await f.close(); }
  const miss = o.miss.filter(m => m[3] > 6), near = o.miss.filter(m => m[3] > 2 && m[3] <= 6); miss.forEach(m => fail(`${m[0]} ${m[2]} at ${m[1]} s stops ${m[3]} units short of the target: move the fighters closer or change the pose`)); near.forEach(m => note(`${m[0]} ${m[2]} at ${m[1]} s is ${m[3]} units short`)); if (!miss.length) ok(`blows: all ${o.hits} hits reach their target`);
  o.slide.sort((a, b) => b[4] - a[4]).slice(0, 8).forEach(s => note(`${s[0]} ${s[1]} slides ${s[4]} units on the ground, ${s[2]} to ${s[3]} s`)); o.sink.slice(0, 6).forEach(s => note(`${s[0]} ${s[1]} dip ${s[4]} units under the road, ${s[2]} to ${s[3]} s: fine in fog, not in a shot that shows the feet`)); o.jerk.forEach(j => note(`${j[0]} ${j[1]} jerks at ${j[2]} s (${j[3]} units per frame squared) away from any hit or cut`));
}

function sound() {
  let S; try { S = cueSheet(); } catch (e) { return fail('cue sheet: ' + e.message); }
  const { SOUND, blows, sounds } = S, C = SOUND.CUES, ev = json('data/events.json', { hits: [] }), hits = ev.hits.filter(h => h.snd !== 'none'), quiet = hits.filter(h => !C.some(c => Math.abs(c.t - h.t) < .06)); quiet.forEach(h => fail(`hit at ${h.t} s (${h.snd}) has no sound within .06 s`));
  const late = C.filter(c => c.t < 0); late.forEach(c => fail(`cue ${c.id} at ${c.t}`)); if (!quiet.length) ok(`sound: ${C.length} sounds started from ${new Set(C.map(c => c.id)).size} recordings, all ${hits.length} hits have one`);
  const by = {}; blows.forEach(b => (by[[...b[2]].sort().join(' + ')] ||= []).push(b[0])); const twin = Object.entries(by).filter(e => e[1].length > 1); ok(`${blows.length} blows in ${Object.keys(by).length} different recipes`); twin.forEach(([k, t]) => note(`the same layers at ${t.join(', ')} s: ${k}`));
  const n = {}; C.forEach(c => { if (!/^(step|cloth|foot|scuff|rubble_step|water_step)|_loop$/.test(c.id) && c.lv > -24) (n[c.id] ||= []).push(c.t); }); Object.entries(n).filter(e => e[1].length > 7).sort((a, b) => b[1].length - a[1].length).slice(0, 8).forEach(([k, t]) => note(`${k} is heard ${t.length} times`));
  const close = []; for (const t of Object.values(n)) for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] < .4 && t[i] - t[i - 1] > .02) close.push(t); if (close.length) note(`${close.length} times a recording comes back within .4 s: change speed (r), layer or recording so it does not sound like a machine gun`); const idle = Object.keys(sounds).filter(k => !C.some(c => c.id === k)); if (idle.length) note(`${idle.length} recordings of the library are not used` + (process.argv.includes('--unused') || idle.length < 13 ? ': ' + idle.join(' ') : ' (--unused lists them)'));
}
/* the mixing desk really runs: every file loads and a piece of sound comes out */
async function desk() {
  const f = await openFilm({ silent: true, size: { width: 640, height: 360 } }); try {
    const r = await f.page.eval(async () => { const T = FILM.hits[0]?.t ?? 1, B = await FILM.sound.bounce(Math.max(0, T - .2), T + .3), d = B.getChannelData(0); let e = 0; for (const v of d) e += v * v; return { T, failed: FILM.sound.failed, level: 10 * Math.log10(e / d.length + 1e-12) }; });
    (r.failed.length ? fail : ok)(r.failed.length ? 'recordings that do not load: ' + r.failed.join(' ') : 'mixing desk: every recording loads'); (r.level > -60 ? ok : fail)(`the desk plays: ${r.level.toFixed(1)} dB around ${r.T} s`);
  } finally { await f.close(); }
}
const licences = () => { const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'licenses.mjs'), '--check'], { encoding: 'utf8' }); (r.status ? fail : ok)((r.stdout + r.stderr).trim()); };
const t0 = Date.now(); if (on('sound')) sound(); if (on('licences')) licences(); for (const group of [[['body', body], ['sound', desk]], [['draw', draw]]]) for (const j of await Promise.allSettled(group.filter(g => on(g[0])).map(g => g[1]()))) if (j.status === 'rejected') fail(j.reason.message); // two browsers at a time
console.log(`${bad ? bad + ' FAILED' : 'passed'}, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
