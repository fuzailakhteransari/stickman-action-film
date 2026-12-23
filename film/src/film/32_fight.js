/* =====================================================================
   4. CHOREOGRAPHY — both performances, every contact, every reaction
   ===================================================================== */
STAGE.tower = { x0: -2000, x1: -1420, h: 3700, z0: -120, z1: 420, until: 80 }; const TOWER = STAGE.tower;

/* ============================ ZERO ================================== */
ZERO
  /* 01 arrival: life comes back through the body from the head down */
  .k(0, 'slump', { x: 0, yaw: 62 }).k(5.37, 'slump').k(5.39, 'slumpC', { cut: 1, x: 0, yaw: 62 }).k(5.6, 'slumpC').k(5.98, 'glare', { d: .3 }).k(6.28, 'glare').k(6.48, 'gather', { d: .18 }).k(6.66, 'powerup', { i: 1.4, step: 'AB' }).k(7.85, 'powerup').k(8.7, 'stand', { yaw: 20, step: 'AB' })
  /* 02 the enemy */
  .k(11.3, 'stand').k(11.5, 'brace', { step: 'A' }).k(12.1, 'brace').k(12.7, 'stand', { step: 'A' }).k(14.0, 'stand').k(14.38, 'circle', { d: .3, yaw: 6, step: 'A' }).k(14.68, 'low', { yaw: 0, step: 'AB' })
  /* 03 first contact */
  .k(15, 'low').k(15.13, 'dashW', { d: .11, x: -14 }).k(15.2, 'dashO', { pin: 'A', i: 1.5 });
run(ZERO, 15.27, 15.56, 78, 600, { f: 1, n: 2 }); run(ZERO, 15.561, 15.9, -650, -10, { cut: 1, n: 2 });
ZERO
  .k(15.94, 'crossA', { x: 48, y: 94, yaw: 0 }).k(16.0, 'cross', { x: 150, hit: 1 }).k(16.17, 'crossP', { x: 158 }).k(16.4, 'crossP', { x: 157 }).k(16.58, 'slipW', { x: 112, sk: 1 })
  .k(16.72, 'slip', { x: 124, step: 'B' }).k(16.79, 'slip', { x: 126 }).k(16.87, 'jabW', { x: 138 }).k(16.94, 'jab', { x: 164, hit: 1, step: 'B' }).k(17.01, 'crossW', { x: 166 }).k(17.09, 'cross', { x: 176, hit: 1, step: 'B' })
  .k(17.18, 'crossP', { x: 186 }).k(17.3, 'spinT', { x: 214, yaw: -120, step: 'A' }).k(17.45, 'elbowS', { x: 246, yaw: -252, hit: 1, ri: 1.2, ro: .6 }).k(17.55, 'elbowS', { x: 252, yaw: -268 })
  .k(17.68, 'sweepW', { x: 262, yaw: -318 }).k(17.82, 'sweep', { x: 268, yaw: -386, i: 1.2, o: .8 }).k(17.93, 'sweepE', { x: 268, yaw: -424 }).k(18.12, 'crouchU', { x: 252, yaw: -360 }).k(18.3, 'crouchU', { x: 246 })
  .k(18.42, 'xblock', { x: 238 }).k(18.46, 'xblock', { x: 238 }).k(18.56, 'xblockK', { x: 232, i: 1.6, keep: 40 }).k(18.76, 'xblockK', { x: 230, keep: 40 }).k(18.9, 'xguard', { x: 226 }).k(18.96, 'xguard', { x: 226 })
  .k(19.06, 'slideK', { x: 180, sk: 1 }).k(19.22, 'slide', { x: 40, sk: 1 }).k(19.8, 'slide', { x: -320, sk: 1, ex: 'outC' })
  /* up the broken pillar and over him */
  .k(19.95, 'runA', { x: -350, yaw: 130, step: 'AB' }).k(20.02, 'runAo', { x: -400, yaw: 180 }).k(20.1, 'runAf', { x: -426, y: 100 }).k(20.17, '~wallA', { x: -456, y: 118 }).k(20.25, '~wallB', { x: -462, y: 176 }).k(20.33, 'wallP', { x: -452, y: 232, flip: -28 })
  .k(20.42, 'flipT', { x: -424, y: 292, flip: -80, ey: 'outQ' }).k(20.64, 'flipO', { x: -372, y: 306, flip: -96 }).k(20.78, 'flipT', { x: -326, y: 216, flip: -110 }).k(20.88, 'land', { x: -300, y: 60, ln: -360, ey: 'inQ' }).k(20.96, 'land', { x: -292 })
  .k(21.1, 'duck', { x: -290, step: 'AB' }).k(21.2, 'duck', { x: -286 }).k(21.33, 'sideW', { x: -284, step: 'B' }).k(21.52, 'sideC', { pin: 'B' }).k(21.62, 'sideK', { pin: 'B', hit: 1 }).k(21.98, 'sideK', { pin: 'B' }).k(22.2, 'sideF', { pin: 'B' }).k(22.46, 'guard', { x: -330, yaw: 180, step: 'A' }).k(22.9, 'low', { x: -326, step: 'AB' }).k(23.9, 'low').k(24.6, 'stand', { x: -322, step: 'AB' })
  /* 04 breaking the speed limit */
  .k(25.1, 'stand').k(25.4, 'ready', { step: 'AB' }).k(26.18, 'ready').k(26.36, 'leanM', { step: 'AB', i: 1.3 }).k(26.46, 'leanM').k(26.58, 'hopW', { yaw: 188, step: 'AB' })
  .k(26.68, 'aerial', { y: 120, x: -318, yaw: 150, ln: 24 }).k(26.85, 'aerial', { y: 176, x: -310, yaw: 10, ln: 66 }).k(27.0, 'aerial', { y: 104, x: -304, yaw: -120, ln: 30 }).k(27.08, 'duck', { x: -302, yaw: -180, ln: 0 })
  .k(27.2, 'deflW', { x: -304, step: 'AB' }).k(27.32, 'defl', { x: -310, hit: 1 }).k(27.46, 'defl', { x: -304 }).k(27.72, 'caught', { x: -300, step: 'A' }).k(28.9, 'caught').k(29.5, 'smirk').k(29.72, 'smirk').k(29.98, 'calm', { x: -312, z: -24, step: 'AB' });
