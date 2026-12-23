// node tools/events.mjs     reads the finished animation and writes data/events.json: every hit, footstep, teleport and cut
// with its film time, strength and place on screen (x -1..1 is the stereo position). Run it after changing the choreography,
// then run tools/build.mjs: the cue sheet turns the footsteps into sound by itself, the rest is there for you to place cues.
import fs from 'node:fs'; import path from 'node:path'; import { openFilm } from './lib/open.mjs'; import { ROOT } from './lib/project.mjs';
const code = `(() => {
  /* a step = a foot that was in the air and touches the ground (or the wall it runs on); v is how fast it came down */
  const footfalls = () => {
    const out = []; for (const ch of [ZERO, VOID]) for (const an of [AA, AB]) {
      let up = false, last = -9; const high = t => { const J = ch.raw(t).J; return (STAGE.onWall.some(w => w[0] === ch && t > w[1] && t < w[2]) ? J[an * 3] - STAGE.tower.x1 : -J[an * 3 + 1]) / ch.S; };
      for (let i = 4; i < DUR * 120; i++) {
        const t = i / 120; if (ch.cutBefore(t) > t - .03) { up = false; continue; } const h = high(t);
        if (h > 15) up = true; else if (up && h < 10.5) { const v = (high(t - 1 / 60) - h) * 60; if (v > 60 && v < 2500 && t - last > .07) { out.push({ t, v, ch }); last = t; } up = false; }
      }
    } return out.sort((a, b) => a.t - b.t);
  };
  const r2 = v => +v.toFixed(2), at = (T, p) => { direct(T); if (!pj(p[0], p[1], p[2])) return [0, 0, 0]; return [r2(clamp((PX - 960) / 960, -1.5, 1.5)), r2((PY - 540) / 402), r2(PS)]; };
  const hip = (c, T) => { const J = c.raw(T).J, i = HIP * 3; return [J[i], J[i + 1], J[i + 2]]; }, who = c => c === ZERO ? 'Z' : 'V', o = {};
  o.hits = HITS.map(h => ({ t: +h.t.toFixed(3), snd: h.snd, pw: h.pw, stop: h.stop, by: who(h.by), limb: h.limb, q: at(h.t, h.at()) }));
  o.falls = footfalls().map(f => ({ t: +f.t.toFixed(3), v: Math.round(f.v), who: who(f.ch), q: at(f.t, hip(f.ch, f.t)) }));
  o.teleports = [ZERO, VOID].flatMap(c => c.keys.filter(k => k.tp).map(k => ({ t: k.t, who: who(c), from: at(k.t - .02, hip(c, k.t - .02)), to: at(k.t + .02, hip(c, k.t + .02)) })));
  o.breaks = SLABS.map(s => ({ t: +s.t.toFixed(3), q: at(s.t, [s.x, -150, 0]) })); o.slow = SLOW; o.lightning = SKYF; o.shots = SHOTS.map(s => [s.t, s.name]); return o;
})()`;
const f = await openFilm({ silent: true, debug: true });
try {
  const o = await f.page.eval(c => window.FILM.run(c), code), file = path.join(ROOT, 'data', 'events.json'); fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{\n' + Object.entries(o).map(([k, v]) => ` ${JSON.stringify(k)}: [\n${v.map(x => '  ' + JSON.stringify(x)).join(',\n')}\n ]`).join(',\n') + '\n}\n'); console.log('data/events.json  ' + Object.entries(o).map(([k, v]) => v.length + ' ' + k).join(', '));
} finally { await f.close(); }
