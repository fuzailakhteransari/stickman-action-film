/* =====================================================================
   9b. CUE SHEET — what is heard, when, from where, how loud
   cue(second, recording, loudness dB, options)   blow(second, pan, loudness of the whole stack, [[recording, weight, options] ...])
   P(strength) gives the loudness of a blow. Order of loudness: last blow, heavy blows, light blows, moves, steps, rain, music.
   Every blow has its own recipe out of a sharp part, a body, a low part and what the place adds. The list of recordings is
   data/sounds.json. A cue with a landing point (whoosh, riser) is placed at the moment it arrives, not at its start.
   ===================================================================== */
(() => {
  const { cue, duck, gap, lane, blow, blink, P } = DESK, FALLS = /*FALLS*/[]/*END*/;

  /* the place: rain and wind all the way through, thunder answers the lightning */
  cue(0, 'rain_heavy_loop', -29, { len: 12, fi: .5, fo: 1.2, w: .9 }); cue(0, 'rain_close_loop', -33, { len: 12, fi: .5, fo: 1.2, w: .6 }); cue(0, 'wind_ruins_loop', -30, { len: 12, fi: .8, fo: 1.4, w: .8 });
  cue(.42, 'thunder_far_1', -22, { pan: -.4, hall: -8, lp: 1500 }); cue(4.2, 'thunder_close_2', -25, { pan: .3, hall: -9, lp: 2200, dec: 9 }); cue(6.7, 'thunder_far_3', -22, { pan: .1, hall: -8 }); cue(9.3, 'thunder_far_2', -27, { pan: .4, hall: -7, lp: 1200 });

  /* 0 face to face */
  cue(.52, 'neck_crack_1', -21, { pan: .35, hall: -14 }); cue(.96, 'cloth_move_2', -26, { pan: .3 }); cue(1.2, 'cloth_move_4', -30, { pan: -.1 });
  blow(1.04, .3, -14, [['step_stomp', 0], ['blast_small_2', -3], ['ground_crack_1', -8]]); cue(1.14, 'whip_cut_1', -20, { pan: [.7, -.2], dec: 30 });

  /* 2.00 punch on the guard */
  cue(1.97, 'whoosh_heavy_2', -17, { pan: [.5, 0], r: 1.2, dec: 50 });
  blow(2.0, .02, P(.8), [['block_forearm_1', 0], ['body_wall_1', 0], ['punch_smack_film_3', -3], ['sub_thump_1', -2], ['ground_crack_1', -9, { r: 1.2 }]]); duck(2.0, 5, .08, .35);
  cue(2.06, 'slide_gravel_1', -21, { pan: [-.05, -.2], len: .5, fo: .25 }); cue(2.3, 'cloth_move_4', -28, { pan: .1 });

  /* the hook misses, the answer does not */
  cue(2.72, 'whoosh_heavy_4', -17, { pan: [.4, -.4], r: 1.35, dec: 40 }); cue(2.7, 'cloth_move_3', -27, { pan: -.1 });
  blow(2.94, .06, P(.5), [['body_deep_film_1', 0], ['punch_snap_kungfu_4', -3], ['body_dull_1', -3]]); duck(2.94, 2.5, .04, .2);
  blow(3.09, .08, P(.6), [['punch_face_crack_film', 0], ['punch_snap_kungfu_1', -3, { r: .92 }], ['body_thud_1', -4]]); duck(3.09, 2.5, .04, .2);
  cue(3.42, 'whoosh_kick_4', -17, { pan: [-.3, .3], r: 1.1 }); cue(3.36, 'cloth_snap_1', -25, { pan: -.05 });
  blow(3.45, .1, P(.85), [['kick_whack_film_3', 0], ['body_wall_2', -1, { r: 1.08 }], ['bone_snap_3', -8], ['sub_thump_3', -2], ['arc_short_4', -8, { len: .25, fo: .12 }]]); duck(3.45, 4.5, .07, .3);

  /* 4.46 up, slow, and down */
  cue(3.92, 'step_stomp', -21, { pan: .15, r: .9 }); cue(4.0, 'beast_roar_1', -18, { pan: .15, hall: -10, dec: 12, len: .5, fo: .25 }); cue(4.02, 'slowmo_down_1', -24, { len: .36, fo: .2, lp: 1000, hall: -10 }); cue(4.44, 'whoosh_heavy_1', -16, { pan: .05, r: .9, dec: 40 });
  blow(4.46, .02, P(.95), [['slab_stone_1', 0], ['boom_cinematic_3', 0, { dec: 13 }], ['ground_crack_3', -4, { dec: 15 }], ['sub_blast_4', -2], ['body_big_film_2', -5], ['blast_air', -7, { w: .8 }]]); duck(4.46, 6, .12, .6);
  cue(4.52, 'debris_rocks_1', -24, { pan: .05, dec: 14 }); cue(4.75, 'pebbles_1', -27, { pan: -.3 });

  /* breath: here the rain is heard */
  cue(5.02, 'breath_strained_1', -27, { pan: -.1, len: .8, fo: .3 }); cue(5.9, 'cloth_move_5', -31, { pan: -.1 }); cue(6.0, 'knock_dry_1', -33, { pan: -.1, r: 1.4 }); cue(6.28, 'knock_dry_1', -34, { pan: -.1, r: 1.5 });
  cue(6.62, 'beast_growl_1', -19, { pan: .25, r: .95, deep: -9 }); blow(6.96, .25, -13.5, [['blast_small_1', 0], ['step_stomp', -1, { r: .85 }], ['ground_crack_2', -9, { len: .4, fo: .2 }]]); cue(6.98, 'whip_cut_3', -20, { pan: [.7, -.3], dec: 30 });

  /* 7.62 one strike: the air is pulled away, then everything at once */
  cue(7.4, 'heartbeat_1', -20, { len: .3, fo: .1 }); cue(7.61, 'suck_air_2', -18, { len: .37, fo: .02 }); cue(7.6, 'whoosh_kick_1', -17, { pan: [-.2, .1], r: .9 });
  blow(7.62, .06, -7.6, [['kick_whack_film_2', 0], ['body_wall_3', 0, { r: .92 }], ['punch_snap_kungfu_2', -2], ['boom_cinematic_2', 0, { r: 1.1, dec: 16 }], ['sub_blast_2', -2, { r: .9 }], ['thunder_close_3', -6, { w: .5 }], ['bone_crunch_1', -7]]); duck(7.62, 8, .16, .6);
  cue(7.84, 'whoosh_heavy_3', -18, { pan: [.1, .6], dec: 30 });
  blow(8.13, .3, -10.5, [['slab_cement_film', 0, { dec: 16 }], ['blast_debris_2', -2, { w: .5, dec: 14 }], ['metal_pipes_1', -10]]);
  blow(8.4, .3, -11, [['fall_body_1', 1], ['slab_room_film', -2, { dec: 16 }], ['sub_thump_2', 0], ['ground_crack_4', -7, { dec: 18 }]]); cue(8.5, 'debris_crash_long', -23, { pan: .3, w: .6, dec: 9 }); cue(8.9, 'dust_fall', -30, { pan: .3, w: .5 }); cue(9.2, 'pebbles_2', -32, { pan: .4 });

  /* rain, and one who still stands */
  cue(8.62, 'cloth_move_1', -28, { pan: -.05 }); cue(9.3, 'breath_strained_2', -28, { pan: -.05, len: 1.5, fo: .4 }); cue(10.96, 'boom_hits_low', -21, { dec: 14, lp: 900, hall: -9 }); cue(11.3, 'sub_thump_1', -20, { hall: -10 });

  /* footsteps come from the animation itself (tools/events.mjs) */
  const last = {}; FALLS.forEach(([t, v, pan, speed], i) => { if (speed > 900 || t - (last[v] ?? -1) < .07) return; last[v] = t; const lv = Math.min(-22, -38 + 17 * Math.log10(speed / 60)) + (v ? 2 : 0), S = v ? ['step_low_1', 'step_rubble_1', 'step_stone_3', 'step_rubble_2'] : ['step_stone_1', 'step_rubble_1', 'step_stone_2', 'step_stone_4', 'step_rubble_2']; cue(t, S[i % S.length], lv, { pan, r: (v ? .78 : 1) + (i * 7 % 5) * .03, city: -13 }); });

  /* lanes [second, dB]: the score steps down in the breath, is closed by a filter in slow motion, and leaves before the end card */
  lane('music', [[0, -5], [1.0, -5], [1.13, -8.5], [4.6, -8.5], [5.0, -10], [6.6, -9], [6.95, -7], [8.1, -7], [8.4, -9], [9.4, -12], [10.4, -40], [10.8, -80]]);
  { const o = 20000, dip = (a, b, f) => [[a - .02, o], [a + .05, f], [b - .03, f], [b + .1, o]]; lane('musicFilter', [[0, o], ...dip(4.0, 4.28, 850), ...dip(7.38, 7.56, 900), [12, o]]); }
  lane('master', [[0, 4.2]]); // loudness of the whole film, in front of the limiter: change it until tools/sound.mjs shows about -14 LUFS
  lane('ambience', [[0, 0], [2.0, -4], [4.9, -4], [5.4, 0], [6.8, 0], [7.4, -8], [7.62, -8], [8.6, 0], [12, 0]]);
})();
