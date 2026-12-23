/* =====================================================================
   7e. TALL FORMAT — directions for the 9:16 framing, per shot name.   Meaning of the letters: engine/79_tall.js
   A shot without an entry is framed automatically round both fighters. Two fighters far apart need a decision: whom do we follow?
   ===================================================================== */
Object.assign(FR, {
  open: { wmax: 1560 }, coil: { who: 'v', w: 900 }, charge: { who: 'v', w: 960 }, wait: { who: 'z', w: 900 }, rush: { wmax: 1300 }, beckon: { who: 'z', w: 860 }, rage: { who: 'v', w: 900 },
  thrown: { who: 'v', w: 980 }, rest: { who: 'z', w: 900 }, rain: { who: 'z', w: [1300, 1000], sw: 30 }
});
