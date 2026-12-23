// node tools/sound.mjs [out.wav] [--from 0 --to 90] [--music 1 --sfx 1 --amb 1] [--only combat+impact]
// Renders the soundtrack to a WAV file and measures it. Mute parts to hear or measure them alone:
//   --music 0            effects and ambience only        --sfx 0 --amb 0     the score only
//   --only impact        one bus: combat, energy, impact, foley, amb (score off unless --music is given)
// node tools/sound.mjs --balance [--from 0 --to 90]
//   renders music and effects apart and compares them: a table per second, every blow against the music under it, and where the music is silent
import fs from 'node:fs'; import path from 'node:path'; import { args, OUT } from './lib/project.mjs'; import { renderSound } from './lib/soundtrack.mjs'; import { has, loudness, need } from './lib/run.mjs';
const a = args(['balance']); if (a.balance) await balance();
const file = path.resolve(a._[0] || path.join(OUT, 'video', 'sound.wav')), v = (k, d = 1) => a[k] === undefined ? d : +a[k];
await renderSound(file, { from: v('from', 0), to: a.to === undefined ? undefined : +a.to, mix: { music: v('music', a.only ? 0 : 1), sfx: v('sfx'), amb: v('amb') }, only: a.only ? a.only.split('+') : null, jobs: v('jobs', 2), log: console.log });
console.log(file); if (has('ffmpeg')) { const l = await loudness(file); console.log(`loudness ${l.lufs} LUFS (target -14 for YouTube and Instagram), range ${l.range} LU, true peak ${l.peak} dBTP (keep below -1)`); }
process.exit(0);

async function balance() {
  need('ffmpeg'); const { SR, decode, weigh } = await import('./lib/audio.mjs'), { cueSheet } = await import('./lib/cuesheet.mjs'), from = +(a.from || 0), to = a.to === undefined ? undefined : +a.to, F = ['effects', 'music'].map(n => path.join(OUT, 'video', `balance-${n}.wav`));
  await Promise.all([renderSound(F[0], { from, to, mix: { music: 0, sfx: 1, amb: 1 }, jobs: 1 }), renderSound(F[1], { from, to, mix: { music: 1, sfx: 0, amb: 0 }, jobs: 1 })]);
  /* energy per 10 ms, weighed as the ear hears it, both channels together */
  const E = await Promise.all(F.map(async f => { const d = await decode(f, 2), n = Math.floor(d.n / 480), e = new Float64Array(n + 1); for (const c of [0, 1]) { const y = weigh(Float64Array.from({ length: d.n }, (_, i) => d.x[i * 2 + c])); for (let i = 0; i < n; i++) { let s = 0; for (let j = i * 480; j < i * 480 + 480; j++) s += y[j] * y[j]; e[i + 1] += s; } } for (let i = 0; i < n; i++) e[i + 1] += e[i]; return e; }));
  const len = (E[0].length - 1) / 100, lv = (k, t0, t1) => { const i = Math.max(0, Math.round((t0 - from) * 100)), j = Math.min(E[k].length - 1, Math.round((t1 - from) * 100)); return j > i ? 10 * Math.log10((E[k][j] - E[k][i]) / (j - i) / 480 + 1e-9) - .7 : -90; };
  console.log('second  effects  music   difference (effects minus music)'); const over = [], quiet = []; for (let t = from; t < from + len - .5; t++) { const e = lv(0, t, t + 1), m = lv(1, t, t + 1), d = e - m; if (m < -55) quiet.push(t); else if (d < 0) over.push(t); console.log(`${String(t).padStart(5)} ${e.toFixed(0).padStart(8)} ${(m < -55 ? '-' : m.toFixed(0)).padStart(6)}   ${m < -55 ? 'no music' : (d < 0 ? '' : '+') + d.toFixed(0) + '  ' + (d < 0 ? 'm'.repeat(Math.min(30, Math.round(-d))) : '#'.repeat(Math.min(30, Math.round(d))))}`); }
  const B = cueSheet().blows.filter(b => b[0] > from && b[0] < from + len - .2 && b[1] > -14.5).map(([t]) => [t, lv(0, t, t + .12) - lv(1, t - .05, t + .25)]).sort((p, q) => p[1] - q[1]), runs = l => { const o = []; for (const t of l) o.length && o.at(-1)[1] === t ? o.at(-1)[1] = t + 1 : o.push([t, t + 1]); return o.map(([p, q]) => `${p}-${q}`).join(', ') || 'none'; };
  const [e, m] = await Promise.all(F.map(loudness)); console.log(`\neffects and ambience alone ${e.lufs} LUFS, music alone ${m.lufs} LUFS\nseconds without music: ${runs(quiet)}\nseconds with music above the effects: ${runs(over)}   (right in calm or solemn scenes, wrong in a fight)`);
  if (B.length) console.log(`${B.length} blows, weakest against the music: ${B.slice(0, 6).map(([t, d]) => `${t} s ${d < 0 ? '' : '+'}${d.toFixed(1)} dB`).join(', ')}   (aim for +3 or more, +9 for music that shall stay in the background)`);
  for (const f of F) fs.rmSync(f, { force: true }); process.exit(0);
}
