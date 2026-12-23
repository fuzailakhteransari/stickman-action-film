// Cuts a recording, measures it and registers it, so the cue sheet can use it. Needs ffmpeg.
//   node tools/add-sound.mjs in.wav combat/punch_new_1 --title "Punch 12" --creator "name" --source https://... --license "CC0 1.0"
// cut:      --from 1.2 --to 1.9    part of the recording (seconds)      --attack .2   start 2 ms before the first sample above this share of the peak
//           --fade .15             fade out length                      --fadein .3   for swells
//           --keep-end             do not trim the inaudible end (needed for risers)
// change:   --hp 90 --lp 9000      cut lows or highs                    --pitch -3    semitones, also changes the speed      --reverse
// kind:     --loop                 seamless loop (the end is cross-faded into the start)       --stereo      --mp3 128 (kbit/s; default is WAV)
// timing:   --landing 0            what the cue time means: 0 = its start (hits), peak = its loudest moment, end = its end (risers), or seconds
// licence:  --changes "text" for CC BY    --license "Own recording"    --license "Licensed: ..."
// The id for the cue sheet is the file name without folder: cue(T, 'punch_new_1', -16). Then run: node tools/build.mjs
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { args, AUDIO, ROOT, json } from './lib/project.mjs'; import { need, run } from './lib/run.mjs'; import { SR, db, decode, pass, loudest, writeWav } from './lib/audio.mjs'; import { kind, WHY } from './lib/licence.mjs';
const a = args(['loop', 'stereo', 'reverse', 'keep-end']), [src, name] = a._, stop = m => { console.error(m); process.exit(1); };
if (!src || !name) stop(fs.readFileSync(path.join(ROOT, 'tools', 'add-sound.mjs'), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
if (!/^(combat|energy|impacts|explosions|foley|transitions|ambience)\/[\w-]+$/.test(name)) stop('Name it folder/file without extension. Folders: combat energy impacts explosions foley transitions ambience (they decide the bus).'); if (!fs.existsSync(src)) stop('no such file: ' + src);
const k = kind(a.license); if (!k) stop(`Licence "${a.license || ''}" cannot be used.\n${WHY}`); if (k !== 'own' && !(a.title && a.creator && /^https?:/.test(a.source || ''))) stop('Give --title, --creator and --source (web address where the licence can be read).'); need('ffmpeg');
const id = path.basename(name), all = json('data/sounds.json', {}), credits = json('data/credits.json', {}); if (all[id] && all[id].file.replace(/\.\w+$/, '') !== name) stop(`"${id}" is already used by ${all[id].file}`);

const ch = a.stereo ? 2 : 1, d = await decode(src, ch); let from = Math.round(+(a.from || 0) * SR), to = Math.min(d.n, a.to ? Math.round(+a.to * SR) : d.n); if (to - from < 480) stop('Less than 10 ms left between --from and --to.');
let X = Array.from({ length: ch }, (_, c) => Float64Array.from({ length: to - from }, (_, i) => d.x[(from + i) * ch + c])); const map = f => { X = X.map(f); }, peak = () => Math.max(...X.map(x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
map(x => { const m = x.reduce((s, v) => s + v, 0) / x.length; return x.map(v => v - m); });
if (a.pitch) { const r = 2 ** (+a.pitch / 12); map(x => Float64Array.from({ length: Math.floor((x.length - 1) / r) }, (_, i) => { const p = i * r, j = Math.floor(p), f = p - j, q = n => x[Math.max(0, Math.min(x.length - 1, j + n))], [y0, y1, y2, y3] = [q(-1), q(0), q(1), q(2)]; return y1 + .5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0))); })); }
if (a.hp) map(x => pass(pass(x, 'highpass', +a.hp), 'highpass', +a.hp)); if (a.lp) map(x => pass(pass(x, 'lowpass', +a.lp), 'lowpass', +a.lp)); if (a.reverse) map(x => x.reverse());
if (a.attack) { const lim = peak() * +a.attack, i = X[0].findIndex((_, i) => X.some(x => Math.abs(x[i]) > lim)); map(x => x.slice(Math.max(0, i - Math.round(.002 * SR)))); }
let loop = 0;
if (a.loop) { const n = X[0].length, q = Math.round(Math.min(2.5, n / SR / 4) * SR); map(x => { const y = x.slice(0, n - q); for (let i = 0; i < q; i++) { const w = i / (q - 1) * Math.PI / 2; y[i] = x[n - q + i] * Math.cos(w) + x[i] * Math.sin(w); } return y; }); loop = +(X[0].length / SR).toFixed(4); }
else {
  if (a.fadein) map(x => { const n = Math.min(x.length, Math.round(+a.fadein * SR)); for (let i = 0; i < n; i++) x[i] *= (i / n) ** 1.4; return x; });
  map(x => { const n = Math.min(x.length, Math.round(+(a.fade || .02) * SR)); for (let i = 0; i < n; i++) x[x.length - n + i] *= Math.cos(i / n * Math.PI / 2) ** 1.6; for (let i = 0; i < 24; i++) x[i] *= i / 24; return x; });
  if (!a['keep-end'] && a.landing !== 'end') { const w = 960, e = []; for (let i = 0; i + w <= X[0].length; i += 240) { let s = 0; for (const x of X) for (let j = i; j < i + w; j++) s += x[j] * x[j]; e.push([i + w, s]); } const m = Math.max(...e.map(q => q[1])), last = e.filter(q => q[1] > m * 1e-5).at(-1)?.[0] || X[0].length, n = Math.min(X[0].length, last + 1200); map(x => { const y = x.slice(0, n); for (let i = 0; i < 1200 && i < n; i++) y[n - 1 - i] *= i / 1200; return y; }); }
}
{ const p = peak(); if (p < 1e-4) stop('This part of the recording is silent.'); map(x => x.map(v => v / p * .92)); }
const n = X[0].length, flat = Float32Array.from({ length: n * ch }, (_, i) => X[i % ch][Math.floor(i / ch)]), mono = Float64Array.from({ length: n }, (_, i) => X.reduce((s, x) => s + x[i], 0) / ch), seconds = +(n / SR).toFixed(3);
const loudAt = (() => { const w = 480; let e = 0, m = 0, at = 0; for (let i = 0; i < n; i++) { e += mono[i] ** 2; if (i >= w) e -= mono[i - w] ** 2; if (e > m) { m = e; at = i - w / 2; } } return Math.max(0, at) / SR; })(), landing = +(a.landing === 'end' ? seconds : a.landing === 'peak' ? loudAt : +(a.landing || 0)).toFixed(4);
const file = name + (a.mp3 ? '.mp3' : '.wav'), out = path.join(AUDIO, file); fs.mkdirSync(path.dirname(out), { recursive: true }); for (const e of ['.wav', '.mp3']) if (name + e !== file && all[id]?.file === name + e) fs.rmSync(path.join(AUDIO, name + e));
/* an MP3 starts with .2 s of silence and one click at .05 s: the player finds the click and so removes the decoder's delay exactly */
if (a.mp3) { const lead = Math.round(.2 * SR), y = new Float32Array((lead + n) * ch); for (let c = 0; c < ch; c++) y[Math.round(.05 * SR) * ch + c] = .9; y.set(flat, lead * ch); await run('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', String(ch), '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', (a.mp3 === true ? 128 : a.mp3) + 'k', '-map_metadata', '-1', out], { input: Buffer.from(y.buffer) }); } else writeWav(out, flat, ch);
all[id] = { file, seconds, landing, loop, loudness: loudest(mono) }; if (credits[all[id].file]) delete credits[all[id].file];
credits[file] = [{ title: a.title || id, creator: a.creator || 'own', source: a.source || '', license: a.license, ...(a.changes ? { changes: a.changes } : {}), checked: new Date().toISOString().slice(0, 10) }];
const save = (f, o) => fs.writeFileSync(path.join(ROOT, f), '{\n' + Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n'); save('data/sounds.json', all); save('data/credits.json', Object.fromEntries(Object.entries(credits).sort(([p], [q]) => p < q ? -1 : 1)));
console.log(`assets/audio/${file}  ${seconds} s, landing at ${landing} s, loudness ${all[id].loudness} dB${loop ? ', loop' : ''}, ${(fs.statSync(out).size / 1024) | 0} KB\nuse it: cue(T, '${id}', -16)   level = loudness it will have in the film`); spawnSync(process.execPath, [path.join(ROOT, 'tools', 'licenses.mjs')], { stdio: 'inherit' });
