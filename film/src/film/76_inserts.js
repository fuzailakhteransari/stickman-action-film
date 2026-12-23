/* =====================================================================
   7d. INSERTS — close-up, title, end card, poster, and what else this film hooks into the engine
   ===================================================================== */
/* close-up: ZERO's fingers fold into a fist ---------------------------- */
function drawFist(T) {
  const c = E_.ioC(inv(56.26, 56.86, T)), g = .35 + .65 * c, sh = noise(T * 26, 3) * 2.6 * (1 - c) + noise(T * 40, 5) * 1.8 * c, k = 1 + .05 * inv(56.16, 57, T); norm(); ctx.fillStyle = 'rgba(6,6,12,.62)'; ctx.fillRect(-1600, -2800, 5200, 6800);
  ctx.save(); ctx.translate(960 + sh, 560); ctx.scale(k, k); add(); glow(40, 20, 560, COL.z, .26 * g); norm();
  const part = pts => { for (const [e, f] of [[5, rgba(mixc(dye('z', [70, 92, 130]), COL.z, g), .95)], [0, '#05070d']]) { ctx.fillStyle = f; ctx.beginPath(); safe(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) cap(pts[i - 1][0], pts[i - 1][1], pts[i - 1][2] + e, pts[i][0], pts[i][1], pts[i][2] + e); ctx.fill(); } };
  part([[-560, 330, 84], [-190, 90, 70]]); part([[-150, 70, 92], [-20, -6, 104], [40, 10, 98]]);
  for (let i = 0; i < 4; i++) { const f = clamp(c * 1.5 - i * .14), b = [96 - i * 22 + 6 * i, -92 + i * 62], a0 = lerp(-.52, .1, f) + i * .07, a1 = a0 + lerp(.16, 1.75, f), a2 = a1 + lerp(.14, 1.55, f), l = [96, 78, 58][0] * (i === 3 ? .82 : i === 0 ? .94 : 1); const p1 = [b[0] + Math.cos(a0) * l, b[1] + Math.sin(a0) * l], p2 = [p1[0] + Math.cos(a1) * l * .76, p1[1] + Math.sin(a1) * l * .76], p3 = [p2[0] + Math.cos(a2) * l * .56, p2[1] + Math.sin(a2) * l * .56]; part([[...b, 36], [...p1, 32], [...p2, 28], [...p3, 24]]); }
  { const f = c, a0 = lerp(1.35, .55, f), a1 = a0 - lerp(.1, .75, f), b = [-10, 84], p1 = [b[0] + Math.cos(a0) * 104, b[1] + Math.sin(a0) * 96], p2 = [p1[0] + Math.cos(a1) * 88, p1[1] + Math.sin(a1) * 88]; part([[...b, 42], [...p1, 35], [...p2, 28]]); }
  const sd = flick(T, 19); for (let i = 0; i < 7; i++) if (h2(sd, i) < .25 + c * .6) { const x = rr(sd, i, -160, 190), y = rr(sd, i + 9, -110, 130); bolt(x, y, x + rr(sd, i + 20, -190, 190), y + rr(sd, i + 30, -150, 150), sd + i, 2.6, COL.z, .5 + .5 * c, 1); }
  add(); glow(60, 30, 150 * c + 30, COL.z, .5 * g); norm(); ctx.restore();
}

HOOK.insert = (T, shot) => { if (shot.fist) drawFist(T); };

