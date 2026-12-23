/* =====================================================================
   4. CHOREOGRAPHY — both performances, every contact, every reaction
   .k(second, pose, options): poses come from engine/30_poses.js (see them with tools/poses.mjs). x is the place on the road in
   units (a fighter is about 175 tall), yaw 0 looks right, 180 looks left. step: which feet may move, pin: the body travels over
   this foot, sk: he slides, hit: arrives fast and stops dead, d: holds the last pose until d seconds before.
   The accents (2.0, 2.94, 3.09, 3.45, 4.46, 7.62, 8.13) sit on accents of the music, see data/music.json.
   ===================================================================== */

/* ============================ ZERO, on the left ===================== */
ZERO
  /* he waits */
  .k(0, 'stand', { x: 0, yaw: 0 }).k(.95, 'stand').k(1.3, 'low', { d: .3, step: 'AB' }).k(1.72, 'low')
  /* 2.00 takes the punch on crossed forearms, is driven back */
  .k(1.88, 'xguard', { step: 'A' }).k(2.0, 'xguard').k(2.34, 'xguard', { x: -52, sk: 1, ex: 'outC' }).k(2.42, 'xguard')
  /* under the hook, then the answer: body, head, kick */
  .k(2.58, 'slipW', { x: -52, step: 'A' }).k(2.74, 'slip', { x: -40, step: 'B' }).k(2.81, 'slip', { x: -38 })
  .k(2.87, 'crossW', { x: -26 }).k(2.94, 'cross', { x: -8, hit: 1, step: 'B' }).k(3.0, 'crossP', { x: -4 })
  .k(3.09, 'hook', { x: 16, hit: 1, step: 'AB' }).k(3.17, 'hook', { x: 19 }).k(3.32, 'rhW', { x: 34, step: 'B' }).k(3.45, 'rh', { pin: 'B', hit: 1 }).k(3.62, 'rh', { pin: 'B' })
  /* 4.46 out of the way of the hammer, by a hand's breadth */
  .k(3.86, 'guard', { x: 10, step: 'A' }).k(4.16, 'guard').k(4.4, 'dodgeB', { x: -74, step: 'AB', i: 1.3 }).k(4.62, 'dodgeB', { x: -78 }).k(4.95, 'guard', { x: -80, step: 'AB' })
  /* come here */
  .k(5.2, 'guard').k(5.6, 'stand', { step: 'AB' }).k(5.86, 'beckon', { step: 'A' }).k(6.0, 'beckonF').k(6.14, 'beckon').k(6.28, 'beckonF').k(6.44, 'beckon').k(6.8, 'low', { step: 'AB' })
  /* 7.62 the side kick: the back foot carries it, the hip arrives first */
  .k(7.22, 'low').k(7.36, 'sideW', { x: -72, step: 'B' }).k(7.53, 'sideC', { pin: 'B' }).k(7.62, 'sideK', { pin: 'B', hit: 1 }).k(7.98, 'sideK', { pin: 'B' }).k(8.2, 'sideF', { pin: 'B' }).k(8.5, 'guard', { x: -34, step: 'A' })
  .k(9.0, 'guard').k(9.7, 'stand', { step: 'AB' }).k(12, 'stand');

/* ============================ VOID, on the right ==================== */
const REEL = ['vopen', { a: [18, 30, 58], b: [-22, 34, -54] }]; // a pose with changes: hands low and wide, so that the head stays readable against the cape
VOID
  .k(0, 'vtall', { x: 640, yaw: 180 }).k(.5, 'vneckA').k(.72, 'vtall').k(.96, 'vlow', { d: .16 }).k(1.04, 'vdashO', { pin: 'B', i: 1.5 });
