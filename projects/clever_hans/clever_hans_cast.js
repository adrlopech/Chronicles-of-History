// ---------- Clever Hans (1904) cast additions, locked rick.js ink style ----------
// Hans: a dark-chestnut Orlov trotter seen side-on, drawn like the cast (thick ink, soft shade, white eyes). Origin between the hooves.
export const horse = (g, o = {}, opts = {}) => {
  const body = o.body ?? '#7a4a2a', dark = mulc(body, 0.6), mane = o.mane ?? '#2b1a12', tap = opts.tap || 0, nod = opts.nod || 0, look = opts.look ?? 0.4;
  g.save(); if (opts.flip) g.scale(-1, 1);
  // tail
  const tail = [[-205, -470], ...qc([-205, -470], [-300, -380], [-262, -230]), ...qc([-262, -230], [-238, -330], [-190, -430])];
  P(g, tail); fillLine(g, mane, 8);
  // legs (back two, then front two; the front-right one taps)
  const leg = (x, lift, col) => { const y0 = -330, knee = [x + lift * 46, -170 - lift * 60], hoof = [x + lift * 70, -lift * 120];
    line(g, [[x, y0], knee, hoof], 34, FC); line(g, [[x, y0], knee, hoof], 22, col);
    P(g, [[hoof[0] - 22, hoof[1] - 6], [hoof[0] + 24, hoof[1] - 6], [hoof[0] + 26, hoof[1] + 14], [hoof[0] - 24, hoof[1] + 14]]); fillLine(g, '#2b211c', 6); };
  leg(-150, 0, dark); leg(-105, 0, body); leg(110, 0, dark); leg(160, tap, body);
  // body
  const B = [[-215, -470], ...qc([-215, -470], [-240, -320], [-150, -300]), ...qc([-150, -300], [0, -280], [175, -305]), ...qc([175, -305], [245, -350], [215, -480]), ...qc([215, -480], [0, -530], [-215, -470])];
  softShade(g, B, -30, -470, 260, body, dark); inkRing(g, B, 9, 0.3, Math.PI * 0.5, FC);
  // neck + head (nod tilts the head down)
  g.save(); g.translate(170, -470); g.rotate(-0.15 + nod * 0.35);
  const N = [[-40, 10], ...qc([-40, 10], [-20, -160], [40, -230]), ...qc([40, -230], [130, -250], [190, -175]), ...qc([190, -175], [215, -130], [180, -105]), ...qc([180, -105], [120, -120], [80, -110]), ...qc([80, -110], [60, -40], [70, 20])];
  softShade(g, N, 60, -180, 160, body, dark); inkRing(g, N, 9, 0.3, Math.PI * 0.5, FC);
  // mane
  const MN = [[-40, 5], ...qc([-40, 5], [-70, -140], [20, -240]), ...qc([20, -240], [0, -150], [-10, 0])]; P(g, MN); fillLine(g, mane, 7);
  // ear, white blaze, nostril
  P(g, [[30, -228], [44, -290], [70, -232]]); fillLine(g, body, 7);
  P(g, [[110, -232], ...qc([110, -232], [160, -200], [192, -150]), [178, -140], ...qc([178, -140], [140, -190], [98, -222])]); fillLine(g, '#f4f0e8', 4);
  ell(g, 180, -128, 7, 5, '#2b211c', 2);
  // eye: white with ink ring and a pupil that looks around; closed when blinking
  if (opts.blink) line(g, [[52, -178], [92, -178]], 7, FC);
  else { ell(g, 72, -180, 24, 26, '#ffffff', 6); ell(g, 72 + look * 9, -178, 9, 11, FC, 1); ell(g, 75 + look * 9, -183, 3, 3, '#ffffff', 1); }
  if (opts.expr === 'proud') line(g, qc([46, -214], [72, -226], [98, -214]), 6, FC);
  g.restore();
  // a rosette for "best player in Europe"
  if (opts.rosette) { ell(g, 140, -400, 38, 38, '#3a6fd1', 6); ell(g, 140, -400, 20, 20, '#f2c14e', 4); line(g, [[128, -365], [118, -300]], 14, '#3a6fd1'); line(g, [[152, -365], [162, -300]], 14, '#3a6fd1'); }
  g.restore();
};
export const CAST = {};
