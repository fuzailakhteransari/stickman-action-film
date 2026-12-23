/* =====================================================================
   7b. SHOT LIST — every camera set-up in the order of the film
   S(start, name, (T, u, a) => camera): T film time, u 0..1 through the shot, a seconds since its start.
   x, y point the camera looks at (y up is negative, a chest is at -120), z size (804 / z units of height fit into the picture),
   f lens (900 wide and heroic, 2600 to 5000 long and calm), eye height of the camera (-14 at the ground), yaw orbit, r tilt,
   mo place and size of the moon [x, y, radius], no / fg: hide a fighter / foreground on.
   ===================================================================== */
S(0, 'open', (T, u) => ({ x: L_(330, 318, u), y: -150, z: L_(1.62, 1.72, u), f: 1900, eye: -34, mo: [980, 330, 250], hh: 0 }));
S(.9, 'coil', (T, u) => ({ x: 628, y: L_(-120, -96, u), z: L_(3.4, 3.7, u), f: 1300, eye: -22, yaw: L_(.55, .42, u), r: .04, mo: [560, 380, 300] }));
S(1.1, 'charge', (T, u) => ({ x: vs(T, .06)[0] - 30, y: -112, z: L_(2.9, 3.6, E_.inQ(u)), f: 1150, eye: -46, yaw: -1.2, r: L_(.05, -.05, u), mo: [900, 380, 300], hh: 10 }));
S(1.6, 'wait', (T, u) => ({ x: L_(26, 40, u), y: -112, z: L_(3.9, 4.2, u), f: 2600, eye: -92, yaw: L_(-.42, -.3, u), mo: [600, 380, 300] }));
S(1.86, 'block', (T, u) => { const k = ss(2.0, 2.36, T); return { x: L_(62, 34, k), y: -122, z: L_(3.2, 3.7, k), f: 1250, eye: -44, yaw: L_(-.34, -.12, u), r: L_(-.06, .02, k), mo: [1180, 400, 340] }; });
/* one take: slip, cross, hook, kick */
S(2.46, 'answer', cv({ x: T => midOf(T, .2)[0], y: C([2.46, -118], [2.9, -122], [3.1, -130], [3.4, -132], [3.7, -126]), z: C([2.46, 3.3], [2.9, 3.5], [3.12, 3.4], [3.4, 3.2], [3.7, 3.0]), f: C([2.46, 2600], [3.1, 2100], [3.4, 1350]), eye: C([2.46, -112], [3.1, -84], [3.4, -26]), yaw: C([2.46, .28], [3.0, .1], [3.45, .04]), r: C([3.1, 0], [3.4, -.07], [3.7, .03]), mo: [960, 400, 340] }));
S(3.74, 'leap', (T, u) => ({ x: L_(120, 70, u), y: L_(-130, -206, E_.outQ(clamp((T - 3.8) / .34))), z: L_(2.9, 2.35, u), f: 1050, eye: -14, yaw: L_(-.36, -.16, u), r: L_(.02, .09, u), mo: [1080, 470, 380] }));
S(4.34, 'hammer', (T, u) => { const k = ss(4.46, 4.8, T); return { x: L_(10, -6, k), y: L_(-150, -104, k), z: L_(2.5, 3.2, k), f: 1100, eye: -16, yaw: L_(.3, .2, u), r: L_(-.07, .01, k), mo: [860, 420, 340] }; });
S(5.0, 'breath', (T, u) => ({ x: L_(16, 44, u), y: -118, z: L_(2.5, 2.4, u), f: 2400, eye: -58, yaw: L_(.12, -.04, u), mo: [960, 380, 320] }));
S(5.66, 'beckon', (T, u) => { const h = headOf(ZERO, T); return { x: h[0] + 22, y: -134, z: L_(5.0, 5.5, u), f: 3600, eye: -122, yaw: L_(-.52, -.44, u), mo: [560, 330, 280] }; });
S(6.34, 'rage', (T, u) => ({ x: L_(236, 230, u), y: -122, z: L_(3.5, 4.1, u), f: 1200, eye: -26, yaw: L_(.62, .5, u), r: L_(.03, .07, u), mo: [620, 380, 330] }));
S(6.92, 'rush', (T, u) => ({ x: L_(120, 20, E_.ioS(u)), y: -118, z: L_(2.5, 3.0, u), f: 1700, eye: -40, yaw: .1, r: -.04, mo: [1240, 380, 300], fg: 1 }));
S(7.34, 'chamber', (T, u) => ({ x: L_(-36, -6, E_.inQ(u)), y: -122, z: L_(3.4, 3.8, u), f: 1250, eye: -44, yaw: L_(-.5, -.28, u), r: .06, mo: [1300, 400, 340] }));
S(7.735, 'thrown', (T, u) => { const p = vs(T, .05); return { x: Math.min(840, p[0] - 40), y: Math.min(-120, p[1] - 4), z: 2.5, f: 1500, eye: -40, r: L_(-.07, 0, u), fg: T < 8.06, qb: T < 8.2 ? 640 : 0, mo: [720, 330, 230] }; });
S(8.74, 'rest', (T, u) => ({ x: L_(-20, -26, u), y: -110, z: L_(3.6, 4.0, E_.ioS(u)), f: 2400, eye: -36, yaw: L_(-.36, -.2, u), mo: [1180, 400, 320] }));
S(9.62, 'rain', (T, u) => ({ x: L_(420, 440, u), y: L_(-170, -190, E_.ioS(u)), z: L_(1.5, 1.32, E_.ioS(u)), f: 1500, eye: L_(-60, -120, u), mo: [960, 330, 260] }));
S(DUR + 1, 'end', () => ({ x: 0, y: -100, z: 1.5 })); // marks the end of the last shot; the engine adds it if it is missing
/* whip pans [second, throw x, throw y, length] join two shots by speed and direction */
whip(1.1, 1300, 0, .06); whip(3.74, 0, -520, .05); whip(6.92, -1000, 0, .06); whip(7.735, 900, 0, .05);
SPEED.push({ t0: 1.12, t1: 1.6, a: .26, ang: HPI }, { t0: 7.76, t1: 8.1, a: .34, ang: HPI }); // speed lines: strength, direction
