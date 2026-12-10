// ---------- Tesla 1898 cast: new designs in the locked rick.js style ----------
// Nikola Tesla: tall dark centre-parted hair slicked to both sides, dark moustache, dark three-piece suit, wing collar, dark tie.

// centre-parted slicked hair, a little volume on top (sits on the crown, brows stay visible)
HATS.teslahair = (g, cx, cy, o) => {
  const c = o.hair ?? "#1f1a1c";
  for (const s of [-1, 1]) {
    const lobe = [[cx + s * 4, cy - 112], ...qc([cx + s * 4, cy - 112], [cx + s * 70, cy - 132], [cx + s * 104, cy - 40]),
      ...qc([cx + s * 104, cy - 40], [cx + s * 96, cy - 18], [cx + s * 90, cy - 30]),
      ...qc([cx + s * 90, cy - 30], [cx + s * 74, cy - 70], [cx + s * 6, cy - 82])];
    softShade(g, lobe, cx + s * 40, cy - 90, 90, c, mulc(c, 0.7)); P(g, lobe); fillLine(g, null);
    for (const k of [0, 1, 2]) line(g, qc([cx + s * (14 + k * 14), cy - 104 + k * 6], [cx + s * (60 + k * 8), cy - 110 + k * 12], [cx + s * (86 + k * 4), cy - 52 + k * 8]), 2.6, mulc(c, 1.9));
  }
};
// wing-collar suit with waistcoat (dark three-piece)
OUTFIT.tesla = (g, b, o) => {
  OUTFIT.suit(g, b, { ...o, top: o.top ?? "#23262f", shirt: "#f7f4ee", tie: o.tie ?? "#5a2a3a" });
  P(g, [[b.cx - 26, b.y0 + 30], [b.cx, b.y0 + 96], [b.cx + 26, b.y0 + 30], [b.cx + 22, b.y0 + 160], [b.cx - 22, b.y0 + 160]]); fillLine(g, "#3a3442", 2.5); // V waistcoat
  P(g, [[b.cx - 7, b.y0 + 8], [b.cx + 7, b.y0 + 8], [b.cx + 11, b.y0 + 70], [b.cx, b.y0 + 86], [b.cx - 11, b.y0 + 70]]); fillLine(g, o.tie ?? "#5a2a3a", 3); // tie over it
  for (const k of [108, 130, 150]) ell(g, b.cx, b.y0 + k, 3.6, 3.6, "#c9b27a", 1.5);
  for (const s of [-1, 1]) { P(g, [[b.cx + s * 4, b.y0 - 6], [b.cx + s * 26, b.y0 - 12], [b.cx + s * 20, b.y0 + 6]]); fillLine(g, "#ffffff", 2.5); } // wing collar tips
  line(g, qc([b.cx + 30, b.y0 + 100], [b.cx + 40, b.y0 + 112], [b.cx + 50, b.y0 + 104]), 2.2, "#d9b44a"); // watch chain
};
// the transmitter: a varnished wooden box with two brass levers and a short antenna
PROPS.radiobox = (g, x, y) => {
  P(g, [[x - 40, y - 8], [x + 40, y - 8], [x + 40, y + 44], [x - 40, y + 44]]); fillLine(g, "#8a5a32", 4, FC);
  P(g, [[x - 40, y - 8], [x + 40, y - 8], [x + 32, y - 20], [x - 32, y - 20]]); fillLine(g, "#a8723f", 3.5, FC);
  for (const dx of [-16, 14]) { line(g, [[x + dx, y - 14], [x + dx + 8, y - 44]], 6, FC); line(g, [[x + dx, y - 14], [x + dx + 8, y - 44]], 3, "#d9b44a"); ell(g, x + dx + 8, y - 46, 6, 6, "#e04a3a", 2.5); }
  line(g, [[x + 32, y - 18], [x + 44, y - 74]], 3.5, FC); ell(g, x + 44, y - 76, 4, 4, "#d9b44a", 2);
  P(g, [[x - 30, y + 6], [x + 6, y + 6], [x + 6, y + 30], [x - 30, y + 30]]); fillLine(g, "#e9dfc6", 2.5, FC);
  for (let i = 0; i < 3; i++) line(g, [[x - 24, y + 12 + i * 6], [x, y + 12 + i * 6]], 1.6, "#8a7a5a");
};
// same box with the right lever thrown forward (the "tiny lever" beat)
PROPS.radioboxL = (g, x, y) => {
  PROPS.radiobox(g, x, y);
  P(g, [[x + 6, y - 50], [x + 30, y - 50], [x + 30, y - 12], [x + 6, y - 12]]); fillLine(g, "#a8723f", 0); // paint over the upright lever
  line(g, [[x + 14, y - 14], [x + 40, y - 34]], 6, FC); line(g, [[x + 14, y - 14], [x + 40, y - 34]], 3, "#d9b44a"); ell(g, x + 42, y - 36, 6, 6, "#e04a3a", 2.5);
};
// modern TV remote for the ending
PROPS.remote = (g, x, y) => { P(g, sup(x, y - 6, 12, 34, 4, 4)); fillLine(g, "#26272e", 3.5, FC); ell(g, x, y - 30, 5, 5, "#e04a3a", 0); for (let i = 0; i < 3; i++) ell(g, x, y - 12 + i * 12, 4, 3, "#9aa3b2", 0); };
// period hats for the 1898 crowd
HATS.ladyhat = (g, cx, cy, o) => { const c = o.hatCol ?? "#6a3f7a"; g.save(); g.translate(cx, cy - 20); g.rotate(-6 * D2R);
  const br = sup(0, -62, 130, 22, 2, 2); softShade(g, br, 0, -62, 130, c, mulc(c, 0.7)); inkRing(g, br, 8, 0.3, Math.PI * 0.5, FC);
  const cr = [[-62, -66], ...qc([-62, -66], [-66, -132], [0, -130]), ...qc([0, -130], [66, -132], [62, -66])]; softShade(g, cr, 0, -100, 70, mulc(c, 1.1), mulc(c, 0.7)); inkRing(g, cr, 8, 0.3, Math.PI * 0.5, FC);
  g.fillStyle = "#f2d16b"; g.fillRect(-62, -86, 124, 14);
  for (const [dx, dy, col] of [[34, -132, "#e8676a"], [52, -118, "#f6efe2"], [18, -142, "#7fb26a"]]) ell(g, dx, dy, 14, 12, col, 3);
  g.restore(); };
