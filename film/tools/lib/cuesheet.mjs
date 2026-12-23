// Reads the source and runs the cue sheet without playing anything, so tools can look at every sound the film starts.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { ROOT, json } from './project.mjs';
/** { '10_core.js': text, ... } of src/engine and src/film, without carriage returns, every file ends with a new line */
export function source() { const S = {}; for (const d of ['engine', 'film']) for (const f of fs.readdirSync(path.join(ROOT, 'src', d))) if (/^\d\d_.*\.(js|html)$/.test(f)) { if (S[f]) throw new Error(`${f} exists in src/engine and in src/film`); S[f] = fs.readFileSync(path.join(ROOT, 'src', d, f), 'utf8').replace(/\r\n/g, '\n').replace(/([^\n])$/, '$1\n'); } return S; }
const place = f => `src/${fs.existsSync(path.join(ROOT, 'src', 'film', f)) ? 'film' : 'engine'}/${f}`;
/** stops with file, line and place when a source file has a typing error. The player closes a bracket that the page head opens, so it cannot be read alone */
export function syntax(S = source()) {
  for (const f in S) if (f.endsWith('.js') && f !== '99_player.js') try { new vm.Script(S[f], { filename: 'film-source' }); } catch (e) {
    const [at, line = '', mark = ''] = e.stack.split('\n'), c = Math.max(0, mark.indexOf('^')); throw new Error(`${place(f)}:${at.split(':').pop()}  ${e.message}, near  ${line.slice(Math.max(0, c - 50), c + 30).trim()}`);
  }
}
/** names the source line behind a line of the joined page: too-slow.html:1990:39 becomes src/film/72_shots.js:14 */
let LINES = null; export const where = text => String(text).replace(/[^\s(|]*\.html:(\d+)(?::\d+)?/g, (all, n) => (LINES ||= Object.entries(source()).sort((a, b) => a[0] < b[0] ? -1 : 1).flatMap(([f, t]) => t.split('\n').slice(1).map((_, i) => place(f) + ':' + (i + 1))))[n - 1] || all);
/** fills a slot in the source: a comment NAME, a default value, a comment END */
export const put = (s, name, v) => { const r = new RegExp(`/\\*${name}\\*/.*?/\\*END\\*/`); if (!r.test(s)) throw new Error('no slot ' + name); return s.replace(r, () => JSON.stringify(v)); };
/** SOUND: the sound engine with all cues in it; blows: [second, loudness, [sound names]]; desk: text of desk and cue sheet with the footsteps filled in */
export function cueSheet(S = source()) {
  for (const f of ['90_sound.js', '91_desk.js', '92_cues.js']) if (!S[f]) throw new Error('missing source file ' + f);
  const sounds = {}, stems = {}, falls = json('data/events.json', { falls: [] }).falls.map(f => [f.t, f.who === 'V' ? 1 : 0, +f.q[0].toFixed(2), Math.round(f.v)]);
  for (const [id, s] of Object.entries(json('data/sounds.json', {}))) sounds[id] = [s.file, s.seconds, s.landing, s.loop, s.loudness];
  for (const [id, s] of Object.entries(json('data/music.json', {}))) stems[id] = [s.file, s.start, s.seconds];
  const engine = put(put(put(S['90_sound.js'], 'ASSETS', sounds), 'STEMS', stems), 'PACKS', []), cues = S['92_cues.js'].includes('/*FALLS*/') ? put(S['92_cues.js'], 'FALLS', falls) : S['92_cues.js'], blows = [];
  const spy = 'const blow0__ = DESK.blow; DESK.blow = (t, pan, L, parts, o) => { blows__.push([t, L, parts.map(p => p[0])]); return blow0__(t, pan, L, parts, o); };\n';
  const head = `${engine}\n${S['91_desk.js']}\n${spy}`; let SOUND; try { SOUND = new Function('window', 'location', 'blows__', `${head}${cues}\nreturn SOUND;`)({}, { protocol: 'http:' }, blows); SOUND.sort(); }
  catch (e) { const n = [...(e.stack || '').matchAll(/<anonymous>:(\d+)/g)].map(m => m[1] - 1 - head.split('\n').length).find(n => n > 0); throw new Error(`src/film/92_cues.js${n ? ':' + n : ''}  ${e.message}`); }
  return { SOUND, blows, sounds, stems, desk: S['91_desk.js'] + cues };
}
