/* =====================================================================
   10. PLAYER — clock, controls, audio sync, adaptive resolution
   ===================================================================== */
const $ = id => document.getElementById(id); SOUND.sort(); // the cue sheet is complete here
let finish, layer, lctx, back, bctx; // the sheets: performers on layer, scenery on back
function sheets() { layer = mkCanvas(1280, 720); lctx = layer.getContext('2d'); back = mkCanvas(1280, 720); bctx = back.getContext('2d'); layer.addEventListener('contextrestored', () => { if (!finish.gl) again(); }); }
const paint = () => { buildCity(); buildGround(); buildFG(); };
if (TURN.z) document.documentElement.style.setProperty('--cy', dye('z', '#48c6ff')); sheets(); paint();
const plain = c => { const n = c.cloneNode(); c.replaceWith(n); finish = new Post2D(n); };
try { finish = POST.ready(); } catch (e) { plain($('screen')); }
const LEVELS = [[1920, 1080], [1600, 900], [1280, 720], [960, 540], [800, 450]].map(l => TALL ? [l[1], l[0]] : l);
let level = Math.max(0, LEVELS.findIndex(l => l[TALL ? 1 : 0] <= Math.max(1280, Math.min(1920, (TALL ? innerHeight : innerWidth) * Math.min(devicePixelRatio || 1, 1.5))))), t = 0, playing = false, rate = 1, muted = false, last = 0, begun = false, seeking = false;
function setLevel(l) { level = clamp(l, 0, LEVELS.length - 1); const [w, h] = LEVELS[level], k = finish.light ? .8 : 1; layer.width = w; layer.height = h; back.width = Math.round(w * k); back.height = Math.round(h * k); } // scenery sits behind haze and lens blur: integrated graphics draw it slightly smaller
if (finish.light) level = Math.max(1, level); // integrated graphics: 900 lines keeps the heavy scenes at full frame rate
setLevel(level);

function draw(T) { if (gone) return; if (TALL) frameTall(T); compose(bctx, lctx, T); finish.render(back, layer, T); }
if (TALL) document.documentElement.classList.add('tall');
/* The graphics card can be taken away at any time: a driver reset, a laptop changing chips, a fault in the browser. Everything painted is
   gone then. The sound plays on, and as soon as the card is back the shaders and all painted pictures are made again. */
let lost = 0, gone = false;
function again() { // whatever a film paints in advance has to live in SPR and be painted on demand, then it comes back by itself
  for (const k in SPR) delete SPR[k]; for (const k in RINGS) delete RINGS[k]; for (const l of [BUILD, AIR, GCR, PUD, ROCKS, FG]) l.length = 0; nearBlocks.m = null; SOFT.forEach((_, i) => { SOFT[i] = mkCanvas(4, 4); });
  sheets(); paint(); setLevel(level); slow = 0; settle = 60; if (!playing) begun ? draw(t) : poster();
}
function watch() {
  const c = finish.cv, back = make => { try { make(); } catch (e) { plain(c); watch(); } gone = false; again(); };
  c.onclick = () => { if (begun) toggle(); }; c.ondblclick = () => $('full').click();
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); const n = ++lost; gone = true; setTimeout(() => { if (gone && n === lost) back(() => { throw 0; }); }, 6000); }); // not back after six seconds: go on with the plain 2-D finish
  c.addEventListener('webglcontextrestored', () => { if (gone) back(() => { finish = new Post(c).ready(); }); });
}
/* the still behind the play button */
function poster() {
  const p = HOOK.poster || { t: DUR / 2 }; if (TALL) frameTall(p.t); compose(bctx, lctx, p.t); if (p.draw) p.draw(lctx);
  post.still = true; finish.render(back, layer, p.t); post.still = false; }

