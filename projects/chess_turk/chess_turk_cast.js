// ---------- The Turk (1770) cast additions, locked rick.js style ----------
// a wrapped turban with a jewel and plume (the automaton's headwear)
HATS.turban = (g, cx, cy, o) => { const c = o.hatCol ?? '#f3ead6'; g.save(); g.translate(cx, cy - 4);
  const T = [[-96, -62], ...qc([-96, -62], [-118, -200], [0, -204]), ...qc([0, -204], [118, -200], [96, -62]), ...qc([96, -62], [0, -84], [-96, -62])];
  softShade(g, T, 0, -140, 110, c, mulc(c, 0.75)); inkRing(g, T, 9, 0.3, Math.PI * 0.5, FC);
  for (const k of [0, 1, 2]) line(g, qc([-92 + k * 6, -80 - k * 38], [0, -110 - k * 40], [92 - k * 6, -86 - k * 38]), 4, mulc(c, 0.7));
  ell(g, 0, -120, 16, 20, '#b5243a', 4); ell(g, 0, -120, 7, 9, '#f2c14e', 1);
  P(g, [[0, -140], ...qc([0, -140], [28, -230], [8, -270]), ...qc([8, -270], [-6, -200], [0, -140])]); fillLine(g, '#3f6f4a', 4); g.restore(); };
// imperial crown for the Empress
HATS.crown = (g, cx, cy, o) => { g.save(); g.translate(cx, cy - 70);
  const C = [[-62, 0], [-70, -70], [-36, -38], [0, -90], [36, -38], [70, -70], [62, 0]]; P(g, C); fillLine(g, '#f2c14e', 7);
  for (const [x, y] of [[-70, -70], [0, -90], [70, -70]]) ell(g, x, y, 9, 9, '#b5243a', 3); ell(g, 0, -22, 10, 12, '#3a6fd1', 3); g.restore(); };
// bicorne for Napoleon
HATS.bicorne = (g, cx, cy, o) => { const c = o.hatCol ?? '#1f1a1c'; g.save(); g.translate(cx, cy - 6);
  const hat = [[-150, -70], ...qc([-150, -70], [-40, -205], [0, -200]), ...qc([0, -200], [40, -205], [150, -70]), ...qc([150, -70], [0, -112], [-150, -70])];
  softShade(g, hat, 0, -130, 120, c, mulc(c, 0.6)); inkRing(g, hat, 9, 0.3, Math.PI * 0.5, FC);
  ell(g, 0, -138, 20, 20, '#3a6fd1', 4); ell(g, 0, -138, 12, 12, '#f7f4ee', 2); ell(g, 0, -138, 5, 5, '#d63a32', 1); g.restore(); };
// the automaton's robe: a fur-trimmed kaftan over the suit base
OUTFIT.kaftan = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: o.top ?? '#3f6f4a', tie: '#f2c14e' });
  for (const s of [-1, 1]) line(g, [[b.cx + s * 30, b.y0], [b.cx + s * 46, b.y1 + 10]], 16, '#e9dcc0');
  line(g, [[b.x0 - 6, b.y0 + b.h * 0.55], [b.x0 + b.w + 6, b.y0 + b.h * 0.55]], 14, '#b5243a'); };
export const CAST = {};
