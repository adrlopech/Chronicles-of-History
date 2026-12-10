// ---------- Poyais (1822) cast additions, locked rick.js style ----------
// Gregor MacGregor: red officer's coat with gold epaulettes and a white cross-belt, black bicorne with a gold cockade.
HATS.bicorne = (g, cx, cy, o) => { const c = o.hatCol ?? "#1f1a1c"; g.save(); g.translate(cx, cy - 6);
  const hat = [[-150, -70], ...qc([-150, -70], [-40, -205], [0, -200]), ...qc([0, -200], [40, -205], [150, -70]), ...qc([150, -70], [0, -112], [-150, -70])];
  softShade(g, hat, 0, -130, 120, c, mulc(c, 0.6)); inkRing(g, hat, 9, 0.3, Math.PI * 0.5, FC);
  line(g, qc([-128, -80], [0, -120], [128, -80]), 6, "#e5c158");
  ell(g, 0, -138, 20, 20, "#f2c14e", 4); ell(g, 0, -138, 9, 9, "#b5243a", 2); g.restore(); };
OUTFIT.redcoat = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: o.top ?? "#b5243a", tie: "#f7f4ee", trim: "#e5c158" });
  line(g, [[b.cx - 40, b.y0 + 20], [b.cx + 36, b.y1 - 10]], 11, "#f7f4ee"); line(g, [[b.cx - 40, b.y0 + 20], [b.cx + 36, b.y1 - 10]], 2, FC);
  for (const k of [70, 100, 130, 160]) ell(g, b.cx - 10, b.y0 + k, 4.5, 4.5, "#e5c158", 2);
  for (const s of [-1, 1]) { P(g, [[b.cx + s * 52, b.y0 + 4], [b.cx + s * 92, b.y0 + 10], [b.cx + s * 94, b.y0 + 30], [b.cx + s * 54, b.y0 + 26]]); fillLine(g, "#f2c14e", 3);
    for (let k = 0; k < 4; k++) line(g, [[b.cx + s * (58 + k * 10), b.y0 + 28], [b.cx + s * (58 + k * 10), b.y0 + 44]], 3, "#e5c158"); } };
// a bonnet for 1820s ladies (brim frames the face, ribbon under the chin)
HATS.bonnet = (g, cx, cy, o) => { const c = o.hatCol ?? "#e9dcc0";
  const b = [[cx - 112, cy + 10], ...qc([cx - 112, cy + 10], [cx - 120, cy - 150], [cx, cy - 150]), ...qc([cx, cy - 150], [cx + 120, cy - 150], [cx + 112, cy + 10]), ...qc([cx + 112, cy + 10], [cx, cy - 110], [cx - 112, cy + 10])];
  softShade(g, b, cx, cy - 100, 120, c, mulc(c, 0.75)); inkRing(g, b, 8, 0.3, Math.PI * 0.5, FC);
  line(g, qc([cx - 104, cy - 20], [cx, cy - 104], [cx + 104, cy - 20]), 7, o.band ?? "#b5463a"); };
// a riding boot (the shoemaker's pride)
PROPS.boot = (g, x, y) => { P(g, [[x - 14, y - 40], [x + 14, y - 40], [x + 16, y + 30], [x + 44, y + 36], [x + 44, y + 52], [x - 16, y + 52]]); fillLine(g, "#5a3a24", 4, FC);
  line(g, [[x - 14, y - 30], [x + 14, y - 30]], 3, "#c08a52"); };
// a rolled land certificate with a red wax seal
PROPS.deed = (g, x, y) => { P(g, [[x - 40, y - 26], [x + 40, y - 26], [x + 40, y + 30], [x - 40, y + 30]]); fillLine(g, "#f3e6c4", 4, FC);
  for (let i = 0; i < 4; i++) line(g, [[x - 28, y - 12 + i * 10], [x + 24, y - 12 + i * 10]], 2.2, "#8a7a5a"); ell(g, x + 24, y + 20, 9, 9, "#b5243a", 2.5); };

export const CAST = {
  macgregor: { outfit: "redcoat", pants: "#f3ead6", hat: "bicorne", hair: "#8a4a2a", shoes: "#1a1416" },
};
