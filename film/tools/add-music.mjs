// Puts your own music into the film: cuts a part, sets its loudness, stores it so that the page starts it exactly on time. Needs ffmpeg.
//   node tools/add-music.mjs song.mp3 theme --beat 12.31 --at 7.62 --title "Song" --creator "name" --source https://... --license "Licensed: ..."
//   node tools/add-music.mjs song.mp3 --look           only shows where the strong entries of the song are: put them on the blows
//   node tools/add-music.mjs --score 58.3-64.7 drop --beat 58.48 --at 7.62
//                                                     a passage of the score of THE LAST LIMIT for another film (list of passages: references/score.md)
//   node tools/add-music.mjs --remove theme            takes a music file out of the film again (the file itself stays)
// name:     theme is the name of the lane in the cue sheet, lane('theme', ...), and of the file music/theme.mp3
// part:     --from 0 --to 30       part of the recording that is used (seconds)
// place:    --start 0              film second at which this part begins, or
//           --beat 12.31 --at 7.62 the second 12.31 of the recording is heard at film second 7.62
// ends:     --fadein .01 --fade .05    seconds; long fades make swells and endings
// loudness: --loudness -16         loudness of the whole recording in LUFS. -16 is what the score of the film has, so its lanes keep their meaning
// kind:     --alone                this becomes the only music: the score of the film is taken out of data/music.json
//           --kbps 192
// licence:  "Own recording", "CC0 1.0", "CC BY 4.0" (add --changes "cut, mixed"), or "Licensed: <your agreement>"
// One song may be used several times under different names, one part for each scene, with silence in between where the scene needs it.
// Then: lanes in src/film/92_cues.js, node tools/build.mjs, node tools/sound.mjs --balance
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { args, AUDIO, ROOT, json } from './lib/project.mjs'; import { need, run, loudness } from './lib/run.mjs'; import { SR, db, decode, weigh, pass } from './lib/audio.mjs'; import { kind, WHY } from './lib/licence.mjs';
const a = args(['alone', 'look']), [src, name] = a.score ? [null, a._[0]] : a._, stop = m => { console.error(m); process.exit(1); }, help = () => stop(fs.readFileSync(path.join(ROOT, 'tools', 'add-music.mjs'), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
let music = json('data/music.json', {}); const credits = json('data/credits.json', {});
const save = (f, o) => fs.writeFileSync(path.join(ROOT, f), '{\n' + Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n'), licences = () => spawnSync(process.execPath, [path.join(ROOT, 'tools', 'licenses.mjs')], { stdio: 'inherit' });
if (a.remove) { if (!music[a.remove]) stop(`no music called "${a.remove}". There is: ${Object.keys(music).join(', ') || 'none'}`); delete music[a.remove]; save('data/music.json', music); console.log('taken out: ' + a.remove); licences(); process.exit(0); }
if (a.score ? !name : !src || !name && !a.look) help(); if (src && !fs.existsSync(src)) stop('no such file: ' + src); need('ffmpeg');

/* the five parts of the score with the second at which each one starts, mixed into one recording that runs like the film */
const SCORE = { drums: 3.6, low: .3, orchestra: 2, choir: 6.4, synth: .4 };
async function score() {
  const x = new Float32Array(91 * SR * 2); for (const [k, t] of Object.entries(SCORE)) { const f = path.join(AUDIO, 'music', `score_${k}.mp3`); if (!fs.existsSync(f)) stop('the score is not in this project: ' + f); const y = (await decode(f, 2)).x, o = Math.round((t - .2) * SR) * 2; for (let i = .19 * SR * 2; i < y.length && i + o < x.length; i++) if (i + o >= 0) x[i + o] += y[i]; } return { n: x.length / 2, x };
}
if (a.score) { const [p, q] = String(a.score).split('-').map(Number); if (!(q > p) || q > 91) stop('--score needs the passage in seconds, for example --score 58.3-64.7'); a.from = p; a.to = q; Object.assign(a, { license: 'CC BY 4.0', title: 'VocalSet: A Singing Voice Dataset', creator: 'Julia Wilkins, Prem Seetharaman, Alison Wahl and Bryan Pardo', source: 'https://doi.org/10.5281/zenodo.1193957', changes: 're-pitched, layered into a choir, mixed into the score' }); }
const d = a.score ? await score() : await decode(src, 2), sec = d.n / SR, mono = Float64Array.from({ length: d.n }, (_, i) => (d.x[i * 2] + d.x[i * 2 + 1]) / 2);
if (a.look) {
  /* an entry = the half second after it is much louder than the half second before it; exact place = steepest rise of the attack */
  const y = weigh(mono), low = pass(mono, 'lowpass', 160), H = SR / 100, n = Math.floor(d.n / H), e = new Float64Array(n + 1); for (let i = 0; i < n; i++) { let s = 0; for (let j = i * H; j < (i + 1) * H; j++) s += y[j] * y[j] + .5 * low[j] * low[j]; e[i + 1] = e[i] + s; }
  const lv = (i, j) => 10 * Math.log10((e[Math.min(n, j)] - e[Math.max(0, i)]) / Math.max(1, j - i) / H + 1e-9), c = []; for (let i = 5; i < n - 50; i++) { const jump = lv(i, i + 5) - lv(i - 5, i); if (jump > 3) c.push([i, jump * .5 + (lv(i, i + 50) - lv(i - 50, i)) + .12 * (lv(i, i + 50) + 30)]); }
  c.sort((p, q) => q[1] - p[1]); const out = []; for (const q of c) if (!out.some(o => Math.abs(o[0] - q[0]) < 60) && out.push(q) >= 16) break;
  console.log(`${path.basename(src)}  ${sec.toFixed(2)} s, ${(await loudness(src)).lufs} LUFS\nstrongest entries (second of the recording):`); for (const [i, v] of out.sort((p, q) => p[0] - q[0])) { let k = i * H, m = 0; for (let j = Math.max(1, (i - 3) * H); j < (i + 3) * H; j += 8) { let s = 0, t = 0; for (let q = 0; q < 240; q++) { s += Math.abs(mono[j + q] || 0); t += Math.abs(mono[j - 1 - q] || 0); } if (s - t > m) { m = s - t; k = j; } } console.log(`  ${(k / SR).toFixed(3).padStart(8)}  ${'#'.repeat(Math.max(1, Math.round(v / 2)))}`); }
  console.log('put one of them on a blow: --beat <second above> --at <second of the blow in the film>'); process.exit(0);
}
if (!/^[a-z][\w-]*$/i.test(name) || ['music', 'musicFilter', 'ambience', 'master'].includes(name)) stop('Give the music a short name of letters and digits (not music, musicFilter, ambience or master: these lanes exist already).');
const k = kind(a.license); if (!k) stop(`Licence "${a.license || ''}" cannot be used.\n${WHY}`); if (k !== 'own' && !(a.title && a.creator && /^https?:/.test(a.source || ''))) stop('Give --title, --creator and --source (web address where the licence can be read).');

const from = +(a.from || 0), to = Math.min(sec, a.to === undefined ? sec : +a.to), n = Math.round((to - from) * SR); if (!(n > SR / 10)) stop('Less than a tenth of a second left between --from and --to.');
if (a.beat !== undefined && a.at === undefined) stop('--beat needs --at (second in the film).'); if (a.beat !== undefined && (+a.beat < from || +a.beat > to)) stop('--beat lies outside the part between --from and --to.');
const start = +(a.beat !== undefined ? +a.at - (+a.beat - from) : +(a.start || 0)).toFixed(4);
/* loudness is measured over the whole recording, so that several parts of one song keep their relation */
const L = a.score ? { lufs: -16 } : await loudness(src), gain = db(+(a.loudness ?? -16) - L.lufs), i0 = Math.round(from * SR), y = d.x.slice(i0 * 2, (i0 + n) * 2); let peak = 0; for (const v of y) peak = Math.max(peak, Math.abs(v)); const g = Math.min(gain, .9 / peak);
const fi = Math.round(+(a.fadein ?? .01) * SR), fo = Math.round(+(a.fade ?? .05) * SR); for (let i = 0; i < n; i++) { const f = g * Math.min(1, i / Math.max(1, fi)) * Math.min(1, (n - 1 - i) / Math.max(1, fo)); y[i * 2] *= f; y[i * 2 + 1] *= f; }
/* the file starts with .2 s of silence and one click at .05 s: the player finds the click and so removes the decoder's delay exactly */
const lead = Math.round(.2 * SR), z = new Float32Array((lead + n) * 2); z[Math.round(.05 * SR) * 2] = z[Math.round(.05 * SR) * 2 + 1] = .9; z.set(y, lead * 2);
const file = `music/${name}.mp3`, out = path.join(AUDIO, file); fs.mkdirSync(path.dirname(out), { recursive: true });
await run('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', (a.kbps || 192) + 'k', '-map_metadata', '-1', out], { input: Buffer.from(z.buffer) });
if (a.alone) music = {}; music[name] = { file, start, seconds: +(n / SR).toFixed(3) }; save('data/music.json', music);
credits[file] = [{ title: a.title || name, creator: a.creator || 'own', source: a.source || '', license: a.license, ...(a.changes ? { changes: a.changes } : {}), checked: new Date().toISOString().slice(0, 10) }]; if (a.score) for (const [title, source] of [['VSCO 2 Community Edition (Versilian Studios)', 'https://github.com/sgossner/VSCO-2-CE'], ['Versilian Community Sample Library (Versilian Studios)', 'https://github.com/sgossner/VCSL'], ['War Tuba (Karoryfer Samples)', 'https://github.com/sfzinstruments/karoryfer.war-tuba']]) credits[file].push({ title, creator: title.match(/\((.*)\)/)[1], source, license: 'CC0 1.0', changes: 'played as instruments of the score' });
save('data/credits.json', Object.fromEntries(Object.entries(credits).sort(([p], [q]) => p < q ? -1 : 1)));
console.log(`assets/audio/${file}  ${(n / SR).toFixed(2)} s, from film second ${start} to ${(start + n / SR).toFixed(2)}, ${(fs.statSync(out).size / 1024) | 0} KB${g < gain ? `, ${(20 * Math.log10(gain / g)).toFixed(1)} dB quieter than wanted, because the peaks would clip` : ''}
music in this film: ${Object.keys(music).join(', ')}
level: lane('${name}', [[0, 0], ...]) for this file, lane('music', ...) for all of them   then: node tools/build.mjs and node tools/sound.mjs --balance`);
licences();
