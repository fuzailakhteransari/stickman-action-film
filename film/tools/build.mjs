// node tools/build.mjs [--no-packs] [--packs]
// Joins src/ into one page and puts it next to the sounds it uses:  out/<slug>.html, out/assets/audio/, out/LICENSES.txt
//   src/engine/*     the reusable part: figures, camera, world, effects, picture, sound desk, player
//   src/film/*       one film: poses of its own, choreography, stage, moments, shots, lettering, cues
//                    both folders are joined in the order of the numbers in front of the file names
//   data/sounds.json file, length, landing point, loop length and loudness of every recording (written by tools/add-sound.mjs)
//   data/music.json  score stems and the film second at which each one starts
//   data/events.json footsteps found in the finished animation (written by tools/events.mjs, the cue sheet turns them into sound)
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { ROOT, OUT, AUDIO, film } from './lib/project.mjs'; import { source, put, cueSheet, syntax } from './lib/cuesheet.mjs';

const flag = f => process.argv.includes(f), SRC = source(), order = Object.keys(SRC).sort(), src = f => { if (!(f in SRC)) throw new Error('missing source file ' + f); return SRC[f]; };

syntax(SRC);
/* all files share one scope: a second function with the same name would silently replace the first */
const names = {}; for (const f of order) if (f.endsWith('.js')) for (const [, n] of src(f).matchAll(/^(?:async )?(?:function\*?|class|const|let|var) ([\w$]+)/gm)) (names[n] ||= []).push(f);
const twice = Object.entries(names).filter(e => e[1].length > 1); if (twice.length) { console.error('The same name is declared twice, rename one of them:\n  ' + twice.map(([n, f]) => `${n}   in ${f.join(' and ')}`).join('\n  ')); process.exit(1); }

/* what the engine takes from src/film; everything else has a default in 12_slots.js */
const need = ['DUR', 'CREDITS', 'PAINT', 'STORE', 'SCENES', ...'zVis vVis zPow vPow zEye vEye zUlt vUlt zSword vSword zMood vMood'.split(' ')], all = order.filter(f => f.endsWith('.js')).map(src).join('\n');
const gone = need.filter(n => !new RegExp(`(^|[\\s,;])${n}\\s*=[^=]`, 'm').test(all)); if (gone.length) { console.error(`src/film does not say: ${gone.join(', ')}\n  the first five belong in 05_facts.js, the curves of ZERO (z) and VOID (v) in 34_state.js: starter/src/film shows both`); process.exit(1); }

/* run the cue sheet once, without playing anything, to learn which recordings it uses and in which order they are needed */
const { SOUND, sounds, stems, desk } = cueSheet(SRC);
const first = {}; for (const c of SOUND.CUES) first[c.id] = Math.min(first[c.id] ?? 1e9, c.s);
const ids = Object.keys(first).sort((a, b) => first[a] - first[b]), used = Object.fromEntries(ids.map(k => [k, sounds[k]])), files = [...Object.values(stems).map(s => s[0]), ...ids.map(k => sounds[k][0])];
const lost = files.filter(f => !fs.existsSync(path.join(AUDIO, f))); if (lost.length) { console.error('Missing in assets/audio:\n  ' + lost.join('\n  ')); process.exit(1); }

/* sounds: linked instead of copied where the disk allows it */
const TO = path.join(OUT, 'assets', 'audio'), want = new Set(files); let bytes = 0, changed = false;
const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
for (const f of walk(TO)) { const n = path.relative(TO, f).split(path.sep).join('/'); if (!n.startsWith('pack/') && !want.has(n) && n.includes('/')) fs.unlinkSync(f); }
for (const f of files) {
  const from = path.join(AUDIO, f), to = path.join(TO, f), a = fs.statSync(from), b = fs.existsSync(to) && fs.statSync(to); bytes += a.size; if (b && (b.ino && b.ino === a.ino || b.size === a.size && b.mtimeMs >= a.mtimeMs)) continue;
  changed = true; fs.mkdirSync(path.dirname(to), { recursive: true }); if (b) fs.unlinkSync(to); try { fs.linkSync(from, to); } catch { fs.copyFileSync(from, to); }
}

/* packs: a page opened by double click may not read the files next to it, so the same sounds are also stored as scripts */
const PACK = path.join(TO, 'pack'), groups = [[]]; let acc = 0;
for (const f of files) { if (acc > 2.6e6) { groups.push([]); acc = 0; } groups.at(-1).push(f); acc += fs.statSync(path.join(AUDIO, f)).size * (f.endsWith('.wav') ? .6 : 1); }
const packs = groups.map((_, i) => String(i + 1).padStart(2, '0') + '.js'), list = JSON.stringify(groups, null, 1), listFile = path.join(PACK, 'packs.json');
const stale = changed || !fs.existsSync(listFile) || fs.readFileSync(listFile, 'utf8') !== list || packs.some(p => !fs.existsSync(path.join(PACK, p)));
if (!flag('--no-packs') && (stale || flag('--packs'))) {
  fs.rmSync(PACK, { recursive: true, force: true }); fs.mkdirSync(PACK, { recursive: true }); fs.writeFileSync(listFile, list); fs.copyFileSync(path.join(ROOT, 'tools', 'lib', 'build-packs.mjs'), path.join(PACK, 'build-packs.mjs'));
  const r = spawnSync(process.execPath, [path.join(PACK, 'build-packs.mjs')], { stdio: 'inherit' }); if (r.status) process.exit(1);
}

/* the page */
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
SRC['90_sound.js'] = put(put(put(src('90_sound.js'), 'ASSETS', used), 'STEMS', stems), 'PACKS', packs); SRC['91_desk.js'] = desk; SRC['92_cues.js'] = '';
SRC['00_head.html'] = src('00_head.html').replaceAll('/*TITLE*/', esc(film.title)).replaceAll('/*ABOUT*/', esc(film.about)).replaceAll('/*CREDIT*/', esc(film.credit || 'Credits and licences in LICENSES.txt.'));
const DUR = new Function(src('05_facts.js') + '\nreturn DUR;')(), whole = Math.round(DUR); SRC['00_head.html'] = src('00_head.html').replace('/*DUR*/', DUR).replace('/*LENGTH*/', Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0'));
const page = order.map(src).join('');
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, film.slug + '.html'), page);
for (const f of ['LICENSES.txt', 'assets/audio/README.txt']) if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
const idle = Object.keys(sounds).filter(k => !(k in first));
console.log(`out/${film.slug}.html  ${(page.length / 1024) | 0} KB, ${SOUND.CUES.length} sounds started from ${ids.length} recordings + ${Object.keys(stems).length} music files, ${(bytes / 1e6).toFixed(1)} MB${idle.length ? `, ${idle.length} recordings of the library not used` : ''}`);
