/* =====================================================================
   9b. DESK — what a cue sheet is written with
   cue(T, sound, level, options)   one recording; T is the second at which its landing point is heard
   blow(T, pan, level, [[sound, weight, options] ...], options)   one hit out of layers
   blink(T, from, to, number, level)   a teleport;   duck(T, dB, hold, release)   everything else steps back
   gap(T, dB, length)   a short vacuum;   lane(name, [[T, dB] ...])   automation of music, stems, ambience
   Levels are loudness in dB: the biggest hit about -5, a light punch -16, a footstep -30.
   ===================================================================== */
const DESK = (() => {
  const { cue, duck, gap, lane } = SOUND;
  /** One blow built from layers: L is the loudness of the whole stack, each layer is [sound, weight, options].
      Every layer dies quickly except the one with a small dec: that one carries the tail. Every blow has its own recipe. */
  const DEC = { body: 34, bone: 0, sub: 30, boom: 24, blast: 26, slab: 24, thunder: 24, zap: 30, tectonic: 20, ground: 22, metal: 20, debris: 14, power: 24, flame: 24, orb: 0, sword: 0, arc: 0 };
  const blow = (t, pan, L, parts, o = {}) => { const sum = 10 * Math.log10(parts.reduce((e, q) => e + 10 ** (q[1] / 10), 0)); if (L > -11.6 && o.gap !== 0) gap(t, L > -8 ? 14 : 10, o.gap || (L > -8 ? .075 : .05)); for (const [id, w, x] of parts) { const d = DEC[id.split('_')[0]]; cue(t, id, L + 1.5 - sum + w, { pan, city: -14, ...(d ? { dec: d } : {}), ...o, ...x }); } };
  /** loudness of a blow from its strength 0..1 */
  const P = p => -8.4 - (1 - p) * 9;
  /** teleport: air is sucked in, the gap closes, air rushes across, arrival snaps, electricity settles */
  const SUCK = ['suck_air_1', 'suck_electric_1', 'suck_air_2', 'suck_electric_2', 'suck_glass_1'], LEN = [.57, .5, .37, .58, .6], POP = ['air_pop_1', 'air_pop_3', 'air_pop_2'], RUSH = ['air_rush_1', 'air_rush_3', 'air_rush_2', 'air_rush_4'], SNAP = ['arrive_snap_1', 'arrive_snap_3', 'arrive_snap_4', 'arrive_snap_2', 'arrive_snap_5'], ARC = ['arc_short_1', 'arc_short_4', 'arc_short_7', 'arc_short_3', 'arc_short_8', 'arc_short_2', 'arc_short_6', 'arc_short_5'];
  const blink = (t, a, b, n, lv = 0) => {
    const r = 1 + n % 3 * .13; cue(t, SUCK[n % 5], -17 + lv, { pan: a, r, skip: Math.max(0, LEN[n % 5] - .24 * r), fi: .05, len: .26, fo: .02 });
    cue(t, POP[n % 3], -14 + lv, { pan: a, r: 1 - n % 4 * .06, dec: 40 }); cue(t + .012, RUSH[n % 4], -15 + lv, { pan: [a, b], r: 1.25 - n % 5 * .08, echo: -17, dec: 30 });
    cue(t + .036, SNAP[n % 5], -13.5 + lv, { pan: b, r: 1 + n % 2 * .12, city: -11, dec: 34 }); cue(t + .045, ARC[n * 3 % 8], -18 + lv, { pan: b, len: .3, fo: .16, city: -12 }); cue(t + .07, n % 2 ? 'tail_glass' : 'tail_sparks', -29 + lv, { pan: b, r: .8 + n % 3 * .2, hall: -5, fi: .03, dec: 18 });
  };
  return { cue, duck, gap, lane, blow, blink, P };
})();
