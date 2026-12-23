/* =====================================================================
   4b. STATE — who is visible, how much power, what the eyes say, when blades are drawn
   All ten curves are needed by the engine: z = ZERO, v = VOID. Vis visible, Pow power (0 calm, 1 strong), Eye glow of the eyes,
   Ult final form, Sword length of the blades 0..1.
   Moods are keys [second, openness, slant, blend time]: openness .3 shut to 1.5 wide, slant -.2 sad, .3 calm, 1.4 furious.
   ===================================================================== */
const zVis = () => true, vVis = () => true;
const zPow = C([0, .15], [1.2, .3], [3.0, .5], [3.5, .8], [4.2, .4], [6.8, .4], [7.4, 1], [7.9, .8], [9.4, .15], [12, .1]);
const vPow = C([0, .3], [1.0, .6], [3.6, .5], [4.1, 1], [4.8, .6], [6.4, .8], [7.6, .9], [8.0, .3], [9, 0], [12, 0]);
const zEye = C([0, .8], [6.8, .8], [7.3, 1.4], [9, .8], [12, .6]);
const vEye = C([0, 1], [7.6, 1.2], [7.9, .5], [9, 0], [12, 0]);
const zUlt = () => 0, vUlt = () => 0, zSword = () => 0, vSword = () => 0;
const zMood = [[0, .85, .7], [1.2, .75, 1.1], [2.0, .6, 1.2, .04], [2.9, .85, 1.2], [4.2, 1.1, .5, .06], [5.2, .75, .7], [5.9, .6, .8], [7.2, .7, 1.3], [7.7, .9, 1.3], [9.4, .55, .4, .5], [12, .5, .3]];
const vMood = [[0, .9, 1.1], [1.0, 1.1, 1.4], [2.9, .8, 1], [3.05, 1.4, .1, .04], [3.45, .4, .2, .04], [3.8, 1.2, 1.5], [5.0, .9, 1.1], [6.4, 1.3, 1.5], [7.5, 1.4, .1, .05], [7.64, .4, .1, .04], [8.6, .3, 0], [12, .3, 0]];
