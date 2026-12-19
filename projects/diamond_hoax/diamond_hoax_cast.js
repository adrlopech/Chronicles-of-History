// ---------- costume library for the week of 21 Dec 2026 (locked rick.js style) ----------
HATS.turban = (g, cx, cy, o) => { const c = o.hatCol ?? '#f3ead6'; g.save(); g.translate(cx, cy - 4);
  const T = [[-96, -62], ...qc([-96, -62], [-118, -200], [0, -204]), ...qc([0, -204], [118, -200], [96, -62]), ...qc([96, -62], [0, -84], [-96, -62])];
  softShade(g, T, 0, -140, 110, c, mulc(c, 0.75)); inkRing(g, T, 9, 0.3, Math.PI * 0.5, FC);
  for (const k of [0, 1, 2]) line(g, qc([-92 + k * 6, -80 - k * 38], [0, -110 - k * 40], [92 - k * 6, -86 - k * 38]), 4, mulc(c, 0.7));
  ell(g, 0, -120, 16, 20, '#b5243a', 4); ell(g, 0, -120, 7, 9, '#f2c14e', 1);
  P(g, [[0, -140], ...qc([0, -140], [28, -230], [8, -270]), ...qc([8, -270], [-6, -200], [0, -140])]); fillLine(g, '#3f6f4a', 4); g.restore(); };
HATS.crown = (g, cx, cy, o) => { g.save(); g.translate(cx, cy - 70);
  const C = [[-62, 0], [-70, -70], [-36, -38], [0, -90], [36, -38], [70, -70], [62, 0]]; P(g, C); fillLine(g, '#f2c14e', 7);
  for (const [x, y] of [[-70, -70], [0, -90], [70, -70]]) ell(g, x, y, 9, 9, '#b5243a', 3); ell(g, 0, -22, 10, 12, '#3a6fd1', 3); g.restore(); };
HATS.bicorne = (g, cx, cy, o) => { const c = o.hatCol ?? "#1f1a1c"; g.save(); g.translate(cx, cy - 6);
  const hat = [[-150, -70], ...qc([-150, -70], [-40, -205], [0, -200]), ...qc([0, -200], [40, -205], [150, -70]), ...qc([150, -70], [0, -112], [-150, -70])];
  softShade(g, hat, 0, -130, 120, c, mulc(c, 0.6)); inkRing(g, hat, 9, 0.3, Math.PI * 0.5, FC);
  line(g, qc([-128, -80], [0, -120], [128, -80]), 6, "#e5c158");
  ell(g, 0, -138, 20, 20, "#f2c14e", 4); ell(g, 0, -138, 9, 9, "#b5243a", 2); g.restore(); };
OUTFIT.kaftan = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: o.top ?? '#3f6f4a', tie: '#f2c14e' });
  for (const s of [-1, 1]) line(g, [[b.cx + s * 30, b.y0], [b.cx + s * 46, b.y1 + 10]], 16, '#e9dcc0');
  line(g, [[b.x0 - 6, b.y0 + b.h * 0.55], [b.x0 + b.w + 6, b.y0 + b.h * 0.55]], 14, '#b5243a'); };
HATS.bonnet = (g, cx, cy, o) => { const c = o.hatCol ?? "#e9dcc0";
  const b = [[cx - 112, cy + 10], ...qc([cx - 112, cy + 10], [cx - 120, cy - 150], [cx, cy - 150]), ...qc([cx, cy - 150], [cx + 120, cy - 150], [cx + 112, cy + 10]), ...qc([cx + 112, cy + 10], [cx, cy - 110], [cx - 112, cy + 10])];
  softShade(g, b, cx, cy - 100, 120, c, mulc(c, 0.75)); inkRing(g, b, 8, 0.3, Math.PI * 0.5, FC);
  line(g, qc([cx - 104, cy - 20], [cx, cy - 104], [cx + 104, cy - 20]), 7, o.band ?? "#b5463a"); };
PROPS.deed = (g, x, y) => { P(g, [[x - 40, y - 26], [x + 40, y - 26], [x + 40, y + 30], [x - 40, y + 30]]); fillLine(g, "#f3e6c4", 4, FC);
  for (let i = 0; i < 4; i++) line(g, [[x - 28, y - 12 + i * 10], [x + 24, y - 12 + i * 10]], 2.2, "#8a7a5a"); ell(g, x + 24, y + 20, 9, 9, "#b5243a", 2.5); };

