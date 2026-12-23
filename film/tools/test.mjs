// node tools/test.mjs [play] [file] [missing] [slow] [phone] [lost]      no name = all of them, one after another (about 3 minutes)
//   play     the page from a web server: start, sync of picture and sound, pause, seeking, speeds, mute, volume sliders, restart, end, timeline
//   file     the same with the page opened by double click (file://)
//   missing  three sounds missing, then all of them: the film must still play and say so
//   slow     8 Mbit/s connection: how long until the film may start, and does every sound arrive in time
//   phone    375x667 with touch: controls must fit; the picture goes to out/phone.png
//   lost     the graphics card is taken away in the middle of the film: the sound must play on and the picture must come back the same
// These run in real time on the real sound output (muted). Keep the computer quiet, at most two browsers at once.
import path from 'node:path'; import { openFilm } from './lib/open.mjs'; import { launch } from './lib/chrome.mjs'; import { OUT } from './lib/project.mjs';
let bad = 0; const ok = (name, good, note = '') => { if (!good) bad++; console.log((good ? 'ok    ' : 'FAIL  ') + name + (note ? '   ' + note : '')); };
const S = {
  state: () => ({ t: FILM.time, h: FILM.sound.on ? FILM.sound.time() : null, on: FILM.sound.on, voices: FILM.sound.voices }),
  tap: () => { const s = FILM.sound, a = s.ac.createAnalyser(); a.fftSize = 8192; window.__meter = a; s.out.connect(a); },
  level: () => { const d = new Float32Array(8192); __meter.getFloatTimeDomainData(d); let e = 0; for (const v of d) e += v * v; return +(10 * Math.log10(e / 8192 + 1e-12)).toFixed(1); }, // of what leaves the mixing desk
  mean: async ms => { let e = 0, n = 0; const t0 = performance.now(), d = new Float32Array(8192); while (performance.now() - t0 < ms) { __meter.getFloatTimeDomainData(d); for (const v of d) e += v * v; n += 8192; await new Promise(r => setTimeout(r, 80)); } return +(10 * Math.log10(e / n + 1e-12)).toFixed(1); }, // one reading can fall into a gap between two hits
  rate: async ms => { const f = () => new Promise(r => requestAnimationFrame(() => r([performance.now(), FILM.time]))), a = await f(); await new Promise(r => setTimeout(r, ms)); const b = await f(); return [(b[1] - a[1]) / (b[0] - a[0]) * 1000, (b[0] - a[0]) / 1000]; },
  set: (id, v, kind) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(kind, { bubbles: true })); }
};
const LONG = { timeout: 120000 };

