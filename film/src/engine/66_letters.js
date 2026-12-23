/* =====================================================================
   6d. LETTERS — title and end card
   ===================================================================== */
/* one line of the title between t0 and t1: it tears in, stands, and tears out. h height, gap letter spacing, cx centre, y top */
function titleLine(T, [t0, t1], str, h, gap, cx, y, halo, line) {
  const a = inv(t0, t0 + .27, T) * (1 - ss(t1 - .24, t1, T)); if (a <= 0) return; const w = textWidth(str, h, gap), x = cx - w / 2, out = ss(t1 - .31, t1, T), sd = Math.floor(T * 26), gl = Math.max(1 - inv(t0 + .02, t0 + .36, T), out * 1.4);
  ctx.lineJoin = 'miter'; ctx.miterLimit = 3; ctx.lineCap = 'butt'; const n = 9;
  for (let i = 0; i < n; i++) { const o = h2(sd, i) < .25 + gl * .75 ? rr(sd, i + 20, -1, 1) * 78 * gl : 0; ctx.save(); ctx.beginPath(); ctx.rect(-200, y - 20 + i * (h + 40) / n, 2400, (h + 40) / n + .5); ctx.clip(); add(); for (const [dx, c, al] of [[-7 * (.3 + gl), [40, 120, 255], .9], [6 * (.3 + gl), [80, 255, 240], .6]]) { ctx.globalAlpha = a * al; ctx.strokeStyle = rgba(dye('z', c), 1); ctx.lineWidth = halo; strokeText(ctx, str, x + o + dx, y, h, gap); ctx.stroke(); } norm(); ctx.globalAlpha = a; ctx.strokeStyle = '#f4fbff'; ctx.lineWidth = line; strokeText(ctx, str, x + o, y, h, gap); ctx.stroke(); ctx.restore(); }
  for (let i = 0; i < 4; i++) if (h2(sd, i + 70) < .35 + gl * .5) { const q = x + h2(sd, i + 80) * w; bolt(q, y + h2(sd, i + 90) * h, q + rr(sd, i + 95, -260, 260), y + rr(sd, i + 99, -20, h + 30), sd + i, 2.6, COL.z, a, 2); }
  add(); ctx.globalAlpha = a * .5; ctx.drawImage(glowSprite(COL.z), cx - 1100, y + h * .5 - 26, 2200, 52); norm(); ctx.lineCap = 'round';
}
/* a page of lettering on black. rows: [text, y, second it appears, height, letter spacing, colour]; it fades out from t1 */
function cardPage(T, rows, t1) {
  ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(-1600, -2800, 5200, 6800); const f = 1 - ss(t1, t1 + .4, T); ctx.lineJoin = 'miter'; ctx.miterLimit = 3; ctx.lineCap = 'butt';
  for (const [s, y, t, h, g, c] of rows) { const a = ss(t, t + .3, T) * f; if (a <= 0) continue; const e = EASE.outC(clamp((T - t) / 1.2)), gp = g + 12 * (1 - e), w = textWidth(s, h, gp); ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = h * .11; strokeText(ctx, s, 960 - w / 2, y, h, gp); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.lineCap = 'round';
}
/* two-colour lettering for the still behind the play button. rows: [text, height, letter spacing, y, line width] */
function posterLines(g, rows) {
  const k = layer.width / VIEW.w, cx = VIEW.x + VIEW.w / 2; g.setTransform(k, 0, 0, k, -VIEW.x * k, -VIEW.y * k); g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
  for (const [s, h, gap, y, lw] of rows) { const w = textWidth(s, h, gap); g.globalAlpha = .8; g.strokeStyle = dye('z', 'rgba(70,190,255,1)'); g.lineWidth = lw * 1.2; strokeText(g, s, cx - w / 2 - 4, y, h, gap); g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#f4fbff'; g.lineWidth = lw; strokeText(g, s, cx - w / 2, y, h, gap); g.stroke(); }
}