walk(ZERO, 30.16, .47, 4, -352, -1, { p: { 1: '~wkP', 2: 'wkO' }, c: { 2: 'wkA' }, w: [-44, -48, -34, -16, -8, -4, 14, 22, 10] });
ZERO
  .k(32.16, 'calm', { x: -664, z: 0, step: 'AB' }).k(32.2, 'calm', { tp: 1, x: -1132, z: 0, yaw: 0 }).k(32.48, 'calm').k(32.86, 'upW', { d: .3, x: -1124, step: 'AB' }).k(33.32, 'upW', { x: -1122 }).k(33.43, ['upW', { h: 52 }], { x: -1118 }).k(33.52, 'upC', { x: -1106, hit: 1 })
  .k(33.68, 'upE', { x: -1100, y: 150, i: 1.5 }).k(33.84, 'upE', { x: -1098, y: 158 }).k(34.06, 'land', { x: -1096 }).k(34.6, 'lookU', { x: -1094, step: 'AB' })
  /* 05 aerial combat */
  .k(35.95, 'lookU').k(36.34, 'launchW', { d: .34, step: 'AB' }).k(36.48, ['launchW', { h: 34 }]).k(36.54, 'launch', { i: 1.8, o: 1.2 }).k(36.62, 'rocket', { y: 330, tw: 0 }).k(37.02, 'rocket', { x: -1000, y: 2010, tw: 360 })
  .k(37.08, 'fkneeW', { x: -988, y: 2106, tw: 360, ln: 6 }).k(37.15, 'fknee', { x: -966, y: 2166, ln: -24, hit: 1 }).k(37.26, 'acrossW', { x: -992, y: 2206, ln: 0 }).k(37.34, 'across', { x: -976, y: 2226, hit: 1 }).k(37.41, 'ajabW', { x: -962, y: 2226 }).k(37.48, 'ahook', { x: -930, y: 2232, hit: 1 })
  .k(37.56, 'aupW', { x: -926, y: 2214 }).k(37.64, 'aup', { x: -914, y: 2236, hit: 1 }).k(37.72, 'acrossW', { x: -926, y: 2256 }).k(37.82, 'across', { x: -888, y: 2262, hit: 1, i: 1.4 }).k(37.92, 'across', { x: -878, y: 2264 })
  .k(38.08, 'hookKW', { x: -874, y: 2268, turn: 190, tw: 360 }).k(38.2, 'hookK', { x: -838, y: 2272, turn: 170, hit: 1, ri: 1.3, ro: .8 }).k(38.32, 'hookKW', { turn: 60 })
  .k(38.42, 'axeW', { tp: 1, x: -806, y: 2478, yaw: 0, tw: 0 }).k(38.52, 'axeW', { y: 2488 }).k(38.6, 'axe', { x: -800, y: 2420, hit: 1 }).k(38.72, 'axe', { y: 2404 })
  .k(38.8, 'flashW', { tp: 1, x: -652, y: 1990, yaw: 180, ln: 30 }).k(38.88, 'flashW', { y: 1984, ln: 40 }).k(38.98, 'flash', { x: -660, y: 2050, ln: -14, hit: 1, ri: 1.4, ro: .8 }).k(39.08, 'flash', { y: 2084, ln: -70 })
  .k(39.14, 'asideC', { tp: 1, x: -930, y: 2204, yaw: 0 }).k(39.22, 'asideC', { x: -926 }).k(39.32, 'aside', { x: -905, hit: 1 }).k(39.5, 'heldA', { x: -902 }).k(39.8, 'heldA', { x: -902 }).k(40.0, 'swung').k(40.75, 'swung')
  .k(40.77, 'thrown', { cut: 1, x: -1010, y: 2190, z: 0, yaw: 180, ln: 96 }).k(40.96, 'tuck', { x: -1196, y: 2206, ln: 186 }).k(41.14, 'wpush', { x: TOWER.x1 + 98, y: 2196, ln: 270, nofoot: 1 }).k(41.26, ['wland', { lk: .2 }], { x: TOWER.x1 + 36, y: 2190, nofoot: 1, i: 1.4 }).k(41.42, ['wland', { lk: .2 }], { x: TOWER.x1 + 34, y: 2200, nofoot: 1 });