async function play(from) {
  console.log(from === 'http' ? '--- page from a web server' : '--- page opened as a file');
  const f = await openFilm({ from }), p = f.page, now = () => p.eval(() => performance.now() / 1000), sec = x => x.toFixed(1) + ' s', t0 = await now(), st = () => p.eval(S.state), level = () => p.eval(S.level); let mx = 600; const stir = () => p.move(mx += 7, 300 + mx % 60); // the bar hides itself, a moving pointer brings it back
  try {
    await p.click('#start'); const note = await p.eval(() => document.getElementById('note').textContent); await p.until(() => FILM.sound.on, LONG); ok('starts after a click', true, `page ready after ${sec(t0)}, film runs after ${sec(await now())}, "${note}"`); await p.eval(S.tap);
    const r = await p.eval(() => FILM.track()); ok('all sound files loaded', r && !r.failed.length, `${r?.total} files after ${sec(await now())}`); await p.wait(1500);
    const apart = []; for (let i = 0; i < 9; i++) { const q = await st(); apart.push((q.t - q.h) * 1000); await p.wait(70); } const by = [...apart].sort((x, y) => Math.abs(x) - Math.abs(y)); let a = await st(), l; ok('picture follows sound', Math.abs(by[4]) < 30, `apart ${by[4].toFixed(1)} ms, at worst ${by[8].toFixed(1)}`); // the middle of nine readings: one can fall on a frame that the computer was late with
    await p.key(' '); await p.wait(400); l = await level(); const q = await st(); await p.wait(500); const q2 = await st(); ok('pause stops picture and sound', !q.on && q.t === q2.t && l < -80, `level ${l} dB`);
    await p.key(' '); await p.wait(500); a = await st(); ok('continues where it stopped', a.on && a.t > q.t && a.t < q.t + 1.2, `${q.t.toFixed(2)} to ${a.t.toFixed(2)}`);
    const D = await p.eval(() => FILM.duration); let loud = [-99, 0];
    for (const [u, w] of [[.178, 500], [.651, 400], [.344, 700], [.951, 700], [.033, 500]]) { const x = +(u * D).toFixed(2), w2 = Math.min(w, (D - x) * 600); await p.eval(x => FILM.seek(x), x); await p.wait(w2); a = await st(); l = await level(); const off = [a.t - a.h]; for (let i = 0; i < 4; i++) { await p.wait(15); const q = await st(); if (q.on) off.push(q.t - q.h); } off.sort((x, y) => Math.abs(x) - Math.abs(y)); if (l > loud[0]) loud = [l, x]; ok(`seek to ${x}`, a.on && Math.abs(off[off.length >> 1]) < .04 && a.t > x && a.t < x + w2 / 1000 + .4, `at ${a.t.toFixed(2)}, picture and sound ${(1000 * Math.abs(off[off.length >> 1])).toFixed(0)} ms apart, ${a.voices} voices, level ${l}`); }
    await p.eval(x => FILM.seek(x), D * .1); for (const v of [.5, 2, 1]) { await stir(); await p.eval(S.set, 'speed', String(v), 'change'); await p.wait(350); const [k, d] = await p.eval(S.rate, 1000); a = await st(); ok(`speed ${v}`, Math.abs(k - v) < .06 * v + .03 && Math.abs(a.t - a.h) < .06, `measured ${k.toFixed(3)} over ${d.toFixed(2)} s`); }
    const at = async () => { await p.eval(x => FILM.seek(x), loud[1]); await p.wait(420); return p.eval(S.mean, 500); }; // every measurement at the same place of the film; the meter looks 170 ms back, so a fade needs time to leave its window
    const full = await at(); await p.key('m'); await p.wait(400); l = await level(); ok('mute', l < -80, `${full} to ${l}`); await p.key('m'); const back = await at(); ok('sound back on', Math.abs(back - full) < 6, `${back}`);
    await stir(); await p.click('#levels'); await p.eval(S.set, 'vol-music', 0, 'input'); const noMusic = await at(); await p.eval(S.set, 'vol-sfx', 0, 'input'); const ambOnly = await at(); await p.eval(S.set, 'vol-amb', 0, 'input'); const none = await at(); await p.eval(S.set, 'vol-music', 100, 'input'); const music = await at(); await p.eval(S.set, 'vol-sfx', 100, 'input'); await p.eval(S.set, 'vol-amb', 100, 'input');
    ok('volume sliders', none < -75 && ambOnly <= noMusic + 1 && noMusic <= full + 1, `all ${full}, without music ${noMusic}, ambience only ${ambOnly}, everything off ${none}, music only ${music}`);
    const blow = await p.eval(() => FILM.hits.reduce((m, h) => h.pw > (m?.pw || 0) ? h : m, null)?.t); if (blow !== undefined) { await p.eval(S.set, 'vol-music', 0, 'input'); await p.eval(x => FILM.seek(x), Math.max(0, blow - .12)); await p.wait(150); const fx = await p.eval(S.mean, 500); await p.eval(S.set, 'vol-music', 100, 'input'); ok('effects are heard', fx > -45, `${fx} dB without music at the strongest blow, ${blow} s`); }
    await stir(); await p.click('#restart'); await p.wait(400); a = await st(); ok('restart', a.on && a.t < .9, a.t.toFixed(2));
    await p.eval(x => FILM.seek(x), D - 1); await p.wait(1800); a = await st(); ok('stops at the end', a.t === D && !a.on, `time ${a.t}`); await stir(); await p.click('#play'); await p.wait(400); a = await st(); ok('play again starts over', a.on && a.t < 1, a.t.toFixed(2));
    await stir(); const b = await p.box('#seek'), y = b.y + b.height / 2; await p.move(b.x + 10, y); await p.down(b.x + 10, y); for (let i = 1; i <= 8; i++) await p.mouse('mouseMoved', b.x + 10 + (b.width * .5 - 10) * i / 8, y, { button: 'left', buttons: 1 }); const m = await st(); await p.wait(200); const m2 = await st(); await p.up(b.x + b.width * .5, y); await p.wait(500); a = await st(); ok('dragging the timeline', !m.on && m.t === m2.t && a.on && Math.abs(a.t - D / 2) < Math.max(1, D * .025), `held at ${m.t.toFixed(1)}, went on from there to ${a.t.toFixed(1)}`);
    ok('no page errors', !p.errors.length, p.errors.slice(0, 3).join(' | ')); const gone = await p.eval(() => FILM.lost); ok('graphics card never lost', !gone, gone ? `${gone} times, the picture froze each time` : ''); if (from === 'file') return; const out = p.requests.filter(u => !/^(http:\/\/127\.0\.0\.1|data:|blob:|about:)/.test(u)); ok('nothing loaded from other servers', !out.length, out.slice(0, 3).join(' '));
  } finally { await f.close(); }
}

async function load(name, before, expect) {
  const f = await openFilm({ size: { width: 1100, height: 620 }, before }), p = f.page;
  try {
    const t0 = Date.now(); await p.click('#start'); await p.until(() => FILM.sound.on, LONG); const t1 = Date.now(), part = await p.eval(() => FILM.sound.progress), r = await p.eval(() => FILM.track()), t2 = Date.now();
    const s = await p.eval(() => ({ t: FILM.time, on: FILM.sound.on, late: FILM.sound.CUES.filter(c => c.s < FILM.time && !FILM.sound.buf[c.id]).length, note: document.getElementById('lost').hidden ? '' : document.getElementById('lost').textContent })); await p.wait(600); const later = await p.eval(() => FILM.time);
    ok(name, s.on && later > s.t && expect(r, s), `sound started ${t1 - t0} ms after the click with ${(part * 100).toFixed(0)}% loaded, the rest after ${((t2 - t0) / 1000).toFixed(1)} s, ${r.failed.length} of ${r.total} missing, ${s.late} too late${s.note ? `, page says "${s.note}"` : ''}`);
  } finally { await f.close(); }
}

