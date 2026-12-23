// opens the built film in a test browser: const f = await openFilm({ tall: true, silent: true }); await f.page.eval(...); await f.close()
import fs from 'node:fs'; import path from 'node:path'; import { launch } from './chrome.mjs'; import { serve } from './serve.mjs'; import { OUT, ROOT, film } from './project.mjs'; import { where } from './cuesheet.mjs';
export const PAGE = film.slug + '.html';
/* looking at an old page after a change, or after a build that failed, only misleads. Asked once, when a tool starts: you may go on writing while a video renders */
const built = path.join(OUT, PAGE), late = fs.existsSync(built) ? ['engine', 'film'].flatMap(d => fs.readdirSync(path.join(ROOT, 'src', d)).map(f => `src/${d}/${f}`)).find(f => fs.statSync(path.join(ROOT, f)).mtimeMs > fs.statSync(built).mtimeMs) : null;
/** options: tall, fine, silent, debug, yuv, grain go to the page (see FORMAT in src/engine/10_core.js); size { width, height, mobile }; browser: reuse one; from: 'http' or 'file' */
export async function openFilm({ size, browser, from = 'http', args, onPost, ready = true, before, out = OUT, lossy = false, ...options } = {}) {
  if (!fs.existsSync(path.join(out, PAGE))) throw new Error('Nothing built yet. Run: node tools/build.mjs'); if (late && out === OUT) throw new Error(`${late} has changed since the page was built. Run: node tools/build.mjs`);
  const srv = from === 'file' && !onPost ? null : await serve(out, { onPost }), br = browser || await launch({ args });
  try {
    const page = await br.newPage(size); page.name = where; await page.before('window.FILM_OPTIONS = ' + JSON.stringify(options)); if (before) await before(page);
    await page.goto(from === 'file' ? 'file:///' + encodeURI(path.join(out, PAGE).split(path.sep).join('/')).replace(/^\/+/, '') : srv.url + encodeURIComponent(PAGE)); if (ready) await page.until(() => !!window.FILM, { strict: true }).catch(e => { throw page.errors.length ? new Error('the film does not start: ' + page.errors[0]) : e; }); // a script error in the film is reported after 2.5 s
    return { page, browser: br, srv, saved: srv?.saved, close: async () => { let n = 0; try { n = await Promise.race([page.eval(() => window.FILM?.lost || 0), new Promise(r => setTimeout(r, 1500))]); } catch { /* page already gone */ } if (n && !lossy) console.log(`NOTE  the graphics card was lost ${n} time${n > 1 ? 's' : ''} during this run, pictures may be missing: run it again`); if (!browser) await br.close(); srv?.close(); } };
  } catch (e) { if (!browser) await br.close(); srv?.close(); throw e; }
}