wallRun(ZERO, 41.52, 42.44, 2250, 3090, 4); STAGE.onWall.push([ZERO, 41.24, 42.74]); // the tower's face is his ground here
ZERO
  .k(42.52, ['wland', { lk: .2 }], { x: TOWER.x1 + 40, y: 3130, nofoot: 1 }).k(42.6, ['wland', { lk: .2 }], { x: TOWER.x1 + 36, y: 3140, nofoot: 1 }).k(42.7, 'wpush', { x: TOWER.x1 + 112, y: 3168, nofoot: 1, i: 1.5 }).k(42.94, 'swP', { x: -1190, y: 3236, ln: 318, yaw: 260 }).k(43.2, 'swL', { x: -1060, y: 3250, ln: 354, yaw: 360 })
  .k(43.44, 'swL', { x: -978, y: 3204, ln: 346 }).k(43.56, 'swD', { x: -922, y: 3150, ln: 366, hit: 1 }).k(43.7, 'swD', { x: -914, y: 3140 }).k(43.86, 'swSW', { x: -950, y: 3134, ln: 356 }).k(43.98, 'swS', { x: -926, y: 3136, ln: 364, hit: 1 }).k(44.08, 'swS', { x: -926 })
  .k(44.18, 'swP', { x: -944, y: 3110, ln: 354, hit: 1 }).k(44.28, 'swP', { x: -950 }).k(44.4, 'swB', { x: -944, y: 3112 }).k(44.45, 'swB', { x: -944, y: 3110 }).k(44.56, 'swB', { x: -996, y: 3080, ln: 346, i: 1.5 })
  .k(44.66, 'swF', { x: -1010, y: 3096, ln: 372 }).k(44.76, 'swE', { x: -925, y: 3100, z: -30, ln: 380, i: 1.3, o: 1 }).k(44.9, 'swP', { x: -600, y: 3110, z: 0, yaw: 180, ln: 356 }).k(44.98, 'swF', { x: -590, ln: 372 }).k(45.08, 'swE', { x: -768, y: 3106, z: 30, ln: 380, i: 1.3, o: 1 }).k(45.22, 'swSW', { x: -960, y: 3110, z: 0, yaw: 360, ln: 356 })
  .k(45.4, 'swK', { x: -882, y: 3112, ln: 368, hit: 1 }).k(45.62, 'swK', { x: -888, ln: 372 }).k(45.88, 'swK', { x: -896, ln: 366 }).k(46.0, 'swK', { x: -900 }).k(46.1, 'stag', { x: -930, y: 3118, ln: 346, i: 1.5 }).k(46.5, 'stag', { x: -950, y: 3112, ln: 340 }).k(46.56, 'stag', { x: -950, y: 3108, ln: 338, o: 1.6 })
  .k(46.77, 'limpB', { x: -954, y: 2960, ln: 384, i: 1.2, o: 1 }).k(47.0, 'limpA', { x: -960, y: 2300, ln: 300 })
  /* 06 the fall */
  .k(47.02, 'limpA', { cut: 1, x: -880, y: 1800, yaw: 0, ln: -60 }).k(47.4, 'limpB', { x: -500, y: 1060, ln: -180 }).k(47.88, 'limpA', { x: 0, y: 40, ln: -300, ey: 'inQ' })
  .k(47.9, 'prone', { cut: 1, x: -4, y: 11, yaw: 14, ln: 88 }).k(49.1, 'prone').k(49.62, 'push1', { y: 24, ln: 62 }).k(50.0, 'knees', { x: 2, ln: 0 }).k(50.32, 'rise1', { x: 6, step: 'A' }).k(50.56, 'rise2', { x: 6 }).k(50.68, ['rise2', { hp: [10, 10, 10], ch: [16, 30, 16], h: 85 }], { x: 4 }).k(50.86, 'kneel', { x: 0, hit: 1.4 })
  .k(52.5, 'kneel').k(52.86, 'kneelL').k(53.12, 'kneelL').k(53.46, 'kneelR').k(53.62, 'kneelR').k(54.0, 'kneelD')
  /* 07 limit break */
  .k(56.0, 'kneelD').k(56.7, 'kneelF').k(57.2, 'kneelF').k(57.86, 'kneelU').k(58.18, 'kneelU').k(58.38, 'burstI', { y: 64 }).k(58.48, 'burst', { y: 116, i: 1.7 }).k(59.2, 'burst', { y: 138 }).k(59.8, 'burst', { y: 134 })
  .k(59.82, 'ultraF', { cut: 1, x: 0, y: 158, yaw: 58 }).k(60.5, 'ultraF', { y: 146 }).k(61.3, 'ultra', { ey: 'inQ', yaw: 54 }).k(62.1, 'ultra').k(62.8, 'ultraU').k(63.7, 'ultraU').k(64.24, ['ultraS', { h: 88, ch: [16, 20, 0] }], { yaw: 0, x: 4, step: 'AB' }).k(64.73, 'ultraS', { x: -4 })
  /* 08 godspeed: seven techniques, seven directions */
  .k(65.06, 'lungeW', { tp: 1, x: 232, yaw: 0 }).k(65.16, 'lungeW', { x: 236 }).k(65.3, 'lunge', { x: 324, hit: 1, step: 'B' }).k(65.48, 'lunge', { x: 320 })
  .k(65.52, 'bkickW', { tp: 1, x: 776, y: 168, yaw: 180 }).k(65.6, 'bkickW', { x: 774 }).k(65.72, 'bkick', { x: 758, y: 166, hit: 1 }).k(65.86, 'bkick', { x: 756 })
  .k(65.92, 'axeW', { tp: 1, x: 482, y: 436, yaw: 0 }).k(66.0, 'axeW', { y: 444 }).k(66.1, 'axe', { y: 404, hit: 1 }).k(66.24, 'axe', { y: 388 })
  .k(66.3, 'upW', { tp: 1, x: 416, yaw: 0 }).k(66.38, 'upW', { x: 430 }).k(66.48, 'upC', { x: 512, hit: 1, step: 'B' }).k(66.6, 'upE', { x: 520, y: 140 })
  .k(66.64, 'hookKW', { tp: 1, x: 712, y: 404, yaw: 40 }).k(66.72, 'hookKW', { yaw: 80 }).k(66.82, 'hookK', { x: 700, yaw: 180, hit: 1, ri: 1.3, ro: .8 }).k(66.94, 'hookK', { yaw: 214 })
  .k(66.98, 'fkneeW', { tp: 1, x: 420, y: 436, yaw: 0 }).k(67.04, 'fkneeW', { x: 424 }).k(67.12, 'kneeB', { x: 462, hit: 1 }).k(67.24, 'kneeB', { x: 470 })
  .k(67.28, 'hamW', { tp: 1, x: 520, y: 640, yaw: 0 }).k(67.42, 'hamW', { y: 650, ln: -10 }).k(67.52, 'ham', { x: 528, y: 580, ln: 14, hit: 1 }).k(67.66, 'ham', { x: 490, y: 480 }).k(67.88, 'land', { x: 410, ln: 0, ey: 'inQ' }).k(68.0, 'land').k(68.22, 'beckon', { x: 420, step: 'BA', i: 1.2 }).k(68.36, 'beckonF')
  .k(68.48, 'beckon', { x: 422 }).k(68.62, 'dodgeS', { x: 466, step: 'AB', i: 1.3 }).k(68.72, 'dodgeS').k(68.88, 'dodgeD', { x: 452, step: 'A' }).k(68.98, 'dodgeD').k(69.16, 'dodgeB', { x: 420, step: 'AB' }).k(69.26, 'dodgeB').k(69.46, 'limbo', { x: 418, step: 'AB' }).k(69.72, 'limbo', { x: 416 })
  .k(69.84, 'dodgeD', { x: 420, step: 'AB' }).k(69.92, 'torW', { x: 424, y: 132, yaw: -70 }).k(70.0, 'torW', { x: 432, y: 158, yaw: -230 }).k(70.1, 'tor', { x: 440, y: 164, yaw: -360, hit: 1, ri: 1.2, ro: .6 }).k(70.36, 'tor', { x: 448, y: 150, yaw: -372 }).k(70.62, 'land', { x: 456, yaw: -360 }).k(71.1, 'guard', { x: 456, step: 'AB' }).k(71.6, 'low', { step: 'AB' })
  .k(73.6, 'ultra', { cut: 1, x: 600, yaw: 34 })
  /* 09 the final clash */
  .k(75.2, 'ultra').k(75.72, 'charge', { yaw: 0, step: 'AB' }).k(79.5, 'charge').k(79.84, 'beamW', { d: .28 }).k(79.92, 'beamW').k(80.0, 'beam', { hit: 1, step: 'B' }).k(80.5, 'beam', { x: 588, sk: 1 }).k(81.3, ['beam', { h: 60, ch: [0, 36, 0] }], { x: 570, sk: 1, ex: 'lin' }).k(82.3, ['beam', { h: 50, ch: [0, 44, 0], hd: [0, 30, 0] }], { x: 548, sk: 1, ex: 'lin' }).k(82.75, ['beam', { h: 48, ch: [0, 46, 0], hd: [0, 34, 0] }], { x: 540, sk: 1, ex: 'lin' }).k(83.1, ['beam', { h: 54, ch: [0, 36, 0] }], { x: 537, sk: 1, ex: 'lin' }).k(83.62, 'beamH', { sk: 1, x: 532 }).k(83.96, ['beamH', { h: 50, a: [-50, 56, 26] }], { x: 528 })
  .k(84.08, 'flyW', { x: 566, y: 96, ln: 30 }).k(84.34, ['flyW', { hd: [0, -46, 0], ch: [58, -12, 0], a: [-14, 34, 27], b: [54, 88, -10], ea: 50 }], { x: 1180, y: 250, ln: 54 }).k(84.52, ['flyW', { hd: [0, -52, 0], ch: [60, -14, 0], a: [-14, 30, 27], b: [58, 88, -10], ea: 50 }], { x: 1606, y: 384, ln: 62 }).k(84.6, ['flyW', { hd: [0, -46, 0], ch: [20, -6, 0], a: [40, 62, 14], b: [20, 60, -26] }], { x: 1796, y: 444, ln: 66 }).k(84.7, 'flyP', { x: 2076, y: 533, ln: 70 }).k(85.4, 'flyP', { x: 2224, y: 588, ln: 70 }).k(85.5, 'flyP', { x: 2292, y: 606, ln: 70, o: 1 }).k(85.7, 'flyP', { x: 2336, y: 618 })
  /* 10 the aftermath */
  .k(85.98, 'weary', { cut: 1, x: 2300, z: 0, yaw: 34 }).k(86.9, 'weary').k(87.25, ['stand', { h: 103 }], { yaw: -40, step: 'AB' });