run(VOID, 1.1, 1.84, 560, 205, { n: 2 });
VOID
  .k(1.9, 'vcrossA', { x: 192, y: 100, yaw: 180 }).k(2.0, 'vcross', { x: 148, hit: 1 }).k(2.16, 'vcrossP', { x: 138 }).k(2.36, 'vcrossP', { x: 132 })
  .k(2.54, 'vhookW', { x: 136, sk: 1 }).k(2.74, 'vhook', { x: 112, step: 'A', i: 1.5, o: 1 }).k(2.83, 'vhookF', { x: 108 }).k(2.94, 'vhookF', { x: 108 })
  .k(3.05, ['vgasp', { h: 78 }], { x: 108, step: 'A' }).k(3.09, ['vgasp', { h: 78 }], { x: 108 }).k(3.2, REEL, { x: 116, i: 1.6 }).k(3.45, REEL, { x: 120 }).k(3.62, REEL, { x: 152, yaw: 206, step: 'AB', i: 1.5 })
  /* rage: up, and down with both fists on the road */
  .k(3.84, 'vcoil', { x: 164, yaw: 180, step: 'AB' }).k(3.96, 'vjump', { x: 150, y: 170 }).k(4.16, 'vhamW', { x: 116, y: 262 }).k(4.32, 'vhamW', { x: 92, y: 236 }).k(4.46, 'vthree', { x: 66, ey: 'inQ', hit: 1.4 })
  .k(4.86, 'vthree').k(5.24, 'vrise', { d: .3, step: 'AB' }).k(5.6, 'vguard', { x: 120, step: 'AB' }).k(6.1, 'vguard', { x: 236, step: 'AB' }).k(6.46, 'vrage', { step: 'AB' }).k(6.74, 'vrage').k(6.88, 'vlow', { d: .12, x: 250 }).k(6.96, 'vdashO', { pin: 'B', i: 1.5 });
run(VOID, 7.02, 7.4, 178, 84, { n: 1 });
VOID
  .k(7.5, 'vgasp', { x: 58, y: 98, step: 'AB' }).k(7.62, 'vgasp', { x: 54 })
  .k(7.76, 'vfold', { x: 104, y: 128, ln: 10, i: 1.4 }).k(8.12, 'vfly', { x: 660, y: 150, ln: -24 }).k(8.4, 'vfly', { x: 860, y: 30, ln: -84, ey: 'inQ' }).k(8.7, 'vlie', { x: 888, y: 16, ln: -88 }).k(12, 'vlie');

/* ============================ contacts ============================== */
/* hit(second, who, with which limb, joint of the other one or a function or null, direction, { pw strength, stop freeze,
   frame number of impact frames, snd kind, col, ring, zap, ground, rc how hard the other body is thrown, off gap to the target }) */
hit(2.0, VOID, 'HB', mid(ZERO, WA, WB), [-1, 0], { pw: .8, stop: .06, frame: 1, snd: 'heavy', col: 'r', post: .3 });
hit(2.94, ZERO, 'HA', MID, [1, -.1], { pw: .5, stop: .035, snd: 'punch' });
hit(3.09, ZERO, 'HB', HEAD, [.5, -.5], { pw: .6, stop: .045, snd: 'punch' });
hit(3.45, ZERO, 'FA', HEAD, [.9, -.2], { pw: .85, stop: .075, snd: 'kick', col: 'b', ring: 1, zap: 1, pre: .08 });
hit(4.46, VOID, 'HA', null, [0, 1], { pw: .9, stop: .09, frame: 2, snd: 'heavy', col: 'r', ring: 1, ground: 1, rc: 0, point: [24, -8, 0] });
hit(7.62, ZERO, 'FA', LOW, [1, -.15], { pw: 1, stop: .11, frame: 1, snd: 'kick', col: 'b', ring: 1, zap: 1, pre: .08, post: .3, rc: 1.2 });

/* slow motion [from, to, speed, ramp]: only before a blow, never after it */
SLOW.push([4.0, 4.28, .35, .06], [7.38, 7.56, .3, .05]);

/* breathing [second, strength]: calm, then hard after the exchange */
ZERO.breath = C([0, .7], [3.6, .8], [5.0, 1.8], [7, 1], [8.6, 1.2], [9.4, 2.4], [12, 1.8]);
VOID.breath = C([0, .8], [4.6, 1], [5.4, 1.8], [7.5, 1], [8.5, .4], [12, .3]);