HAIR_BEHIND.ladyhat = (g, cx, cy, o) => ell(g, cx + 8, cy - 98, 46, 34, o.hair ?? "#6b4226");

export const CAST = {
  tesla:    { outfit: "tesla", hairStyle: "teslahair", hair: "#1f1a1c", moustache: "#1f1a1c", shoes: "#1a1416" },
  bowler:   { outfit: "suit", top: "#6b4e36", tie: "#2e5a7a", hat: "bowler", moustache: "#5a3b2a", shoes: "#3a2418" },
  lady:     { outfit: "dress", top: "#2f7f7a", hairStyle: "ladyhat", hatCol: "#6a3f7a", hair: "#6b4226" },
  tophat:   { outfit: "suit", top: "#2b2f3d", tie: "#b52a32", hat: "tophat", goatee: "#7a7068", shoes: "#141218" },
  newsboy:  { kid: true, outfit: "tee", top: "#d9a441", pants: "#4a5a7a", hat: "flatcap", hatCol: "#8a6a4a" },
  examiner: { outfit: "suit", top: "#7a7f8a", tie: "#2b2f3d", hairStyle: "bald", hair: "#c9c2b8", glasses: "round", moustache: "#c9c2b8" },
  kid:      { kid: true, outfit: "hoodie", top: "#e0583a", print: "#f2c14e", hairStyle: "curly", hair: "#2b211c", shoes: "#3a6fd1" },
};
