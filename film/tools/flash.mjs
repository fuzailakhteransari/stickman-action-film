// node tools/flash.mjs [video.mp4 ...]     photosensitive safety: counts large flashes (WCAG 2.3.1, ITU-R BT.1702). No name = every video in out/video.
// A change of brightness by 10 % or more over a quarter of the picture within 50 ms is a transition, two opposite ones are a flash.
// More than 3 flashes in any one second can trigger seizures, and platforms may take the video down. Fights are full of white frames: always measure.
import fs from 'node:fs'; import path from 'node:path'; import { OUT } from './lib/project.mjs'; import { need, run } from './lib/run.mjs'; need('ffmpeg', 'ffprobe');
const dir = path.join(OUT, 'video'), named = process.argv.slice(2).filter(f => !f.startsWith('--')), files = named.length ? named : fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.mp4')).map(f => path.join(dir, f)) : [], missing = files.filter(f => !fs.existsSync(f)); if (!files.length || missing.length) { console.error('No video' + missing.map(f => ' ' + f).join('') + '. node tools/flash.mjs <file>'); process.exit(2); }
let failed = 0; for (const file of files) failed += !await test(file); process.exit(failed ? 1 : 0);

async function test(file) {
const info = JSON.parse((await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate', '-of', 'json', file])).out).streams[0], [fa, fb] = info.avg_frame_rate.split('/').map(Number), fps = fa / fb, tall = info.height > info.width, W = tall ? 22 : 40, H = tall ? 40 : 22, P = W * H;
const { out } = await run('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:v:0', '-vf', `scale=${W}:${H}:flags=area`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1']), n = Math.floor(out.length / (P * 3)); if (n < fps / 2) { console.error('Too few frames read: test NOT done'); process.exit(2); }
const lin = Float64Array.from({ length: 256 }, (_, i) => i / 255 <= .04045 ? i / 255 / 12.92 : ((i / 255 + .055) / 1.055) ** 2.4), near = Math.max(1, Math.round(.05 * fps)), up = new Float64Array(n + near), dn = new Float64Array(n + near);
for (let p = 0; p < P; p++) { // every place in the picture on its own: turning points at least 10 % apart, the darker state below 80 %
  let lo = null, hi = 0, d = 0; for (let f = 0; f < n; f++) { const b = (f * P + p) * 3, v = .2126 * lin[out[b]] + .7152 * lin[out[b + 1]] + .0722 * lin[out[b + 2]]; if (lo === null) { lo = hi = v; continue; }
    if (d === 0) { hi = Math.max(hi, v); lo = Math.min(lo, v); if (hi - lo >= .1 && lo < .8) { d = v === hi ? 1 : -1; (d > 0 ? up : dn)[f]++; lo = hi = v; } }
    else if (d > 0) { if (v > hi) hi = v; else if (hi - v >= .1 && v < .8) { d = -1; dn[f]++; lo = v; } } else { if (v < lo) lo = v; else if (v - lo >= .1 && lo < .8) { d = 1; up[f]++; hi = v; } } }
}
for (let f = 0; f < n; f++) { const d = up[f] - dn[f]; up[f] = Math.max(0, d); dn[f] = Math.max(0, -d); } // a bright shape that moves lights one place and darkens another: only the net change counts
const E = []; for (const [arr, k] of [[up, '+'], [dn, '-']]) { const s = f => { let e = 0; for (let i = 0; i < near; i++) e += arr[f + i] || 0; return e / P; }; for (let f = 0; f < n;) { if (s(f) < .25) { f++; continue; } let m = f; for (let i = f; i < f + near; i++) if (arr[i] > arr[m]) m = i; E.push([m, k, Math.min(1, s(f))]); f += near; } } // windows never merge, so two flashes close together count as two; repeats of one direction are dropped below
E.sort((a, b) => a[0] - b[0]); let worst = [0, 0]; E.forEach((q, i) => { let c = 0, last = ''; for (let k = i; k < E.length && E[k][0] < q[0] + fps; k++) if (E[k][1] !== last) { c++; last = E[k][1]; } if (c > worst[0]) worst = [c, q[0]]; }); // every second is counted on its own, up and down in turn
const flashes = Math.floor(worst[0] / 2), good = flashes <= 3; console.log(`${path.basename(file)}: ${n} frames, ${E.length} large brightness changes. Most in one second: ${flashes} flashes, from ${(worst[1] / fps).toFixed(2)} s (limit 3) ${good ? 'passed' : 'FAILED: darken or lengthen the white frames there'}`);
if (process.argv.includes('--list')) console.log(E.map(q => `${(q[0] / fps).toFixed(2)}${q[1]}${(100 * q[2]).toFixed(0)}%`).join(' ')); return good;
}
