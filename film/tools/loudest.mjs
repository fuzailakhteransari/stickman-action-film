// node tools/loudest.mjs 58 62 [.5]     which effects are loudest in each stretch of the film: the way to find what hides a blow.
// Computed from the cue sheet and the recordings, before reverb and compression. Second column: all effects together, in dB.
import path from 'node:path'; import { AUDIO } from './lib/project.mjs'; import { cueSheet } from './lib/cuesheet.mjs'; import { SR, decode, weigh } from './lib/audio.mjs'; import { need, pool } from './lib/run.mjs';
const [a, b, st = 1] = process.argv.slice(2).map(Number); if (!(b > a)) { console.error('node tools/loudest.mjs <from> <to> [step]'); process.exit(2); } need('ffmpeg');
const { SOUND } = cueSheet(); const cues = SOUND.CUES.filter(c => c.e > a && c.s < b), E = {};
await pool(4, [...new Set(cues.map(c => c.id))], async id => { const f = SOUND.ASSETS[id][0], d = await decode(path.join(AUDIO, f)), y = weigh(f.endsWith('.mp3') ? d.x.subarray(.2 * SR) : d.x), c = new Float64Array(y.length + 1); for (let i = 0; i < y.length; i++) c[i + 1] = c[i] + y[i] * y[i]; E[id] = c; });
const env = (c, t) => { if (!c.env) return 0; const p = c.env; if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p.at(-1)[1]; };
for (let t = a; t < b - 1e-6; t += st) {
  const L = []; for (const c of cues) {
    const u = Math.max(t, c.s), v = Math.min(t + st, c.e); if (v <= u) continue; const P = E[c.id], loop = SOUND.ASSETS[c.id][3], n = P.length - 1; let e = 0;
    for (let k = 0; k < 8; k++) { const p = u + (v - u) * k / 8, q = p + (v - u) / 8, m = (p + q) / 2, i = c.off + (p - c.s) * c.mean, j = c.off + (q - c.s) * c.mean, w = loop ? P[Math.min(n, Math.round(loop * SR))] / loop * (j - i) : P[Math.max(0, Math.min(n, Math.round(j * SR)))] - P[Math.max(0, Math.min(n, Math.round(i * SR)))], g = env(c, m) + 20 * Math.log10(Math.max(1e-3, Math.min(1, (m - c.s) / (c.fi || .001), (c.e - m) / (c.fo || .012)))); e += w / c.mean * 10 ** (g / 10); }
    L.push([10 * Math.log10(e * c.gain ** 2 * (c.w ? 2 : 1) / (st * SR) + 1e-12), `${c.id}@${+c.t.toFixed(2)}`]);
  }
  L.sort((p, q) => q[0] - p[0]); console.log(`${t.toFixed(2).padStart(6)} ${(10 * Math.log10(L.reduce((s, q) => s + 10 ** (q[0] / 10), 1e-9))).toFixed(0).padStart(4)} | ${L.slice(0, 7).map(q => `${q[1]} ${q[0].toFixed(0)}`).join(', ')}`);
}
