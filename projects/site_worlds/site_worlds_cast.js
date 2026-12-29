// ---------- Great Moon Hoax (1835) cast additions, locked rick.js ink style ----------
// the "man-bats" of the articles: fur body and bat wings (face stays white like the whole cast)
OUTFIT.batfur = (g, b, o) => { const c = o.top ?? '#8a5a3a'; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40);
  for (let i = 0; i < 14; i++) line(g, [[b.x0 + 10 + (i * 37) % b.w, b.y0 + 20 + (i * 53) % (b.h - 30)], [b.x0 + 16 + (i * 37) % b.w, b.y0 + 34 + (i * 53) % (b.h - 30)]], 3, mulc(c, 0.75));
};
// a beaver that walks on two legs: brown fur and a flat paddle tail
OUTFIT.beaverfur = (g, b, o) => { const c = o.top ?? '#8a5a32'; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40);
  ell(g, b.cx, b.y0 + b.h * 0.6, b.w * 0.3, b.h * 0.3, mulc(c, 1.25), 0);
};
// side-on animals, same ink language as the cast. Origin between the hooves.
const quad = (g, opts, body, legsCol, head) => { const ph = opts.walk || 0;
  for (const [x, k] of [[-120, 0], [-80, 1], [90, 1], [130, 0]]) { const sw = Math.sin(ph + k * Math.PI) * 18; line(g, [[x, -180], [x + sw, 0]], 30, FC); line(g, [[x, -180], [x + sw, 0]], 20, legsCol); }
  softShade(g, body, -20, -260, 200, legsCol, mulc(legsCol, 0.65)); inkRing(g, body, 9, 0.3, Math.PI * 0.5, FC); head(); };
export const bison = (g, o = {}, opts = {}) => { const c = o.body ?? '#7a4a2a'; g.save(); if (opts.flip) g.scale(-1, 1);
  const B = [[-170, -230], ...qc([-170, -230], [-190, -160], [-110, -160]), ...qc([-110, -160], [40, -150], [130, -170]), ...qc([130, -170], [190, -260], [120, -360]), ...qc([120, -360], [20, -420], [-60, -330]), ...qc([-60, -330], [-160, -320], [-170, -230])];
  quad(g, opts, B, c, () => { const H = [[110, -330], ...qc([110, -330], [230, -340], [230, -230]), ...qc([230, -230], [200, -180], [150, -200]), ...qc([150, -200], [110, -260], [110, -330])];
    softShade(g, H, 170, -270, 90, mulc(c, 0.8), mulc(c, 0.5)); inkRing(g, H, 8, 0.3, Math.PI * 0.5, FC); line(g, qc([140, -320], [120, -380], [150, -390]), 9, '#f3ead6');
    if (opts.blink) line(g, [[175, -295], [205, -295]], 6, FC); else { ell(g, 190, -295, 17, 19, '#ffffff', 5); ell(g, 194, -293, 7, 8, FC, 1); } }); g.restore(); };
export const goat = (g, o = {}, opts = {}) => { const c = o.body ?? '#5a8ad8'; g.save(); if (opts.flip) g.scale(-1, 1);
  const B = [[-150, -220], ...qc([-150, -220], [-160, -170], [-100, -170]), ...qc([-100, -170], [40, -160], [120, -180]), ...qc([120, -180], [170, -240], [110, -290]), ...qc([110, -290], [0, -310], [-150, -220])];
  quad(g, opts, B, c, () => { const N = [[90, -270], ...qc([90, -270], [110, -380], [170, -420]), ...qc([170, -420], [240, -400], [230, -350]), ...qc([230, -350], [180, -330], [140, -250])];
    softShade(g, N, 170, -360, 90, c, mulc(c, 0.65)); inkRing(g, N, 8, 0.3, Math.PI * 0.5, FC);
    P(g, [[170, -425], [205, -560], [190, -422]]); fillLine(g, '#f2c14e', 6); P(g, [[200, -345], [214, -300], [190, -330]]); fillLine(g, '#f3ead6', 4);
    if (opts.blink) line(g, [[170, -385], [196, -385]], 6, FC); else { ell(g, 184, -385, 16, 18, '#ffffff', 5); ell(g, 188, -383, 7, 8, FC, 1); } }); g.restore(); };
// wings and tail are drawn behind the card body (outfits are clipped to the body)
export const batwings = (g, flap = 0, w = '#5a3a4a', y0 = -430) => { for (const s of [-1, 1]) { const x0 = s * 60, up = -70 - 80 * flap;
  const Wg = [[x0, y0], [x0 + s * 130, y0 + up], [x0 + s * 250, y0 + up + 40], [x0 + s * 215, y0 + 100], [x0 + s * 160, y0 + 70], [x0 + s * 120, y0 + 120], [x0 + s * 65, y0 + 90], [x0, y0 + 130]];
  P(g, Wg); fillLine(g, w, 7); for (const k of [1, 2, 3]) line(g, [[x0, y0], Wg[k]], 4, mulc(w, 0.7)); } };
export const beavertail = (g) => { const T = [[40, -120], [200, -90], [230, -20], [70, -40]]; P(g, T); fillLine(g, '#4a3a2a', 6); for (let i = 0; i < 4; i++) line(g, [[90 + i * 35, -95], [100 + i * 30, -40]], 3, '#2b211c'); };
export const CAST = {};