walk(ZERO, 87.6, .5, 5, 40, 1, { z: 1 }); for (const k of ZERO.keys) if (k.t >= 87.59 && k.t < 91) { k.yaw = -90; k.x = 2300; }

/* ============================ VOID ================================== */
VOID
  .k(0, 'descend', { x: 850, y: 1700, yaw: 150 }).k(9.4, 'descend', { y: 1060 }).k(10.7, 'descend', { y: 760 }).k(11.12, 'vdrop', { y: 330, i: 1.3 }).k(11.3, 'vthree', { ey: 'inQ', hit: 1.4 }).k(11.8, 'vthree').k(12.2, 'vrise', { step: 'B' }).k(12.6, 'vtall', { yaw: 166, step: 'AB' }).k(12.78, 'vneckA').k(13.0, 'vneckB')
  .k(13.14, 'vtall').k(13.42, 'vraise', { d: .26 }).k(13.88, 'vraise').k(13.98, 'vcrush', { hit: 1.5 }).k(14.3, 'vcrush').k(14.76, 'vguard', { yaw: 180, step: 'AB' })
  .k(15.02, 'vguard').k(15.16, 'vlow', { d: .12, x: 862 }).k(15.23, 'vdashO', { pin: 'B', i: 1.5 });
run(VOID, 15.3, 15.56, 760, 260, { n: 2 }); run(VOID, 15.561, 15.9, 1230, 540, { cut: 1, n: 2, f: 1 });
VOID
  .k(15.94, 'vcrossA', { x: 474, y: 100, yaw: 180 }).k(16.0, 'vcross', { x: 366, hit: 1 }).k(16.17, 'vcrossP', { x: 356 }).k(16.4, 'vcrossP', { x: 357 }).k(16.56, 'vhookW', { x: 376, sk: 1 })
  .k(16.74, 'vhook', { x: 286, step: 'A', i: 1.5, o: 1 }).k(16.83, 'vhookF', { x: 280 }).k(16.94, 'vparry', { x: 300, step: 'A' }).k(17.07, 'vblock', { x: 304 }).k(17.09, 'vblock', { x: 304 })
  .k(17.24, 'vblockR', { x: 340, sk: 1, e: 'outC', ex: 'outC' }).k(17.45, 'vblockR', { x: 342 }).k(17.55, 'vopen', { x: 384, i: 1.6 }).k(17.7, 'vcoil', { x: 398 })
  .k(17.82, 'vjump', { x: 384, y: 176 }).k(18.06, 'vhamW', { x: 358, y: 272 }).k(18.3, 'vhamW', { x: 350, y: 252 }).k(18.46, 'vham', { x: 338, y: 176, hit: 1, ri: 1.4, ro: .8 }).k(18.7, 'vpress', { x: 318 })
  .k(18.86, 'vteepW', { x: 330, step: 'A' }).k(18.97, 'vteep', { x: 352, hit: 1 }).k(19.12, 'vteep', { x: 352 }).k(19.3, 'vguard', { x: 326 }).k(19.44, 'vlow', { x: 330 }).k(19.53, 'vdashO', { pin: 'B', i: 1.4 });