/* sound: files load in the order the film needs them; playing only ever starts from a user gesture */
const share = { done: 0, total: 1 }; let waiting = false;
const decoder = (() => { const A = window.OfflineAudioContext || window.webkitOfflineAudioContext; return A ? new A(2, 1, 48000) : null; })();
const soundReady = new Promise(r => setTimeout(r, 60)).then(() => decoder && !OPT.silent ? SOUND.load(decoder, (d, n) => { share.done = d; share.total = n; if (waiting) $('note').textContent = 'Loading sound, ' + Math.round(d / n * 100) + '%'; }) : null).then(r => { if (r && r.failed.length) { console.warn('Sounds not found, stand-ins used: ' + r.failed.join(', ')); $('lost').hidden = false; $('lost').textContent = r.failed.length === r.total ? 'Sound files not found. Keep the assets folder next to this page.' : r.failed.length + (r.failed.length > 1 ? ' sounds' : ' sound') + ' missing, simple stand-ins play instead.'; if (r.failed.length > r.total / 2 && !begun) $('note').innerHTML = 'Sound files not found.<br>Keep the assets folder next to this page.'; } return r; });
const enough = new Promise(r => { if (!decoder || OPT.silent) return r(); const t0 = performance.now(), id = setInterval(() => { if (SOUND.inTime((performance.now() - t0) / 1000)) { clearInterval(id); r(); } }, 150); soundReady.then(() => { clearInterval(id); r(); }); }); // music and first scenes are in, the rest will arrive before its scene
const openAudio = () => SOUND.open(muted);
function startSound() { if (playing && t < DUR) SOUND.start(t, rate); else SOUND.stop(); }
const stopSound = () => SOUND.stop();

const ICON = { play: '<path class="f" d="M7 4l13 8-13 8z"/>', pause: '<path class="f" d="M6 4h4v16H6zM14 4h4v16h-4z"/>' };
function ui() { $('play').firstElementChild.innerHTML = playing ? ICON.pause : ICON.play; $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play'); $('mute').setAttribute('aria-label', muted ? 'Unmute' : 'Mute'); $('waves').setAttribute('d', muted ? 'M16 9l6 6M22 9l-6 6' : 'M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12'); clockUI(); }
function clockUI() { const s = Math.floor(t); $('time').firstChild.nodeValue = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (!seeking) $('seek').value = t; $('seek').style.setProperty('--p', t / DUR * 100 + '%'); }
let hideTimer = 0;
function wake() { if (!begun) return; $('bar').classList.remove('off'); $('stage').classList.remove('idle'); clearTimeout(hideTimer); if (playing) hideTimer = setTimeout(() => { if (playing && !seeking && $('mix').hidden && !$('bar').contains(document.activeElement === $('speed') ? document.activeElement : null)) { $('bar').classList.add('off'); $('stage').classList.add('idle'); } }, 1700); }
function play() { if (t >= DUR - .01) t = 0; openAudio(); begun = true; playing = true; last = 0; slow = 0; startSound(); $('intro').classList.add('off'); ui(); wake(); }
function pause() { playing = false; stopSound(); ui(); wake(); }
function seek(v, drag) { t = clamp(v, 0, DUR); if (playing && !drag) startSound(); clockUI(); draw(t); }
const toggle = () => playing ? pause() : play();

$('start').onclick = async () => { openAudio(); if (waiting) return; waiting = true; let go = false; enough.then(() => { go = true; }); await new Promise(r => setTimeout(r)); if (!go) { $('start').classList.add('busy'); $('note').textContent = 'Loading sound, ' + Math.round(share.done / share.total * 100) + '%'; await enough; $('start').classList.remove('busy'); } waiting = false; $('start').blur(); play(); $('bar').classList.add('off'); };
$('play').onclick = toggle; $('restart').onclick = () => { t = 0; if (playing) startSound(); else play(); clockUI(); };
$('mute').onclick = () => { muted = !muted; SOUND.setMute(muted); ui(); };
/* three volume sliders: music, sound effects, ambience */
const SLIDERS = { music: 'vol-music', sfx: 'vol-sfx', amb: 'vol-amb' }; let saved = {}; try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { /* storage blocked: defaults */ }
for (const k in SLIDERS) { const s = $(SLIDERS[k]), show = () => { s.style.setProperty('--p', s.value + '%'); s.nextElementSibling.textContent = s.value; }; s.value = clamp(+(saved[k] ?? 100), 0, 100); show(); SOUND.volume(k, s.value / 100); s.oninput = () => { SOUND.volume(k, s.value / 100); saved[k] = +s.value; try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) { /* not kept */ } show(); wake(); }; s.onpointerup = () => setTimeout(() => s.blur()); }
function mixer(open) { $('mix').hidden = !open; $('levels').setAttribute('aria-expanded', open); wake(); }
$('levels').onclick = () => mixer($('mix').hidden); document.addEventListener('pointerdown', e => { if (!$('mix').hidden && !e.target.closest('#mix, #levels')) mixer(false); }); $('mix').onkeydown = e => { if (e.key === 'Escape') { mixer(false); $('levels').focus(); } };
$('speed').onchange = e => { rate = +e.target.value; startSound(); e.target.blur(); wake(); };
$('seek').oninput = e => { seeking = true; stopSound(); seek(+e.target.value, true); };
$('seek').onchange = () => { seeking = false; if (playing) startSound(); $('seek').blur(); wake(); };
$('seekwrap').onpointermove = e => { const r = $('seek').getBoundingClientRect(), v = clamp((e.clientX - r.left) / r.width) * DUR; let n = SCENES[0]; for (const s of SCENES) if (s[0] <= v) n = s; $('tip').textContent = n[1]; $('tip').style.left = clamp(e.clientX - r.left, 40, r.width - 40) + 'px'; };
SCENES.slice(1).forEach(s => { const i = document.createElement('i'); i.style.left = s[0] / DUR * 100 + '%'; $('ticks').append(i); });
$('bar').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail) b.blur(); }); // after a mouse click the space bar goes back to play / pause
const stage = $('stage');
$('full').onclick = async () => { try { if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage); } catch (e) { $('full').title = 'Fullscreen is not available here'; } };
stage.onpointermove = wake; stage.onpointerdown = wake; watch();
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), form = /^(select|input)$/i.test(e.target.tagName); if (form && k !== ' ') return; if (k === ' ' || k === 'k') { if (e.target.tagName === 'BUTTON' && k === ' ') return; e.preventDefault(); begun ? toggle() : $('start').click(); } else if (!begun) return; else if (k === 'arrowright') seek(t + 2); else if (k === 'arrowleft') seek(t - 2); else if (k === '.') { pause(); seek(t + 1 / 60); } else if (k === ',') { pause(); seek(t - 1 / 60); } else if (k === 'r') $('restart').click(); else if (k === 'm') $('mute').click(); else if (k === 'f') $('full').click(); else return; wake(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });

