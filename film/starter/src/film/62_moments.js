/* =====================================================================
   6b. MOMENTS — light, dust, sparks and debris that hit() does not make by itself
   Order matters: effects are painted in the order in which they are written here. Keep them behind the bodies or short.
   ===================================================================== */
SKYF.push([.3, .3, .5], [4.1, .65, .4], [6.6, .5, .6], [8.44, .4, .7]); // lightning in the clouds [second, strength, place 0..1]
/* VOID pushes off twice */
for (const [t, x] of [[1.04, 668], [6.96, 270]]) { dustPuff(t, [x, -10, 0], { n: 9, vx: 380, size: 40, life: 1 }); debris(t, [x, 0, 0], { n: 8, sp: 240, up: 300, size: 6, dir: 1 }); }
/* the hammer: ring of dust, stones, a shake that goes down first */
groundRing(4.46, 24, 0, { R: 620, life: .8, col: COL.v, w: 8, dust: 18, amp: 26 }); debris(4.46, [24, 0, 0], { n: 26, sp: 480, up: 560, size: 9 }); shake(4.46, 18, [0, 1], 6, 9);
/* the kick: air bursts along the line of the leg */
fx(7.62, .3, 0, (T, a, u) => { const p = ZERO.pos(7.62, AA); if (!pj(p[0] + 30, p[1], p[2])) return; add(); glow(PX, PY, 190 * PS * (1 + u), COL.z, .4 * (1 - u)); norm(); });
light(7.6, 8.1, T => { const J = VOID.raw(T).J; return [J[0], -110, 0, 700, COL.z, .9 * (1 - inv(7.62, 8.1, T))]; }); CA.push({ t: 7.62, a: .8, d: .3 }); shake(7.62, 20, [1, 0], 6, 9);
/* through the wall, into the road */
dustPuff(8.13, [700, -150, 10], { n: 12, vx: 260, vy: -40, size: 60, life: 2, a: .5, sp: 150 }); debris(8.13, [700, -160, 0], { n: 22, sp: 420, up: 400, dir: 1, size: 10, life: 3 });
dustRing(8.4, 880, 0, { R: 300, n: 16, life: 1.8, size: 40 }); debris(8.4, [880, 0, 0], { n: 24, sp: 420, up: 480, size: 9 }); shake(8.4, 16, [0, 1], 6, 9);