run(VOID, 19.6, 20.26, 262, -300, { n: 3 });
VOID
  .k(20.32, 'vcrossA', { x: -350, y: 98 }).k(20.4, 'vcross', { x: -404, hit: 1 }).k(20.52, 'vcrossP', { x: -416 }).k(20.72, 'vcrossP', { x: -418 }).k(20.9, 'vlook', { x: -412 }).k(21.02, '~vbackW', { yaw: 140, x: -406, step: 'A' })
  .k(21.14, '~vbackF', { yaw: 82, x: -396, ri: 1.2, ro: .8 }).k(21.24, '~vbackE', { yaw: 28, x: -392 }).k(21.42, 'vgasp', { yaw: 4, x: -404, step: 'AB' }).k(21.62, 'vgasp', { x: -406 })
  .k(21.76, 'vfold', { x: -452, y: 128, ln: 10, i: 1.4 }).k(22.12, 'vfly', { x: -1060, y: 150, ln: -24 }).k(22.4, 'vfly', { x: -1262, y: 30, ln: -84, ey: 'inQ' }).k(22.7, 'vlie', { x: -1290, y: 16, ln: -88 })
  /* 04 */
  .k(24.9, 'vcoil', { cut: 1, x: -1236, yaw: 0 }).k(25.02, 'vcoil').k(25.16, 'vburst', { x: -1190, y: 196, i: 1.6 }).k(25.42, 'vburst', { x: -1110, y: 150 }).k(25.54, 'vlow', { x: -1080 }).k(25.76, 'vthW', { x: -1078, step: 'A' }).k(25.86, 'vthW').k(25.98, 'vth', { x: -1062, i: 1.6, o: .8 }).k(26.1, 'vthF', { x: -1058 })
  .k(26.32, '~vthW', { x: -1064, step: 'AB' }).k(26.46, '~vth', { x: -1048, i: 1.6, o: .8 }).k(26.58, '~vthF', { x: -1044 }).k(26.8, 'vthW', { x: -1056, step: 'AB' }).k(26.92, 'vth', { x: -1044, i: 1.6, o: .8 }).k(27.02, 'vthF').k(27.18, 'vpushW', { x: -1052, step: 'A' }).k(27.3, 'vpush', { x: -1040, i: 1.6 }).k(32.92, 'vpush')
  .k(33.08, 'vglance', { x: -1042 }).k(33.32, 'vgasp', { yaw: 160, x: -1034, step: 'AB' }).k(33.52, 'vgasp', { yaw: 180, x: -1028 })
  .k(33.7, 'vlaunch', { x: -1020, y: 190, ln: -8, i: 1.5 }).k(34.3, 'vlaunch', { x: -1010, y: 720, ln: -70 }).k(34.95, 'vtumb', { x: -980, y: 1290, ln: -170 }).k(35.7, 'vtumb', { x: -950, y: 1800, ln: -260 }).k(36.4, 'vtumb', { x: -920, y: 2080, ln: -330 }).k(36.96, 'vairG', { x: -900, y: 2176, ln: -360, yaw: 180 })
  /* 05 */
  .k(37.15, 'vairG', { x: -896, y: 2178 }).k(37.23, 'vhitB', { x: -880, y: 2214, ln: -354, i: 1.5 }).k(37.34, 'vhitB', { x: -866, y: 2222 }).k(37.41, 'vhitL', { x: -854, y: 2226, ln: -366, i: 1.5 }).k(37.48, 'vhitL', { x: -850 }).k(37.55, 'vhitB', { x: -844, y: 2232, ln: -352, i: 1.5 }).k(37.64, 'vhitB', { x: -844 }).k(37.72, 'varch', { x: -834, y: 2256, ln: -372, i: 1.5 }).k(37.82, 'varch', { x: -826, y: 2260 })
  .k(37.9, 'vhitR', { x: -790, y: 2262, ln: -368, i: 1.5 }).k(38.08, 'vairG', { x: -758, y: 2262, ln: -360 }).k(38.2, 'vairG', { x: -752 }).k(38.3, 'vsnap', { x: -722, y: 2272, turn: 90, ln: -372, i: 1.5 }).k(38.6, 'vsnap', { x: -704, y: 2280, turn: 270, ln: -360 }).k(38.7, 'vspike', { x: -704, y: 2190, i: 1.5 })
  .k(38.98, 'vhitB', { x: -748, y: 2040, ln: -350 }).k(39.1, 'varch', { x: -768, y: 2130, ln: -380, i: 1.5 }).k(39.26, 'vcatch', { x: -776, y: 2196, ln: -360 }).k(39.32, 'vcatch', { x: -776, y: 2200 }).k(39.44, 'vcatch', { x: -764 }).k(39.8, 'vcatch', { x: -764 }).k(40.0, 'vswing').k(40.7, 'vswing').k(40.82, 'vrel', { yaw: 900 }).k(41.1, 'vrel', { y: 2210 }).k(41.4, 'vhover', { x: -790, y: 2330 })
  .k(41.62, 'vcast', { d: .1, y: 2440 }).k(41.82, '~vcast', { y: 2580 }).k(42.02, 'vcast', { y: 2720 }).k(42.22, '~vcast', { y: 2850 }).k(42.55, 'vhover', { x: -760, y: 3020 }).k(42.98, 'vbl0', { x: -720, y: 3076 }).k(43.22, 'vbl0').k(43.36, 'vbl1', { i: 1.5 }).k(43.44, 'vbl1')
  .k(43.53, 'vxg', { x: -716, y: 3088 }).k(43.56, 'vxg').k(43.72, 'vxg', { x: -700, y: 3076 }).k(43.84, 'vbl1', { x: -712 }).k(43.95, 'vpar', { x: -712, y: 3084 }).k(43.99, 'vpar').k(44.08, 'vthrW', { x: -724, y: 3150 }).k(44.18, 'vthr', { x: -752, y: 3158, hit: 1 }).k(44.24, 'vthr', { x: -756 }).k(44.34, 'vslW', { x: -766, y: 3204 }).k(44.45, 'vsl', { x: -780, y: 3205, hit: 1 }).k(44.56, 'vsl', { x: -790, y: 3176 })
  .k(44.66, 'vdsA', { x: -766, y: 3096 }).k(44.76, 'vdsE', { x: -775, y: 3096, z: 30, i: 1.3, o: 1 }).k(44.9, 'vdsE', { x: -1090, z: 0, yaw: 1080 }).k(44.98, 'vdsA', { x: -1096 }).k(45.08, 'vdsE', { x: -916, z: -30, i: 1.3, o: 1 }).k(45.22, 'vslW', { x: -690, z: 0, yaw: 1260 })
  .k(45.4, 'vlock', { x: -744, y: 3096, hit: 1 }).k(45.62, 'vlock', { x: -752 }).k(45.84, 'vlock', { x: -760 }).k(45.92, 'vscW', { x: -752 }).k(46.0, 'vsc', { x: -772, y: 3108, hit: 1 }).k(46.12, 'vsc', { x: -778 }).k(46.38, 'vdhW', { x: -880, y: 3240 }).k(46.47, 'vdhW', { x: -884, y: 3262 }).k(46.56, 'vdh', { x: -930, y: 3204, hit: 1 }).k(46.72, 'vdh', { y: 3190 }).k(47.0, 'vdh', { y: 3150 })
  /* 06 */
  .k(50.2, 'descend', { cut: 1, x: 340, y: 880, yaw: 180 }).k(51.1, 'descend', { y: 230 }).k(51.36, 'vtouch', { ey: 'outQ' }).k(51.8, 'vtall', { step: 'AB' }).k(52.24, 'vcomm', { d: .3 }).k(57.62, 'vcomm').k(57.86, ['vcomm', { ch: [34, -14, 0], b: [10, 108, -30] }]).k(57.98, 'vorder', { hit: 1.4, step: 'AB' }).k(58.46, 'vorder')
  /* 07 */
  .k(58.6, 'vshield', { x: 356, sk: 1, i: 1.4 }).k(59.7, 'vshield', { x: 398, sk: 1, ex: 'outC' }).k(60.8, 'vshield').k(61.9, 'vlower', { step: 'AB' }).k(63.1, 'vlower').k(63.56, 'vstep', { x: 428, step: 'B' }).k(64.0, 'vstep').k(64.4, 'vstep', { x: 446, step: 'BA' }).k(65.3, 'vstep')
  /* 08 */
  .k(65.4, 'vfold', { x: 482, y: 128, ln: 8, i: 1.5 }).k(65.72, 'vfly', { x: 652, y: 150, ln: -16 }).k(65.8, 'varch', { x: 634, y: 164, ln: 10, i: 1.5 }).k(66.1, 'varch', { x: 566, y: 306, ln: 24 }).k(66.2, 'vspike', { x: 570, y: 150, ln: 40, i: 1.5 }).k(66.27, 'vlie', { x: 574, y: 26, ln: 84, ey: 'lin' }).k(66.48, 'vhitB', { x: 586, y: 118, ln: 30 })
  .k(66.58, 'vlaunch', { x: 592, y: 230, ln: -10, i: 1.5 }).k(66.82, 'vlaunch', { x: 604, y: 398, ln: -34, turn: 0 }).k(66.92, 'vsnap', { x: 580, y: 420, turn: -120, ln: -10, i: 1.5 }).k(67.12, 'vsnap', { x: 526, y: 430, turn: -240, ln: 0 }).k(67.2, 'vhitB', { x: 548, y: 444, ln: 14, i: 1.5 }).k(67.52, 'vhitB', { x: 600, y: 500, ln: 20 }).k(67.6, 'vspike', { x: 610, y: 380, ln: 60, i: 1.5 }).k(67.72, 'vlie', { x: 636, y: 18, ln: 88, ey: 'lin' })
  .k(68.04, 'vlie').k(68.2, 'vcoil', { x: 640, ln: 0 }).k(68.34, 'vcoil', { x: 640 }).k(68.5, 'vcrossW', { x: 626, step: 'AB' }).k(68.62, 'vcross', { x: 594, i: 1.6, o: .8, step: 'A' }).k(68.76, 'vhookW', { x: 590, step: 'A' }).k(68.9, 'vhook', { x: 564, i: 1.6, o: 1, step: 'A' }).k(69.0, 'vhookF', { x: 560 })
  .k(69.08, 'vrhW', { x: 566, step: 'A' }).k(69.18, 'vrh', { x: 560, i: 1.6, o: 1 }).k(69.28, 'vrh', { x: 558, yaw: 1300 }).k(69.4, 'vswipeW', { x: 556, yaw: 1260, step: 'AB' }).k(69.54, 'vswipe', { x: 540, i: 1.4, o: 1, step: 'A' }).k(69.74, 'vswipe', { x: 538 }).k(69.94, 'vhookF', { x: 542 }).k(70.1, 'vgasp', { x: 552, step: 'AB' })
  .k(70.24, 'vfold', { x: 620, y: 134, ln: 1090, yaw: 1260, i: 1.4 }).k(71.1, 'vfly', { x: 1990, y: 160, ln: 1056 }).k(71.36, 'vbrakeA', { x: 2230, y: 150, ln: 1080 }).k(71.75, 'vbrakeA', { x: 2352, y: 124 }).k(72.25, 'vrage').k(72.6, 'vrage').k(73.4, 'vascend', { x: 2400, y: 520 })
  /* 09 */
  .k(75.4, 'vascend', { y: 540 }).k(75.95, 'vcharge').k(79.6, 'vcharge').k(79.86, ['vcharge', { a: [22, 60, 20], b: [20, 40, -20], ch: [-10, -6, 0] }]).k(80.0, 'vbeam', { hit: 1 }).k(81.2, 'vbeam').k(81.7, ['vbeam', { ch: [0, 38, 0], hd: [0, -6, 0] }], { x: 2392 }).k(82.6, ['vbeam', { ch: [0, 44, 0], hd: [0, -10, 0] }], { x: 2384 }).k(83.6, ['vbeam', { ch: [0, 40, 0] }], { x: 2386 }).k(84.5, 'vbeam', { x: 2394 }).k(84.82, 'vshock', { d: .24 }).k(85.5, 'vshock').k(85.62, 'vlaunch', { ln: 1060, x: 2440 }).k(85.8, 'vlaunch', { x: 2500 })
  .k(85.98, 'vkneelD', { cut: 1, x: 2560, z: 0, yaw: 180 });

