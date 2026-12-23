// Makes the video files.
//   node tools/render.mjs wide            16:9, 2560 x 1440, 60 fps  (YouTube keeps far more detail of 1440p than of 1080p)
//   node tools/render.mjs tall            9:16, 1080 x 1920, 60 fps  (Instagram, TikTok, Shorts), framed for the tall picture, not cropped
//   node tools/render.mjs tall --phone    also a copy under 30 MB at 30 fps, small enough to send to a phone
// options: --size 1080|1440|2160 short side   --from 10 --to 20   --jobs 2 browsers at a time   --crf 18   --preset medium
//          --out file.mp4 (from the folder you are in; default out/video/)   --no-sound   --fresh forget finished segments   --max-mb 29 for --phone
// Every frame is drawn at exactly i / 60 s and sent to ffmpeg, however long it takes: a screen recording would drop frames.
// The film is rendered in segments that start at a cut. A finished segment is kept, so after a crash the same command continues.
import fs from 'node:fs'; import path from 'node:path'; import { openFilm, PAGE } from './lib/open.mjs'; import { args, OUT, film } from './lib/project.mjs'; import { need, pipe, run, pool, loudness } from './lib/run.mjs'; import { renderSound } from './lib/soundtrack.mjs';
const a = args(['phone', 'no-sound', 'fresh']), mode = a._[0] || 'wide', tall = mode === 'tall', FPS = 60; if (!['wide', 'tall'].includes(mode)) { console.error('first word: wide or tall'); process.exit(1); } need('ffmpeg', 'ffprobe');
const short = +(a.size || (tall ? 1080 : 1440)), W = tall ? short : short / 9 * 16, H = tall ? short / 9 * 16 : short, jobs = +(a.jobs || 2), DIR = path.join(OUT, 'video'), TMP = path.join(DIR, 'tmp'), t0 = Date.now(), clock = () => ((Date.now() - t0) / 60000).toFixed(1) + ' min';
if (W % 8 || H % 8) { console.error(`${W} x ${H}: both sides must be divisible by 8`); process.exit(1); } fs.mkdirSync(TMP, { recursive: true }); const age = fs.statSync(path.join(OUT, PAGE)).mtimeMs;

/* 1. segments: about 20 s each, cut where the film cuts */
const probe = await openFilm({ silent: true, tall }), info = await probe.page.eval(() => ({ dur: FILM.duration, shots: FILM.shots.map(s => s[0] ?? s.t) })); await probe.close();
const from = Math.round(+(a.from || 0) * FPS), to = Math.round(Math.min(info.dur, +(a.to || info.dur)) * FPS), cuts = [from], count = Math.max(1, Math.round((to - from) / FPS / 20)), starts = info.shots.map(t => Math.ceil(t * FPS - 1e-6));
for (let i = 1; i < count; i++) { const want = from + (to - from) * i / count, c = starts.filter(s => s > cuts.at(-1) + 120 && s < to - 120).sort((x, y) => Math.abs(x - want) - Math.abs(y - want))[0]; if (c) cuts.push(c); } cuts.push(to);
const seg = cuts.slice(0, -1).map((s, i) => ({ s, e: cuts[i + 1], file: path.join(TMP, `${mode}-${W}x${H}-crf${a.crf || 18}-${s}-${cuts[i + 1]}.mp4`) }));

/* 2. picture */
const color = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']; let drawn = 0; const all = to - from; let told = 0;
async function segment({ s, e, file }) {
  if (!a.fresh && fs.existsSync(file) && fs.statSync(file).mtimeMs > age) { drawn += e - s; console.log(`frames ${s}-${e}: already there`); return; }
  const part = file + '.part.mp4', rate = short >= 2160 ? 80 : tall ? 30 : short >= 1440 ? 40 : 24, size = W * H * 1.5;
  const ff = pipe('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', ...color, '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', a.preset || 'medium', '-profile:v', 'high', '-crf', String(a.crf || 18), '-maxrate', rate + 'M', '-bufsize', 2 * rate + 'M', '-g', '120', '-bf', '2', '-x264-params', 'open-gop=0:aq-mode=3', ...color, '-movflags', '+faststart', part]);
  const done = new Promise((ok, no) => { ff.on('error', no); ff.on('close', c => c ? no(new Error('ffmpeg stopped: ' + c)) : ok()); }); done.catch(() => {}); let got = 0;
  /* frames carry their number: a repeated one is dropped, one that arrives early or incomplete is asked for again */
  const onPost = (url, q, r) => { const ch = []; let n = 0; q.on('data', d => { ch.push(d); n += d.length; }); q.on('end', () => { const i = +url.searchParams.get('i'); if (n !== size || i > got) { r.statusCode = 500; return r.end(); } if (i < got) return r.end(); got++; drawn++; let ok = true; for (const c of ch) ok = ff.stdin.write(c); if (drawn > 60 && Date.now() - told > 20000) { told = Date.now(); const left = (Date.now() - t0) / drawn * (all - drawn) / 60000; console.log(`${drawn}/${all} frames, about ${left.toFixed(0)} min left`); } ok ? r.end() : ff.stdin.once('drain', () => r.end()); }); };
  const f = await openFilm({ silent: true, fine: true, yuv: true, lossy: true, tall, grain: tall ? .022 : .03, onPost, args: ['--js-flags=--expose-gc'], size: { width: 640, height: 360 } });
  try {
    const r = await f.page.eval(async (W, H, A, B, FPS) => {
      const bufs = [0, 1, 2].map(() => new Uint8Array(W * H * 1.5)), wait = [null, null, null]; FILM.size(W, H); let bad = 0;
      for (let i = A; i < B; i++) {
        const s = i % 3; if (wait[s]) await wait[s]; if (i % 40 === 0) gc(); // Chrome keeps sent frames until garbage collection: without this it runs out of its 2 GB store after some hundred frames
        for (;;) { // a frame counts only if the graphics card was there from beginning to end
          const n = FILM.lost, gl = FILM.post.gl; if (!gl) throw new Error('the graphics card did not come back'); FILM.draw(i / FPS); if (!FILM.gone && !gl.isContextLost()) { gl.bindFramebuffer(gl.FRAMEBUFFER, FILM.post.yuvT.f); gl.readPixels(0, 0, W / 4, H * 1.5, gl.RGBA, gl.UNSIGNED_BYTE, bufs[s]); const e = gl.getError(); if (!gl.isContextLost() && FILM.lost === n) { bad |= e; break; } }
          do await new Promise(r => setTimeout(r, 200)); while (FILM.gone || FILM.lost === n); FILM.size(W, H);
        }
        const before = wait[(s + 2) % 3];
        wait[s] = (before || Promise.resolve()).then(async () => { const body = new Blob([bufs[s]]); for (let k = 0; ; k++) { try { const q = await fetch('/frame?i=' + (i - A), { method: 'POST', body }); if (q.ok) return; } catch (e) { /* try again */ } if (k > 8) throw new Error('frame ' + i + ' cannot be sent'); await new Promise(r => setTimeout(r, 250)); } });
      }
      await Promise.all(wait); const { gl } = FILM.post; return { bad, w: gl.drawingBufferWidth, h: gl.drawingBufferHeight, lost: FILM.lost };
    }, W, H, s, e, FPS);
    if (r.lost) console.log(`frames ${s}-${e}: the graphics card was lost ${r.lost} times, those frames were drawn again`); if (r.bad || r.w !== W || r.h !== H) throw new Error(`graphics card gave ${r.w} x ${r.h}, error ${r.bad}`); if (f.page.errors.length) throw new Error(f.page.errors[0]); if (got !== e - s) throw new Error(`${got} of ${e - s} frames`);
  } catch (err) { ff.stdin.destroy(); ff.kill(); throw err; } finally { await f.close(); }
  ff.stdin.end(); await done; fs.renameSync(part, file); console.log(`frames ${s}-${e} finished, ${clock()}`);
}
await pool(jobs, seg, segment);