/* lettering */
/* lettering ------------------------------------------------------------ */
HOOK.title = T => { if (!TALL) return titleLine(T, [6.78, 7.86], 'THE LAST LIMIT', 128, 44, 960, 236, 17, 14); const k = VIEW.w / 1080, cx = VIEW.x + VIEW.w / 2, y = VIEW.y + VIEW.h * .12; titleLine(T, [6.78, 7.86], 'THE LAST', 150 * k, 30 * k, cx, y, 20.7 * k, 17.25 * k); titleLine(T, [6.78, 7.86], 'LIMIT', 300 * k, 72 * k, cx, y + 214 * k, 34.2 * k, 28.5 * k); };
HOOK.card = T => cardPage(T, TALL ? [['POWER HAS', 330, 88.42, 98, 36, '#eaf4ff'], ['NO LIMIT.', 488, 88.42, 98, 36, '#eaf4ff'], ['THE BODY DOES.', 700, 88.98, 56, 26, '#8fa6c4']] : [['POWER HAS NO LIMIT.', 446, 88.42, 58, 30, '#eaf4ff'], ['THE BODY DOES.', 578, 88.98, 40, 25, '#8fa6c4']], 89.55);
HOOK.poster = { t: 61.42, draw: g => { const q = VIEW.w / 1080; posterLines(g, TALL ? [['THE LAST', 120 * q, 26 * q, VIEW.y + VIEW.h * .09, 14 * q], ['LIMIT', 236 * q, 56 * q, VIEW.y + VIEW.h * .09 + 172 * q, 22 * q]] : [['THE LAST LIMIT', 112, 40, 188, 12.5]]); } }; // ZERO under the moon

/* the camera shakes with the strain of the beams and before the limit breaks */
HOOK.tremor = T => 3 * bump(78.8, 80, 84.3, 84.7, T) + 1.2 * bump(56, 58, 58.4, 58.6, T);
HOOK.look = (ch, T) => ({ inside: ch === ZERO && T > 84.07 && T < 84.76, gone: ch === VOID ? ss(86.4, 87.4, T) : 0 }); // ZERO is dark against the light while he drives through the sphere, VOID turns to ash
HOOK.extras = T => CLONES.filter(q => cloneVis(q, T)).map(q => ({ J: cloneJ(q, T), draw: () => drawClone(q, T) }));
HOOK.ink = T => T >= 85.5 && T < 85.6 ? { h: HITS[HITS.length - 1], k: T < 85.55 ? 'pos' : 'neg', fin: 1 } : null; // the last blow
HOOK.heat = T => T > 71.8 && T < 74.05 ? VOID : null;
HOOK.skyHole = (T, horizon) => { // the clouds turn round the place where VOID breaks through, later round VOID himself
  const vg = vort(T); if (vg > .01) { const J = VOID.raw(T).J; pj(J[3], J[4], 700); return [PX, Math.min(PY, horizon - 150), .85 * vg]; }
  const g = bump(8.7, 9.6, 10.8, 11.6, T) * .55; if (g > .01) { pj(850, -1100, 900); return [PX, Math.min(PY, horizon - 120), g]; } return null;
};
HOOK.lens = (T, lens) => { // light bends round VOID, round what he crushes, round his fist and his sphere, and round the clash
  if (T > 8.6 && T < 14.1) { const J = VOID.raw(T).J; if (T < 11.6) lens([J[3], J[4], 0], 420, .34 * bump(8.6, 9.5, 11, 11.5, T)); else if (T > 13.1) lens(crushP(T), 95, .5 * bump(13.12, 13.7, 13.94, 14.0, T)); }
  if (T > 46.1 && T < 46.62) lens(VOID.pos(T, HA), 120, .5 * ss(46.14, 46.5, T)); if (T > 71 && T < 85.5) { const J = VOID.raw(T).J; lens([J[3], J[4], J[5]], 430, .2 * vort(T)); } if (T > 76.2 && T < 80) lens(vOrb(T), 90, .4 * vCh(T)); if (T > 80.3 && T < 84.7) lens(clashP(T), clR(T) * 1.9, -.16 - .05 * Math.sin(T * 30));
};
HOOK.points = { c: T => CLONES.filter(q => cloneVis(q, T)).map(q => cloneJ(q, T)), o: T => { if (!(T > 80.3 && T < 85)) return []; const c = clashP(T); return [[c[0], c[1], 0]]; } };