/* VOID swings ZERO by the ankle: ZERO orbits him in real 3-D */
const spinYaw = T => 900 - 720 + 720 * EASE.inQ(inv(39.82, 40.76, T));
VOID.over.push([39.82, 40.76, (T, f) => { f.yaw = spinYaw(T); }]);
ZERO.over.push([39.82, 40.76, (T, f) => {
  const w = ss(39.82, 40.02, T), y = spinYaw(T) * RAD, v = {}; VOID.rootAt(VOID.clk.at(T), v); const r = 206;
  f.x = lerp(f.x, v.x + Math.cos(y) * r, w); f.z = lerp(0, -Math.sin(y) * r, w); f.y = lerp(f.y, v.y + 48, w); f.yaw = lerp(0, spinYaw(T), 1); f.ln = 90 * w - (T < 39.9 ? 0 : 0); if (T < 40.02) f.yaw = spinYaw(T) - 180 * (1 - w);
}]);
VOID.over.push([73.2, 80, (T, f) => { f.y += 7 * Math.sin(T * 1.9) * ss(73.2, 74, T); }], [41.3, 43.4, (T, f) => { f.y += 5 * Math.sin(T * 3); }]);
ZERO.over.push([80, 83.6, (T, f) => { const q = ss(80, 82.5, T); f.x += Math.sin(T * 71) * q * .9; f.p[4] += Math.sin(T * 57) * q * 1.6; }]);
VOID.over.push([80, 84.4, (T, f) => { const q = ss(80, 82.5, T); f.x += Math.sin(T * 67) * q * .9; f.p[4] += Math.sin(T * 61) * q * 1.6; }]);
for (const [c, s] of [[ZERO, 84], [VOID, 78]]) c.over.push([16.09, 16.42, (T, f) => { f.x += Math.sin(T * s) * 1.4; f.p[4] += Math.sin(T * s * .8) * 1.6; }]);
ZERO.over.push([50.4, 50.8, (T, f) => { f.p[4] += Math.sin(T * 60) * 1.4; f.x += Math.sin(T * 47) * .8; }], [56.6, 58.3, (T, f) => { f.p[4] += Math.sin(T * 63) * .8 * ss(56.6, 58, T); }]);
ZERO.breath = C([0, .7], [50.8, .7], [51, 2.8], [54, 1.8], [57, .6], [85.9, .6], [86, 2.6]);
VOID.breath = C([0, .8], [57, .8], [60, 1.6], [70, 1.2], [90, .8]);