/* main loop: delta time, corrected by the audio clock; resolution adapts to the machine */
let slow = 0, fast = 0, settle = 0;
function frame(now) {
  requestAnimationFrame(frame); if (!playing || seeking) { last = 0; return; }
  const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60; last = now; t += dt * rate;
  if (SOUND.on && SOUND.ac.state === 'running') { const at = SOUND.time(), d = at - t; if (at <= SOUND.from) t = SOUND.from; else t += Math.abs(d) > .12 ? d : d * .08; } // the picture waits for, then follows, the loudspeaker
  if (t >= DUR) { t = DUR; playing = false; stopSound(); draw(DUR); ui(); $('bar').classList.remove('off'); stage.classList.remove('idle'); return; }
  draw(t); clockUI();
  if (settle > 0) { settle--; return; } if (dt > .0215) slow++; else slow = Math.max(0, slow - .5); fast = dt < .0175 ? fast + 1 : 0;
  if (slow > 22 && level < LEVELS.length - 1) { setLevel(level + 1); slow = 0; settle = 30; }
}
poster(); ui(); requestAnimationFrame(frame);
$('note').innerHTML = `Play the film, ${Math.round(DUR)} seconds with sound.<br>Contains flashing lights.`; $('start').classList.remove('busy');
/* the page's own handle, used by the tools: draw(T) paints film time T, stats() lists what the film contains, run() evaluates inside the film (debug only) */
window.FILM = { duration: DUR, tall: TALL, view: VIEW, shots: SHOTS, scenes: SCENES, hits: HITS, table: TABLE, get post() { return finish; }, get lost() { return lost; }, get gone() { return gone; }, size(w, h) { layer.width = back.width = w; layer.height = back.height = h; }, run: OPT.debug ? s => eval(s) : null, seek: v => { begun = true; $('intro').classList.add('off'); seek(v); }, play, pause, get time() { return t; }, get resolution() { return LEVELS[level]; }, track: () => soundReady, sound: SOUND, draw, setLevel };
};
{ let on = false; const go = () => { if (!on) { on = true; film(); } }; requestAnimationFrame(() => setTimeout(go, 30)); setTimeout(go, 1200); }
</script>
</body>
</html>
