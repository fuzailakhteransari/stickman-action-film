/* =====================================================================
   9. SOUND ENGINE
   Real recordings (assets/audio, credits in LICENSES.txt) on separate buses:
   music stems, combat, energy, impact, foley, ambience, then one master.
   Everything is a function of film time, so pause, seek, restart and speed changes always land in the right place.
   To swap a recording: replace its file in assets/audio (same name) or edit its line in ASSETS. Picture code never changes.
   ===================================================================== */
const SOUND = (() => {
  const LAG = .024; // the three compressors in a row look this far ahead
  const BASE = 'assets/audio/', LOCAL = location.protocol === 'file:';
  /* name: [file, seconds, landing point inside the file, loop length (0 = no loop), measured loudness dB]; a replaced file is measured again when it loads */
  const ASSETS = /*ASSETS*/{}/*END*/, STEMS = /*STEMS*/{}/*END*/, PACKS = /*PACKS*/[]/*END*/;
  const db = d => 10 ** (d / 20), lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const curve = (p, T) => { if (T <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (T < p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (T - a[0]) / (b[0] - a[0]); } return p[p.length - 1][1]; };

  /* ---------- cue sheet store: section 9b fills these ---------- */
  const CUES = [], DUCKS = [], GAPS = [], LANES = { music: [[0, 0]], musicFilter: [[0, 20000]], ambience: [[0, 0]], master: [[0, 0]] }; // a film writes only the curves it needs
  /** one sound: t film time at which its landing point is heard, id asset, lv loudness in dB, o options:
      pan -1..1 or [from, to], w width (played twice, left and right), r speed, bend [from, to] speed, bus, city / hall / deep reverb sends dB, echo send dB,
      lp / hp filter Hz or [[t, Hz]...], dec extra decay in dB per second once it has landed (after hold seconds), len film seconds, skip seconds into the file, fi / fo fades, env [[film time, dB]...] */
  const cue = (t, id, lv, o) => { CUES.push(Object.assign({ t, id, lv }, o)); };
  /** music steps back: dB, for hold seconds, then recovers over rel seconds */
  const duck = (t, dB, hold = .1, rel = .5, amb = .5) => { DUCKS.push([t, dB, hold, rel, amb]); };
  /** short vacuum before a heavy blow: everything but the blow itself drops by dB for len seconds */
  const gap = (t, dB, len) => { GAPS.push([t - len, t - .004, dB]); };
  /** a curve over film time for all music, the filter of the music, the ambience, the whole film, or one stem. A typing error stops the build */
  const lane = (name, pts) => {
    if (!(name in LANES || name in STEMS)) throw new Error(`lane '${name}' does not exist, use ${[...new Set([...Object.keys(LANES), ...Object.keys(STEMS)])].join(', ')}`);
    if (!pts.length || pts.some((p, i) => p.length < 2 || !p.every(Number.isFinite) || i && p[0] < pts[i - 1][0])) throw new Error(`lane '${name}': every entry is [second, value], and the seconds have to rise`); LANES[name] = pts;
  };
  const BUS = { combat: 'combat', energy: 'energy', impacts: 'impact', explosions: 'impact', foley: 'foley', transitions: 'energy', ambience: 'amb' };

  /* ---------- files ---------- */
  const buf = {}, failed = [], missing = new Set(); let total = 0, done = 0;
  /** Compressed files carry one click .15 s before their first sample: finding it removes every decoder's own delay. */
  function startOf(b) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .35 | 0); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > .35) return (i + .15 * b.sampleRate) / b.sampleRate; return 0; }
  const decode = (ac, bytes) => new Promise((ok, no) => { const p = ac.decodeAudioData(bytes, ok, no); if (p && p.catch) p.catch(no); });
  function script(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.append(s); }); }
  const packed = {}; window.LAST_LIMIT_PACK = o => Object.assign(packed, o); // double-clicked file: browsers forbid reading neighbours, so the same files also come as script packs
  const unpack = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const fileOf = id => (STEMS[id] || ASSETS[id])[0], idOf = {}; for (const k in STEMS) idOf[STEMS[k][0]] = k; for (const k in ASSETS) idOf[ASSETS[k][0]] = k;
  /** Loudness the ear gets: loudest tenth of a second, K-weighted (plain level less 5 dB for pure sub bass). */
  function loudness(b, s0) {
    const d = b.getChannelData(0), R = b.sampleRate, n = R / 10 | 0, i0 = s0 * R | 0; let e = 0, f = 0, m = 0, l = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0; const K = new Float32Array(d.length);
    const k = Math.tan(Math.PI * 1681.97 / R), a0 = 1 + k / .70718 + k * k, B0 = (1.58486 + 1.25872 * k / .70718 + k * k) / a0, B1 = 2 * (k * k - 1.58486) / a0, B2 = (1.58486 - 1.25872 * k / .70718 + k * k) / a0, A1 = 2 * (k * k - 1) / a0, A2 = (1 - k / .70718 + k * k) / a0, h = Math.tan(Math.PI * 38.1355 / R), c0 = 1 + h / .50033 + h * h, C1 = 2 * (h * h - 1) / c0, C2 = (1 - h / .50033 + h * h) / c0;
    for (let i = i0; i < d.length; i++) { const x = d[i], y = B0 * x + B1 * x1 + B2 * x2 - A1 * y1 - A2 * y2, z = y - 2 * y1 + y2 - C1 * z1 - C2 * z2; x2 = x1; x1 = x; y2 = y1; y1 = y; z2 = z1; z1 = z; K[i] = z; e += z * z; f += x * x; const j = i - n; if (j >= i0) { e -= K[j] * K[j]; f -= d[j] * d[j]; } if (e > m) m = e; if (f > l) l = f; }
    return Math.max(10 * Math.log10(m / n + 1e-12), 10 * Math.log10(l / n + 1e-12) - 5);
  }
  /** Loads every file, earliest scene first. dec: any audio context, used only for decoding. */
  let loading = null;
  function load(dec, onStep) {
    if (loading) return loading; const first = {}; for (const c of CUES) first[c.id] = Math.min(first[c.id] ?? 1e9, c.s);
    const ids = [...Object.keys(STEMS), ...Object.keys(ASSETS).filter(k => k in first).sort((a, b) => first[a] - first[b])]; total = ids.length;
    const keep = (id, b) => { const s0 = fileOf(id).endsWith('mp3') ? startOf(b) : 0, a = ASSETS[id], sec = b.duration - s0; if (a && Math.abs(sec - a[1]) > .09) { a[1] = sec; a[2] = Math.min(a[2], sec * .9); a[3] = Math.min(a[3], sec); a[4] = loudness(b, s0); for (const c of CUES) if (c.id === id) times(c); } buf[id] = { b, s0 }; }, step = () => { done++; if (onStep) onStep(done, total); };
    const lost = id => { failed.push(id); if (ASSETS[id]) buf[id] = { b: standIn(dec, id), s0: 0, synth: true }; };
    const one = async id => { try { const r = await fetch(BASE + fileOf(id)); if (!r.ok) throw new Error(r.status); keep(id, await decode(dec, await r.arrayBuffer())); } catch (e) { lost(id); } step(); };
    const web = async () => { let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < ids.length) await one(ids[i++]); })); };
    const disk = async () => { for (const p of PACKS) { try { await script(BASE + 'pack/' + p); } catch (e) { /* its files get stand-ins below */ } await Promise.all(Object.keys(packed).map(async n => { const id = idOf[n], s = packed[n]; delete packed[n]; if (!ids.includes(id)) return; try { keep(id, await decode(dec, unpack(s))); } catch (e) { lost(id); } step(); })); } for (const id of ids) if (!buf[id] && !failed.includes(id)) { lost(id); step(); } };
    return loading = (LOCAL ? disk() : web()).then(() => ({ total, failed }));
  }
  /** True once every file still on its way will, at the speed seen so far, arrive before the film needs it. */
  function inTime(seconds) { if (!total || !done || Object.keys(STEMS).some(k => !buf[k] && !failed.includes(k))) return false; const pace = seconds / done; let n = 0; for (const c of CUES) if (!buf[c.id] && !failed.includes(c.id) && !missing.has(c.id)) { missing.add(c.id); if (++n * pace > c.s - 2.5) { missing.clear(); return false; } } missing.clear(); return true; }

  /* ---------- PROCEDURAL STAND-IN: used only when a recording cannot be loaded ---------- */
  function standIn(ac, id) {
    const [, sec, land, loop] = ASSETS[id], R = ac.sampleRate, n = Math.max(64, Math.round(sec * R)), b = ac.createBuffer(1, n, R), d = b.getChannelData(0); let q = 7; for (const c of id) q = (q * 31 + c.charCodeAt(0)) % 2147483647; const rnd = () => (q = q * 48271 % 2147483647) / 1073741823.5 - 1;
    const kind = /loop/.test(id) ? 'bed' : /whoosh|swing|rush|whip|flyby|suck|rise|riser|charge|implosion/.test(id) ? 'swell' : /clash|ring|anvil|glass|bowl|bang/.test(id) ? 'metal' : /arc|spark|crack|bone|tick|snap/.test(id) ? 'crackle' : /boom|sub|blast|thunder|tail|tectonic|drum/.test(id) ? 'boom' : 'thud'; let a = 0, s = 0, ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / R, w = rnd(); let v;
      if (kind === 'bed') { a += (w - a) * .02; s += (a - s) * .05; v = s * 9 * (.8 + .2 * Math.sin(t * 6.283 / loop * 3)); }
      else if (kind === 'swell') { const e = Math.exp(-(((t - land) / (sec * .16)) ** 2)); a += (w - a) * (.03 + .3 * e); v = a * e * 2; }
      else if (kind === 'metal') { v = 0; for (let k = 0; k < 7; k++) v += Math.sin(t * 6283 * (1.1 + k * 1.37 + k * k * .11)) * Math.exp(-t * (5 + k * 3)); v = v * .25 + w * Math.exp(-t * 90) * .6; }
      else if (kind === 'crackle') { if (Math.abs(w) > .985) s = w; s *= .86; v = s * Math.exp(-t * 2.4 / sec); }
      else if (kind === 'boom') { ph += 6.283 * (34 + 70 * Math.exp(-t * 9)) / R; a += (w - a) * (.02 + .2 * Math.exp(-t * 14)); v = (Math.sin(ph) * .7 + a * 1.6) * Math.exp(-t * 4 / sec); }
      else { ph += 6.283 * (60 + 120 * Math.exp(-t * 30)) / R; a += (w - a) * .22; v = (Math.sin(ph) * .8 + a * Math.exp(-t * 40)) * Math.exp(-t * 11); }
      d[i] = Math.tanh(v) * .9;
    }
    return b;
  }

  /* ---------- the desk: buses, reverbs, sidechain, master ---------- */
  /** Room response: early slaps from the walls, then a tail that darkens as it fades. */
  function room(ac, sec, dark, slaps, slow, level) {
    const R = ac.sampleRate, n = sec * R | 0, b = ac.createBuffer(2, n, R); let q = 911; const rnd = () => (q = q * 48271 % 2147483647) / 1073741823.5 - 1;
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / R, k = dark * Math.exp(-t * 2.2 / sec) + .02; y += (rnd() - y) * k; z += (y - z) * k; d[i] = z * Math.exp(-6.9 * t / sec) * (1 - Math.exp(-t / slow)) / Math.sqrt(k); } for (const [t, g, side] of slaps) { const o = t * R | 0, a = g * (side === c ? 1 : .45); let l = 0; for (let i = 0; i < 260; i++) { l += (rnd() - l) * .5; d[o + i + c * 9] += l * a * (1 - i / 260); } } }
    let e = 0; for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) e += v * v; e = db(level) / Math.sqrt(e / 2); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= e; } return b;
  }
  function desk(ac, dest) {
    const G = v => { const n = ac.createGain(); n.gain.value = v; return n; }, F = (type, f, g = 0, q = .7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = g; n.Q.value = q; return n; };
    const C = (th, ra, at, re, kn) => { const n = ac.createDynamicsCompressor(); n.threshold.value = th; n.ratio.value = ra; n.attack.value = at; n.release.value = re; n.knee.value = kn; const m = G(db(.6 * (th - th / ra))); n.connect(m); return { in: n, out: m }; }; // the gain cancels the browser's automatic make-up
    const wire = (...a) => { for (let i = 1; i < a.length; i++) (a[i - 1].out || a[i - 1]).connect(a[i].in || a[i]); return a[0]; };
    const D = { ac, G, F, bus: {}, vol: {} };
    /* master: gentle glue, limiter, then a soft ceiling at -1 dB that can never clip */
    const master = D.master = G(1), gate = D.gate = G(0), ceil = ac.createWaveShaper(), cv = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i - 2048) / 2048 * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .145 * Math.tanh((a - .7) / .145)); } ceil.curve = cv; ceil.oversample = '4x';
    wire(gate, D.trim = G(1), F('highpass', 29), C(-9, 1.6, .025, .2, 0), C(-2.6, 20, .001, .08, 0), G(.5), ceil, master, dest); // the shaper reads -1..1 as -2..2
    const sfx = D.vol.sfx = G(1), amb = D.vol.amb = G(1), mus = D.vol.music = G(1); sfx.connect(gate); amb.connect(gate); mus.connect(gate);
    /* music: stems, each with its own share of the sidechain, one filter, one level lane */
    const mf = D.musicFilter = F('lowpass', 20000), ml = D.musicLevel = G(1); wire(mf, ml, mus); D.stem = {}; for (const k in STEMS) { const g = G(1); g.connect(mf); D.stem[k] = g; }
    /* effects */
    D.bus.combat = G(1); wire(D.bus.combat, C(-5, 2, .008, .08, 0), sfx); D.bus.energy = G(1); wire(D.bus.energy, C(-8, 2.2, .008, .12, 0), sfx); D.bus.impact = G(1); wire(D.bus.impact, C(-4, 2, .016, .16, 0), sfx); D.bus.foley = G(1); wire(D.bus.foley, F('highpass', 55), sfx); D.bus.amb = G(1); D.ambLevel = G(1); wire(D.bus.amb, D.ambLevel, amb);
    /* sends */
    const rooms = [], verb = (ir, pre, hp, lp) => { const s = G(1), d = ac.createDelay(.2), out = F('lowpass', lp); let c; d.delayTime.value = pre; wire(s, F('highpass', hp), d); out.connect(sfx); const fresh = () => { if (c) { d.disconnect(); c.disconnect(); } c = ac.createConvolver(); c.normalize = false; c.buffer = ir; wire(d, c, out); }; fresh(); rooms.push(fresh); return s; };
    D.city = verb(room(ac, 1.9, .55, [[.043, .5, 0], [.071, .42, 1], [.118, .36, 0], [.176, .3, 1], [.262, .24, 0], [.371, .18, 1], [.52, .13, 0], [.71, .08, 1]], .03, -4), .006, 220, 6500);
    D.hall = verb(room(ac, 4.2, .4, [[.09, .1, 0], [.14, .1, 1]], .06, -5), .02, 170, 5200); D.deep = verb(room(ac, 7, .24, [], .25, -9), .03, 130, 3400);
    const e1 = ac.createDelay(1), e2 = ac.createDelay(1), pl = ac.createStereoPanner(), pr = ac.createStereoPanner(), fb = G(.42); e1.delayTime.value = .19; e2.delayTime.value = .19; pl.pan.value = -.75; pr.pan.value = .75; D.echo = G(1); wire(D.echo, F('highpass', 300), e1, pl, sfx); wire(e1, F('lowpass', 3200), e2, pr, sfx); wire(e2, fb, e1); D.empty = () => { rooms.forEach(f => f()); }; // a seek must not drag the old room sound along
    return D;
  }

  /* ---------- playing ---------- */
  let ac = null, D = null, live = [], timer = 0, clearing = 0, on = false, used = false, at0 = 0, T0 = 0, rate = 1, head = 0, laneTo = 0, sorted = null; const user = { music: 1, sfx: 1, amb: 1 }; let mute = false;
  const DUCK_SHARE = { drums: 1.15, low: 1.25, orchestra: .85, choir: .75, synth: 1 };
  const ducked = (T, amb) => { let v = 0; for (const [t, d, h, r, a] of DUCKS) { if (T < t - .012) continue; const x = T - t, k = x < 0 ? 1 + x / .012 : x < h ? 1 : Math.exp(-(x - h) / (r * .4)); v = Math.max(v, d * k * (amb ? a : 1)); } return v; };
  const gapped = T => { let v = 0; for (const [a, b, d] of GAPS) if (T > a - .012 && T < b + .008) v = Math.max(v, d * (T < a ? 1 + (T - a) / .012 : T > b ? 1 - (T - b) / .008 : 1)); return v; };
  const lanes = D => [[D.bus.energy.gain, T => db(-gapped(T))], [D.bus.foley.gain, T => db(-gapped(T))], ...Object.entries(D.stem).map(([k, g]) => [g.gain, T => db(-ducked(T) * (DUCK_SHARE[k] || 1) + (LANES[k] ? curve(LANES[k], T) : 0))]), [D.musicLevel.gain, T => db(curve(LANES.music, T) - gapped(T))], [D.musicFilter.frequency, T => curve(LANES.musicFilter, T)], [D.ambLevel.gain, T => db(curve(LANES.ambience, T) - ducked(T, 1) - gapped(T))], [D.trim.gain, T => db(curve(LANES.master, T))]];
  /** Writes the automation lanes between two film times. */
  function automate(D, clock, from, to, fresh) { const st = 1 / 100; for (const [p, f] of lanes(D)) { if (fresh) { p.cancelScheduledValues(0); p.setValueAtTime(f(from), Math.max(0, clock(from))); } for (let T = (Math.floor(from / st) + 1) * st; T <= to + 1e-9; T += st) p.linearRampToValueAtTime(f(T), Math.max(0, clock(T))); } }
  /** Follows breakpoints on one parameter, also when started half-way. */
  function follow(p, pts, map, from, clock, geo) { p.setValueAtTime(map(curve(pts, from)), Math.max(0, clock(from))); for (const [T, v] of pts) if (T > from + .001) p[geo ? 'exponentialRampToValueAtTime' : 'linearRampToValueAtTime'](map(v), clock(T)); }
  /** start, end and gain of one cue from the facts about its recording */
  function times(c) { const a = ASSETS[c.id]; c.off = c.skip; c.s = a[3] ? c.t : c.t - (a[2] - c.skip) / c.mean; if (c.s < 0) { c.off -= c.s * c.mean; c.s = 0; } const rest = (a[1] - c.off) / c.mean; c.e = c.s + (a[3] ? c.len : Math.min(c.len || rest, rest)); if (c.dec) { const h = c.t + (c.hold ?? .08); c.e = Math.min(c.e, h + 46 / c.dec); c.env = [[h, 0], [Math.max(c.e, h + .01), -c.dec * Math.max(c.e - h, .01)]]; } c.gain = db(c.lv - a[4]) * (c.w ? .71 : 1); }
  function sort() { if (sorted) return; for (const c of CUES) { const a = ASSETS[c.id]; if (!a) throw new Error(`the cue sheet starts '${c.id}' at ${c.t} s, which is not in data/sounds.json`); c.r = c.r || 1; c.skip = c.skip || 0; c.mean = c.bend ? (c.bend[0] + c.bend[1]) / 2 : c.r; c.to = c.bus || BUS[a[0].split('/')[0]]; times(c); } CUES.sort((a, b) => a.s - b.s); sorted = true; }
  /** Plays one cue from film time T on. */
  function voice(D, c, T, clock, rate, keep) {
    const f = buf[c.id]; if (!f || T > c.e - .004) return; const { ac, G, F } = D, a = ASSETS[c.id], from = Math.max(T, c.s), when = Math.max(0, clock(from)), late = from - c.s, end = c.e, pair = c.w ? [-1, 1] : [0], nodes = [];
    const g = G(1), fi = c.fi ?? .001, fo = c.fo ?? .012, lvl = T1 => Math.max(1e-4, lim((T1 - c.s) / fi, 0, 1) * lim((end - T1) / fo, 0, 1)); const P = g.gain; P.setValueAtTime(late ? 1e-4 : lvl(from), when); if (late) P.linearRampToValueAtTime(lvl(from + .01), when + .01); if (from < c.s + fi) P.linearRampToValueAtTime(1, clock(c.s + fi)); if (end - fo > from) P.setValueAtTime(1, clock(Math.max(c.s + fi, end - fo))); P.linearRampToValueAtTime(1e-4, clock(end)); nodes.push(g);
    let head = g; const add = n => { n.connect(head); head = n; nodes.push(n); }; const lv = G(c.gain); if (c.env) follow(lv.gain, c.env, v => c.gain * db(v), from, clock, true); add(lv);
    for (const k of ['hp', 'lp']) if (c[k]) { const n = F(k === 'hp' ? 'highpass' : 'lowpass', 1000); if (Array.isArray(c[k])) follow(n.frequency, c[k], v => v, from, clock, true); else n.frequency.value = c[k]; add(n); }
    for (const side of pair) {
      const s = ac.createBufferSource(); s.buffer = f.b; const v = side > 0 ? 1.013 : 1; let r = c.r * v; if (c.bend) { r = c.bend[0] * (c.bend[1] / c.bend[0]) ** (late / (end - c.s)) * v; s.playbackRate.setValueAtTime(r * rate, when); s.playbackRate.exponentialRampToValueAtTime(c.bend[1] * v * rate, Math.max(when + .001, clock(end))); } else s.playbackRate.value = r * rate;
      let off = f.s0 + c.off + late * c.mean * v; if (a[3]) { s.loop = true; s.loopStart = f.s0; s.loopEnd = f.s0 + a[3]; off = f.s0 + (c.off + late * c.mean * v + (side > 0 ? a[3] * .47 : 0)) % a[3]; }
      const p = ac.createStereoPanner(), base = side * (c.w || 0), pan = Array.isArray(c.pan) ? c.pan : [c.pan || 0, c.pan || 0], pts = Array.isArray(pan[0]) ? pan : [[c.s, pan[0]], [end, pan[1]]]; follow(p.pan, pts, v => lim(v + base, -1, 1), from, clock); s.connect(p); p.connect(head); s.start(when + (side > 0 && !a[3] ? .011 : 0), Math.max(0, off)); s.stop(clock(end) + .02); nodes.push(s, p); if (side <= 0 && keep) s.onended = () => { const i = live.indexOf(nodes); if (i >= 0) live.splice(i, 1); for (const n of nodes) n.disconnect(); };
    }
    g.connect(D.bus[c.to]); for (const k of ['city', 'hall', 'deep', 'echo']) if (c[k] !== undefined) { const n = G(db(c[k])); g.connect(n); n.connect(D[k]); nodes.push(n); } if (keep) live.push(nodes);
  }
  function stems(D, T, clock, rate, keep) { for (const k in STEMS) if (buf[k]) { const [, a, len] = STEMS[k], f = buf[k]; if (T > a + len - .02) continue; const s = D.ac.createBufferSource(), from = Math.max(a, T); s.buffer = f.b; s.playbackRate.value = rate; s.connect(D.stem[k]); s.start(Math.max(0, clock(from)), f.s0 + from - a); if (keep) live.push([s]); } }
  const clock = T => at0 + (T - T0) / rate, heard = () => T0 + (ac.currentTime - at0) * rate;
  function pump() { const to = heard() + .5 * rate; while (head < CUES.length && CUES[head].s < to) voice(D, CUES[head++], Math.max(T0, heard()), clock, rate, true); if (to > laneTo) { automate(D, clock, laneTo, to); laneTo = to; } }
  function open(muted) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; if (!ac) { ac = new A({ latencyHint: 'interactive' }); D = desk(ac, ac.destination); volume(); setMute(muted, true); } if (ac.state === 'suspended') ac.resume(); return true; }
  function stop() { if (!on) return; on = false; clearInterval(timer); const n = ac.currentTime, g = D.gate.gain; g.cancelScheduledValues(0); g.setTargetAtTime(0, n, .006); for (const v of live) for (const x of v) if (x.stop) { x.onended = null; try { x.stop(n + .04); } catch (e) { /* already ended */ } } const old = live; live = []; setTimeout(() => { for (const v of old) for (const x of v) x.disconnect(); }, 120); }
  function start(T, r) { stop(); if (!ac) return; if (used) { clearTimeout(clearing); clearing = setTimeout(D.empty, 16); } used = true; rate = r; T0 = T; at0 = ac.currentTime + .06; on = true; const g = D.gate.gain; const n = ac.currentTime, v = g.value; g.cancelScheduledValues(0); g.setValueAtTime(v, n); g.linearRampToValueAtTime(0, n + .014); g.setValueAtTime(0, at0 - .004); g.linearRampToValueAtTime(1, at0 + .006); head = 0; laneTo = T; automate(D, clock, T, T + .5 * r, true); laneTo = T + .5 * r; stems(D, T, clock, r, true); while (head < CUES.length && CUES[head].s <= T) { const c = CUES[head++]; if (c.e > T) voice(D, c, T, clock, r, true); } pump(); timer = setInterval(pump, 70); }
  const taper = v => v * v; // slider position to gain
  function volume(k, v) { if (k) user[k] = v; if (D) for (const q in user) D.vol[q].gain.setTargetAtTime(taper(user[q]), ac.currentTime, .02); }
  function setMute(m, now) { mute = m; if (D) now ? D.master.gain.value = m ? 0 : 1 : D.master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .02); }
  /** Renders the finished soundtrack to a buffer with exactly the same desk (used for the video files and for level checks). */
  async function bounce(from = 0, to = DUR, vol = {}, sr = 48000, buses = null) { const A = window.OfflineAudioContext, oc = new A(2, Math.ceil((to - from) * sr), sr); await load(oc); const E = desk(oc, oc.destination), ck = T => T - from; for (const q in user) E.vol[q].gain.value = taper(vol[q] ?? 1); E.gate.gain.value = 1; automate(E, ck, from, to, true); stems(E, from, ck, 1); for (const c of CUES) if (c.s < to && c.e > from && (!buses || buses.includes(c.to))) voice(E, c, from, ck, 1); return oc.startRendering(); }
  return { cue, duck, gap, lane, CUES, DUCKS, LANES, ASSETS, STEMS, sort, load, inTime, open, start, stop, volume, setMute, bounce, user, buf, failed, get ac() { return ac; }, get out() { return D && D.master; }, get on() { return on; }, get voices() { return live.length; }, get progress() { return total ? done / total : 0; }, get from() { return T0; }, /** film time that is leaving the loudspeaker now */ time() { return heard() - ((ac.outputLatency || ac.baseLatency || 0) + LAG) * rate; } };
})();
