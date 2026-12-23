/* =====================================================================
   4c. BAKE — the whole performance is simulated once, at 120 steps a second
   First without contacts, then again with them, because each fighter's contact needs the other one's finished body.
   ===================================================================== */
buildClock(); ZERO.build(); VOID.build(); ZERO.bake(VOID, false); VOID.bake(ZERO, false); VOID.memo.clear(); ZERO.memo.clear();
VOID.bake(ZERO, true); VOID.memo.clear(); ZERO.bake(VOID, true); ZERO.memo.clear();