/* ============================ CONTACT =============================== */
const FISTS = [252, -156, -4];
hit(16.0, ZERO, 'HA', () => FISTS, [0, -1], { pw: 1, stop: .085, frame: 1, snd: 'clash', col: 'w', ring: 1, point: FISTS, post: .42, rc: .5, back: .5 });
VOID.contacts.push({ t: 16.0, limb: 'HB', pre: .07, post: .42, tgt: () => FISTS });
hit(16.94, ZERO, 'HB', HA, [1, 0], { pw: .3, stop: .03, snd: 'jab' });
hit(17.09, ZERO, 'HA', mid(VOID, WB, EB), [1, -.1], { pw: .55, stop: .05, snd: 'punch' });
hit(17.45, ZERO, 'EB', null, [1, -.15], { pw: .7, stop: .06, snd: 'punch' });
hit(18.46, VOID, 'HB', mid(ZERO, WA, WB), [-.4, 1], { pw: .9, stop: .09, frame: 2, snd: 'heavy', col: 'r', ring: 1, ground: 1, post: .3 });
hit(18.97, VOID, 'FB', mid(ZERO, WA, WB), [-1, 0], { pw: .8, stop: .06, snd: 'kick', col: 'r' });
hit(20.4, VOID, 'HB', () => [-512, -150, 0], [-1, 0], { pw: .8, stop: .05, snd: 'heavy', col: 'r', rc: 0, off: 0, post: .3 });
hit(21.62, ZERO, 'FA', LOW, [-1, -.15], { pw: 1, stop: .11, frame: 1, snd: 'kick', col: 'b', ring: 1, zap: 1, pre: .08, post: .3, rc: 1.2 });
hit(33.52, ZERO, 'HA', HEAD, [.12, -1], { pw: 1, stop: .11, frame: 2, snd: 'heavy', col: 'b', ring: 1, zap: 1, ground: 1, post: .1, rc: 1.2 });
hit(37.15, ZERO, 'KA', LOW, [.5, -1], { pw: .75, stop: .05, snd: 'punch', ring: 1 });
hit(37.34, ZERO, 'HA', HEAD, [1, 0], { pw: .45, stop: .03, snd: 'jab', post: .08 }); hit(37.48, ZERO, 'HB', MID, [1, -.2], { pw: .45, stop: .03, snd: 'jab', post: .07 });
hit(37.64, ZERO, 'HA', HEAD, [.4, -1], { pw: .55, stop: .035, snd: 'punch', post: .07 }); hit(37.82, ZERO, 'HA', HEAD, [1, -.1], { pw: .7, stop: .05, snd: 'punch', post: .12 });
hit(38.2, ZERO, 'FA', HEAD, [1, -.1], { pw: .85, stop: .07, snd: 'kick', ring: 1, zap: 1 });
hit(38.6, ZERO, 'FA', NECK, [.1, 1], { pw: .85, stop: .06, snd: 'kick', ring: 1, zap: 1 });
hit(38.98, ZERO, 'FA', MID, [-.3, -1], { pw: .85, stop: .06, snd: 'kick', ring: 1, zap: 1 });
hit(39.32, VOID, 'HA', T => ZERO.raw(T).J.slice(AA * 3, AA * 3 + 3), [0, -1], { pw: .45, stop: .08, snd: 'grab', col: 'r', post: .9, pre: .1, rc: .2, off: 0 });
VOID.contacts.push({ t: 39.36, limb: 'HB', off: 0, pre: .1, post: .9, tgt: T => { const J = ZERO.raw(T).J; return [lerp(J[AA * 3], J[KA * 3], .25), lerp(J[AA * 3 + 1], J[KA * 3 + 1], .25), lerp(J[AA * 3 + 2], J[KA * 3 + 2], .25)]; } });
/* blades */
blade(43.56, [.3, 1], { pw: .85, stop: .06, ring: 1 }); blade(43.98, [1, -.2], { vb: 'B' }); blade(44.18, [-1, -.4], { vb: 'A', pw: .6 }); blade(44.45, [-.6, 1], { pw: .8, stop: .05 });
blade(44.76, [0, -1], { pw: .7, ring: 1 }); blade(45.08, [0, -1], { pw: .7, ring: 1 }); blade(45.4, [0, -1], { pw: .85, stop: .06, ring: 1 }); blade(46.0, [-1, -.3], { pw: 1, stop: .09, snd: 'shatter', col: 'b', ring: 1, rc: 0, back: 1 });
hit(46.56, VOID, 'HA', MID, [-.15, 1], { pw: 1, stop: .12, frame: 2, snd: 'heavy', col: 'r', ring: 1 });
/* seven strikes */
hit(65.3, ZERO, 'HA', LOW, [1, -.05], { pw: .9, stop: .07, frame: 3, snd: 'punch', col: 'b', ring: 1, zap: 1, n: 1 });
hit(65.72, ZERO, 'FA', MID, [-1, -.4], { pw: .85, stop: .05, snd: 'kick', col: 'b', ring: 1, zap: 1, n: 2 });
hit(66.1, ZERO, 'FA', NECK, [.1, 1], { pw: .85, stop: .05, snd: 'kick', col: 'b', ring: 1, zap: 1, n: 3 });
hit(66.48, ZERO, 'HA', MID, [.1, -1], { pw: .85, stop: .05, snd: 'punch', col: 'b', ring: 1, zap: 1, ground: 1, n: 4 });
hit(66.82, ZERO, 'FA', HEAD, [-1, 0], { pw: .85, stop: .045, snd: 'kick', col: 'b', ring: 1, zap: 1, n: 5 });
hit(67.12, ZERO, 'KA', LOW, [1, -.3], { pw: .85, stop: .045, snd: 'punch', col: 'b', ring: 1, zap: 1, n: 6 });
hit(67.52, ZERO, 'HA', NECK, [.15, 1], { pw: 1, stop: .1, frame: 1, snd: 'heavy', col: 'b', ring: 1, zap: 1, n: 7 });
ZERO.contacts.push({ t: 67.52, limb: 'HB', off: 13, pre: .07, post: .14, tgt: T => VOID.raw(T).J.slice(NECK * 3, NECK * 3 + 3) });
hit(70.1, ZERO, 'FA', MID, [1, -.1], { pw: 1, stop: .11, frame: 1, snd: 'kick', col: 'b', ring: 1, zap: 1, post: .3, rc: 1.2 });
hit(85.5, ZERO, 'HA', HEAD, [1, -.1], { pw: 1, stop: .09, snd: 'final', col: 'w', pre: .1 });

/* speed ramps: [from, to, speed, ramp, 1 = the world alone] */
SLOW.push([17.94, 18.32, .3, .06], [20.44, 20.72, .3, .05], [21.36, 21.56, .3, .05], [27.62, 29.7, .055, .07], [29.66, 32.92, 0, .02, 1], [39.4, 39.76, .3, .05], [43.1, 43.4, .45, .1], [45.46, 45.86, .5, .06], [67.3, 67.46, .4, .04], [69.44, 69.74, .25, .05], [84.72, 85.5, .1, .05]);