// Prussian spiked helmet (pickelhaube): black leather dome, gold plate and spike
HATS.pickel = (g, cx, cy, o) => { g.save(); g.translate(cx, cy - 6);
  const D = [[-96, -60], ...qc([-96, -60], [-100, -190], [0, -192]), ...qc([0, -192], [100, -190], [96, -60]), [-96, -60]];
  softShade(g, D, 0, -130, 110, '#1c1a1e', '#0c0b0e'); inkRing(g, D, 9, 0.3, Math.PI * 0.5, FC);
  P(g, [[-10, -190], [0, -262], [10, -190]]); fillLine(g, '#e5c158', 4); P(g, [[-34, -80], [0, -150], [34, -80], [0, -60]]); fillLine(g, '#e5c158', 4);
  line(g, [[-104, -62], [104, -62]], 10, '#26262c'); g.restore(); };
// a black clerical bands collar over a dark coat: Thomas Blood's parson disguise
OUTFIT.cassock = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: o.top ?? '#1c1a20', tie: '#f7f4ee' });
  P(g, [[b.cx - 16, b.y0 + 2], [b.cx + 16, b.y0 + 2], [b.cx + 12, b.y0 + 46], [b.cx - 12, b.y0 + 46]]); fillLine(g, '#f7f4ee', 3); };
// a royal robe: red kaftan with an ermine collar
OUTFIT.robe = (g, b, o) => { OUTFIT.kaftan(g, b, { ...o, top: o.top ?? '#9a1f2a' }); line(g, [[b.x0 - 4, b.y0 + 12], [b.x0 + b.w + 4, b.y0 + 12]], 22, '#f7f4ee');
  for (let k = 0; k < 7; k++) ell(g, b.x0 + 14 + k * (b.w - 28) / 6, b.y0 + 12, 3, 5, '#1c1a20', 0); };
// a wooden mallet
PROPS.mallet = (g, x, y) => { line(g, [[x, y + 40], [x, y - 50]], 9, '#8a5a32'); P(g, [[x - 34, y - 80], [x + 34, y - 80], [x + 34, y - 44], [x - 34, y - 44]]); fillLine(g, '#6a4128', 4, FC); };
// a leather pouch of rough gems
PROPS.gems = (g, x, y) => { P(g, [[x - 30, y - 10], ...qc([x - 30, y - 10], [x - 44, y + 50], [x, y + 54]), ...qc([x, y + 54], [x + 44, y + 50], [x + 30, y - 10])]); fillLine(g, '#8a5a32', 4, FC);
  for (const [dx, dy, c] of [[-14, -18, '#dff4ff'], [6, -24, '#f4fbff'], [18, -14, '#d63a32'], [-2, -12, '#e8f8ff']]) { P(g, [[x + dx, y + dy - 10], [x + dx + 9, y + dy], [x + dx, y + dy + 10], [x + dx - 9, y + dy]]); fillLine(g, c, 2.5, FC); } };
// a telegram slip
PROPS.telegram = (g, x, y) => { P(g, [[x - 36, y - 26], [x + 36, y - 26], [x + 36, y + 26], [x - 36, y + 26]]); fillLine(g, '#f3e6c4', 4, FC); line(g, [[x - 26, y - 14], [x + 26, y - 14]], 4, '#26304d');
  for (let i = 0; i < 3; i++) line(g, [[x - 26, y + i * 10], [x + 20, y + i * 10]], 2, '#8a7a5a'); };

OUTFIT.redcoat = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: o.top ?? "#b5243a", tie: "#f7f4ee", trim: "#e5c158" });
  line(g, [[b.cx - 40, b.y0 + 20], [b.cx + 36, b.y1 - 10]], 11, "#f7f4ee"); line(g, [[b.cx - 40, b.y0 + 20], [b.cx + 36, b.y1 - 10]], 2, FC);
  for (const k of [70, 100, 130, 160]) ell(g, b.cx - 10, b.y0 + k, 4.5, 4.5, "#e5c158", 2);
  for (const s of [-1, 1]) { P(g, [[b.cx + s * 52, b.y0 + 4], [b.cx + s * 92, b.y0 + 10], [b.cx + s * 94, b.y0 + 30], [b.cx + s * 54, b.y0 + 26]]); fillLine(g, "#f2c14e", 3);
    for (let k = 0; k < 4; k++) line(g, [[b.cx + s * (58 + k * 10), b.y0 + 28], [b.cx + s * (58 + k * 10), b.y0 + 44]], 3, "#e5c158"); } };
export const CAST = {};
