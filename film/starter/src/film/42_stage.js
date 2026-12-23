/* =====================================================================
   4d. STAGE — what the fight does to the street, and when.   Every slot with its default: engine/12_slots.js
   ===================================================================== */
/* blows that the ground answers to [second, x, strength, radius]: rubble hops, lamp posts whip, cloth and rain are thrown outwards */
for (const q of [[2.0, 50, .4, 380], [3.45, 120, .35, 320], [4.46, 24, .8, 640], [7.62, 0, .55, 460], [8.4, 880, .95, 780]]) quake(...q);
fissure(4.46, 24, 0, 260, 11, 8, COL.v, .8); buckle(4.46, 24, 0, 104, 9, 32, .8); // cracks and lifted plates of road
fissure(8.4, 880, 0, 340, 12, 10, COL.z, 1); buckle(8.4, 880, 0, 120, 9, 33, 1.1);
SLABS.push(new Slab(640, 90, 330, -70, 180, 3, crossT(VOID, 700, 7.7, 8.3), 1)); // a wall that breaks when his body passes it
STAGE.wet = () => true; STAGE.glass = [[4.46, 24, .7], [8.4, 880, .9]];
/* the picture: curves over film time */
Object.assign(GRADE, {
  rain: () => .85, storm: () => .75, moon: () => .7, cool: () => .35, sat: C([0, .85], [6.4, .9], [7.6, 1.05], [9.5, .75], [12, .7]),
  red: C([0, .15], [6.2, .15], [6.7, .5], [7.6, .6], [8.3, .15], [12, .1]), fade: C([0, 0], [.45, 1], [10.3, 1], [10.85, 0], [10.9, 1], [12, 1])
});
