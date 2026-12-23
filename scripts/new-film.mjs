#!/usr/bin/env node
// Starts a project of your own from the film in this skill.
//   node scripts/new-film.mjs <folder>                          the finished film THE LAST LIMIT with all sources: to export it, change it or learn from it
//   node scripts/new-film.mjs <folder> --starter                a 12 second fight on the same engine: the shortest way to a new film
//   options: --title "Iron Rain"   --slug iron-rain (file names)   --no-build
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const argv = process.argv.slice(2), val = k => { const i = argv.indexOf('--' + k); return i < 0 ? null : argv[i + 1]; }, has = k => argv.includes('--' + k), stop = m => { console.error(m); process.exit(1); };
const dir = argv.find((a, i) => !a.startsWith('--') && !['--title', '--slug'].includes(argv[i - 1])); if (!dir) stop(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
if (+process.versions.node.split('.')[0] < 22) stop(`Node 22 or newer is needed, this is ${process.version}. https://nodejs.org`);
const FROM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'film'), TO = path.resolve(dir), starter = path.join(FROM, 'starter'); if (fs.existsSync(TO) && fs.readdirSync(TO).length) stop(`${TO} is not empty. Choose a new folder, nothing was changed.`);
fs.cpSync(FROM, TO, { recursive: true, filter: s => { const r = path.relative(FROM, s).split(path.sep); return !['out', 'starter', 'node_modules'].includes(r[0]); } });
if (has('starter')) { fs.rmSync(path.join(TO, 'src', 'film'), { recursive: true }); for (const f of ['data/music.json', 'data/events.json']) fs.rmSync(path.join(TO, f)); fs.cpSync(starter, TO, { recursive: true }); }
const F = path.join(TO, 'film.json'), film = JSON.parse(fs.readFileSync(F, 'utf8')); if (val('title')) film.title = val('title'); if (val('slug') || val('title')) film.slug = (val('slug') || val('title')).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || film.slug; fs.writeFileSync(F, JSON.stringify(film, null, 2) + '\n');
console.log(`${TO}\n   ${film.title}, ${has('starter') ? '12 second starter fight' : '90 second film'}`); spawnSync(process.execPath, [path.join(TO, 'tools', 'licenses.mjs')], { stdio: ['ignore', 'ignore', 'inherit'] }); // the credits carry the title of the film
if (!has('no-build')) { const r = spawnSync(process.execPath, [path.join(TO, 'tools', 'build.mjs')], { stdio: 'inherit' }); if (r.status) process.exit(1); }
if (val('title')) console.log('\nThe title in the picture is drawn: change it in src/film/76_inserts.js (HOOK.title, HOOK.card, HOOK.poster).');
console.log(`\nOpen out/${film.slug}.html with a double click, or go on in that folder:\n   node tools/frames.mjs --shots      see every shot\n   node tools/check.mjs               look for mistakes\n   node tools/render.mjs tall --phone video for Instagram\n   node tools/render.mjs wide         video for YouTube`);
