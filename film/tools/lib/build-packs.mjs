// THE LAST LIMIT: makes the script packs that let the page play sound when it is opened by double click.
// Browsers do not let a page opened from disk read neighbouring files, so the same recordings are also stored in pack/01.js, 02.js ...
// Run it after replacing a recording:   node assets/audio/pack/build-packs.mjs
// (A web server or the online page reads the original files directly and does not need the packs.)
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(process.argv[2] || path.join(HERE, '..')), OUT = path.resolve(process.argv[3] || HERE), groups = JSON.parse(fs.readFileSync(path.join(OUT, 'packs.json'), 'utf8'));
const ffmpeg = !spawnSync('ffmpeg', ['-version']).error; let total = 0;
// WAV files are stored as FLAC inside the packs (same samples, about half the size) when ffmpeg is installed
const bytes = f => { const p = path.join(ROOT, f); if (ffmpeg && f.endsWith('.wav')) { const r = spawnSync('ffmpeg', ['-v', 'error', '-i', p, '-c:a', 'flac', '-compression_level', '8', '-map_metadata', '-1', '-f', 'flac', 'pipe:1'], { maxBuffer: 1 << 28 }); if (r.status === 0 && r.stdout.length) return r.stdout; } return fs.readFileSync(p); };
groups.forEach((g, i) => { const o = {}; for (const f of g) o[f] = bytes(f).toString('base64'); const s = 'LAST_LIMIT_PACK(' + JSON.stringify(o) + ');\n'; fs.writeFileSync(path.join(OUT, String(i + 1).padStart(2, '0') + '.js'), s); total += s.length; });
console.log(`${groups.length} packs, ${(total / 1e6).toFixed(1)} MB`);
