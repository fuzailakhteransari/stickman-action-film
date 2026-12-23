// Contact sheets: the fastest way to see what the film looks like.
//   node tools/frames.mjs 3.9 6.4 10:12:.25          these film seconds (a:b:step = a range)
//   node tools/frames.mjs --shots [--first 20 --last 40]  two frames of every shot (or of shot 20 to 40)
// options: --tall (9:16)  --out sheet.png  --cols 6  --width 420  --full (no crop of the cinema bars)
import fs from 'node:fs'; import path from 'node:path'; import { openFilm } from './lib/open.mjs'; import { args, times, OUT } from './lib/project.mjs';
const a = args(['tall', 'shots', 'full']), f = await openFilm({ silent: true, tall: !!a.tall });
try {
  let T = times(a._), names = []; const [shots, DUR] = await f.page.eval(() => [FILM.shots.map(s => [s.t, s.name]), FILM.duration]);
  if (a.shots) for (let i = +(a.first || 0); i < Math.min(+(a.last || 1e9) + 1, shots.length - 1); i++) for (const u of [.34, .82]) { T.push(shots[i][0] + (Math.min(shots[i + 1][0], DUR) - shots[i][0]) * u); names.push(i + ' ' + shots[i][1]); }
  if (!T.length) T = times([`0:${DUR - .05}:${DUR / 20}`]);
  const cols = Math.min(+(a.cols || (a.tall ? 12 : 6)), T.length), width = +(a.width || (a.tall ? 158 : 420)), out = path.resolve(a.out || path.join(OUT, 'sheet.png')), kind = /\.jpe?g$/i.test(out) ? 'image/jpeg' : 'image/png';
  const bad = await f.page.eval(async (T, names, cols, w, tall, full, kind) => {
    const h = Math.round(tall ? w * 16 / 9 : w * (full ? 1080 : 804) / 1920), sheet = document.createElement('canvas'), bad = []; sheet.width = cols * (w + 2); sheet.height = Math.ceil(T.length / cols) * (h + 2);
    const g = sheet.getContext('2d', { willReadFrequently: true }), size = tall ? [[540, 960], [1080, 1920]] : [[1280, 720], [1920, 1080]]; FILM.size(...size[w > 640 ? 1 : 0]); g.imageSmoothingQuality = 'high'; // a sheet on the graphics card would be lost under memory pressure
    for (let i = 0; i < T.length; i++) {
      try { FILM.draw(T[i]); } catch (e) { bad.push(T[i].toFixed(3) + ' ' + e.message); }
      const s = document.querySelector('#screen'), k = s.height / 1080, x = i % cols * (w + 2), y = Math.floor(i / cols) * (h + 2); tall || full ? g.drawImage(s, x, y, w, h) : g.drawImage(s, 0, 138 * k, s.width, 804 * k, x, y, w, h);
      g.font = '13px sans-serif'; g.fillStyle = 'rgba(0,0,0,.6)'; const t = T[i].toFixed(2) + (names[i] ? '  ' + names[i] : ''); g.fillRect(x, y, g.measureText(t).width + 9, 18); g.fillStyle = '#ffe14a'; g.fillText(t, x + 5, y + 13); if (i % 12 === 11) await new Promise(r => setTimeout(r));
    }
    const b = await new Promise(r => sheet.toBlob(r, kind, .9)); await fetch('/save?name=sheet', { method: 'POST', body: b }); return bad;
  }, T, names, cols, width, !!a.tall, !!a.full, kind);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, f.saved.sheet); console.log(`${T.length} frames: ${out}`); if (bad.length) console.log('drawing errors:\n' + bad.slice(0, 8).join('\n')); if (f.page.errors.length) console.log('page errors:\n' + f.page.errors.slice(0, 5).join('\n'));
} finally { await f.close(); }
