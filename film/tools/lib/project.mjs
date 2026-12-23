// where things are; every tool imports this
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
/* a mistake is answered with its message, not with a page of program text. DEBUG=1 shows the way through the tools as well */
process.on('uncaughtException', e => { console.error('ERROR ' + (process.env.DEBUG ? e.stack : e.message)); process.exit(1); });
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), OUT = process.env.FILM_OUT ? path.resolve(process.env.FILM_OUT) : path.join(ROOT, 'out'), AUDIO = path.join(ROOT, 'assets', 'audio');
export const json = (f, none) => { const p = path.join(ROOT, f); if (none !== undefined && !fs.existsSync(p)) return none; return JSON.parse(fs.readFileSync(p, 'utf8')); };
export const film = json('film.json');
/** command line: flags --name value (or --name alone), everything else in _ */
export function args(bools = []) { const o = { _: [] }, a = process.argv.slice(2); for (let i = 0; i < a.length; i++) { if (!a[i].startsWith('--')) { o._.push(a[i]); continue; } const [k, v] = a[i].slice(2).split('='); o[k] = v !== undefined ? v : bools.includes(k) || a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[++i]; } return o; }
/** "3 7.5 10:12:.25" -> list of film seconds */
export const times = list => list.flatMap(s => { if (!s.includes(':')) return [+s]; const [a, b, d = .1] = s.split(':').map(Number), o = []; for (let t = a; t < b + 1e-6; t += d) o.push(+t.toFixed(4)); return o; });
