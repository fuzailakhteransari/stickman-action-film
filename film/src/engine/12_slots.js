/* =====================================================================
   1b. SLOTS — everything a film plugs into the engine, with neutral defaults
   The engine runs with these values as they stand. The files in src/film fill in what their film needs, so an engine
   file never contains a film second. T is always film time in seconds.
   ===================================================================== */
const STAGE = {
  tower: null,             // { x0, x1, h, z0, z1, until }: one high block. wallRun() runs up its x1 face
  onWall: [],              // [fighter, from, to]: while the tower's face is the ground (the footstep finder needs it)
  crater: () => 0,         // radius of the crater at x = 0
  rimOpen: Infinity,       // from here on, stones on the near rim no longer cover whoever stands in the crater
  wet: () => false,        // is the road wet? then steps splash
  dust: () => [255, 150, 130], // colour of the motes in the air
  glass: [],               // [T, x, strength]: windows blow out of the blocks nearest to x
  shaking: () => 0,        // 0..1 how hard the buildings tremble
  falling: () => 0,        // (building, T) 0..1 how far it has collapsed; b.x place, b.ti row (0 = nearest), b.s seed
  noRock: () => false,     // (stone, T, front) true: this loose stone is not drawn (it would hide a performer)
  razed: Infinity,         // from here on the city is rubble
  cleared: Infinity,       // from here on craters, plates, walls and old cracks are gone
  bare: { t: Infinity, x: 0, r: 0 } // from t on nothing stands within r of x
};
/* picture grade: each entry is a curve over film time */
const GRADE = {
  red: () => 0,            // blood in the sky and the shadows
  sat: () => 1,            // colour, 0 = black and white
  dawn: () => 0,           // cold morning light
  cool: () => 0,           // blue instead of violet shadows
  fade: () => 1,           // 0 = black
  white: () => 0,          // 1 = white
  storm: () => .5,         // cloud cover
  moon: () => 1,           // brightness of the moon
  rain: () => 0            // density of the rain
};
const HOOK = {
  tremor: () => 0,         // strength of a continuous camera tremble, in pixels
  look: () => ({}),        // (fighter, T) { inside: 1 } dark against a light behind him; { gone: 0..1 } dissolves
  extras: () => [],        // more performers: [{ J: joints, draw() }]
  heat: () => null,        // whose body makes the air shimmer; null = the one in the picture, ZERO first
  lens: () => {},          // (T, lens): lens([x, y, z], radius, strength) bends the light round a point
  skyHole: () => null,     // (T, horizon) [x, y, strength] of a vortex in the clouds, in picture units
  ink: () => null,         // impact frames beyond those of hit(): { h: a hit, k: 'pos' | 'neg' | 'col', fin }
  insert: () => {},        // (T, shot) a close-up painted over the scene
  title: () => {},         // lettering over the scene
  card: () => {},          // the page that replaces the world from CREDITS on
  poster: null,            // { t, draw(g) }: the still behind the play button and its lettering
  points: {}               // tall framing: { c: T => [joint lists] } extra subjects a shot can name in FR.who
};