async function phone() {
  const f = await openFilm({ size: { width: 375, height: 667, mobile: true, scale: 2 } }), p = f.page;
  try {
    await p.tap('#start'); await p.until(() => FILM.sound.on, LONG); await p.eval(() => FILM.seek(FILM.duration * .656)); await p.wait(400); await p.tap([180, 330]); await p.wait(300); await p.eval(() => { document.getElementById('bar').classList.remove('off'); }); await p.tap('#levels'); await p.wait(400);
    const r = await p.eval(() => { const o = e => { const b = e.getBoundingClientRect(); return [e.id, Math.round(b.left), Math.round(b.right), Math.round(b.top), Math.round(b.bottom)]; }; return { w: innerWidth, h: innerHeight, parts: [...document.querySelectorAll('#bar > *, #screen')].filter(e => e.offsetParent !== null).map(o) }; });
    const off = r.parts.filter(q => q[1] < -1 || q[2] > r.w + 1 || q[3] < -1 || q[4] > r.h + 1); const file = path.join(OUT, 'phone.png'); await p.shot(file); ok('phone 375x667', !off.length && !p.errors.length, off.length ? 'outside the screen: ' + JSON.stringify(off) : `${r.parts.length} parts inside, picture in ${file}`);
  } finally { await f.close(); }
}

async function lost() {
  const f = await openFilm({ size: { width: 1100, height: 620 }, lossy: true }), p = f.page, look = T => p.eval(T => { FILM.draw(T); FILM.draw(T); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = 96; c.height = 54; g.drawImage(FILM.post.cv, 0, 0, 96, 54); return [...g.getImageData(0, 0, 96, 54).data]; }, T);
  try {
    const D = await p.eval(() => FILM.duration), at = [.12, .31, .45, .655, .9].map(u => u * D), one = [], two = []; for (const T of at) one.push(await look(T)); await p.click('#start'); await p.until(() => FILM.sound.on, LONG); await p.eval(x => FILM.seek(x), D * .3); await p.wait(500);
    const a = await p.eval(S.state), t0 = Date.now(); await f.browser.send('Browser.crashGpuProcess'); await p.until(() => FILM.lost > 0 && !FILM.gone, { timeout: 15000 }); const back = Date.now() - t0; await p.wait(600); const b = await p.eval(S.state), past = (Date.now() - t0) / 1000;
    ok('sound plays on without the graphics card', b.on && Math.abs(b.h - a.h - past) < .25, `${past.toFixed(2)} s passed, sound moved ${(b.h - a.h).toFixed(2)} s`); ok('picture comes back', b.t > a.t && back < 6000, `after ${back} ms`);
    await p.key(' '); for (const T of at) two.push(await look(T)); const off = one.map((q, i) => q.reduce((s, v, k) => s + Math.abs(v - two[i][k]), 0) / q.length), dark = one.map(q => q.reduce((s, v, k) => k % 4 === 3 ? s : s + v, 0) / q.length); ok('same picture as before', Math.max(...off) < 1.5 && Math.max(...dark) > 4, `mean difference ${off.map(v => v.toFixed(2)).join(' ')} of 255`); ok('no page errors', !p.errors.length, p.errors.slice(0, 3).join(' | '));
  } finally { await f.close(); }
}

const want = process.argv.slice(2), all = !want.length, on = n => all || want.includes(n), wrong = want.filter(n => !['play', 'file', 'missing', 'slow', 'phone', 'lost'].includes(n)); if (wrong.length) { console.error('Unknown test: ' + wrong.join(' ')); process.exit(2); }
const guard = async (n, fn) => { if (!on(n)) return; try { await fn(); } catch (e) { bad++; console.log('FAIL  ' + n + '   ' + e.message.slice(0, 400)); } };
await guard('play', () => play('http')); await guard('file', () => play('file'));
await guard('missing', async () => {
  const names = await (async () => { const f = await openFilm({ silent: true }); try { return await f.page.eval(() => { const s = FILM.sound, i = Object.keys(s.ASSETS); return [i[0], i[i.length >> 1], i[i.length - 1]].map(k => s.ASSETS[k][0]); }); } finally { await f.close(); } })();
  await load('three sounds missing', p => p.block(...names), (r, s) => r.failed.length === 3 && /3 sounds missing/.test(s.note)); await load('all sounds missing', p => p.block('assets/audio'), (r, s) => r.failed.length === r.total && /not found/.test(s.note));
});
await guard('slow', () => load('8 Mbit/s connection', p => p.slow(1e6), (r, s) => !r.failed.length && s.late === 0)); await guard('phone', phone); await guard('lost', lost);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