/* 3. sound, joined without encoding the picture again */
const file = path.resolve(a.out || path.join(DIR, `${film.slug}-${tall ? 'reel-' + W + 'x' + H : 'wide-' + H + 'p'}${from || to < info.dur * FPS ? `-${+(from / FPS).toFixed(2)}-${+(to / FPS).toFixed(2)}` : ''}.mp4`)), sound = path.join(DIR, 'sound.wav'), list = path.join(TMP, mode + '.txt'), sec = (to - from) / FPS;
if (!a['no-sound'] && (!fs.existsSync(sound) || fs.statSync(sound).mtimeMs < age)) { console.log('rendering the soundtrack'); await renderSound(sound, { jobs }); }
fs.writeFileSync(list, seg.map(s => `file '${path.basename(s.file)}'`).join('\n'));
await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, ...(a['no-sound'] ? [] : ['-ss', String(from / FPS), '-t', String(sec), '-i', sound, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000']), '-c:v', 'copy', '-t', String(sec), '-movflags', '+faststart', '-metadata', 'title=' + film.title, file]);
if (a.phone) {
  const small = file.replace(/\.mp4$/, '-phone.mp4'), kb = Math.floor(Math.min(6000, +(a['max-mb'] || 29) * 8192 / sec - 175)), log = path.join(TMP, 'pass'), [w, h] = tall ? [1080, 1920] : [1920, 1080];
  const v = ['-vf', `select='not(mod(n,2))',setpts=N/30/TB${W === w ? '' : `,scale=${w}:${h}:flags=lanczos`}`, '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-b:v', kb + 'k', '-maxrate', 3 * kb + 'k', '-bufsize', 4 * kb + 'k', '-g', '60', '-bf', '3', '-x264-params', 'aq-mode=3', ...color, '-r', '30', '-passlogfile', log];
  await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, ...v, '-pass', '1', '-an', '-f', 'null', process.platform === 'win32' ? 'NUL' : '/dev/null']); await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, ...v, '-pass', '2', '-c:a', 'aac', '-b:a', '160k', '-t', String(sec), '-movflags', '+faststart', small]); await check(small, 30);
}
await check(file, FPS); console.log(clock()); process.exit();

/* 4. does the file hold what it should? */
async function check(f, fps) {
  const p = JSON.parse((await run('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,codec_name,width,height,nb_read_packets,duration', '-of', 'json', f])).out), v = p.streams.find(s => s.codec_type === 'video'), s = p.streams.find(s => s.codec_type === 'audio');
  const pts = (await run('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', f])).out.toString().split(/[\s,]+/).filter(Boolean).map(Number).sort((x, y) => x - y); let gaps = 0; for (let i = 1; i < pts.length; i++) if (Math.abs(pts[i] - pts[i - 1] - 1 / fps) > .0012) gaps++;
  const want = Math.round(sec * fps), l = s && await loudness(f), ok = pts.length === want && !gaps;
  console.log(`${ok ? 'OK ' : 'CHECK '}${f}\n   ${v.width} x ${v.height}, ${pts.length} of ${want} frames, ${gaps} uneven gaps, ${(fs.statSync(f).size / 1e6).toFixed(1)} MB${l ? `, sound ${(+s.duration).toFixed(2)} s at ${l.lufs} LUFS, true peak ${l.peak} dBTP` : ''}`); if (!ok) process.exitCode = 1;
}
