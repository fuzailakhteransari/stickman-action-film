/* =====================================================================
   FACTS — length, chapters, end card.   A 12 second fight: the smallest complete film on this engine.
   Written in the order in which a film should be made: fight, state, stage, moments, shots, inserts, tall framing, cues.
   ===================================================================== */
const DUR = 12;                  // length in film seconds
const CREDITS = 10.9;            // from here a page of lettering replaces the world (Infinity: no end card)
const PAINT = { z: [64, 196, 255], v: [255, 34, 48] }; // colour of ZERO and of VOID (red, green, blue): edge, cloth, light, beam, title and impact frames follow
const SIZE = { z: [1, 1], v: [1.12, 1.14] };     // height and thickness of ZERO and of VOID: 1 = 175 units tall. After a change: tools/check.mjs body, blows may fall short
const STORE = 'one-strike-mix';  // the browser remembers the volume sliders under this name
const SCENES = [[0, 'Face to face'], [1.9, 'Exchange'], [4.95, 'Breath'], [6.9, 'One strike'], [8.6, 'Rain']]; // chapter marks on the time line
