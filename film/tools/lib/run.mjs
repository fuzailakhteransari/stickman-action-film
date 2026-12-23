// runs ffmpeg and ffprobe; a clear message instead of ENOENT when they are missing
import { spawn, spawnSync } from 'node:child_process';
const bin = n => process.env[n.toUpperCase()] || n;
export const has = n => !spawnSync(bin(n), ['-version'], { stdio: 'ignore' }).error;
export function need(...names) { for (const n of names) if (!has(n)) { console.error(`${n} is needed for this step. Install FFmpeg (https://ffmpeg.org/download.html) and make sure "${n} -version" works, or set ${n.toUpperCase()} to its full path.`); process.exit(1); } }
/** starts a program; resolves with { out, err } */
export const run = (name, args, { input } = {}) => new Promise((ok, no) => { const p = spawn(bin(name), args, { stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] }), o = [], e = []; p.stdout.on('data', d => o.push(d)); p.stderr.on('data', d => e.push(d)); p.on('error', no); p.on('close', c => { const err = Buffer.concat(e).toString(); c ? no(new Error(`${name} stopped (${c}): ${err.slice(-900)}`)) : ok({ out: Buffer.concat(o), err }); }); if (input) p.stdin.end(input); });
export const pipe = (name, args) => spawn(bin(name), args, { stdio: ['pipe', 'inherit', 'inherit'] });
/** integrated loudness (LUFS), loudness range and true peak (dBTP) of any file with sound */
export async function loudness(file) { const { err } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']), t = err.slice(err.lastIndexOf('Summary')), n = r => +(t.match(r)?.[1] ?? NaN); return { lufs: n(/I:\s+(-?[\d.]+)/), range: n(/LRA:\s+(-?[\d.]+)/), peak: n(/Peak:\s+(-?[\d.]+)/) }; }
/** the same work for many items, at most n at a time */
export async function pool(n, items, fn) { let i = 0; const out = []; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }
