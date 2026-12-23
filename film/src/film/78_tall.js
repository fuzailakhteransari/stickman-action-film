/* =====================================================================
   7e. TALL FORMAT — directions for the 9:16 framing, per shot name
   Meaning of the letters: engine/79_tall.js. 'c' the clones, 'o' the beam clash (HOOK.points).
   ===================================================================== */
Object.assign(FR, {
  fist: { w: 960, cx: 985, cy: 545, an: .5 }, black: { w: 1080, cx: 960, cy: 540, an: .5 }, standoff: { w: 1660 },
  launch: { who: 'z', w: [900, 960], dx: 70 }, sprintZ: { who: 'z', w: 980 }, converge: { wmax: 1700, sw: 9 }, slideZ: { who: 'z', w: [1450, 900], dx: [200, 40], sw: 9 },
  pillar: { wmax: 1420 }, blown: { who: 'v', w: 960 }, cast: { wmax: 1360 }, swing: { wmax: 1220 }, hurled: { who: 'z', w: 1000 }, twin: { who: 'v', w: 960 },
  duel: { wmax: 1400, sw: 9 }, passes: { wmax: 1300, sw: 10 }, edge: { wmax: 1180 }, circle: { who: 'zvc', wmax: 1320 }, silence: { who: 'zvc', wmax: 1360 },
  volley: { who: 'z', w: [1320, 1040] }, reborn: { who: 'z', w: [1300, 860] }, hammerfall: { wmax: 1240 }, patience: { wmax: 1200 }, limbo: { wmax: 1400 },
  omen: { cx: [850, 1120], cy: [640, 560], w: [800, 880] }, pullback: { sy: 16, sx: 14 }, strain: { wmax: 1300 },
  /* two fighters 1700 units apart do not fit side by side: the whole axis is rolled so the beams run corner to corner */
  pullout: { r: [0, -.42], cx: [880, 970], cy: [600, 600], w: [1080, 1560] }, release: { r: -.42, wmax: 1560 }, push: { r: -.36, wmax: 1560 }
});
