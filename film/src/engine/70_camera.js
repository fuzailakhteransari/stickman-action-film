/* =====================================================================
   7. DIRECTION — lenses, camera moves, cutting, focus, lettering
   Each shot is a function of film time. z is image size at the focus
   point, f the focal length (wide lenses exaggerate, long ones flatten),
   yaw / eye / r are orbit, camera height and dutch angle.
   ===================================================================== */
const zs = (T, w = .1) => ZERO.smooth(T, w), vs = (T, w = .1) => VOID.smooth(T, w);
const headOf = (ch, T) => { const J = ch.raw(T).J; return [J[9], J[10], J[11]]; };
const midOf = (T, w = .14, k = .5) => { const a = zs(T, w), b = vs(T, w); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
const SHOTS = [], MOON = [960, 330, 200]; // MOON: place and size where a shot does not say it (mo)
const S = (t, name, fn) => SHOTS.push({ t, name, fn });
const L_ = lerp, E_ = EASE, px = T => ZERO.raw(T).J[0], vx = T => VOID.raw(T).J[0];
const cv = o => (T, u, a) => { const r = {}; for (const k in o) r[k] = typeof o[k] === 'function' ? o[k](T, u, a) : o[k]; return r; };
const WHIP = [], whip = (t, x, y, d) => WHIP.push({ t, x, y, d }); // whip pans join shots by speed and direction: the first is thrown out of frame, the next arrives still moving
const STREAK = []; // [from, to, joint]: a ribbon follows this joint of ZERO, besides those of heavy blows
