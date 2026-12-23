// Renders the soundtrack offline through the page's own mixing desk, so video files and live page sound the same.
import fs from 'node:fs'; import path from 'node:path'; import { openFilm } from './open.mjs'; import { pool } from './run.mjs';
const SR = 48000;
/** 32-bit float WAV */
const wav = (file, parts) => { const n = parts.reduce((a, p) => a + p.length, 0), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(n, 40); const fd = fs.openSync(file, 'w'); fs.writeSync(fd, h); for (const p of parts) fs.writeSync(fd, p); fs.closeSync(fd); };
/** mix: { music, sfx, amb } slider positions 0..1; only: ['combat', 'impact', 'energy', 'foley', 'amb'] keeps some buses */
export async function renderSound(file, { from = 0, to, mix = { music: 1, sfx: 1, amb: 1 }, only = null, jobs = 2, piece = 30, log = () => {} } = {}) {
  const first = await openFilm({ silent: true, size: { width: 640, height: 360 } }), dur = await first.page.eval(() => FILM.duration); to = Math.min(to ?? dur, dur); await first.close();
  const cuts = []; for (let t = from; t < to - 1e-6; t += piece) cuts.push([t, Math.min(to, t + piece)]);
  const films = [], parts = await pool(jobs, cuts, async ([a, b]) => {
    const f = films.pop() || await openFilm({ silent: true, size: { width: 640, height: 360 } }); // one browser per worker is used again for the next piece
    /* seven seconds of run-up fill the reverbs, and the compressors look LAG seconds ahead: both are cut off again, so the pieces join without a seam */
    const lost = await f.page.eval(async (a, b, mix, only, SR) => {
      const from = Math.max(0, a - 7), LAG = .024, B = await FILM.sound.bounce(from, b + .1, mix, SR, only), o = Math.round((a - from + LAG) * SR), n = Math.round((b - a) * SR), L = B.getChannelData(0), R = B.getChannelData(1), x = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { x[2 * i] = L[o + i]; x[2 * i + 1] = R[o + i]; } await fetch('/save?name=piece', { method: 'POST', body: new Blob([x]) }); return FILM.sound.failed;
    }, a, b, mix, only, SR);
    if (lost.length) throw new Error('recordings that did not load: ' + lost.join(' ')); if (f.page.errors.length) throw new Error(f.page.errors[0]); const p = f.saved.piece; log(`sound ${a}-${b} s`); films.push(f); return p;
  });
  await Promise.all(films.map(f => f.close())); fs.mkdirSync(path.dirname(file), { recursive: true }); wav(file, parts); return file;
}
