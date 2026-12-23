/* =====================================================================
   7d. INSERTS — title, end card, poster.   All hooks with their defaults: engine/12_slots.js
   ===================================================================== */
/* titleLine(T, [from, to], text, height, gap, centre x, y, halo, stroke): VIEW is the visible window in the tall format */
HOOK.title = T => { if (!TALL) return titleLine(T, [.2, .95], 'ONE STRIKE', 118, 42, 960, 250, 16, 13); const k = VIEW.w / 1080, cx = VIEW.x + VIEW.w / 2, y = VIEW.y + VIEW.h * .13; titleLine(T, [.2, .95], 'ONE', 170 * k, 40 * k, cx, y, 22 * k, 18 * k); titleLine(T, [.2, .95], 'STRIKE', 210 * k, 46 * k, cx, y + 236 * k, 26 * k, 21 * k); };
/* rows: [text, y, second, height, gap, colour] */
HOOK.card = T => cardPage(T, TALL ? [['WAIT.', 400, 10.96, 92, 34, '#eaf4ff'], ['THEN ONCE.', 610, 11.3, 58, 26, '#8fa6c4']] : [['WAIT.', 440, 10.96, 62, 32, '#eaf4ff'], ['THEN ONCE.', 580, 11.3, 40, 25, '#8fa6c4']], 11.85);
/* posterLines rows: [text, height, gap, y, stroke] */
HOOK.poster = { t: 7.58, draw: g => { const q = VIEW.w / 1080; posterLines(g, TALL ? [['ONE', 150 * q, 34 * q, VIEW.y + VIEW.h * .09, 16 * q], ['STRIKE', 190 * q, 42 * q, VIEW.y + VIEW.h * .09 + 210 * q, 19 * q]] : [['ONE STRIKE', 104, 38, 188, 12]]); } };
