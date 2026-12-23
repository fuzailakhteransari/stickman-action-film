/* =====================================================================
   FACTS — length, chapters, end card
   ===================================================================== */
const DUR = 90;                 // length in film seconds
const CREDITS = 88.3;           // from this second a page of lettering replaces the world (Infinity: no end card)
const PAINT = { z: [64, 196, 255], v: [255, 34, 48] }; // colour of ZERO and of VOID (red, green, blue): edge, cloth, light, beam, title and impact frames follow
const SIZE = { z: [1, 1], v: [1.12, 1.14] };     // height and thickness of ZERO and of VOID: 1 = 175 units tall. After a change: tools/check.mjs body, blows may fall short
const STORE = 'last-limit-mix'; // the browser remembers the three volume sliders under this name
const SCENES = [[0, 'The Arrival'], [8, 'The Enemy'], [15, 'First Contact'], [25, 'Breaking the Speed Limit'], [35, 'Aerial Combat'], [47, 'The Fall'], [55, 'Limit Break'], [65, 'Godspeed'], [75, 'The Final Clash'], [86, 'The Aftermath']]; // chapter marks on the time line
