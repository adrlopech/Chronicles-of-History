export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN = [
    0.96,
    0.86,
    0.84
];
const SH_CLOTH = [
    0.64,
    0.66,
    0.74
];
const SH_FELT = [
    0.62,
    0.62,
    0.7
];
const rad = (d)=>d * Math.PI / 180;
const clamp = (x, a, b)=>Math.max(a, Math.min(b, x));
export const mul = (c, m)=>{
    const n = parseInt(c.slice(1), 16);
    const ch = (v, k)=>Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
    return `#${ch(n >> 16 & 255, m[0])}${ch(n >> 8 & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c, k)=>mul(c, [
        k,
        k,
        k
    ]);
export const mix = (a, b, t)=>{
    const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    const ch = (s)=>Math.round((A >> s & 255) * (1 - t) + (B >> s & 255) * t).toString(16).padStart(2, "0");
    return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rnd = (seed, k)=>{
    const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
};
const rotPts = (pts, a, cx, cy)=>pts.map(([x, y])=>[
            cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a),
            cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)
        ]);
const rotAbout = (q, a, c)=>rotPts([
        q
    ], a, c[0], c[1])[0];
const lerp2 = (a, b, t)=>[
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t
    ];
const curve = (a, k, b, n = 10)=>{
    const c = [
        2 * k[0] - (a[0] + b[0]) / 2,
        2 * k[1] - (a[1] + b[1]) / 2
    ], out = [];
    for(let i = 0; i <= n; i++){
        const t = i / n, s = 1 - t;
        out.push([
            s * s * a[0] + 2 * s * t * c[0] + t * t * b[0],
            s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]
        ]);
    }
    return out;
};
export const RIFLEMAN = {
    jacket: "#357650",
    pants: "#3d4440",
    boots: INK,
    hat: "shako",
    belt: "#f1efe6",
    buttons: "#d9dde0",
    rifle: true
};
export const OFFICER = {
    ...RIFLEMAN,
    hat: "shako_tall",
    buttons: "#e8c45a",
    sash: "#c0353a",
    sword: true,
    moustache: "#4a3020",
    rifle: false,
    belt: null,
    build: "stout"
};
export const KID = {
    jacket: "#f08a2c",
    pants: "#3b5b9a",
    boots: "#f4f1ea",
    hat: "cap",
    cap: "#e2453c",
    build: "kid"
};
export const PARENT = {
    jacket: "#7b5ac9",
    pants: "#3b3f52",
    boots: "#5a3b2a",
    hat: "hair",
    hair: "#5a3b2a"
};
export const SKINS = [
    SKIN,
    "#f5c9a0",
    "#ecd0b6",
    "#c99067"
];
export const soldier = (v = 0, extra = {})=>{
    const o = {
        ...RIFLEMAN,
        skin: SKINS[v % 4]
    };
    if (v % 4 === 1) o.moustache = "#4a3426";
    if (v % 4 === 3) o.moustache = "#2a201a";
    return {
        ...o,
        ...extra
    };
};
export const townsfolk = (v = 0)=>{
    const coats = [
        "#3f6fb5",
        "#8c3b4a",
        "#5d7a3a",
        "#b5653f",
        "#2f5f6a",
        "#7b5ac9"
    ];
    const o = {
        jacket: coats[v % 6],
        pants: "#3b3f52",
        boots: "#4a3426",
        skin: SKINS[v % 4]
    };
    return v % 2 ? {
        ...o,
        hat: "bonnet",
        dress: [
            "#d9a441",
            "#c25a7a",
            "#5a8fc2"
        ][v % 3]
    } : {
        ...o,
        hat: "tophat"
    };
};
export class Pen {
    g;
    ol = 12;
    rot = null;
    constructor(g){
        this.g = g;
    }
    P(x, y) {
        if (!this.rot) return [
            x,
            y
        ];
        const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
        return [
            cx + (x - cx) * c - (y - cy) * s + dx,
            cy + (x - cx) * s + (y - cy) * c + dy
        ];
    }
    path(pts, close) {
        const g = this.g;
        g.beginPath();
        pts.forEach((p, i)=>{
            const [x, y] = this.P(p[0], p[1]);
            if (i) g.lineTo(x, y);
            else g.moveTo(x, y);
        });
        if (close) g.closePath();
    }
    poly(pts, fill, ol) {
        const g = this.g, w = ol ?? this.ol;
        this.path(pts, true);
        if (fill) {
            g.fillStyle = fill;
            g.fill();
        }
        if (w) {
            g.lineWidth = w;
            g.strokeStyle = INK;
            g.lineJoin = "round";
            g.stroke();
        }
    }
    ell(cx, cy, rx, ry, fill, ol, a0 = 0, a1 = 360, rot = 0) {
        this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
    }
    line(pts, fill, w, ink = true) {
        const g = this.g;
        g.lineCap = "round";
        g.lineJoin = "round";
        if (ink) {
            this.path(pts, false);
            g.strokeStyle = INK;
            g.lineWidth = w + 2 * this.ol * 0.9;
            g.stroke();
        }
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
    }
    stroke(pts, w, fill = INK) {
        const g = this.g;
        g.lineCap = "round";
        g.lineJoin = "round";
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
    }
    arc(cx, cy, rx, ry, a0, a1, w, fill = INK) {
        const pts = [];
        for(let i = 0; i <= 24; i++)pts.push([
            cx + rx * Math.cos(rad(a0 + (a1 - a0) * i / 24)),
            cy + ry * Math.sin(rad(a0 + (a1 - a0) * i / 24))
        ]);
        this.stroke(pts, w, fill);
    }
    dot(cx, cy, r, fill = INK) {
        const [x, y] = this.P(cx, cy);
        this.g.beginPath();
        this.g.arc(x, y, r, 0, Math.PI * 2);
        this.g.fillStyle = fill;
        this.g.fill();
    }
    clip(pts, fn) {
        const g = this.g;
        g.save();
        this.path(pts, true);
        g.clip();
        fn();
        g.restore();
    }
    shadedFill(pts, base, shadow, light, R, shift = 0.45, r0 = 1.05, r1 = 1.25) {
        const g = this.g, n = pts.length;
        let cx = 0, cy = 0;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
        }
        const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
        const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
        gr.addColorStop(0, base);
        gr.addColorStop(r0 / r1, base);
        gr.addColorStop(1, shadow);
        this.path(pts, true);
        g.fillStyle = gr;
        g.fill();
    }
    gradFill(pts, base, shadow, light, flat = 0.22) {
        const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
        let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
            const d = x * dx + y * dy;
            lo = Math.min(lo, d);
            hi = Math.max(hi, d);
        }
        const dc = cx * dx + cy * dy;
        const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
        const gr = g.createLinearGradient(ax, ay, bx, by);
        gr.addColorStop(0, base);
        gr.addColorStop(flat, base);
        gr.addColorStop(1, shadow);
        this.path(pts, true);
        g.fillStyle = gr;
        g.fill();
    }
    inkRing(pts, w0, thick, k = 0.45, col = INK) {
        const n = pts.length;
        let cx = 0, cy = 0;
        for (const [x, y] of pts){
            cx += x / n;
            cy += y / n;
        }
        const out = [], inn = [];
        pts.forEach((q, i)=>{
            const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
            let nx = b[1] - a[1], ny = a[0] - b[0];
            const l = Math.hypot(nx, ny) || 1;
            nx /= l;
            ny /= l;
            const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
            out.push([
                q[0] + nx * h,
                q[1] + ny * h
            ]);
            inn.push([
                q[0] - nx * h,
                q[1] - ny * h
            ]);
        });
        const g = this.g;
        const trace = (r)=>{
            r.forEach(([x0, y0], i)=>{
                const [x, y] = this.P(x0, y0);
                if (i) g.lineTo(x, y);
                else g.moveTo(x, y);
            });
            g.closePath();
        };
        g.beginPath();
        trace(out);
        trace(inn.reverse());
        g.fillStyle = col;
        g.fill("evenodd");
    }
    band(pts, fill, w, rim, cap = "butt") {
        const g = this.g;
        g.lineCap = cap;
        g.lineJoin = "round";
        this.path(pts, false);
        g.strokeStyle = INK;
        g.lineWidth = w + 2 * rim;
        g.stroke();
        this.path(pts, false);
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke();
        g.lineCap = "round";
    }
}
const ellPts = (cx, cy, rx, ry, a0 = 0, a1 = 360, rot = 0, n = 48)=>{
    const r = rad(rot), pts = [];
    for(let i = 0; i <= n; i++){
        const a = rad(a0 + (a1 - a0) * i / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
        pts.push([
            cx + x * Math.cos(r) - y * Math.sin(r),
            cy + x * Math.sin(r) + y * Math.cos(r)
        ]);
    }
    return pts;
};
const rrect = (x0, y0, x1, y1, r, n = 8)=>{
    const pts = [];
    for (const [cx, cy, a] of [
        [
            x1 - r,
            y0 + r,
            -90
        ],
        [
            x1 - r,
            y1 - r,
            0
        ],
        [
            x0 + r,
            y1 - r,
            90
        ],
        [
            x0 + r,
            y0 + r,
            180
        ]
    ])for(let i = 0; i <= n; i++)pts.push([
        cx + r * Math.cos(rad(a + 90 * i / n)),
        cy + r * Math.sin(rad(a + 90 * i / n))
    ]);
    return pts;
};
const taper = (p, a, b, wa, wb, col = INK)=>{
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    p.poly([
        [
            a[0] + nx * wa / 2,
            a[1] + ny * wa / 2
        ],
        [
            b[0] + nx * wb / 2,
            b[1] + ny * wb / 2
        ],
        [
            b[0] - nx * wb / 2,
            b[1] - ny * wb / 2
        ],
        [
            a[0] - nx * wa / 2,
            a[1] - ny * wa / 2
        ]
    ], col, 0);
    p.dot(a[0], a[1], wa / 2, col);
    p.dot(b[0], b[1], wb / 2, col);
};
export const blobPts = (cx, cy, B, n = 72)=>{
    const ph = [
        rnd(B.seed, 11),
        rnd(B.seed, 12),
        rnd(B.seed, 13)
    ].map((v)=>v * Math.PI * 2);
    const pts = [];
    for(let i = 0; i < n; i++){
        const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
        let X = Math.sign(c) * Math.abs(c) ** e;
        const Y = Math.sign(s) * Math.abs(s) ** e;
        X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
        const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
        const x = B.a * X * r, y = B.b * Y * r;
        pts.push([
            cx + x * Math.cos(B.rot) - y * Math.sin(B.rot),
            cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)
        ]);
    }
    return pts;
};
export const headBlob = (seed, a = 118, facing = 0)=>({
        a,
        b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
        nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5),
        nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
        egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
        asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
        rot: rad(8 * (rnd(seed, 7) - 0.5)),
        noise: 0.008,
        seed
    });
export const thickAngle = (light)=>Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);
const FACE = {
    neutral: {
        eye: [
            "lid",
            "lid"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "dash"
    },
    stern: {
        eye: [
            "lid",
            "lid"
        ],
        brow: [
            3,
            -2
        ],
        mouth: "frown"
    },
    grin: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -3,
            -3
        ],
        mouth: "grin"
    },
    laugh: {
        eye: [
            "squeeze",
            "squeeze"
        ],
        brow: [
            -4,
            -4
        ],
        mouth: "laugh"
    },
    whistle: {
        eye: [
            "dash",
            "dash"
        ],
        brow: [
            -2,
            -4
        ],
        mouth: "o"
    },
    nervous: {
        eye: [
            "small",
            "small"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "wave"
    },
    shock: {
        eye: [
            "shock",
            "shock"
        ],
        brow: [
            -7,
            -6
        ],
        mouth: "O"
    },
    relief: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -2,
            1
        ],
        mouth: "smileWide"
    },
    relief_open: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            -2,
            1
        ],
        mouth: "grin"
    },
    dazed: {
        eye: [
            "spiral",
            "spiral"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "wave"
    },
    pained: {
        eye: [
            "squeeze",
            "lid"
        ],
        brow: [
            -3,
            2
        ],
        mouth: "teeth"
    },
    smile: {
        eye: [
            "dot",
            "dot"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "smirk"
    },
    smile_closed: {
        eye: [
            "happy",
            "happy"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "smile"
    },
    lick: {
        eye: [
            "dot",
            "dot"
        ],
        brow: [
            0,
            -1
        ],
        mouth: "lick"
    }
};
const halfLid = (k)=>k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k;
const eyeKind = (k, lid)=>lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b)=>b === true ? 1 : Number(b) || 0;
const eye = (p, kind, x, ey, u, side, look, skin)=>{
    const lx = x + look * 3 * u, lw = 3.8 * u;
    switch(kind){
        case "dot":
            p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0);
            break;
        case "small":
            p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0);
            break;
        case "lid":
            p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180);
            p.stroke([
                [
                    x - 9 * u,
                    ey - u
                ],
                [
                    x + 9 * u,
                    ey - u
                ]
            ], lw);
            break;
        case "slit":
            p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180);
            p.stroke([
                [
                    x - 9 * u,
                    ey
                ],
                [
                    x + 9 * u,
                    ey
                ]
            ], lw);
            break;
        case "happy":
            p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw);
            break;
        case "dash":
            p.stroke([
                [
                    x - 8.5 * u,
                    ey
                ],
                [
                    x + 8.5 * u,
                    ey
                ]
            ], lw);
            break;
        case "squeeze":
            p.stroke([
                [
                    x + 6 * u * side,
                    ey - 5 * u
                ],
                [
                    x - 6 * u * side,
                    ey
                ],
                [
                    x + 6 * u * side,
                    ey + 5 * u
                ]
            ], lw);
            break;
        case "shock":
        case "shockHalf":
            p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u);
            p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
            if (kind === "shockHalf") {
                p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360);
                p.stroke([
                    [
                        x - 11 * u,
                        ey
                    ],
                    [
                        x + 11 * u,
                        ey
                    ]
                ], 2.6 * u);
            }
            break;
        default:
            {
                const s = [];
                for(let t = 1; t < 15; t++)s.push([
                    x + Math.cos(t * 0.9) * t * 0.55 * u,
                    ey + Math.sin(t * 0.9) * t * 0.55 * u
                ]);
                p.stroke(s, 2.4 * u);
            }
    }
};
const dmouth = (p, mx, y, rx, ry, u, tongue = false)=>{
    p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
    p.clip([
        [
            mx - rx,
            y
        ],
        [
            mx + rx,
            y
        ],
        [
            mx + rx,
            y + 3 * u
        ],
        [
            mx - rx,
            y + 3 * u
        ]
    ], ()=>p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
    if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
    p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};
const mouth = (p, kind, mx, my, u, k = 1)=>{
    const mw = 4 * u;
    switch(kind){
        case "dash":
            p.stroke([
                [
                    mx - 5.5 * u * k,
                    my
                ],
                [
                    mx + 5.5 * u * k,
                    my - 0.8 * u
                ]
            ], mw);
            break;
        case "frown":
            p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw);
            break;
        case "smirk":
            p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw);
            break;
        case "smile":
            p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
            break;
        case "smileWide":
            p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw);
            break;
        case "grin":
            dmouth(p, mx, my - u, 12 * u * k, 8 * u, u);
            break;
        case "laugh":
            dmouth(p, mx, my, 16 * u * k, 11 * u, u, true);
            break;
        case "o":
            p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u);
            break;
        case "O":
            p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u);
            break;
        case "wave":
            {
                const s = [];
                for(let i = 0; i <= 12; i++)s.push([
                    mx - 9 * u * k + i * 1.5 * u * k,
                    my + 1.5 * u * Math.sin(i * 1.3)
                ]);
                p.stroke(s, 3 * u);
                break;
            }
        case "teeth":
            p.poly([
                [
                    mx - 12 * u * k,
                    my - 4 * u
                ],
                [
                    mx + 12 * u * k,
                    my - 4 * u
                ],
                [
                    mx + 11 * u * k,
                    my + 4 * u
                ],
                [
                    mx - 11 * u * k,
                    my + 4 * u
                ]
            ], WHITE, 3 * u);
            for (const j of [
                -1,
                0,
                1
            ])p.stroke([
                [
                    mx + j * 6 * u * k,
                    my - 4 * u
                ],
                [
                    mx + j * 6 * u * k,
                    my + 4 * u
                ]
            ], 1.5 * u);
            break;
        case "lick":
            p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
            p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u);
            break;
    }
};
const faceFront = (p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout = false)=>{
    const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
    const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
    for (const side of [
        -1,
        1
    ]){
        const x = fx + side * ex;
        const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
        eye(p, kind, x, ey, u, side, look, skin);
        const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
        if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
        else taper(p, [
            x - side * 8.5 * u,
            by + dI * u
        ], [
            x + side * 8.5 * u,
            by + dO * u
        ], 5 * u, 2.5 * u);
    }
    const mx = cx + 8 * u * facing, my = cy + 20 * u;
    mouth(p, F.mouth, mx, my, u);
    if (moustache) for (const s of [
        -1,
        1
    ])taper(p, [
        mx + s * 1.5 * u,
        cy + 12.5 * u
    ], [
        mx + s * (stout ? 19 : 15) * u,
        cy + (stout ? 10.5 : 15) * u
    ], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
    if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
const faceSide = (p, hx, hy, W, expr, lid, brim, skin, moustache, stout = false)=>{
    const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
    const kind = eyeKind(F.eye[1], lid);
    eye(p, kind, ex, ey, u, 1, 0.6, skin);
    const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
    if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [
        ex + 8 * u,
        by + dI * u
    ], [
        ex - 7 * u,
        by - u + dO * u
    ], 5 * u, 2.5 * u);
    p.stroke([
        [
            hx + 44 * u,
            hy + 4 * u
        ],
        [
            hx + 47.5 * u,
            hy + 9 * u
        ],
        [
            hx + 43 * u,
            hy + 10 * u
        ]
    ], 3 * u);
    mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
    if (moustache) taper(p, [
        hx + 41 * u,
        hy + 13.5 * u
    ], [
        hx + 25 * u,
        hy + (stout ? 11.5 : 16) * u
    ], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
    if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
const hatBehind = (p, o, H, cx, hc, light, thick, ow, side)=>{
    if (o.hat !== "bonnet") return;
    const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, {
        ...H,
        a: H.a * 1.17,
        b: H.b * 1.13,
        asym: 0,
        egg: 0.04,
        seed: H.seed + 3
    });
    p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
    p.inkRing(bb, ow * 0.85, thick);
};
const hatOn = (p, o, hp, H, cx, hc, light, seed, facing, side)=>{
    const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
    const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5));
    const R = (pts)=>rotPts(pts, a, cx, hc);
    const sag = (yb, wb)=>{
        const base = [];
        for(let i = 0; i <= 12; i++){
            const t = i / 12;
            base.push([
                cx + wb * (2 * t - 1),
                yb + 3 * u * (1 - (2 * t - 1) ** 2)
            ]);
        }
        return base;
    };
    if (o.hat === "shako" || o.hat === "shako_tall") {
        const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
        const body = R([
            ...sag(yb, wb).reverse(),
            [
                cx - wt,
                yb - ht
            ],
            [
                cx + wt,
                yb - ht
            ]
        ]);
        p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
        if (tall) p.clip(body, ()=>p.band(R([
                [
                    cx - wt - 5 * u,
                    yb - ht + 0.07 * HH
                ],
                [
                    cx + wt + 5 * u,
                    yb - ht + 0.07 * HH
                ]
            ]), "#e8c45a", 0.06 * HH, 1.5 * u));
        p.poly(body, null, ow);
        const deg = a * 180 / Math.PI;
        if (side) {
            p.poly(R([
                [
                    cx + 36 * u,
                    yb - 1 * u
                ],
                [
                    cx + 60 * u,
                    yb + 8 * u
                ],
                [
                    cx + 34 * u,
                    yb + 6 * u
                ]
            ]), "#16171b", 2.5 * u);
            const [tx, ty] = R([
                [
                    cx + 24 * u,
                    yb - ht - 6 * u
                ]
            ])[0];
            p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
        } else {
            const [px, py] = R([
                [
                    cx + 3 * u * facing,
                    yb + 3 * u
                ]
            ])[0];
            p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg);
            const [bx, by] = R([
                [
                    cx,
                    yb - 0.45 * ht
                ]
            ])[0];
            p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg);
            p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
            const [tx, ty] = R([
                [
                    cx,
                    yb - ht - 6 * u
                ]
            ])[0];
            p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
        }
    } else if (o.hat === "cap" || o.hat === "hair") {
        const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
        const keep = (x, y)=>y < cut || side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b;
        const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i)=>keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
        const arc = [
            ...hp.slice(startIdx),
            ...hp.slice(0, startIdx)
        ].filter(([x, y])=>keep(x, y)).map(([x, y])=>[
                cx + (x - cx) * 1.03,
                hc + (y - hc) * 1.03
            ]);
        if (arc.length < 3) return;
        if (o.hat === "hair") {
            const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
            for(let i = 1; i < 6; i++)arc.push([
                x0 + (x1 - x0) * i / 6,
                y0 + (y1 - y0) * i / 6 + (i % 2 ? 4 * u : 0)
            ]);
        }
        const col = o.hat === "cap" ? o.cap : o.hair;
        p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
        p.poly(arc, null, ow);
        if (o.hat === "hair") {
            const s = side ? -1 : facing || 1;
            p.stroke([
                [
                    cx + s * 10 * u,
                    cut - 30 * u
                ],
                [
                    cx + s * 2 * u,
                    cut - 12 * u
                ]
            ], 1.2 * u);
        }
        if (o.hat === "cap") {
            const deg = a * 180 / Math.PI;
            if (side) p.poly(R([
                [
                    cx + 40 * u,
                    cut - 2 * u
                ],
                [
                    cx + 74 * u,
                    cut + 4 * u
                ],
                [
                    cx + 40 * u,
                    cut + 6 * u
                ]
            ]), shade(col, 0.8), ow);
            else {
                const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([
                    [
                        cx + s * 4 * u,
                        cut + 1.5 * u
                    ]
                ])[0];
                p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
            }
        }
    } else if (o.hat === "tophat") {
        const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
        const body = R([
            ...sag(yb, wb).reverse(),
            [
                cx - wt,
                yb - ht
            ],
            [
                cx + wt,
                yb - ht
            ]
        ]);
        p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
        p.clip(body, ()=>p.band(R([
                [
                    cx - wt - 4 * u,
                    yb - 0.13 * HH
                ],
                [
                    cx + wt + 4 * u,
                    yb - 0.13 * HH
                ]
            ]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
        p.poly(body, null, ow);
        const [bx, by] = R([
            [
                cx,
                yb + 1 * u
            ]
        ])[0];
        p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, a * 180 / Math.PI);
    } else if (o.hat === "bonnet") {
        const [bx, by] = R([
            [
                cx + (side ? 6 * u : 0),
                crown + 0.16 * HH
            ]
        ])[0];
        p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
        p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
        const cy = hc + H.b * 0.98;
        p.stroke([
            [
                cx - 14 * u,
                cy - 4 * u
            ],
            [
                cx,
                cy + 2 * u
            ],
            [
                cx + 14 * u,
                cy - 4 * u
            ]
        ], 2 * u, BONNET_BRIM);
    }
};
const BUILD = {
    adult: {
        a: 118,
        torso: 1.1,
        legs: 1.4,
        tw: 0.8
    },
    stout: {
        a: 118,
        torso: 1.15,
        legs: 1.32,
        tw: 0.92
    },
    kid: {
        a: 112,
        torso: 0.85,
        legs: 1.0,
        tw: 0.72
    }
};
const footStroke = (p, a, b, w, col)=>{
    if (col !== INK) p.stroke([
        a,
        b
    ], w + 3, INK);
    p.stroke([
        a,
        b
    ], w, col);
};
export const bodyFront = (p, o, opts)=>{
    const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave, light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
    const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
    const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
    const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
    const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
    const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
    const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
    const thick = thickAngle(light), ow = 5 * u;
    const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
    const legW = 5.8 * u, footW = 7.5 * u;
    p.rot = null;
    if (mode === "sit") {
        for (const side of [
            -1,
            1
        ]){
            const h = [
                300 + side * 15 * u,
                hipY
            ], k = [
                300 + side * 36 * u,
                hipY + 0.2 * HH
            ], f = [
                300 + side * 44 * u,
                sole - 8 * u
            ];
            p.stroke(curve(h, k, f), legW, legCol);
            footStroke(p, [
                f[0] - side * 2 * u,
                f[1]
            ], [
                f[0] + side * 12 * u,
                f[1] - 5 * u
            ], footW, footCol);
        }
    } else if (mode === "fall") {
        const legs = [
            [
                [
                    300 - 15 * u,
                    hipY
                ],
                [
                    300 - 46 * u,
                    hipY + 0.5 * HH
                ],
                [
                    300 - 70 * u,
                    hipY + 0.72 * HH
                ]
            ],
            [
                [
                    300 + 15 * u,
                    hipY
                ],
                [
                    300 + 50 * u,
                    hipY + 0.45 * HH
                ],
                [
                    300 + 76 * u,
                    hipY + 0.22 * HH
                ]
            ]
        ];
        legs.forEach(([h, k, f], i)=>{
            p.stroke(curve(h, k, f), legW, legCol);
            footStroke(p, f, [
                f[0] + (i ? 14 : -14) * u,
                f[1] + (i ? -6 : 4) * u
            ], footW, footCol);
        });
    } else if (o.dress) {
        for (const side of [
            -1,
            1
        ]){
            const fx = 300 + side * 12 * u, fy = sole - 4 * u;
            p.stroke([
                [
                    fx,
                    sole - 0.4 * HH
                ],
                [
                    fx + side * u,
                    fy
                ]
            ], legW, legCol);
            footStroke(p, [
                fx - side * 3 * u,
                fy
            ], [
                fx + side * 12 * u,
                fy + u
            ], footW, footCol);
        }
    } else {
        const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
        for (const [side, ph] of [
            [
                -1,
                0
            ],
            [
                1,
                0.5
            ]
        ]){
            const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
            const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
            const k = [
                (hx + fx) / 2 + side * (1.5 * u + up * 0.16),
                (hipY + fy) / 2 - up * 0.08
            ];
            p.stroke(curve([
                hx,
                hipY
            ], k, [
                fx,
                fy
            ]), legW, legCol);
            footStroke(p, [
                fx - side * 3 * u,
                fy
            ], [
                fx + side * 13 * u,
                fy + 0.5 * u
            ], footW, footCol);
        }
    }
    const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
    const A = tilt + sway;
    p.rot = A ? [
        rad(A),
        300,
        hipY
    ] : null;
    const dress = !!o.dress && mode !== "sit" && mode !== "fall";
    const T = {
        a: Bd.tw / 2 * W / 1.06,
        b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
        nTop: 2.2,
        nBot: 2.6,
        egg: o.build === "stout" ? 0.17 : 0.12,
        asym: 0.04 * facing,
        rot: 0,
        noise: 0.006,
        seed: seed + 7
    };
    const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
    const sh = (side)=>[
            tcx + side * 0.85 * T.a,
            chin + 0.12 * HH
        ];
    const hang = (side, fwd)=>{
        const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
        const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
        return [
            S,
            [
                ex,
                S[1] + 0.48 * HH
            ],
            [
                hx,
                chin + 1.04 * HH - Math.abs(fwd) * 9 * u
            ]
        ];
    };
    const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
    const R0 = [
        300 + 47 * u,
        torsoBot + 0.12 * HH
    ], R1 = [
        300 + 64 * u,
        crown - 0.32 * HH
    ];
    const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
    const arms = [];
    if (mode === "sit") for (const side of [
        -1,
        1
    ])arms.push({
        pts: [
            sh(side),
            [
                tcx + side * (1.1 * T.a + 6 * u),
                sh(side)[1] + 0.4 * HH
            ],
            [
                tcx + side * (1.2 * T.a + 10 * u),
                torsoBot + 0.04 * HH
            ]
        ],
        front: false
    });
    else if (mode === "fall") for (const side of [
        -1,
        1
    ])arms.push({
        pts: [
            sh(side),
            [
                tcx + side * (1.15 * T.a + 12 * u),
                sh(side)[1] - 0.25 * HH
            ],
            [
                tcx + side * (1.3 * T.a + 24 * u),
                sh(side)[1] - 0.68 * HH
            ]
        ],
        front: false
    });
    else {
        arms.push({
            pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw),
            front: false
        });
        if (rifle) {
            const G = lerp2(R0, R1, 0.1);
            arms.push({
                pts: [
                    sh(1),
                    [
                        tcx + 1.12 * T.a + 5 * u,
                        sh(1)[1] + 0.45 * HH
                    ],
                    G
                ],
                front: false
            });
        } else if (wave !== undefined) {
            const S = sh(1);
            arms.push({
                pts: [
                    S,
                    [
                        tcx + 1.1 * T.a + 10 * u + 3 * u * wave,
                        S[1] - 0.22 * HH
                    ],
                    [
                        tcx + 1.18 * T.a + 16 * u + 12 * u * wave,
                        S[1] - 0.6 * HH
                    ]
                ],
                front: false
            });
        } else if (prop === "icecream") {
            const S = sh(1);
            arms.push({
                pts: [
                    S,
                    [
                        tcx + 1.05 * T.a + 4 * u,
                        S[1] + 0.45 * HH
                    ],
                    [
                        tcx + 0.5 * T.a,
                        S[1] + 0.4 * HH
                    ]
                ],
                front: true
            });
        } else if (Array.isArray(prop)) {
            const S = sh(1), k = clamp(prop[1], 0, 1);
            const E = lerp2([
                tcx + 1.1 * T.a + 10 * u,
                S[1] - 0.15 * HH
            ], [
                tcx + 1.2 * T.a + 10 * u,
                S[1] + 0.3 * HH
            ], k);
            const Hd = lerp2([
                tcx + 1.15 * T.a + 14 * u,
                S[1] - 0.55 * HH
            ], [
                tcx + 1.45 * T.a + 22 * u,
                S[1] + 0.35 * HH
            ], k);
            arms.push({
                pts: [
                    S,
                    E,
                    Hd
                ],
                front: true
            });
        } else arms.push({
            pts: hang(1, sw),
            front: false
        });
    }
    const drawArm = (a)=>{
        p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
        p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
    };
    if (rifle) {
        p.band([
            R0,
            R1
        ], "#7a4b2a", 5 * u, 1.5 * u, "round");
        p.band([
            lerp2(R0, R1, 0.6),
            R1
        ], "#8d949c", 2.4 * u, 1.2 * u, "round");
    }
    if (o.sword && mode !== "sit") {
        const s0 = [
            tcx - 0.75 * T.a,
            torsoBot - 0.2 * HH
        ];
        p.band([
            s0,
            [
                s0[0] - Math.sin(rad(25)) * 0.8 * HH,
                s0[1] + Math.cos(rad(25)) * 0.8 * HH
            ]
        ], "#c9ccd2", 3 * u, 1.2 * u, "round");
    }
    for (const a of arms)if (!a.front) drawArm(a);
    if (dress) {
        const D = {
            a: 0.5 * W * 0.98,
            b: 0.5 * (sole - 0.35 * HH - (chin - 0.2 * HH)),
            nTop: 2.0,
            nBot: 3.0,
            egg: 0.35,
            asym: 0.03 * facing,
            rot: 0,
            noise: 0.006,
            seed: seed + 9
        };
        const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
        p.gradFill(dp, o.dress, mul(o.dress, SH_CLOTH), light);
        p.inkRing(dp, ow, thick);
        const Sw = {
            a: 0.37 * W,
            b: 0.3 * HH,
            nTop: 2.2,
            nBot: 2.4,
            egg: 0.1,
            asym: 0,
            rot: 0,
            noise: 0.006,
            seed: seed + 8
        };
        const sp = blobPts(300, chin + 0.12 * HH, Sw);
        p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
        p.inkRing(sp, ow * 0.9, thick);
    } else {
        p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
        p.clip(tp, ()=>{
            if (o.belt) {
                for (const s of [
                    -1,
                    1
                ])p.band([
                    [
                        tcx - s * 0.75 * T.a,
                        chin - 0.05 * HH
                    ],
                    [
                        tcx + s * 0.8 * T.a,
                        torsoBot - 0.1 * HH
                    ]
                ], o.belt, 5.5 * u, 1.8 * u);
                const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
                p.poly([
                    [
                        xc - 3.5 * u,
                        yc - 3.5 * u
                    ],
                    [
                        xc + 3.5 * u,
                        yc - 3.5 * u
                    ],
                    [
                        xc + 3.5 * u,
                        yc + 3.5 * u
                    ],
                    [
                        xc - 3.5 * u,
                        yc + 3.5 * u
                    ]
                ], "#d9dde0", 1.5 * u);
            }
            if (o.sash) p.band([
                [
                    tcx - 1.3 * T.a,
                    torsoBot - 0.32 * HH
                ],
                [
                    tcx + 1.3 * T.a,
                    torsoBot - 0.32 * HH
                ]
            ], o.sash, 0.13 * HH, 1.8 * u);
            for(let i = 0; i < 4; i++){
                const y = chin + 0.12 * HH + i * 0.2 * HH;
                if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
                p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK);
                p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
            }
        });
        if (o.sash) {
            const s = facing || 1;
            p.poly([
                [
                    tcx + s * 0.55 * T.a,
                    torsoBot - 0.3 * HH
                ],
                [
                    tcx + s * 0.75 * T.a,
                    torsoBot + 0.05 * HH
                ],
                [
                    tcx + s * 0.45 * T.a,
                    torsoBot + 0.02 * HH
                ]
            ], o.sash, 1.6 * u);
        }
        p.inkRing(tp, ow, thick);
    }
    for (const a of arms)if (a.front) {
        drawArm(a);
        const [hx, hy] = a.pts[2];
        if (prop === "icecream") {
            p.poly([
                [
                    hx - 8 * u,
                    hy - 12 * u
                ],
                [
                    hx + 8 * u,
                    hy - 12 * u
                ],
                [
                    hx,
                    hy + 7 * u
                ]
            ], "#e0a35a", 1.8 * u);
            p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
            p.dot(hx, hy, 5.5 * u);
        } else if (Array.isArray(prop)) {
            const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
            const Rh = (pts)=>rotPts(pts, ang, hx, hy);
            p.band(Rh([
                [
                    hx,
                    hy + 12 * u
                ],
                [
                    hx,
                    hy - 44 * u
                ]
            ]), "#8a5a34", 5 * u, 1.5 * u, "round");
            p.poly(Rh([
                [
                    hx - 12 * u,
                    hy - 58 * u
                ],
                [
                    hx + 20 * u,
                    hy - 58 * u
                ],
                [
                    hx + 20 * u,
                    hy - 42 * u
                ],
                [
                    hx - 12 * u,
                    hy - 42 * u
                ]
            ]), "#7d848c", 2.2 * u);
            p.dot(hx, hy, 5.5 * u);
        }
    }
    if (prop === "shako") {
        const [hx, hy] = arms[0].pts[2];
        p.poly([
            [
                hx - 14 * u,
                hy + 3 * u
            ],
            [
                hx + 14 * u,
                hy + 3 * u
            ],
            [
                hx + 16 * u,
                hy + 30 * u
            ],
            [
                hx - 16 * u,
                hy + 30 * u
            ]
        ], "#3a3d47", 2.2 * u);
        p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
        p.dot(hx, hy, 5.5 * u);
    }
    const Ah = A + headTilt, [cpx, cpy] = rotAbout([
        300,
        chin
    ], rad(A), [
        300,
        hipY
    ]);
    p.rot = Ah ? [
        rad(Ah),
        300,
        chin,
        cpx - 300,
        cpy - chin
    ] : null;
    hatBehind(p, o, H, 300, hc, light, thick, ow, false);
    const hp = blobPts(300, hc, H);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
    const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
    faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
    p.rot = null;
};
const ik = (hip, ank, l1, l2)=>{
    const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
    const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
    return [
        hip[0] + l1 * Math.cos(k),
        hip[1] + l1 * Math.sin(k)
    ];
};
const SWING_HIP = 733;
export const bodySide = (p, o, opts)=>{
    const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
    const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
    const H = {
        ...headBlob(seed, Bd.a, 1),
        asym: 0.12,
        rot: rad(3 + 3 * (rnd(seed, 7) - 0.5))
    };
    const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
    const thick = thickAngle(light), ow = 5 * u;
    const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
    const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
    const legs = [];
    let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
    if (mode === "march") {
        const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
        const st = (ph)=>{
            const c = ((phase + ph) % 1 + 1) % 1;
            if (c < 0.5) {
                const s = c / 0.5;
                return {
                    x: S / 2 - S * s,
                    h: 0,
                    stance: true,
                    s
                };
            }
            const s = (c - 0.5) / 0.5;
            return {
                x: -S / 2 + S * s - S / Math.PI * Math.sin(2 * Math.PI * s),
                h: liftH * Math.sin(Math.PI * s),
                stance: false,
                s
            };
        };
        const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
        const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
        hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
        for (const [L, near] of [
            [
                fL,
                false
            ],
            [
                nL,
                true
            ]
        ])legs.push({
            ank: [
                300 + L.x,
                ankY - L.h
            ],
            pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)),
            near
        });
        lean = 4 + 3 * Math.cos(2 * two * phase);
        nearFwd = nL.x / (S / 2);
    } else if (mode === "push") {
        hipY = ankY - 0.87 * legLen;
        legs.push({
            ank: [
                300 - 0.5 * legLen,
                ankY
            ],
            pitch: rad(-8),
            near: false
        }, {
            ank: [
                300 + 0.32 * legLen,
                ankY
            ],
            pitch: 0,
            near: true
        });
        lean = 14 * pose;
    } else if (mode === "swing") {
        hipY = SWING_HIP;
        const a = rad(60 * pose);
        for (const [dx, near] of [
            [
                -6,
                false
            ],
            [
                0,
                true
            ]
        ]){
            const knee = [
                300 + l1 * 0.98 + dx * u,
                hipY + 6 * u
            ];
            legs.push({
                ank: [
                    knee[0] + l2 * Math.sin(a),
                    knee[1] + l2 * Math.cos(a)
                ],
                pitch: -a * 0.5,
                near
            });
        }
    } else {
        legs.push({
            ank: [
                300 - 4 * u,
                ankY
            ],
            pitch: 0,
            near: false
        }, {
            ank: [
                300 + 4 * u,
                ankY
            ],
            pitch: 0,
            near: true
        });
    }
    const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip = [
        300,
        hipY
    ];
    p.rot = null;
    for (const L of legs){
        const knee = mode === "swing" ? [
            300 + l1 * 0.98 + (L.near ? 0 : -6 * u),
            hipY + 6 * u
        ] : ik(hip, L.ank, l1, l2);
        const hp0 = [
            300 + (L.near ? 0 : -5 * u),
            hipY
        ];
        p.stroke([
            hp0,
            knee,
            L.ank
        ], 5.8 * u, L.near ? nearCol : farCol);
        const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
        footStroke(p, [
            L.ank[0] - 3 * u * c,
            L.ank[1] - 3 * u * s
        ], [
            L.ank[0] + 13 * u * c,
            L.ank[1] + 13 * u * s + 0.5 * u
        ], 7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
    }
    p.rot = lean ? [
        rad(lean),
        300,
        hipY
    ] : null;
    const T = {
        a: (o.build === "stout" ? 0.36 : 0.31) * W,
        b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
        nTop: 2.2,
        nBot: 2.5,
        egg: 0.1,
        asym: 0.06,
        rot: 0,
        noise: 0.006,
        seed: seed + 7
    };
    const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
    const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
    const S = [
        tcx + 0.05 * T.a,
        chin + 0.14 * HH
    ], aLen = 0.95 * HH;
    const swingArm = (ang)=>{
        const e = [
            S[0] + Math.sin(ang) * aLen * 0.5,
            S[1] + Math.cos(ang) * aLen * 0.5
        ], a2 = ang + rad(16) * Math.sign(ang || 1);
        return [
            S,
            e,
            [
                e[0] + Math.sin(a2) * aLen * 0.5,
                e[1] + Math.cos(a2) * aLen * 0.5
            ]
        ];
    };
    const rifle = !!o.rifle && (mode === "march" || mode === "stand");
    const B0 = [
        tcx + 0.72 * T.a,
        chin + 0.58 * HH
    ], B1 = [
        tcx - 0.95 * T.a - 22 * u,
        crown - 0.4 * HH
    ];
    let near, far;
    if (mode === "swing") {
        near = [
            S,
            [
                S[0] + 12 * u,
                S[1] - 0.16 * HH
            ],
            [
                300 + 6 * u,
                chin - 0.3 * HH
            ]
        ];
        far = [
            S,
            [
                S[0] + 8 * u,
                S[1] - 0.18 * HH
            ],
            [
                300 + 2 * u,
                chin - 0.36 * HH
            ]
        ];
    } else if (mode === "push") {
        const reach = 0.55 * HH + 0.45 * HH * pose;
        let hN = [
            S[0] + reach,
            S[1] + 0.06 * HH
        ];
        if (opts.hand) {
            const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
            const tg = [
                300 + dx * Math.cos(th) - dy * Math.sin(th),
                hipY + dx * Math.sin(th) + dy * Math.cos(th)
            ];
            hN = [
                hN[0] + (tg[0] - hN[0]) * pose,
                hN[1] + (tg[1] - hN[1]) * pose
            ];
        }
        near = [
            S,
            [
                (S[0] + hN[0]) / 2,
                (S[1] + hN[1]) / 2 + 0.06 * HH
            ],
            hN
        ];
        far = [
            S,
            [
                (S[0] + hN[0]) / 2 - 4 * u,
                (S[1] + hN[1]) / 2 - 0.02 * HH
            ],
            [
                hN[0] - 6 * u,
                hN[1] - 0.08 * HH
            ]
        ];
    } else if (rifle) {
        near = [
            S,
            [
                S[0] - 4 * u,
                S[1] + 0.42 * HH
            ],
            B0
        ];
        far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
    } else {
        near = swingArm(rad(-30) * nearFwd);
        far = mode === "march" ? swingArm(rad(30) * nearFwd) : null;
    }
    if (far) {
        p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm);
        p.dot(far[2][0], far[2][1], 5.5 * u);
    }
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, ()=>{
        if (o.belt) p.band([
            [
                tcx - 0.65 * T.a,
                chin - 0.05 * HH
            ],
            [
                tcx + 0.75 * T.a,
                torsoBot - 0.1 * HH
            ]
        ], o.belt, 5.5 * u, 1.8 * u);
        if (o.sash) p.band([
            [
                tcx - 1.3 * T.a,
                torsoBot - 0.32 * HH
            ],
            [
                tcx + 1.3 * T.a,
                torsoBot - 0.32 * HH
            ]
        ], o.sash, 0.13 * HH, 1.8 * u);
        if (!o.dress) for(let i = 0; i < 3; i++){
            const y = chin + 0.16 * HH + i * 0.24 * HH;
            p.dot(tcx + 0.8 * T.a, y, 3 * u, INK);
            p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
        }
    });
    p.inkRing(tp, ow, thick);
    if (rifle) {
        p.band([
            B0,
            B1
        ], "#7a4b2a", 5 * u, 1.5 * u, "round");
        p.band([
            lerp2(B0, B1, 0.6),
            B1
        ], "#8d949c", 2.4 * u, 1.2 * u, "round");
    }
    p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol);
    p.dot(near[2][0], near[2][1], 5.5 * u);
    const hx = 300 + 4 * u;
    hatBehind(p, o, H, hx, hc, light, thick, ow, true);
    const hp = blobPts(hx, hc, H);
    p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
    p.inkRing(hp, ow, thick);
    hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
    const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
    faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
    p.rot = null;
};
export const swingKid = (p, o, kick, expr, light = DEF_LIGHT, blink = 0)=>{
    const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
    const seat = rope + 18, x0 = 150, x1 = 550;
    p.line([
        [
            350,
            20
        ],
        [
            x0 + 16,
            seat + 4
        ]
    ], "#a07a4c", 10);
    p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
    const g = p.g;
    g.save();
    g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
    g.scale(k, k);
    bodySide(new Pen(g), o, {
        expr,
        mode: "swing",
        pose: kick,
        light,
        seed: 5,
        blink
    });
    g.restore();
    p.line([
        [
            350,
            20
        ],
        [
            x1 - 16,
            seat + 4
        ]
    ], "#a07a4c", 10);
};
export const fxNote = (p, kind, col = "#1f2a44")=>{
    p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
    p.stroke([
        [
            110,
            190
        ],
        [
            110,
            40
        ]
    ], 14);
    if (kind === 0) p.poly([
        [
            110,
            40
        ],
        [
            170,
            70
        ],
        [
            170,
            110
        ],
        [
            110,
            82
        ]
    ], col, 8);
    else {
        p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
        p.stroke([
            [
                186,
                160
            ],
            [
                186,
                20
            ]
        ], 14);
        p.poly([
            [
                110,
                40
            ],
            [
                186,
                20
            ],
            [
                186,
                50
            ],
            [
                110,
                70
            ]
        ], col, 8);
    }
};
export const fxBurst = (p, t, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230)=>{
    const c = 250, e = 1 - (1 - t) ** 3;
    for(let i = 0; i < rays; i++){
        const a = rad(i * 360 / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
        p.poly([
            [
                c + r0 * 0.5 * Math.cos(a + 0.18),
                c + r0 * 0.5 * Math.sin(a + 0.18)
            ],
            [
                c + ra * Math.cos(a),
                c + ra * Math.sin(a)
            ],
            [
                c + r0 * 0.5 * Math.cos(a - 0.18),
                c + r0 * 0.5 * Math.sin(a - 0.18)
            ]
        ], col, Math.max(3, 8 * (1 - t)));
    }
    if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};
export const fxSplash = (p, t)=>{
    const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
    const blue = "#bfe8ff", deep = "#6cc0f0";
    if (rise > 0.02) {
        const pts = [];
        for(let i = 0; i < 19; i++){
            const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
            pts.push([
                c - 330 + 660 * i / 18,
                size - 120 - h
            ]);
        }
        p.poly([
            ...pts,
            [
                c + 330,
                size - 90
            ],
            [
                c - 330,
                size - 90
            ]
        ], blue, 10);
        p.ell(c, size - 100, 360, 46, deep, 10);
    }
    for(let i = 0; i < 8; i++){
        const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
        if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
    }
};
export const fxPuff = (p, t)=>{
    for(let i = 0; i < 5; i++){
        const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
        p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
    }
};
export const fxStars = (p, t)=>{
    for(let i = 0; i < 4; i++){
        const a = t * Math.PI * 2 + i * Math.PI / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts = [];
        for(let k = 0; k < 10; k++){
            const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90);
            pts.push([
                x + r * Math.cos(b),
                y + r * Math.sin(b)
            ]);
        }
        p.poly(pts, "#ffd84a", 6);
    }
};
export const fxCreak = (p, t)=>{
    const j = 6 * Math.sin(t * 40);
    for (const a of [
        -30,
        0,
        30
    ]){
        const b = rad(a - 90);
        p.stroke([
            [
                150 + 70 * Math.cos(b) + j,
                230 + 70 * Math.sin(b)
            ],
            [
                150 + 100 * Math.cos(b) + 10 + j,
                230 + 100 * Math.sin(b)
            ],
            [
                150 + 130 * Math.cos(b) + j,
                230 + 130 * Math.sin(b)
            ]
        ], 10);
    }
};
export const fxRing = (p, t)=>{
    const g = p.g;
    for(let k = 0; k < 3; k++){
        const u = t - k * 0.22;
        if (u <= 0 || u >= 1) continue;
        g.beginPath();
        g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
        g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa";
        g.lineWidth = 9 * (1 - u) + 3;
        g.stroke();
    }
};
export const fxSign = (p)=>{
    const g = p.g, RED = "#d42f2f";
    p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
    p.poly(rrect(14, 14, 686, 506, 40), null, 14);
    p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
    g.beginPath();
    g.moveTo(112, 470);
    g.quadraticCurveTo(350, 300, 588, 470);
    g.strokeStyle = INK;
    g.lineWidth = 16;
    g.lineCap = "round";
    g.stroke();
    for (const x of [
        88,
        612
    ])p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
    for (const x of [
        150,
        278,
        406,
        534
    ]){
        p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);
        p.stroke([
            [
                x - 8,
                210
            ],
            [
                x + 34,
                262
            ],
            [
                x + 46,
                338
            ]
        ], 15, INK);
        p.stroke([
            [
                x + 6,
                210
            ],
            [
                x - 12,
                274
            ],
            [
                x - 36,
                336
            ]
        ], 15, INK);
        p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);
        p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
    }
    for (const [a, b] of [
        [
            [
                96,
                70
            ],
            [
                604,
                452
            ]
        ],
        [
            [
                604,
                70
            ],
            [
                96,
                452
            ]
        ]
    ]){
        p.stroke([
            a,
            b
        ], 58, "#ffffff");
        p.stroke([
            a,
            b
        ], 42, RED);
    }
};
export const fxCloud = (p, seed)=>{
    const blobs = [
        [
            150,
            190,
            80
        ],
        [
            250,
            150,
            105
        ],
        [
            360,
            160,
            95
        ],
        [
            450,
            195,
            70
        ],
        [
            300,
            210,
            90
        ]
    ];
    for (const [x, y, r] of blobs)p.ell(x + seed * 37 % 20 - 10, y, r, r * 0.8, "#ffffff", 0);
    p.ell(300, 235, 230, 40, "#ffffff", 0);
};
export const fxShadow = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 256);
    g.save();
    g.filter = "blur(9px)";
    const lg = g.createLinearGradient(0, 205, 0, 22);
    lg.addColorStop(0, mix(col, WHITE, 0.08));
    lg.addColorStop(0.55, mix(col, WHITE, 0.3));
    lg.addColorStop(1, mix(col, WHITE, 0.85));
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(40, 205);
    g.bezierCurveTo(36, 120, 46, 50, 64, 30);
    g.bezierCurveTo(82, 50, 92, 120, 88, 205);
    g.closePath();
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
};
export const fxContact = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, k] of [
        [
            0,
            0
        ],
        [
            0.32,
            0.02
        ],
        [
            0.5,
            0.22
        ],
        [
            0.66,
            0.58
        ],
        [
            0.82,
            0.88
        ],
        [
            1,
            1
        ]
    ])gr.addColorStop(r, mix(col, WHITE, k));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
};
export const fxPlank = (p)=>{
    p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
    p.line([
        [
            40,
            46
        ],
        [
            150,
            44
        ],
        [
            270,
            50
        ]
    ], "#7d5234", 4);
    p.line([
        [
            60,
            62
        ],
        [
            200,
            64
        ],
        [
            284,
            60
        ]
    ], "#7d5234", 4);
    p.dot(36, 54, 5, INK);
    p.dot(284, 54, 5, INK);
};
export const fxDrum = (p)=>{
    p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
    p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
    p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
    p.line([
        [
            52,
            88
        ],
        [
            82,
            172
        ],
        [
            112,
            88
        ],
        [
            142,
            172
        ],
        [
            172,
            88
        ],
        [
            202,
            172
        ]
    ], INK, 6);
    p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};
export const fxBlob = (p, col)=>{
    const g = p.g;
    g.fillStyle = WHITE;
    g.fillRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [r, k] of [
        [
            0,
            0
        ],
        [
            0.5,
            0.04
        ],
        [
            0.64,
            0.18
        ],
        [
            0.76,
            0.42
        ],
        [
            0.87,
            0.72
        ],
        [
            0.95,
            0.92
        ],
        [
            1,
            1
        ]
    ])gr.addColorStop(r, mix(col, WHITE, k));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
};

// ---------------- Ricks Clips style character renderer — LOCKED STYLE (matched to Ricks Clips frames) ----------------
// White round head (slightly wider than tall), THICK near-black brown brush outline heavier at the bottom (~6% of head width),
// pear-shaped pill body with clothes painted on, chunky brown limbs with small dark hands, small dark shoe ovals,
// big expressive face: dark oval / dash / ring / half-lid / >< eyes, thick arched brows high on the forehead,
// wide dark D-grin with a white tooth row, heavy frowns. Hats sit on the crown so the brows always show.
// Units: head radius = 100. Origin = between the feet on the ground (0, 0); pose "sit" origin = the seat. Up is negative y.
// Usage: rick(ctx2d, outfitObject, { pose, expr, look, L, R, propL, propR, headTilt }) after ctx.translate(x, y) + ctx.scale(s, s).

const LINE = "#2e211d", HEAD = "#f8f6f2", HEAD_SH = "#d8d1c8", LW = 6;
const D2R = Math.PI / 180;
const mulc = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.max(0, Math.min(255, Math.round(v * (Array.isArray(k) ? k[i] : k))))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); };

// path helpers
const P = (g, pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const fillLine = (g, fill, lw = LW, col = LINE) => { if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = col; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); } };
const ell = (g, x, y, rx, ry, fill, lw = LW, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); fillLine(g, fill, lw); };
const line = (g, pts, lw = LW, col = LINE) => { P(g, pts, false); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
const qc = (a, c, b, n = 14) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; o.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]); } return o; };
const sup = (cx, cy, rx, ry, nT = 2.6, nB = 2.6, n = 64) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? nT : nB); o.push([cx + rx * Math.sign(c) * Math.abs(c) ** e, cy + ry * Math.sign(s) * Math.abs(s) ** e]); } return o; };
const clip = (g, pts, fn) => { g.save(); P(g, pts); g.clip(); fn(); g.restore(); };
const softShade = (g, pts, cx, cy, r, base, sh) => { const gr = g.createRadialGradient(cx - 0.35 * r, cy - 0.4 * r, 0.1 * r, cx, cy, 1.25 * r); gr.addColorStop(0, base); gr.addColorStop(0.62, base); gr.addColorStop(1, sh); P(g, pts); g.fillStyle = gr; g.fill(); };


const inkRing = (g, pts, w0 = 7, k = 0.6, ang = Math.PI * 0.32, col = LINE) => {
  const n = pts.length; let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x / n; cy += y / n; }
  const out = [], inn = [];
  pts.forEach((q, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - ang)) * (1 + 0.08 * Math.sin(i * 1.7));
    out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]); });
  g.beginPath(); out.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); inn.reverse().forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = col; g.fill("evenodd");
};
// tapered brush stroke for limbs
const limbStroke = (g, pts, w0, w1, col = LINE) => { const n = pts.length; for (let i = 0; i < n - 1; i++) { const t = i / (n - 1); line(g, [pts[i], pts[i + 1]], w0 + (w1 - w0) * t, col); } };

// ---------- faces (measured from his close-ups; units: head radius 100) ----------
const FC = "#2b1f1c";
const EYES = {
  dot: (g, x, y) => ell(g, x, y, 8, 12.5, FC, 0),
  dash: (g, x, y) => line(g, [[x - 15, y], [x + 15, y]], 8, FC),
  ring: (g, x, y) => { ell(g, x, y, 18, 18, "#fff", 6); ell(g, x, y, 5, 5, FC, 0); },
  half: (g, x, y, s) => { g.save(); g.beginPath(); g.rect(x - 20, y - 2, 40, 30); g.clip(); ell(g, x, y - 1, 10, 11, FC, 0); g.restore(); line(g, [[x - 13, y - 2], [x + 13, y - 2]], 6, FC); },
  smug: (g, x, y, s) => { g.save(); g.beginPath(); g.rect(x - 20, y, 40, 30); g.clip(); ell(g, x + 2, y + 1, 10, 9, FC, 0); g.restore(); line(g, qc([x - 14, y + 2], [x, y - 3], [x + 14, y + 1]), 6, FC); },
  happy: (g, x, y) => line(g, qc([x - 15, y + 5], [x, y - 11], [x + 15, y + 5]), 7.5, FC),
  wink: (g, x, y) => line(g, qc([x - 14, y - 2], [x, y + 8], [x + 14, y - 2]), 7.5, FC),
  chev: (g, x, y, s) => line(g, [[x + 13 * s, y - 10], [x - 11 * s, y], [x + 13 * s, y + 10]], 7.5, FC),
};
// brow: [innerDy, outerDy, arch] ; arched thick strokes well above the eyes
const FACES = {
  neutral:   { eyes: ["dot", "dot"],   brows: [[0, 0, 6], [0, 0, 6]],       mouth: "small" },
  grin:      { eyes: ["dot", "dot"],   brows: [[-4, -2, 9], [-4, -2, 9]],   mouth: "grin" },
  beam:      { eyes: ["dash", "dash"], brows: [[-6, -4, 9], [-6, -4, 9]],   mouth: "grin" },
  smile:     { eyes: ["dot", "dot"],   brows: [[-3, -1, 7], [-3, -1, 7]],   mouth: "smile" },
  smugsmile: { eyes: ["happy", "happy"], brows: [[-4, -2, 7], [-4, -2, 7]], mouth: "smile" },
  smirk:     { eyes: ["smug", "smug"], brows: [[3, -1, 4], [-6, -10, 8]],   mouth: "smirk" },
  sly:       { eyes: ["smug", "dot"],  brows: [[6, 0, 3], [-8, -12, 9]],    mouth: "smirk" },
  bored:     { eyes: ["dash", "dash"], brows: [[-2, 0, 7], [-2, 0, 7]],     mouth: "flat" },
  sleepy:    { eyes: ["dash", "dash"], brows: [[2, 4, 3], [2, 4, 3]],       mouth: "tiny" },
  stern:     { eyes: ["half", "half"], brows: [[8, -3, 2], [8, -3, 2]],     mouth: "frown" },
  angry:     { eyes: ["half", "half"], brows: [[12, -6, 0], [12, -6, 0]],   mouth: "tinyfrown" },
  shock:     { eyes: ["ring", "ring"], brows: [[-10, -8, 8], [-10, -8, 8]], mouth: "o" },
  nervous:   { eyes: ["ring", "ring"], brows: [[-12, 2, 4], [-12, 2, 4]],   mouth: "squiggle", sweat: true },
  think:     { eyes: ["dot", "dot"],   brows: [[-8, 0, 6], [4, -6, 6]],     mouth: "tinyfrown" },
  laugh:     { eyes: ["chev", "chev"], brows: [[-6, -4, 8], [-6, -4, 8]],   mouth: "open" },
  wink:      { eyes: ["wink", "dot"],  brows: [[0, -2, 7], [-6, -8, 9]],    mouth: "grin" },
};
const RMOUTH = {
  small: (g, x, y) => line(g, [[x - 9, y + 2], [x + 9, y + 2]], 6.5, FC),
  tiny: (g, x, y) => line(g, [[x - 5, y + 4], [x + 6, y + 2]], 6, FC),
  flat: (g, x, y) => line(g, [[x - 14, y + 4], [x + 14, y + 3]], 6.5, FC),
  smile: (g, x, y) => line(g, qc([x - 30, y - 6], [x, y + 18], [x + 30, y - 6]), 7, FC),
  smirk: (g, x, y) => line(g, qc([x - 22, y + 6], [x + 4, y + 12], [x + 26, y - 6]), 7, FC),
  frown: (g, x, y) => line(g, qc([x - 30, y + 18], [x, y - 12], [x + 30, y + 18]), 7.5, FC),
  tinyfrown: (g, x, y) => { P(g, [...qc([x - 12, y + 8], [x, y - 2], [x + 12, y + 8]), ...qc([x + 12, y + 8], [x, y + 4], [x - 12, y + 8])]); fillLine(g, FC, 5, FC); },
  o: (g, x, y) => ell(g, x, y + 8, 11, 13, FC, 0),
  mid: (g, x, y) => ell(g, x, y + 6, 10, 7, FC, 0),
  wide: (g, x, y) => ell(g, x, y + 10, 15, 18, FC, 0),
  squiggle: (g, x, y) => { const p = []; for (let i = 0; i <= 10; i++) p.push([x - 10 + i * 2, y + 6 + 2.6 * Math.sin(i * 1.6)]); line(g, p, 4.5, FC); },
  grin: (g, x, y) => { const top = qc([x - 50, y - 8], [x, y + 4], [x + 50, y - 8], 18), bot = qc([x + 50, y - 8], [x, y + 60], [x - 50, y - 8], 18);
    P(g, [...top, ...bot]); fillLine(g, FC, 0);
    g.save(); P(g, [...top, ...bot]); g.clip(); g.fillStyle = "#ffffff"; for (let i = -3; i <= 3; i++) { const tx = x + i * 13; g.fillRect(tx - 5, y - 10, 10, 14); } g.restore();
    P(g, [...top, ...bot]); fillLine(g, null, 6, FC); },
  open: (g, x, y) => { const top = qc([x - 42, y - 6], [x, y + 2], [x + 42, y - 6], 18), bot = qc([x + 42, y - 6], [x, y + 80], [x - 42, y - 6], 18);
    P(g, [...top, ...bot]); fillLine(g, FC, 0); g.save(); P(g, [...top, ...bot]); g.clip(); g.fillStyle = "#fff"; for (let i = -2; i <= 2; i++) g.fillRect(x + i * 12 - 5, y - 10, 10, 13); ell(g, x + 4, y + 34, 18, 10, "#d8566a", 0); g.restore(); P(g, [...top, ...bot]); fillLine(g, null, 6, FC); },
};
const face = (g, cx, cy, expr, look = 0, o = {}) => {
  const F = FACES[expr] ?? FACES.neutral, ey = cy - 10, ex = 27, lx = look * 8;
  [-1, 1].forEach((s, i) => {
    const ek = o.blink && !['dash', 'happy', 'chev', 'wink'].includes(F.eyes[i]) ? 'dash' : F.eyes[i];
    EYES[ek](g, cx + s * ex + lx, ey, s);
    if (!o.noBrows) { const [di, dout, arch] = F.brows[i], by = ey - 38, a = [cx + s * 12 + lx, by + di], b = [cx + s * 46 + lx, by + dout];
      line(g, qc(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - arch], b), 7.5, o.browCol ?? FC); }
  });
  if (F.sweat) { P(g, [[cx + 62, cy - 52], [cx + 54, cy - 36], [cx + 62, cy - 28], [cx + 70, cy - 36]]); fillLine(g, "#8fd0f5", 3.5, FC); }
  const mx = cx + lx * 0.6, my = cy + 28;
  if (o.moustache) { for (const s of [-1, 1]) { P(g, [...qc([mx + s * 2, my - 12], [mx + s * 22, my - 18], [mx + s * 34, my - 2]), ...qc([mx + s * 34, my - 2], [mx + s * 38, my - 14], [mx + s * 30, my - 16]), [mx + s * 36, my - 12], ...qc([mx + s * 30, my - 6], [mx + s * 16, my - 4], [mx + s * 2, my - 4])]); fillLine(g, o.moustache, 3, FC); } }
  // talk: true/false flaps (older stories); a number 0..1 is the voice-driven mouth (storykit talkAt): closed, small, mid, o, wide
  const mk = typeof o.talk === 'number' ? (o.talk < 0.15 ? F.mouth : o.talk < 0.4 ? 'small' : o.talk < 0.65 ? 'mid' : o.talk < 0.9 ? 'o' : 'wide')
    : o.talk ? (o.talk > 0.5 ? 'o' : 'small') : F.mouth;
  RMOUTH[mk](g, mx, my + (o.moustache ? 4 : 0));
  if (o.goatee) { P(g, [[mx - 9, my + 18], [mx + 9, my + 18], [mx + 5, my + 38], [mx, my + 44], [mx - 5, my + 38]]); fillLine(g, o.goatee, 3, FC); }
};

// ---------- hats & hair ----------
const HATS = {
  cap: (g, cx, cy, o) => { const c = o.hatCol ?? "#d9433a"; g.save(); g.translate(cx, cy); g.rotate(-7 * D2R);
    const dome = [[-80, -60], ...qc([-80, -60], [-88, -132], [0, -132]), ...qc([0, -132], [88, -132], [80, -60]), ...qc([80, -60], [0, -78], [-80, -60])];
    softShade(g, dome, 0, -100, 90, c, mulc(c, 0.7)); clip(g, dome, () => { for (const dx of [-38, 0, 38]) { g.setLineDash([6, 5]); line(g, qc([dx * 0.15, -128], [dx * 1.05, -112], [dx * 1.5, -66]), 2.6, mulc(c, 1.35)); g.setLineDash([]); line(g, qc([dx * 0.15, -128], [dx * 1.05, -112], [dx * 1.5, -66]), 2, mulc(c, 0.62)); } });
    inkRing(g, dome, 9, 0.3, Math.PI * 0.5, FC); ell(g, 0, -131, 9, 6, mulc(c, 0.85), 4);
    const vis = [...qc([-70, -70], [0, -82], [78, -70]), ...qc([78, -70], [10, -40], [-70, -70])];
    softShade(g, vis, 0, -64, 70, mulc(c, 0.9), mulc(c, 0.65)); g.setLineDash([6, 5]); line(g, qc([-56, -66], [8, -52], [64, -66]), 2.4, mulc(c, 1.35)); g.setLineDash([]); inkRing(g, vis, 8, 0.3, Math.PI * 0.5, FC); g.restore(); },
  hair: (g, cx, cy, o) => { const c = o.hair ?? "#3a2a22"; const pts = [...qc([cx - 99, cy - 10], [cx - 112, cy - 120], [cx - 10, cy - 116]), ...qc([cx - 10, cy - 116], [cx + 108, cy - 118], [cx + 99, cy - 20]), ...qc([cx + 99, cy - 20], [cx + 70, cy - 64], [cx + 20, cy - 66]), ...qc([cx + 20, cy - 66], [cx - 40, cy - 48], [cx - 58, cy - 74]), ...qc([cx - 58, cy - 74], [cx - 80, cy - 40], [cx - 99, cy - 10])]; softShade(g, pts, cx, cy - 70, 100, c, mulc(c, 0.7)); P(g, pts); fillLine(g, null); line(g, qc([cx - 30, cy - 100], [cx + 20, cy - 108], [cx + 60, cy - 90]), 4, mulc(c, 1.5)); },
  fedora: (g, cx, cy, o) => { const c = o.hatCol ?? "#3e3943", b = o.band ?? "#7c2630"; g.save(); g.translate(cx, cy - 18); g.rotate(-6 * D2R); const cr = [[-92, -48], ...qc([-92, -48], [-96, -150], [-60, -150]), ...qc([-60, -150], [0, -134], [60, -150]), ...qc([60, -150], [96, -150], [92, -48])]; softShade(g, cr, 0, -100, 100, c, mulc(c, 0.7)); clip(g, cr, () => { g.fillStyle = b; g.fillRect(-120, -82, 240, 30); line(g, [[-120, -82], [120, -82]], 2.5); }); P(g, cr); fillLine(g, null); line(g, qc([-40, -136], [0, -124], [40, -136]), 3, mulc(c, 0.6)); const br = [...qc([-150, -44], [0, -70], [150, -50]), ...qc([150, -50], [0, -14], [-150, -44])]; softShade(g, br, 0, -40, 150, mulc(c, 1.05), mulc(c, 0.72)); P(g, br); fillLine(g, null); g.restore(); },
  hardhat: (g, cx, cy, o) => { const c = o.hatCol ?? "#f5c02e"; const d = [[cx - 102, cy - 30], ...qc([cx - 102, cy - 30], [cx - 104, cy - 140], [cx, cy - 138]), ...qc([cx, cy - 138], [cx + 104, cy - 140], [cx + 102, cy - 30])]; softShade(g, d, cx, cy - 90, 100, c, mulc(c, [0.8, 0.7, 0.55])); clip(g, d, () => { g.fillStyle = mulc(c, [1.04, 1.02, 0.86]); g.fillRect(cx - 14, cy - 150, 28, 130); }); P(g, d); fillLine(g, null); P(g, [[cx - 122, cy - 32], [cx + 122, cy - 32], [cx + 116, cy - 16], [cx - 116, cy - 16]]); fillLine(g, mulc(c, 0.9)); },
  straw: (g, cx, cy, o) => { const c = "#e9c86f"; const br = sup(cx, cy - 40, 172, 30, 2, 2); softShade(g, br, cx, cy - 40, 170, c, mulc(c, [0.8, 0.72, 0.6])); clip(g, br, () => { for (let i = -10; i <= 10; i++) line(g, [[cx + i * 18, cy - 70], [cx + i * 22, cy - 10]], 1.6, "#c99b42"); }); P(g, br); fillLine(g, null); const cr = [[cx - 82, cy - 46], ...qc([cx - 82, cy - 46], [cx - 84, cy - 132], [cx, cy - 130]), ...qc([cx, cy - 130], [cx + 84, cy - 132], [cx + 82, cy - 46])]; softShade(g, cr, cx, cy - 90, 90, c, mulc(c, [0.8, 0.72, 0.6])); clip(g, cr, () => { g.fillStyle = "#c0392b"; g.fillRect(cx - 100, cy - 78, 200, 22); }); P(g, cr); fillLine(g, null); },
  pilot: (g, cx, cy, o) => { const c = "#28324f"; const top = [[cx - 92, cy - 40], [cx - 118, cy - 112], ...qc([cx - 118, cy - 112], [cx, cy - 140], [cx + 118, cy - 112]), [cx + 92, cy - 40]]; softShade(g, top, cx, cy - 90, 110, c, mulc(c, 0.7)); P(g, top); fillLine(g, null); P(g, [[cx - 94, cy - 64], [cx + 94, cy - 64], [cx + 92, cy - 40], [cx - 92, cy - 40]]); fillLine(g, "#1a2238"); line(g, [[cx - 90, cy - 58], [cx + 90, cy - 58]], 3.5, "#e5c158"); P(g, [...qc([cx - 80, cy - 42], [cx, cy - 52], [cx + 80, cy - 42]), ...qc([cx + 80, cy - 42], [cx, cy - 14], [cx - 80, cy - 42])]); fillLine(g, "#14182a"); ell(g, cx, cy - 92, 10, 10, "#e5c158", 3); for (const s of [-1, 1]) { P(g, [[cx + s * 8, cy - 96], [cx + s * 40, cy - 104], [cx + s * 34, cy - 88], [cx + s * 8, cy - 86]]); fillLine(g, "#e5c158", 2.5); } },
  beanie: (g, cx, cy, o) => { const c = o.hatCol ?? "#c0392b"; const d = [[cx - 101, cy - 34], ...qc([cx - 101, cy - 34], [cx - 104, cy - 150], [cx, cy - 146]), ...qc([cx, cy - 146], [cx + 104, cy - 150], [cx + 101, cy - 34])]; softShade(g, d, cx, cy - 90, 100, c, mulc(c, 0.7)); clip(g, d, () => { for (let i = -6; i <= 6; i++) line(g, [[cx + i * 16, cy - 40], [cx + i * 13, cy - 150]], 2, mulc(c, 0.8)); }); P(g, d); fillLine(g, null); P(g, sup(cx, cy - 40, 106, 20, 2.2, 2.2)); fillLine(g, mulc(c, 0.88)); ell(g, cx, cy - 152, 18, 16, mulc(c, 1.15)); },
  tophat: (g, cx, cy, o) => { const c = "#24222a"; P(g, [[cx - 68, cy - 70], [cx - 74, cy - 230], [cx + 74, cy - 230], [cx + 68, cy - 70]]); fillLine(g, c); g.fillStyle = "#7c2630"; g.fillRect(cx - 69, cy - 104, 138, 26); line(g, [[cx - 69, cy - 104], [cx + 69, cy - 104]], 2.5); line(g, [[cx - 69, cy - 78], [cx + 69, cy - 78]], 2.5); P(g, sup(cx, cy - 70, 112, 16, 2, 2)); fillLine(g, c); line(g, [[cx - 50, cy - 210], [cx - 46, cy - 120]], 5, "#4a4752"); },
  laurel: (g, cx, cy) => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = (205 + i * 20) * D2R, x = cx + s * -Math.cos(a) * 98, y = cy - 20 + Math.sin(a) * 92; ell(g, x, y, 15, 7, i % 2 ? "#79a53e" : "#5f8a30", 2.6, s * (0.7 + i * 0.3)); } },
  bald: (g, cx, cy, o) => { for (const s of [-1, 1]) ell(g, cx + s * 94, cy - 6, 20, 30, o.hair ?? "#f2f0ea", 3.5); },
  bun: (g, cx, cy, o) => { HATS.hair(g, cx, cy, o); },
  long: (g, cx, cy, o) => { HATS.hair(g, cx, cy, o); },
  pigtails: (g, cx, cy, o) => { HATS.hair(g, cx, cy, o); },
  curly: (g, cx, cy, o) => { const c = o.hair ?? "#1e1714"; for (let i = 0; i < 9; i++) { const a = (195 + i * 19) * D2R; ell(g, cx + Math.cos(a) * 92, cy - 30 + Math.sin(a) * 86, 30, 28, i % 2 ? c : mulc(c, 1.2), 3.5); } },
  spiky: (g, cx, cy, o) => { const c = o.hair ?? "#f2f0ea", pts = []; for (let i = 0; i <= 12; i++) { const a = (188 + i * 164 / 12) * D2R, r = i % 2 ? 100 : 140; pts.push([cx + Math.cos(a) * r, cy - 22 + Math.sin(a) * r * 0.95]); } softShade(g, pts, cx, cy - 80, 120, c, mulc(c, 0.8)); P(g, pts); fillLine(g, null); },
};
const HAIR_BEHIND = {
  bun: (g, cx, cy, o) => ell(g, cx + 10, cy - 116, 40, 34, o.hair ?? "#2b211c"),
  long: (g, cx, cy, o) => { const c = o.hair ?? "#6b4226", pts = sup(cx, cy + 40, 110, 128, 2.2, 3); softShade(g, pts, cx, cy, 130, c, mulc(c, 0.7)); P(g, pts); fillLine(g, null); },
  pigtails: (g, cx, cy, o) => { for (const s of [-1, 1]) { ell(g, cx + s * 118, cy + 6, 30, 46, o.hair ?? "#5a3b2a", LW, s * -0.4); ell(g, cx + s * 96, cy - 30, 9, 9, "#e2453c", 3); } },
  curly: (g, cx, cy, o) => { const c = o.hair ?? "#1e1714"; for (let i = 0; i < 12; i++) { const a = (150 + i * 22) * D2R; ell(g, cx + Math.cos(a) * 108, cy - 10 + Math.sin(a) * 100, 36, 34, c, 3.5); } },
};

// ---------- clothes painted on the pill body ----------
const OUTFIT = {
  overalls: (g, b, o) => { const sl = o.top ?? "#f2b733"; for (const sd of [-1, 1]) { P(g, sup(b.cx + sd * (b.w / 2 - 6), b.y0 + 44, 26, 40, 2, 2)); fillLine(g, mulc(sl, 0.92), 3); }
    OUTFIT._overalls(g, b, o);
    g.setLineDash([7, 6]); line(g, [[b.cx - 30, b.y0 + 72], [b.cx + 30, b.y0 + 72], [b.cx + 30, b.y0 + 116], [b.cx - 30, b.y0 + 116], [b.cx - 30, b.y0 + 72]], 2.2, "#f2c14e"); line(g, [[b.x0 - 10, b.y0 + 124], [b.x1 + 10, b.y0 + 128]], 2.2, "#f2c14e"); g.setLineDash([]);
    for (let i = 0; i < 3; i++) line(g, qc([b.cx - 40 + i * 30, b.y1 - 70], [b.cx - 36 + i * 30, b.y1 - 40], [b.cx - 42 + i * 30, b.y1 - 12]), 2.2, mulc(o.pants ?? "#5d86b8", 0.75)); },
  _overalls: (g, b, o) => { g.fillStyle = o.top ?? "#f2b733"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); const den = o.pants ?? "#5d86b8"; P(g, [[b.cx - 46, b.y0 + 62], [b.cx + 46, b.y0 + 62], [b.cx + 50, b.y0 + 116], [b.x1 + 20, b.y0 + 120], [b.x1 + 20, b.y1 + 20], [b.x0 - 20, b.y1 + 20], [b.x0 - 20, b.y0 + 120], [b.cx - 50, b.y0 + 116]]); fillLine(g, den, 3); for (const s of [-1, 1]) { line(g, [[b.cx + s * 40, b.y0 + 64], [b.cx + s * 52, b.y0 - 5]], 14, LINE); line(g, [[b.cx + s * 40, b.y0 + 64], [b.cx + s * 52, b.y0 - 5]], 9, den); ell(g, b.cx + s * 38, b.y0 + 70, 6, 6, "#e5c158", 2.5); } P(g, [[b.cx - 26, b.y0 + 80], [b.cx + 26, b.y0 + 80], [b.cx + 26, b.y0 + 112], [b.cx - 26, b.y0 + 112]]); fillLine(g, mulc(den, 0.92), 2.5); g.setLineDash([5, 5]); line(g, [[b.cx - 22, b.y0 + 84], [b.cx + 22, b.y0 + 84]], 1.6, "#e5c158"); g.setLineDash([]); if (o.patch) { P(g, [[b.cx - 12, b.y0 + 88], [b.cx + 12, b.y0 + 88], [b.cx + 12, b.y0 + 108], [b.cx - 12, b.y0 + 108]]); fillLine(g, o.patch, 2); } },
  suit: (g, b, o) => { const c = o.top ?? "#2b2f3d"; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); P(g, [[b.cx - 30, b.y0 - 10], [b.cx + 30, b.y0 - 10], [b.cx, b.y0 + 96]]); fillLine(g, o.shirt ?? "#f6f3ee", 3); if (o.tie) { P(g, [[b.cx - 7, b.y0 + 8], [b.cx + 7, b.y0 + 8], [b.cx + 12, b.y0 + 74], [b.cx, b.y0 + 90], [b.cx - 12, b.y0 + 74]]); fillLine(g, o.tie, 3); } for (const s of [-1, 1]) { P(g, [[b.cx + s * 30, b.y0 - 10], [b.cx + s * 60, b.y0 + 4], [b.cx + s * 38, b.y0 + 44], [b.cx + s * 6, b.y0 + 110]]); fillLine(g, mulc(c, 1.15), 3); } if (o.trim) for (const s of [-1, 1]) line(g, [[b.cx + s * 31, b.y0 - 6], [b.cx + s * 5, b.y0 + 108]], 3, o.trim); ell(g, b.cx, b.y0 + 132, 4.5, 4.5, LINE, 0); ell(g, b.cx, b.y0 + 168, 4.5, 4.5, LINE, 0); },
  trench: (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: o.top ?? "#c09257" }); g.fillStyle = mulc(o.top ?? "#c09257", 0.75); g.fillRect(b.x0 - 20, b.y0 + 150, b.w + 40, 16); line(g, [[b.x0 - 20, b.y0 + 150], [b.x1 + 20, b.y0 + 150]], 2.5); line(g, [[b.x0 - 20, b.y0 + 166], [b.x1 + 20, b.y0 + 166]], 2.5); for (const s of [-1, 1]) for (const k of [118, 186]) ell(g, b.cx + s * 26, b.y0 + k, 5, 5, "#4a3222", 2); },
  lab: (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: "#f4f6f8", shirt: o.shirt ?? "#8dbbe4" }); P(g, [[b.cx + 22, b.y0 + 96], [b.cx + 52, b.y0 + 96], [b.cx + 52, b.y0 + 120], [b.cx + 22, b.y0 + 120]]); fillLine(g, "#e9edf1", 2.5); line(g, [[b.cx + 30, b.y0 + 86], [b.cx + 30, b.y0 + 104]], 4, "#3d6fb5"); line(g, [[b.cx + 41, b.y0 + 84], [b.cx + 41, b.y0 + 104]], 4, "#c0392b"); },
  toga: (g, b, o) => { g.fillStyle = "#f3eee2"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); P(g, [[b.x0 - 20, b.y0 + 4], [b.x0 + 10, b.y0 - 20], [b.x1 + 20, b.y1 - 40], [b.x1 + 20, b.y1 + 10]]); fillLine(g, o.sash ?? "#6b3c8f", 3); for (let i = 0; i < 3; i++) line(g, qc([b.x0, b.y0 + 70 + i * 40], [b.cx - 10, b.y0 + 84 + i * 40], [b.cx + 30, b.y0 + 110 + i * 40]), 2.2, "#cfc6b2"); },
  hoodie: (g, b, o) => { const c = o.top ?? "#3f8f6f"; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); P(g, sup(b.cx, b.y0 + 4, 52, 20, 2, 2)); fillLine(g, mulc(c, 0.86), 3); for (const s of [-1, 1]) line(g, [[b.cx + s * 12, b.y0 + 18], [b.cx + s * 14, b.y0 + 62]], 3, "#f4f1ea"); P(g, [[b.cx - 44, b.y0 + 140], [b.cx + 44, b.y0 + 140], [b.cx + 52, b.y0 + 186], [b.cx - 52, b.y0 + 186]]); fillLine(g, mulc(c, 0.92), 3); if (o.print) ell(g, b.cx, b.y0 + 96, 20, 20, o.print, 3); },
  vest: (g, b, o) => { g.fillStyle = o.top ?? "#5c6b7a"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); for (const s of [-1, 1]) { P(g, [[b.cx + s * 12, b.y0 - 20], [b.cx + s * 90, b.y0 - 20], [b.cx + s * 90, b.y1 + 20], [b.cx + s * 10, b.y1 + 20]]); fillLine(g, "#ff8a1f", 3); } for (const y of [b.y0 + 100, b.y0 + 140]) { g.fillStyle = "#eef3f5"; g.fillRect(b.x0 - 20, y, b.w + 40, 12); line(g, [[b.x0 - 20, y], [b.x1 + 20, y]], 2); line(g, [[b.x0 - 20, y + 12], [b.x1 + 20, y + 12]], 2); } },
  pilot: (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: "#28324f", tie: "#1a2238", trim: "#e5c158" }); for (const s of [-1, 1]) { P(g, [[b.cx + s * 40, b.y0 - 2], [b.cx + s * 74, b.y0 + 4], [b.cx + s * 72, b.y0 + 16], [b.cx + s * 40, b.y0 + 12]]); fillLine(g, "#e5c158", 2.5); } },
  school: (g, b, o) => { g.fillStyle = o.top ?? "#ffffff"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); for (const s of [-1, 1]) { P(g, [[b.cx, b.y0 + 4], [b.cx + s * 34, b.y0 - 6], [b.cx + s * 24, b.y0 + 22]]); fillLine(g, "#ffffff", 2.5); } if (o.tie) { P(g, [[b.cx - 7, b.y0 + 8], [b.cx + 7, b.y0 + 8], [b.cx + 11, b.y0 + 70], [b.cx, b.y0 + 84], [b.cx - 11, b.y0 + 70]]); fillLine(g, o.tie, 3); } g.fillStyle = o.pants ?? "#3b5b9a"; g.fillRect(b.x0 - 20, b.y1 - 46, b.w + 40, 80); line(g, [[b.x0 - 20, b.y1 - 46], [b.x1 + 20, b.y1 - 46]], 3); if (o.backpack) for (const s of [-1, 1]) line(g, [[b.cx + s * 50, b.y0 - 10], [b.cx + s * 56, b.y1 - 50]], 12, o.backpack); },
  tee: (g, b, o) => { g.fillStyle = o.top ?? "#4f7fb8"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); line(g, qc([b.cx - 26, b.y0 - 4], [b.cx, b.y0 + 20], [b.cx + 26, b.y0 - 4]), 3); g.fillStyle = o.pants ?? "#3b3f52"; g.fillRect(b.x0 - 20, b.y1 - 46, b.w + 40, 80); line(g, [[b.x0 - 20, b.y1 - 46], [b.x1 + 20, b.y1 - 46]], 3); },
};

// ---------- props (thin outline style) ----------
const PROPS = {
  pipe: (g, x, y) => { line(g, qc([x, y], [x + 22, y + 14], [x + 40, y + 14]), 9); line(g, qc([x, y], [x + 22, y + 14], [x + 40, y + 14]), 5, "#3a271c"); P(g, [[x + 34, y - 10], [x + 60, y - 10], [x + 57, y + 20], [x + 46, y + 26], [x + 37, y + 20]]); fillLine(g, "#6a3f22", 3.5); ell(g, x + 47, y - 10, 13, 4, "#ff8a3d", 3); },
  clipboard: (g, x, y) => { P(g, [[x - 28, y - 40], [x + 28, y - 40], [x + 28, y + 34], [x - 28, y + 34]]); fillLine(g, "#b07a45", 3.5); P(g, [[x - 21, y - 30], [x + 21, y - 30], [x + 21, y + 27], [x - 21, y + 27]]); fillLine(g, "#fff", 2); for (let i = 0; i < 4; i++) line(g, [[x - 14, y - 18 + i * 11], [x + 14, y - 18 + i * 11]], 2, "#8a8a9a"); },
  flask: (g, x, y) => { const f = [[x - 7, y - 40], [x + 7, y - 40], [x + 7, y - 18], [x + 26, y + 18], [x - 26, y + 18], [x - 7, y - 18]]; P(g, f); fillLine(g, "#e9f6ff", 0); clip(g, f, () => { g.fillStyle = "#55e08a"; g.fillRect(x - 30, y - 2, 60, 24); }); P(g, f); fillLine(g, null, 3.5); ell(g, x + 6, y - 54, 6, 6, "#9cf0b8", 2.5); ell(g, x - 4, y - 70, 4, 4, "#9cf0b8", 2.5); },
  pitchfork: (g, x, y) => { line(g, [[x, y + 150], [x, y - 140]], 9); line(g, [[x, y + 150], [x, y - 140]], 5, "#a8743f"); line(g, [[x - 22, y - 140], [x + 22, y - 140]], 6); for (const dx of [-22, 0, 22]) line(g, [[x + dx, y - 140], [x + dx, y - 186]], 4.5); },
  wrench: (g, x, y) => { line(g, [[x, y], [x + 10, y - 60]], 13); line(g, [[x, y], [x + 10, y - 60]], 8, "#b6bec7"); ell(g, x + 12, y - 70, 17, 17, "#b6bec7", 3.5); ell(g, x + 12, y - 82, 7, 9, "#7a4a12", 0); },
  briefcase: (g, x, y) => { P(g, [[x - 36, y + 8], [x + 36, y + 8], [x + 36, y + 56], [x - 36, y + 56]]); fillLine(g, "#5a3524", 3.5); line(g, qc([x - 12, y + 8], [x, y - 10], [x + 12, y + 8]), 4); P(g, [[x - 5, y + 20], [x + 5, y + 20], [x + 5, y + 30], [x - 5, y + 30]]); fillLine(g, "#e5c158", 2); },
  scroll: (g, x, y) => { P(g, sup(x, y, 11, 36, 4, 4)); fillLine(g, "#f2e2b8", 3); for (const s of [-1, 1]) ell(g, x, y + s * 36, 15, 6, "#d9c08a", 3); },
  phone: (g, x, y) => { P(g, sup(x, y, 12, 22, 4, 4)); fillLine(g, "#22232b", 3); P(g, sup(x, y - 1, 9, 17, 4, 4)); fillLine(g, "#7cc4ff", 0); },
  book: (g, x, y) => { P(g, [[x - 32, y - 22], [x, y - 16], [x + 32, y - 22], [x + 32, y + 22], [x, y + 28], [x - 32, y + 22]]); fillLine(g, "#fff", 3); line(g, [[x, y - 16], [x, y + 28]], 2.5); },
  magnifier: (g, x, y) => { line(g, [[x, y], [x + 20, y - 24]], 10); line(g, [[x, y], [x + 20, y - 24]], 6, "#5a3524"); ell(g, x + 34, y - 44, 22, 22, "rgba(200,235,255,0.6)", 4.5); },
  coffee: (g, x, y) => { P(g, [[x - 14, y - 20], [x + 14, y - 20], [x + 11, y + 20], [x - 11, y + 20]]); fillLine(g, "#fff", 3); g.fillStyle = "#b0784a"; g.fillRect(x - 12, y - 6, 24, 10); P(g, [[x - 17, y - 27], [x + 17, y - 27], [x + 17, y - 19], [x - 17, y - 19]]); fillLine(g, "#5a3524", 2.5); },
  coin: (g, x, y) => { ell(g, x, y, 22, 22, "#f2c14e", 3.5); ell(g, x, y, 15, 15, null, 2); },
};

// ---------- the character ----------
// o: { kid, top, pants, shoes, outfit, tie, shirt, trim, hat, hatCol, band, hair, hairStyle, glasses, beard, moustache, goatee, backpack, sash, print, patch, laurel }
// opts: { pose: "stand"|"sit", expr, look, L, R, propL, propR, lean, headTilt, flip }
const rickBody = (g, o, opts = {}) => {
  const { pose = "stand", expr = "neutral", look = 0, L = "hang", R = "hang", propL = null, propR = null, headTilt = 0, weight = 1 } = opts;
  // build: silhouettes ('stout', 'tall', 'thin'); stance: 'stand' | 'run' | 'wide' | 'kneel' | 'crouch' (full-body acting, see storykit ACTS)
  const kid = !!o.kid, bld = { stout: [84, 215, 205], tall: [58, 235, 292], thin: [54, 225, 262] }[o.build] ?? [66, 225, 255], stance = opts.stance ?? "stand";
  const BW = kid ? 62 : bld[0], BH = kid ? 170 : bld[1], RG = pose === "sit" ? null : opts.rig, LL = RG ? (kid ? 175 : bld[2]) * (1 - RG.k) : (kid ? 175 : bld[2]) * (stance === "kneel" ? 0.5 : stance === "crouch" ? 0.66 : 1);
  const bodyBot = pose === "sit" ? 0 : -LL, bodyTop = bodyBot - BH;
  const hcy = bodyTop - 92 + 30, hcx = 0;
  const legCol = FC, limb = 11.5 * weight;
  const b = { cx: 0, x0: -BW, x1: BW, y0: bodyTop, y1: bodyBot, w: 2 * BW, h: BH };
  // legs
  if (RG) {   // rig (engine/web/acting.js): hips s, sink k, trunk bend b, head turn u, feet lx ly rx ry, knees forward K. Two real leg segments from the hip to a free foot
    const kd = kid ? 0.69 : 1, len = (kid ? 175 : bld[2]) * 1.0; for (const s of [-1, 1]) { const hx = s * 22 * (1 - RG.K * 0.5) + RG.s, hy = bodyBot - 10, fx = s * 26 * (1 - RG.K * 0.8) + (s < 0 ? RG.lx : RG.rx) * kd, lift = (s < 0 ? RG.ly : RG.ry) * kd, fy = -6 - lift;
      const d = Math.hypot(fx - hx, fy - hy) || 1, slack = Math.min(len * 0.34, Math.sqrt(Math.max(0, len * len - d * d)) * 0.5), side = RG.K > 0.5 ? 1 : s, mx = (hx + fx) / 2 + side * slack * Math.abs(fy - hy) / d, my = (hy + fy) / 2 - side * slack * (fx - hx) / d * (RG.K > 0.5 ? 1 : 0) * 0.5;
      limbStroke(g, qc([hx, hy], [2 * mx - (hx + fx) / 2, 2 * my - (hy + fy) / 2], [fx, fy], 14), limb, limb * 0.92, legCol); g.save(); g.translate(fx + (RG.K > 0.5 ? 12 : s * 12), fy + 1); g.rotate(RG.K > 0.5 ? Math.min(0.7, lift / 60) : s * Math.min(0.5, lift / 110)); ell(g, 0, 0, 20 * weight, 9.5 * weight, o.shoes ?? FC, 0); g.restore(); }
    g.save(); g.translate(RG.s, bodyBot); g.rotate(RG.b * D2R); g.translate(0, -bodyBot);   // everything above the hips tips together
  } else if (pose === "sit") {
    for (const s of [-1, 1]) { const hx = s * 22, kx = s * 30, ky = bodyBot + 8, fy = bodyBot + LL * 0.66; limbStroke(g, qc([hx, bodyBot - 10], [kx + s * 2, ky - 4], [kx, ky + 6], 6), limb, limb, legCol); limbStroke(g, qc([kx, ky + 6], [kx + s * 4, (ky + fy) / 2], [kx + s * 2, fy], 10), limb, limb * 0.92, legCol); ell(g, kx + s * 12, fy + 2, 19 * weight, 9.5 * weight, o.shoes ?? FC, 0); }
  } else if (stance === "run") {
    const w = opts.walk ?? 0.15; for (const s of [-1, 1]) { const a = 2 * Math.PI * (w + (s > 0 ? 0.5 : 0)), fx = s * 14 + Math.cos(a) * 92, up = Math.max(0, Math.sin(a)) * 70, fy = -6 - up, hx = s * 20;
      limbStroke(g, qc([hx, bodyBot - 10], [(hx + fx) / 2 + 34, bodyBot + LL * 0.45 - up * 0.35], [fx, fy], 12), limb, limb * 0.92, legCol); g.save(); g.translate(fx + 12, fy); g.rotate(up > 20 ? 0.6 : 0); ell(g, 0, 0, 21 * weight, 9.5 * weight, o.shoes ?? FC, 0); g.restore(); }
  } else if (stance === "kneel") {
    limbStroke(g, qc([-22, bodyBot - 10], [-44, bodyBot + LL * 0.6], [-34, -10], 10), limb, limb, legCol); limbStroke(g, [[-34, -10], [-104, -9]], limb, limb * 0.9, legCol); ell(g, -108, -14, 10 * weight, 17 * weight, o.shoes ?? FC, 0);
    limbStroke(g, qc([22, bodyBot - 10], [92, bodyBot - 6], [84, -LL * 0.45], 10), limb, limb, legCol); limbStroke(g, [[84, -LL * 0.5], [80, -6]], limb, limb * 0.9, legCol); ell(g, 94, -5, 20 * weight, 9.5 * weight, o.shoes ?? FC, 0);
  } else if (stance === "crouch" || stance === "wide") {
    const k = stance === "crouch" ? 62 : 26, ft = stance === "crouch" ? 48 : 62; for (const s of [-1, 1]) { limbStroke(g, qc([s * 24, bodyBot - 10], [s * (24 + k), bodyBot + LL * 0.45], [s * ft, -6], 12), limb, limb * 0.92, legCol); ell(g, s * (ft + 12), -5, 20 * weight, 9.5 * weight, o.shoes ?? FC, 0); }
  } else {
    for (const s of [-1, 1]) { const ph = opts.walk == null ? 0 : Math.sin(2 * Math.PI * (opts.walk + (s > 0 ? 0.5 : 0))), up = Math.max(0, ph) * 34, sw = ph * 10;
      const hx = s * 24, fx = hx + s * 2 + sw, fy = -6 - up; limbStroke(g, qc([hx, bodyBot - 10], [hx + s * 4 + sw * 0.5 + up * 0.4 * s, bodyBot + LL * 0.5 - up * 0.3], [fx, fy], 12), limb, limb * 0.92, legCol); ell(g, fx + s * 12, fy + 1, 19 * weight, 9.5 * weight, o.shoes ?? FC, 0); }
  }
  if (o.cape) { const c = o.cape, y0 = bodyTop + 26, y1 = pose === "sit" ? 20 : -LL * 0.22, sw = (opts.walk != null ? Math.sin(opts.walk * 12.566) * 14 : 0); const cp = [[-BW + 8, y0], ...qc([-BW + 8, y0], [-BW - 60, (y0 + y1) / 2], [-BW - 52 + sw, y1]), ...qc([-BW - 52 + sw, y1], [0, y1 + 26], [BW + 52 + sw, y1]), ...qc([BW + 52 + sw, y1], [BW + 60, (y0 + y1) / 2], [BW - 8, y0])]; softShade(g, cp, 0, (y0 + y1) / 2, 150, c, mulc(c, 0.65)); P(g, cp); fillLine(g, null, LW); }
  // backpack / long hair behind
  if (o.backpack) { P(g, sup(0, bodyTop + BH * 0.42, BW + 20, BH * 0.4, 3, 3)); fillLine(g, o.backpack, LW); }
  // arms (behind-the-body ones first)
  const sh = (s) => [s * (BW - 8), bodyTop + 52];
  const ARM = {
    hang: (s) => [sh(s), [s * (BW + 16), bodyTop + 120], [s * (BW + 12), bodyTop + 190]],
    hip: (s) => [sh(s), [s * (BW + 50), bodyTop + 110], [s * (BW - 2), bodyTop + 150]],
    wave: (s) => [sh(s), [s * (BW + 52), bodyTop + 20], [s * (BW + 62), bodyTop - 70]],
    up: (s) => [sh(s), [s * (BW + 40), bodyTop - 20], [s * (BW + 34), bodyTop - 110]],
    point: (s) => [sh(s), [s * (BW + 60), bodyTop + 50], [s * (BW + 120), bodyTop + 34]],
    hold: (s) => [sh(s), [s * (BW + 26), bodyTop + 130], [s * (BW - 30), bodyTop + 118]],
    holdUp: (s) => [sh(s), [s * (BW + 40), bodyTop + 120], [s * (BW + 34), bodyTop + 50]],
    staff: (s) => [sh(s), [s * (BW + 30), bodyTop + 120], [s * (BW + 34), bodyTop + 96]],
    chin: (s) => [sh(s), [s * (BW + 20), bodyTop + 110], [s * 20, hcy + 92]],
    mouth: (s) => [sh(s), [s * (BW + 34), bodyTop + 90], [s * 44, hcy + 56]],
    cross: (s) => [sh(s), [s * (BW + 10), bodyTop + 110], [-s * 26, bodyTop + 96]],
    thumb: (s) => [sh(s), [s * (BW + 44), bodyTop + 80], [s * (BW + 70), bodyTop + 34]],
    // full-body acting: tools, loads, pushing, shouting, telephones
    swingUp: (s) => [sh(s), [s * (BW + 62), bodyTop - 6], [s * (BW + 44), bodyTop - 104]],
    swingDown: (s) => [sh(s), [s * (BW + 58), bodyTop + 74], [s * (BW + 58), bodyTop + 168]],
    reach: (s) => [sh(s), [s * (BW + 50), bodyTop + 66], [s * (BW + 104), bodyTop + 74]],
    reachDown: (s) => [sh(s), [s * (BW + 50), bodyTop + 120], [s * (BW + 74), bodyTop + 210]],
    overhead: (s) => [sh(s), [s * (BW + 74), bodyTop - 70], [s * (BW + 26), bodyTop - 196]],
    hug: (s) => [sh(s), [s * (BW + 40), bodyTop + 124], [s * 58, bodyTop + 158]],
    push: (s) => (s > 0 ? [sh(1), [BW + 40, bodyTop + 84], [BW + 104, bodyTop + 66]] : [sh(-1), [-10, bodyTop + 150], [BW + 92, bodyTop + 118]]),
    write: (s) => [sh(s), [s * (BW + 34), bodyTop + 124], [s * 26, bodyTop + 138]],
    ear: (s) => [sh(s), [s * (BW + 74), bodyTop + 50], [s * 106, hcy + 26]],
    cup: (s) => [sh(s), [s * (BW + 40), bodyTop + 70], [s * 74, hcy + 62]],
  };
  const front = new Set(["hold", "chin", "mouth", "cross", "hug", "write", "push", "cup", "ear"]);
  const armPts = (s, pose) => { if (pose && typeof pose === 'object') { const A = armPts(s, pose.a), B = armPts(s, pose.b), t = pose.t, w = [0, 0.45, 1]; return A.map((p, i) => [p[0] + (B[i][0] - p[0]) * t + s * (pose.dx || 0) * w[i], p[1] + (B[i][1] - p[1]) * t + (pose.dy || 0) * w[i]]); } return (ARM[pose] ?? ARM.hang)(s); };
  const pname = (p) => { while (p && typeof p === 'object') p = p.t < 0.5 ? p.a : p.b; return p; };
  const drawArm = (s, pose0, prop) => {
    const [a, k, h] = armPts(s, pose0), pose = pname(pose0);
    limbStroke(g, qc(a, k, h, 10), limb, limb * 0.9);
    if (prop && PROPS[prop] && prop !== "pipe") { const ps = (opts.propS ?? 1), ang = s > 0 ? opts.angR : opts.angL;   // propS: story props at 1.5-2 so they read on a phone; angR / angL turn the tool with the swing
      const off = (typeof PROP_OFF === 'undefined' ? 0 : PROP_OFF[prop] || 0) * s;   // flat papers are held by their inner edge: the hand never covers the words
      if (ps === 1 && !ang && !off) PROPS[prop](g, h[0], h[1]); else { g.save(); g.translate(h[0], h[1]); g.rotate((ang || 0) * D2R); g.scale(ps, ps); PROPS[prop](g, off, 0); g.restore(); } }
    ell(g, h[0], h[1], 10.5 * weight, 10.5 * weight, FC, 0);
    if (pose === "point") line(g, [[h[0], h[1]], [h[0] + s * 22, h[1] - 3]], 7, FC);
    if (pose === "thumb") line(g, [[h[0], h[1]], [h[0] + s * 4, h[1] - 22]], 7, FC);
  };
  [[-1, L, propL], [1, R, propR]].forEach(([s, p, pr]) => { if (!front.has(pname(p))) drawArm(s, p, pr); });
  // body pill
  const bcy = (bodyTop + bodyBot) / 2, pill = sup(0, bcy, BW, BH / 2, 2.2, 2.5).map(([x, y]) => [x * (1 + 0.13 * (y - bcy) / (BH / 2)), y]);
  g.save(); P(g, pill); g.clip(); (OUTFIT[o.outfit ?? "tee"])(g, b, o);
  const shg = g.createLinearGradient(-BW, 0, BW, 0); shg.addColorStop(0, "rgba(255,255,255,0.10)"); shg.addColorStop(0.55, "rgba(0,0,0,0)"); shg.addColorStop(1, "rgba(30,15,40,0.22)"); g.fillStyle = shg; g.fillRect(-BW - 10, bodyTop - 10, 2 * BW + 20, BH + 20);
  g.restore();
  inkRing(g, pill, 11 * weight, 0.35, Math.PI * 0.5, FC);
  if (o.skirt && pose !== "sit") { const c = o.skirt, y0 = bodyTop + BH * 0.52, y1 = -26, wd = o.skirtW ?? 150, sw = opts.walk != null ? Math.sin(opts.walk * 6.283) * 12 : 0;   // a long period gown: bell to the floor, its own silhouette
    const sk = [[-BW - 6, y0], ...qc([-BW - 6, y0], [-wd * 0.86, y0 + (y1 - y0) * 0.4], [-wd + sw, y1]), ...qc([-wd + sw, y1], [0, y1 + 30], [wd + sw, y1]), ...qc([wd + sw, y1], [wd * 0.86, y0 + (y1 - y0) * 0.4], [BW + 6, y0]), ...qc([BW + 6, y0], [0, y0 + 20], [-BW - 6, y0])];
    softShade(g, sk, 0, (y0 + y1) / 2, 170, c, mulc(c, 0.66)); clip(g, sk, () => { for (let i = -3; i <= 3; i++) line(g, qc([i * 16, y0 + 10], [i * wd * 0.2, (y0 + y1) / 2], [i * wd * 0.3 + sw, y1 + 20]), 3.5, mulc(c, 0.74)); if (o.hem) line(g, qc([-wd + sw - 6, y1 - 20], [0, y1 + 10], [wd + sw + 6, y1 - 20]), 15, o.hem); });
    inkRing(g, sk, 10 * weight, 0.35, Math.PI * 0.5, FC); if (o.hem || o.sashCol) line(g, qc([-BW - 6, y0 + 2], [0, y0 + 20], [BW + 6, y0 + 2]), 13, o.sashCol ?? o.hem); }
  [[-1, L, propL], [1, R, propR]].forEach(([s, p, pr]) => { if (front.has(pname(p))) drawArm(s, p, pr); });
  const load = (up) => { const a = armPts(-1, L)[2], b_ = armPts(1, R)[2], ps = opts.propS ?? 1;   // a load held with both hands, centred between them
    g.save(); g.translate((a[0] + b_[0]) / 2, (a[1] + b_[1]) / 2 - (up ? 16 : 0)); g.scale(ps, ps); PROPS[opts.propB](g, 0, 0); g.restore(); for (const h of [a, b_]) ell(g, h[0], h[1], 11.5 * weight, 11.5 * weight, FC, 0); }, loadUp = pname(L) === 'overhead' || pname(R) === 'overhead';
  if (opts.propB && PROPS[opts.propB] && !loadUp) load(false);
  // head
  g.save(); if (headTilt) { g.translate(hcx, hcy + 90); g.rotate(headTilt * D2R); g.translate(-hcx, -(hcy + 90)); }
  if (HAIR_BEHIND[o.hairStyle] && !["hardhat", "pilot"].includes(o.hat)) HAIR_BEHIND[o.hairStyle](g, hcx, hcy, o);
  const hp = sup(hcx, hcy, 102, 95, 2.05, 2.25, 80);
  softShade(g, hp, hcx, hcy, 100, HEAD, HEAD_SH); inkRing(g, hp, 12 * weight, 0.35, Math.PI * 0.5, FC);
  const turn = RG ? RG.u : 0; if (turn) g.translate(turn * 7, 0);   // the head turns: the face slides over the ball of the head
  if (o.beard) { const bc = o.beard, top = hcy + 62;
    const bp = [[hcx - 72, top - 18], ...qc([hcx - 72, top - 18], [hcx - 92, top + 70], [hcx - 40, top + 104]), ...qc([hcx - 40, top + 104], [hcx - 20, top + 92], [hcx, top + 118]), ...qc([hcx, top + 118], [hcx + 20, top + 92], [hcx + 40, top + 104]), ...qc([hcx + 40, top + 104], [hcx + 92, top + 70], [hcx + 72, top - 18]), ...qc([hcx + 72, top - 18], [hcx, top + 20], [hcx - 72, top - 18])];
    softShade(g, bp, hcx, top + 40, 90, bc, mulc(bc, 0.82)); inkRing(g, bp, 9 * weight, 0.3, Math.PI * 0.5, FC);
    for (const dx of [-36, -12, 12, 36]) line(g, qc([hcx + dx, top + 34], [hcx + dx * 1.15, top + 62], [hcx + dx * 0.9, top + 88]), 3, mulc(bc, 0.78)); }
  g.save(); g.translate(hcx, hcy - 8); g.scale(1.2, 1.2); g.translate(-hcx, -(hcy - 8));
  face(g, hcx + turn * 13, hcy, expr, look, { blink: opts.blink, talk: opts.talk, moustache: o.moustache, goatee: o.goatee, browCol: o.beard && o.hairStyle === "bald" ? "#9a958c" : LINE });
  g.restore();
  
  if (turn) g.translate(turn * 13, 0);
  if (o.glasses === "goggles") { line(g, [[hcx - 100, hcy + 6], [hcx + 100, hcy + 6]], 9, "#3b3f52"); for (const s of [-1, 1]) ell(g, hcx + s * 30, hcy + 10, 22, 20, "rgba(190,232,255,0.55)", 5); }
  else if (o.glasses === "aviator") { for (const s of [-1, 1]) { P(g, [[hcx + s * 6, hcy - 4], [hcx + s * 54, hcy - 6], [hcx + s * 50, hcy + 20], [hcx + s * 30, hcy + 28], [hcx + s * 10, hcy + 16]]); fillLine(g, "#2a2f3a", 3.5); } line(g, [[hcx - 6, hcy - 2], [hcx + 6, hcy - 2]], 3.5); }
  else if (o.glasses === "round") { for (const s of [-1, 1]) ell(g, hcx + s * 30, hcy + 10, 20, 18, "rgba(255,255,255,0.25)", 4); line(g, [[hcx - 10, hcy + 8], [hcx + 10, hcy + 8]], 4); }
  if (turn) g.translate(-turn * 18, 0);
  const hk = o.hat ?? o.hairStyle ?? (o.hair ? "hair" : null);
  const FIT = { cap: [14, 1], fedora: [30, 0.9], hardhat: [28, 0.84], straw: [30, 0.95], pilot: [16, 0.86], beanie: [26, 0.84], tophat: [24, 0.95], hair: [10, 1], bun: [10, 1], long: [10, 1], pigtails: [10, 1], spiky: [6, 1], curly: [10, 1] };
  if (hk && HATS[hk]) { const [dy, sx] = FIT[hk] ?? [0, 1]; g.save(); g.translate(hcx, hcy - dy); g.scale(sx, 1); HATS[hk](g, 0, 0, o); g.restore(); }
  if (o.laurel) HATS.laurel(g, hcx, hcy, o);
  if (propL === "pipe" || propR === "pipe") PROPS.pipe(g, hcx + 30, hcy + 30);
  g.restore();
  if (opts.propB && PROPS[opts.propB] && loadUp) load(true);   // carried overhead: in front of the hat, never hidden by it
  if (RG) g.restore();
};
export const SIT_LIFT = (kid) => 0; // in pose "sit" the origin is the seat (bottom of the body)

// squash & stretch around the feet; everything else lives in rickBody
// lean: degrees, the whole body tips about the feet (running, hauling, falling)
export const rick = (g, o, opts = {}) => { const q = opts.squash || 0; if (!q && !opts.lean) return rickBody(g, o, opts); g.save(); if (opts.lean) g.rotate(opts.lean * D2R); g.scale(1 + q, 1 - q); rickBody(g, o, opts); g.restore(); };


// ---------- story additions, same locked look (thick FC ink, soft shade, painted detail) ----------
OUTFIT.dress = (g, b, o) => {
  const c = o.top ?? "#8a4f7d"; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40);
  // white collar, buttons, belt, skirt pleats
  for (const s of [-1, 1]) { P(g, [[b.cx, b.y0 + 6], [b.cx + s * 40, b.y0 - 6], [b.cx + s * 30, b.y0 + 26]]); fillLine(g, "#f6f1e6", 3); }
  for (const k of [50, 80]) ell(g, b.cx, b.y0 + k, 5, 5, "#f6f1e6", 2.5);
  g.fillStyle = mulc(c, 0.7); g.fillRect(b.x0 - 20, b.y0 + 108, b.w + 40, 14); line(g, [[b.x0 - 20, b.y0 + 108], [b.x1 + 20, b.y0 + 108]], 2.5); line(g, [[b.x0 - 20, b.y0 + 122], [b.x1 + 20, b.y0 + 122]], 2.5);
  for (let i = -2; i <= 2; i++) line(g, [[b.cx + i * 22, b.y0 + 130], [b.cx + i * 30, b.y1 + 10]], 2.2, mulc(c, 0.72));
};
HATS.flatcap = (g, cx, cy, o) => { const c = o.hatCol ?? "#6b5a48"; g.save(); g.translate(cx, cy - 12); g.rotate(-5 * D2R);
  const top = [[-84, -62], ...qc([-84, -62], [-92, -128], [10, -126]), ...qc([10, -126], [104, -120], [96, -62]), ...qc([96, -62], [10, -74], [-84, -62])];
  softShade(g, top, 0, -100, 95, c, mulc(c, 0.7)); clip(g, top, () => { for (let i = -5; i <= 5; i++) line(g, [[i * 18, -130], [i * 20, -60]], 1.6, mulc(c, 0.8)); });
  inkRing(g, top, 9, 0.3, Math.PI * 0.5, FC); ell(g, 6, -124, 8, 5, mulc(c, 0.85), 3.5);
  const vis = [...qc([-66, -66], [10, -78], [86, -66]), ...qc([86, -66], [20, -46], [-66, -66])]; softShade(g, vis, 0, -60, 70, mulc(c, 0.9), mulc(c, 0.62)); inkRing(g, vis, 8, 0.3, Math.PI * 0.5, FC); g.restore(); };
HATS.bowler = (g, cx, cy, o) => { const c = o.hatCol ?? "#2a2428"; g.save(); g.translate(cx, cy - 14); g.rotate(-4 * D2R);
  const dome = [[-74, -70], ...qc([-74, -70], [-80, -170], [0, -168]), ...qc([0, -168], [80, -170], [74, -70])];
  softShade(g, dome, 0, -120, 85, c, mulc(c, 0.6)); clip(g, dome, () => { g.fillStyle = "#4a2a2e"; g.fillRect(-90, -96, 180, 22); line(g, [[-30, -150], [-20, -110]], 6, mulc(c, 1.8)); }); inkRing(g, dome, 9, 0.3, Math.PI * 0.5, FC);
  const br = sup(0, -70, 112, 15, 2, 2); softShade(g, br, 0, -70, 110, mulc(c, 1.1), mulc(c, 0.7)); inkRing(g, br, 8, 0.3, Math.PI * 0.5, FC); g.restore(); };
HATS.gendarme = (g, cx, cy, o) => { const c = "#26304d"; g.save(); g.translate(cx, cy - 10);
  const top = [[-82, -62], [-90, -146], ...qc([-90, -146], [0, -158], [90, -146]), [82, -62]]; softShade(g, top, 0, -110, 95, c, mulc(c, 0.65));
  clip(g, top, () => { g.fillStyle = "#b52a32"; g.fillRect(-100, -150, 200, 16); g.fillStyle = "#e5c158"; g.fillRect(-100, -86, 200, 8); }); inkRing(g, top, 9, 0.3, Math.PI * 0.5, FC);
  ell(g, 0, -114, 11, 13, "#e5c158", 4);
  const vis = [...qc([-70, -64], [0, -72], [70, -64]), ...qc([70, -64], [0, -40], [-70, -64])]; softShade(g, vis, 0, -58, 70, "#141826", "#0b0d16"); inkRing(g, vis, 8, 0.3, Math.PI * 0.5, FC); g.restore(); };
OUTFIT.uniform = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: "#26304d", tie: "#141826", trim: "#e5c158" }); for (const k of [120, 150, 180]) ell(g, b.cx, b.y0 + k, 5, 5, "#e5c158", 2.5); P(g, [[b.cx + 30, b.y0 + 40], [b.cx + 52, b.y0 + 40], [b.cx + 52, b.y0 + 62], [b.cx + 41, b.y0 + 70], [b.cx + 30, b.y0 + 62]]); fillLine(g, "#e5c158", 2.5); };
OUTFIT.apron = (g, b, o) => { OUTFIT.tee(g, b, o); P(g, [[b.cx - 46, b.y0 + 40], [b.cx + 46, b.y0 + 40], [b.cx + 56, b.y1 + 20], [b.cx - 56, b.y1 + 20]]); fillLine(g, "#f1ece0", 3); line(g, [[b.cx - 46, b.y0 + 40], [b.cx - 40, b.y0 - 10]], 3); line(g, [[b.cx + 46, b.y0 + 40], [b.cx + 40, b.y0 - 10]], 3); P(g, [[b.cx - 22, b.y0 + 110], [b.cx + 22, b.y0 + 110], [b.cx + 22, b.y0 + 140], [b.cx - 22, b.y0 + 140]]); fillLine(g, "#e6dfd0", 2.5); };
PROPS.envelope = (g, x, y) => { P(g, [[x - 34, y - 22], [x + 34, y - 22], [x + 34, y + 22], [x - 34, y + 22]]); fillLine(g, "#efe3c4", 4, FC); line(g, [[x - 34, y - 22], [x, y + 4], [x + 34, y - 22]], 3.5, FC); ell(g, x, y + 4, 7, 7, "#b52a32", 2.5); P(g, [[x - 20, y - 30], [x + 18, y - 30], [x + 18, y - 22], [x - 20, y - 22]]); fillLine(g, "#7fae5a", 2.5, FC); };
PROPS.bill = (g, x, y) => { P(g, [[x - 26, y - 30], [x + 26, y - 30], [x + 30, y + 190], [x - 22, y + 196]]); fillLine(g, "#fbf6e8", 4, FC); for (let i = 0; i < 12; i++) line(g, [[x - 16, y - 14 + i * 16], [x + 16 + (i % 3) * 3, y - 14 + i * 16]], 3, "#8a8a9a"); g.fillStyle = "#c0392b"; g.font = "bold 30px sans-serif"; g.fillText("$$$", x - 22, y + 184); ell(g, x, y - 32, 30, 8, "#e8dfc8", 3.5); };
PROPS.cash = (g, x, y) => { for (let i = 0; i < 3; i++) { P(g, [[x - 34, y - 14 + i * 7], [x + 34, y - 18 + i * 7], [x + 36, y + 10 + i * 7], [x - 32, y + 14 + i * 7]]); fillLine(g, "#8fbf6a", 3.5, FC); } ell(g, x, y + 4, 9, 9, "#5f8a3c", 2.5); };
PROPS.cigar = (g, x, y) => { line(g, [[x, y], [x + 34, y + 6]], 11, FC); line(g, [[x, y], [x + 34, y + 6]], 6.5, "#7a4a2a"); ell(g, x + 36, y + 6, 5, 5, "#ff8a3d", 0); };

// ---------- wardrobe: every costume, hat and prop we have designed, shared by all new videos (locked rick.js style) ----------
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

// ---------- new season (January 2027): period hats, gowns, tools and loads ----------
// silhouettes: CAST entries take build: 'stout' | 'tall' | 'thin', cape: '#hex', skirt: '#hex' (floor-length gown), skirtW, hem, sashCol
const hatTop = (g, pts, c, dk = 0.65) => { softShade(g, pts, 0, -110, 110, c, mulc(c, dk)); inkRing(g, pts, 9, 0.3, Math.PI * 0.5, FC); };
HATS.navycap = (g, cx, cy, o) => { g.save(); g.translate(cx, cy - 8); g.rotate(-4 * D2R); hatTop(g, [[-84, -84], ...qc([-84, -84], [-136, -110], [-112, -138]), ...qc([-112, -138], [0, -176], [112, -138]), ...qc([112, -138], [136, -110], [84, -84])], o.hatCol ?? '#f7f7f4', 0.82);
  P(g, [[-84, -88], [84, -88], [82, -58], [-82, -58]]); fillLine(g, '#1f2a44', 6, FC); line(g, [[-80, -64], [80, -64]], 5, '#e5c158'); ell(g, 0, -92, 17, 19, '#e5c158', 4); ell(g, 0, -92, 7, 8, '#b5243a', 2);
  const v = [...qc([-72, -58], [0, -68], [72, -58]), ...qc([72, -58], [0, -28], [-72, -58])]; P(g, v); fillLine(g, '#15161c', 6, FC); line(g, qc([-46, -48], [0, -40], [46, -48]), 4, '#e5c158'); g.restore(); };
HATS.sailor = (g, cx, cy, o) => { g.save(); g.translate(cx, cy - 10); g.rotate(-7 * D2R); hatTop(g, [[-86, -78], ...qc([-86, -78], [-120, -122], [0, -128]), ...qc([0, -128], [120, -122], [86, -78])], '#f7f7f4', 0.84); P(g, [[-86, -80], [86, -80], [84, -52], [-84, -52]]); fillLine(g, '#1f2a44', 6, FC);
  g.fillStyle = '#e5c158'; g.font = 'bold 21px Georgia'; g.textAlign = 'center'; g.fillText(o.ship ?? 'H.M.S.', 0, -59); P(g, [[80, -70], [128, -40], [116, -18], [84, -54]]); fillLine(g, '#1f2a44', 5, FC); g.restore(); };
HATS.headset = (g, cx, cy, o) => { if (o.hair) HATS.hair(g, cx, cy, o); g.save(); g.translate(cx, cy - 6); line(g, qc([-104, 0], [0, -230], [104, 0]), 15, FC); line(g, qc([-104, 0], [0, -230], [104, 0]), 8, '#8a98a4'); for (const s of [-1, 1]) { ell(g, s * 102, 14, 22, 32, '#33424c', 6); ell(g, s * 106, 14, 10, 18, '#5a6e7a', 0); } line(g, qc([-104, 40], [-92, 92], [-44, 84]), 7, FC); ell(g, -40, 84, 11, 9, '#33424c', 4); g.restore(); };
HATS.picture = (g, cx, cy, o) => { const c = o.hatCol ?? '#5a2f6a', f = o.band ?? '#f2c14e'; g.save(); g.translate(cx, cy - 14); g.rotate(-8 * D2R);
  for (const [dx, h, k] of [[34, 214, 1], [66, 196, 1.25], [94, 164, 1.5]]) { const q = [[20, -120], ...qc([20, -120], [dx - 30, -h - 30], [dx + 46, -h]), ...qc([dx + 46, -h], [dx + 62, -h + 46], [40, -104])]; P(g, q); fillLine(g, mulc(f, k > 1.3 ? 0.8 : 1), 5, FC); }
  hatTop(g, [[-66, -72], ...qc([-66, -72], [-70, -148], [0, -146]), ...qc([0, -146], [70, -148], [66, -72])], c); P(g, [[-67, -94], [67, -94], [68, -70], [-68, -70]]); fillLine(g, f, 5, FC); const b = sup(0, -66, 152, 22, 2, 2); softShade(g, b, 0, -66, 150, mulc(c, 1.12), mulc(c, 0.7)); inkRing(g, b, 9, 0.3, Math.PI * 0.5, FC); ell(g, -30, -84, 17, 15, '#e2453c', 4); g.restore(); };
HATS.beret = (g, cx, cy, o) => { const c = o.hatCol ?? '#26262c'; if (o.hair) HATS.hair(g, cx, cy, o); g.save(); g.translate(cx, cy - 8); g.rotate(-10 * D2R); hatTop(g, [[-80, -72], ...qc([-80, -72], [-150, -128], [-30, -142]), ...qc([-30, -142], [112, -152], [92, -72]), ...qc([92, -72], [0, -88], [-80, -72])], c); line(g, [[-6, -142], [2, -162]], 8, FC); g.restore(); };
HATS.mortar = (g, cx, cy, o) => { if (o.hair) HATS.hair(g, cx, cy, o); g.save(); g.translate(cx, cy - 10); hatTop(g, [[-72, -108], [72, -108], [80, -62], [-80, -62]], '#1f2a44'); P(g, [[0, -160], [138, -120], [0, -80], [-138, -120]]); fillLine(g, '#26355c', 8, FC); line(g, qc([0, -120], [70, -118], [104, -96]), 5, '#f2c14e'); line(g, [[104, -96], [106, -46]], 5, '#f2c14e'); ell(g, 106, -38, 9, 15, '#f2c14e', 4); g.restore(); };
HATS.mobcap = (g, cx, cy, o) => { g.save(); g.translate(cx, cy - 8); hatTop(g, [[-88, -58], ...qc([-88, -58], [-120, -172], [0, -170]), ...qc([0, -170], [120, -172], [88, -58])], '#fbf6ea', 0.86); for (let i = -5; i <= 5; i++) ell(g, i * 19, -56 - Math.cos(i * 0.28) * 14, 14, 12, '#ffffff', 4.5); line(g, qc([-92, -76], [0, -100], [92, -76]), 9, o.band ?? '#3a7fb0'); g.restore(); };
HATS.wig = (g, cx, cy, o) => { const c = o.hair ?? '#f4f1ea'; g.save(); g.translate(cx, cy); hatTop(g, [[-98, -10], ...qc([-98, -10], [-118, -150], [0, -146]), ...qc([0, -146], [118, -150], [98, -10]), ...qc([98, -10], [60, -76], [0, -78]), ...qc([0, -78], [-60, -76], [-98, -10])], c, 0.86); for (const s of [-1, 1]) for (const k of [0, 1]) { ell(g, s * 104, -4 + k * 32, 21, 15, c, 4.5); ell(g, s * 104, -4 + k * 32, 8, 5, mulc(c, 0.8), 0); } g.restore(); };
HATS.pompadour = (g, cx, cy, o) => { const c = o.hair ?? '#7a3f22'; g.save(); g.translate(cx, cy); hatTop(g, [[-100, -6], ...qc([-100, -6], [-150, -150], [-20, -166]), ...qc([-20, -166], [140, -176], [100, -6]), ...qc([100, -6], [66, -80], [0, -70]), ...qc([0, -70], [-66, -80], [-100, -6])], c); for (const k of [-40, 0, 40]) line(g, qc([k, -78], [k * 1.6, -120], [k * 0.8, -156]), 4, mulc(c, 0.7)); ell(g, 6, -176, 34, 26, c, LW); g.restore(); };
OUTFIT.navy = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: o.top ?? '#1f2a44', tie: '#15161c' }); for (const s of [-1, 1]) { for (const k of [104, 134, 164]) ell(g, b.cx + s * 22, b.y0 + k, 6, 6, '#e5c158', 2.5); P(g, [[b.cx + s * 38, b.y0 - 2], [b.cx + s * 78, b.y0 + 6], [b.cx + s * 74, b.y0 + 22], [b.cx + s * 38, b.y0 + 14]]); fillLine(g, '#e5c158', 3); } for (const [k, c] of [[0, '#b5243a'], [15, '#3a6fd1'], [30, '#4f9a5a']]) { g.fillStyle = c; g.fillRect(b.cx - 58 + k, b.y0 + 66, 13, 12); } };
OUTFIT.bluejacket = (g, b, o) => { const c = '#26355c'; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); P(g, [[b.cx - 28, b.y0 - 10], [b.cx + 28, b.y0 - 10], [b.cx, b.y0 + 72]]); fillLine(g, '#f7f7f4', 3); for (let k = 0; k < 4; k++) line(g, [[b.cx - 22 + k * 5, b.y0 + 4 + k * 14], [b.cx + 22 - k * 5, b.y0 + 4 + k * 14]], 4.5, '#3a6fd1'); for (const s of [-1, 1]) { P(g, [[b.cx + s * 24, b.y0 - 14], [b.cx + s * 82, b.y0 + 4], [b.cx + s * 60, b.y0 + 58], [b.cx, b.y0 + 88]]); fillLine(g, '#3f5a9a', 3); line(g, [[b.cx + s * 74, b.y0 + 6], [b.cx + s * 54, b.y0 + 50]], 3, '#ffffff'); } P(g, [[b.cx - 10, b.y0 + 78], [b.cx + 10, b.y0 + 78], [b.cx + 15, b.y0 + 132], [b.cx - 15, b.y0 + 132]]); fillLine(g, '#15161c', 3); };
OUTFIT.airforce = (g, b, o) => { OUTFIT.suit(g, b, { ...o, top: o.top ?? '#4a6a96', tie: '#1f2a44', shirt: '#dfeaf4' }); for (const [k, c] of [[0, '#f2c14e'], [14, '#d63a32'], [28, '#7fd0a0']]) { g.fillStyle = c; g.fillRect(b.cx + 22 + k, b.y0 + 62, 12, 12); } for (const s of [-1, 1]) { ell(g, b.cx + s * 58, b.y0 + 14, 9, 9, '#e8eef4', 3); } P(g, [[b.x0 - 20, b.y1 - 62], [b.x1 + 20, b.y1 - 62], [b.x1 + 20, b.y1 - 44], [b.x0 - 20, b.y1 - 44]]); fillLine(g, '#2f4568', 3); ell(g, b.cx, b.y1 - 53, 10, 8, '#e5c158', 2.5); };
OUTFIT.smock = (g, b, o) => { const c = o.top ?? '#5fa8b8'; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); for (const s of [-1, 1]) { P(g, [[b.cx, b.y0 + 2], [b.cx + s * 40, b.y0 - 8], [b.cx + s * 34, b.y0 + 34]]); fillLine(g, '#f7f2e4', 3); } const sp = ['#d63a32', '#f2c14e', '#4f9a5a', '#7a4fa0', '#ffffff']; for (let k = 0; k < 11; k++) ell(g, b.x0 + 14 + (k * 47) % (b.w - 20), b.y0 + 64 + (k * 61) % (b.h - 80), 6 + (k % 3) * 4, 5 + (k % 2) * 4, sp[k % 5], 0); };
OUTFIT.tailcoat = (g, b, o) => { const c = o.top ?? '#7a2f3a', v = o.vestCol ?? '#f2dca0'; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); P(g, [[b.cx - 34, b.y0 - 12], [b.cx + 34, b.y0 - 12], [b.cx + 26, b.y0 + 136], [b.cx, b.y0 + 158], [b.cx - 26, b.y0 + 136]]); fillLine(g, v, 3); for (const k of [70, 94, 118]) ell(g, b.cx, b.y0 + k, 4.5, 4.5, c, 2.5); for (const s of [-1, 1]) { P(g, [[b.cx + s * 24, b.y0 - 14], [b.cx + s * 62, b.y0 + 8], [b.cx + s * 28, b.y0 + 84]]); fillLine(g, mulc(c, 0.8), 3); } for (const [dx, dy] of [[-15, 12], [15, 12], [0, 28]]) ell(g, b.cx + dx, b.y0 + dy, 19, 15, '#ffffff', 3); g.fillStyle = o.pants ?? '#e9dcc0'; g.fillRect(b.x0 - 20, b.y1 - 40, b.w + 40, 70); line(g, [[b.x0 - 20, b.y1 - 40], [b.x1 + 20, b.y1 - 40]], 3); };
OUTFIT.lace = (g, b, o) => { const c = o.top ?? '#7a4fa0'; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); for (let i = -3; i <= 3; i++) ell(g, b.cx + i * 17, b.y0 + 10 + Math.abs(i) * -3, 14, 12, '#fbf6ea', 3); ell(g, b.cx, b.y0 + 24, 10, 12, o.jewel ?? '#2f9a8f', 3.5); for (const s of [-1, 1]) line(g, qc([b.cx + s * 18, b.y0 + 34], [b.cx + s * 34, b.y0 + 80], [b.cx + s * 12, b.y0 + 124]), 3, mulc(c, 0.7)); };
OUTFIT.soot = (g, b, o) => { OUTFIT.tee(g, b, { ...o, top: o.top ?? '#4a4540', pants: '#33302e' }); for (let k = 0; k < 9; k++) ell(g, b.x0 + 12 + (k * 53) % (b.w - 16), b.y0 + 30 + (k * 67) % (b.h - 40), 12, 8, '#26221f', 0, k); line(g, [[b.cx - 40, b.y0 - 6], [b.cx + 44, b.y0 + 120]], 8, '#7a5a3a'); };
// tools and story props: the hand is the origin; use propS 1.4-2 for the video's key object
PROPS.sledge = (g, x, y) => { line(g, [[x, y + 46], [x, y - 92]], 15, FC); line(g, [[x, y + 46], [x, y - 92]], 9, '#b07a45'); P(g, [[x - 46, y - 126], [x + 46, y - 126], [x + 46, y - 80], [x - 46, y - 80]]); fillLine(g, '#7f8f9c', 6, FC); line(g, [[x - 34, y - 112], [x + 30, y - 112]], 6, '#c4d0d8'); };
PROPS.saw = (g, x, y) => { P(g, [[x + 6, y - 18], [x + 82, y - 8], [x + 82, y + 14], [x + 6, y + 24]]); fillLine(g, '#c4d0d8', 4, FC); for (let k = 0; k < 6; k++) { P(g, [[x + 12 + k * 10.5, y + 21 - k * 0.9], [x + 17 + k * 10.5, y + 31 - k * 0.9], [x + 22 + k * 10.5, y + 20 - k * 0.9]]); fillLine(g, '#c4d0d8', 2.5, FC); } P(g, sup(x - 6, y + 2, 24, 28, 3, 3)); fillLine(g, '#8a5a32', 5, FC); };
PROPS.shovel = (g, x, y) => { line(g, [[x, y - 90], [x, y + 74]], 13, FC); line(g, [[x, y - 90], [x, y + 74]], 7, '#b07a45'); line(g, [[x - 18, y - 92], [x + 18, y - 92]], 10, FC); P(g, [[x - 26, y + 70], [x + 26, y + 70], [x + 24, y + 112], ...qc([x + 24, y + 112], [x, y + 146], [x - 24, y + 112])]); fillLine(g, '#8f9fac', 5, FC); };
PROPS.brush = (g, x, y) => { line(g, [[x - 8, y + 34], [x + 12, y - 48]], 13, FC); line(g, [[x - 8, y + 34], [x + 12, y - 48]], 7, '#c08a52'); line(g, [[x + 10, y - 42], [x + 14, y - 60]], 17, '#8f9fac'); P(g, [[x + 2, y - 58], [x + 26, y - 54], [x + 28, y - 84], [x + 16, y - 104], [x + 4, y - 84]]); fillLine(g, '#d63a32', 4.5, FC); };
PROPS.palette = (g, x, y) => { P(g, sup(x - 24, y - 4, 58, 40, 2.2, 2.2)); fillLine(g, '#d9a866', 5, FC); [['#d63a32', -62, -14], ['#f2c14e', -38, -28], ['#4f9a5a', -8, -28], ['#3a6fd1', 14, -12], ['#ffffff', -56, 12]].forEach(([c, a, b]) => ell(g, x + a, y + b, 10, 8, c, 3)); };
PROPS.quill = (g, x, y) => { line(g, [[x - 14, y + 26], [x + 8, y - 26]], 6, FC); const f = [[x + 2, y - 10], ...qc([x + 2, y - 10], [x + 2, y - 86], [x + 58, y - 118]), ...qc([x + 58, y - 118], [x + 62, y - 50], [x + 2, y - 10])]; P(g, f); fillLine(g, '#ffffff', 4.5, FC); line(g, qc([x + 4, y - 14], [x + 20, y - 70], [x + 52, y - 108]), 3, '#8a98a4'); };
PROPS.receiver = (g, x, y) => { line(g, qc([x, y - 34], [x + 20, y], [x, y + 34]), 17, FC); line(g, qc([x, y - 34], [x + 20, y], [x, y + 34]), 9, '#d8261e'); for (const s of [-1, 1]) ell(g, x - 6, y + s * 38, 17, 13, '#d8261e', 5); line(g, qc([x, y + 48], [x + 44, y + 90], [x + 10, y + 130]), 4.5, FC); };
PROPS.earpiece = (g, x, y) => { P(g, [[x - 14, y - 24], [x + 16, y - 14], [x + 16, y + 14], [x - 14, y + 24]]); fillLine(g, '#2a2a30', 5, FC); line(g, qc([x + 14, y + 8], [x + 40, y + 70], [x + 6, y + 120]), 4.5, FC); };
PROPS.megaphone = (g, x, y) => { P(g, [[x - 20, y - 12], [x + 62, y - 50], [x + 62, y + 38], [x - 20, y + 10]]); fillLine(g, '#e0583a', 5, FC); ell(g, x + 62, y - 6, 13, 44, '#f7ecd0', 5); line(g, [[x + 2, y + 8], [x + 6, y + 36]], 9, FC); };
PROPS.note = (g, x, y) => { P(g, [[x - 58, y - 40], [x + 58, y - 40], [x + 58, y + 36], [x - 58, y + 36]]); fillLine(g, '#cfe6b8', 5, FC); g.strokeStyle = '#4f7f4a'; g.lineWidth = 3; g.strokeRect(x - 48, y - 30, 96, 56); g.fillStyle = '#2f5a34'; g.font = 'bold 25px Georgia'; g.textAlign = 'center'; g.fillText('$2,000,000', x, y + 2, 88); line(g, qc([x - 8, y + 18], [x + 12, y + 4], [x + 40, y + 18]), 3, '#26262c'); };
PROPS.moneybag = (g, x, y) => { P(g, [[x - 16, y - 2], [x + 16, y - 2], ...qc([x + 16, y - 2], [x + 66, y + 60], [x + 36, y + 92]), ...qc([x + 36, y + 92], [x, y + 102], [x - 36, y + 92]), ...qc([x - 36, y + 92], [x - 66, y + 60], [x - 16, y - 2])]); fillLine(g, '#d9b87a', 5.5, FC); P(g, [[x - 26, y - 26], [x + 26, y - 26], [x + 14, y], [x - 14, y]]); fillLine(g, '#d9b87a', 5, FC); line(g, [[x - 17, y], [x + 17, y]], 8, '#8a5a32'); g.fillStyle = '#4a3420'; g.font = 'bold 48px Georgia'; g.textAlign = 'center'; g.fillText('$', x, y + 72); };
PROPS.goldbar = (g, x, y) => { P(g, [[x - 48, y + 22], [x - 34, y - 14], [x + 34, y - 14], [x + 48, y + 22]]); fillLine(g, '#f2c14e', 5.5, FC); P(g, [[x - 34, y - 14], [x - 24, y - 28], [x + 26, y - 28], [x + 34, y - 14]]); fillLine(g, '#ffe08a', 4.5, FC); };
PROPS.banana = (g, x, y) => { const b = [[x - 6, y + 10], ...qc([x - 6, y + 10], [x - 34, y - 60], [x + 22, y - 98]), [x + 32, y - 88], ...qc([x + 32, y - 88], [x + 6, y - 44], [x + 26, y + 4]), ...qc([x + 26, y + 4], [x + 12, y + 18], [x - 6, y + 10])]; P(g, b); fillLine(g, '#ffd83a', 5.5, FC); line(g, qc([x + 4, y + 4], [x - 14, y - 50], [x + 24, y - 90]), 3.5, '#c99a1a'); ell(g, x + 28, y - 96, 7, 7, '#6a4a1a', 3); };
PROPS.lantern = (g, x, y) => { line(g, qc([x - 18, y + 22], [x, y - 14], [x + 18, y + 22]), 5, FC); P(g, [[x - 24, y + 22], [x + 24, y + 22], [x + 28, y + 84], [x - 28, y + 84]]); fillLine(g, '#ffe9a0', 5, FC); ell(g, x, y + 56, 10, 17, '#ff9a2a', 3); for (const k of [22, 84]) line(g, [[x - 30, y + k], [x + 30, y + k]], 9, '#4a4238'); };
PROPS.cane = (g, x, y) => { line(g, [[x, y - 4], [x + 6, y + 190]], 11, FC); line(g, [[x, y - 4], [x + 6, y + 190]], 5.5, '#6a3f22'); ell(g, x, y - 8, 13, 13, '#e5c158', 4.5); };
PROPS.telescope = (g, x, y) => { const q = [[-62, 12, '#8a5a32'], [-22, 16, '#d9a845'], [18, 21, '#8a5a32']]; for (const [dx, r, c] of q) { P(g, [[x + dx - 2, y - r], [x + dx + 46, y - r - 3], [x + dx + 46, y + r + 3], [x + dx - 2, y + r]]); fillLine(g, c, 5, FC); } };
PROPS.ledger = (g, x, y) => { P(g, [[x - 62, y - 42], [x, y - 32], [x + 62, y - 42], [x + 62, y + 36], [x, y + 46], [x - 62, y + 36]]); fillLine(g, '#8a2f2a', 5.5, FC); for (const s of [-1, 1]) { P(g, [[x, y - 34], [x + s * 54, y - 44], [x + s * 54, y + 26], [x, y + 36]]); fillLine(g, '#fbf4e0', 3.5, FC); for (let k = 0; k < 5; k++) line(g, [[x + s * 9, y - 22 + k * 11], [x + s * 45, y - 29 + k * 11]], 2.5, '#8a98a4'); } };
PROPS.form = (g, x, y) => { P(g, [[x - 38, y - 52], [x + 38, y - 52], [x + 38, y + 50], [x - 38, y + 50]]); fillLine(g, '#fffdf4', 5, FC); g.fillStyle = '#b5243a'; g.font = 'bold 15px Georgia'; g.textAlign = 'center'; g.fillText('ENROLL', x, y - 32); for (let k = 0; k < 5; k++) line(g, [[x - 27, y - 16 + k * 12], [x + 27 - (k % 2) * 14, y - 16 + k * 12]], 3, '#5a6e8a'); };
PROPS.telegram = (g, x, y) => { P(g, [[x - 56, y - 36], [x + 56, y - 36], [x + 56, y + 36], [x - 56, y + 36]]); fillLine(g, '#f2dfa0', 5, FC); g.fillStyle = '#4a3420'; g.font = 'bold 19px Georgia'; g.textAlign = 'center'; g.fillText('TELEGRAM', x, y - 14); for (let k = 0; k < 3; k++) line(g, [[x - 44, y + 2 + k * 11], [x + 40 - k * 12, y + 2 + k * 11]], 3.5, '#4a3420'); };
// loads for two hands (propB): origin between the hands
PROPS.cake = (g, x, y) => { for (const [w, h, dy, c] of [[92, 46, 0, '#ffffff'], [68, 42, -44, '#ffe6ea'], [44, 38, -84, '#ffffff']]) { P(g, [[x - w, y + dy - h], [x + w, y + dy - h], [x + w, y + dy], [x - w, y + dy]]); fillLine(g, c, 5.5, FC); for (let k = -3; k <= 3; k++) ell(g, x + k * w * 0.28, y + dy - h + 7, w * 0.13, 8, '#f59ab0', 2.5); } ell(g, x, y - 134, 12, 12, '#d63a32', 4.5); line(g, [[x - 112, y + 4], [x + 112, y + 4]], 13, FC); line(g, [[x - 110, y + 3], [x + 110, y + 3]], 6, '#c4d0d8'); };
PROPS.crate = (g, x, y) => { P(g, [[x - 86, y - 84], [x + 86, y - 84], [x + 86, y + 28], [x - 86, y + 28]]); fillLine(g, '#c08a52', 6, FC); for (const k of [-46, -10]) line(g, [[x - 84, y + k], [x + 84, y + k]], 4, '#7a5230'); line(g, [[x - 80, y - 78], [x + 80, y + 22]], 11, '#a87440'); g.strokeStyle = FC; };
PROPS.canvas = (g, x, y) => { P(g, [[x - 82, y - 116], [x + 82, y - 116], [x + 82, y + 66], [x - 82, y + 66]]); fillLine(g, '#d9a845', 6.5, FC); P(g, [[x - 66, y - 100], [x + 66, y - 100], [x + 66, y + 50], [x - 66, y + 50]]); fillLine(g, '#5fb0a0', 4, FC); ell(g, x - 8, y - 14, 30, 36, '#8a5fb0', 4); for (const s of [-1, 1]) ell(g, x - 8 + s * 11, y - 20, 6, 8, '#ffffff', 2.5); line(g, [[x + 14, y + 10], [x + 40, y - 56]], 13, '#8a5fb0'); g.save(); g.translate(x + 38, y - 50); g.scale(0.6, 0.6); PROPS.banana(g, 0, 0); g.restore(); };
PROPS.coffin = (g, x, y) => { P(g, [[x - 150, y - 26], [x - 78, y - 54], [x + 150, y - 34], [x + 150, y + 22], [x - 78, y + 40], [x - 150, y + 16]]); fillLine(g, '#6a4024', 6.5, FC); line(g, [[x - 132, y - 14], [x + 134, y - 14]], 4, '#a8703a'); for (const k of [-60, 30, 110]) ell(g, x + k, y + 10, 12, 7, '#e5c158', 4); };
PROPS.plank = (g, x, y) => { P(g, [[x - 210, y - 14], [x + 210, y - 22], [x + 210, y + 8], [x - 210, y + 16]]); fillLine(g, '#d9a866', 6, FC); line(g, [[x - 190, y + 2], [x + 190, y - 6]], 3, '#9a6f3a'); };
PROPS.gun = (g, x, y) => { P(g, [[x - 220, y - 16], [x + 130, y - 36], [x + 210, y - 40], [x + 210, y + 32], [x + 130, y + 28], [x - 220, y + 14]]); fillLine(g, '#8f9fac', 6.5, FC); ell(g, x - 222, y - 1, 9, 17, '#c08a52', 5); line(g, [[x - 170, y - 6], [x + 180, y - 22]], 6, '#c4d0d8'); };
PROPS.chimneybrush = (g, x, y) => { line(g, [[x, y + 60], [x, y - 96]], 12, FC); line(g, [[x, y + 60], [x, y - 96]], 6, '#b07a45'); for (let k = 0; k < 16; k++) { const a = Math.PI * 2 * k / 16; line(g, [[x, y - 118], [x + Math.cos(a) * 62, y - 118 + Math.sin(a) * 40]], 6.5, k % 2 ? '#26221f' : '#4a4540'); } ell(g, x, y - 118, 15, 12, '#8a5a32', 4); };
PROPS.mutton = (g, x, y) => { line(g, [[x, y + 14], [x + 4, y - 36]], 19, FC); line(g, [[x, y + 14], [x + 4, y - 36]], 12, '#fbf4e0'); for (const s of [-1, 1]) ell(g, x + s * 8, y + 18, 10, 10, '#fbf4e0', 4); P(g, [...qc([x - 8, y - 26], [x - 62, y - 76], [x - 18, y - 128]), ...qc([x - 18, y - 128], [x + 50, y - 146], [x + 58, y - 84]), ...qc([x + 58, y - 84], [x + 48, y - 36], [x - 8, y - 26])]); fillLine(g, '#c8603a', 6, FC); ell(g, x + 12, y - 98, 22, 15, '#f0b49a', 0, -0.5); };
HATS.bobby = (g, cx, cy, o) => { g.save(); g.translate(cx, cy - 8); g.rotate(-4 * D2R); hatTop(g, [[-86, -62], ...qc([-86, -62], [-92, -196], [0, -200]), ...qc([0, -200], [92, -196], [86, -62])], '#26304d'); ell(g, 0, -204, 9, 8, '#e5c158', 4); P(g, [[0, -146], [10, -124], [32, -122], [15, -106], [21, -84], [0, -96], [-21, -84], [-15, -106], [-32, -122], [-10, -124]]); fillLine(g, '#e5c158', 4, FC); const b = sup(0, -60, 108, 14, 2, 2); softShade(g, b, 0, -60, 105, '#33405f', '#1a2238'); inkRing(g, b, 8, 0.3, Math.PI * 0.5, FC); g.restore(); };
const PROP_OFF = { note: 60, form: 40, telegram: 58, deed: 42 };
OUTFIT.waistcoat = (g, b, o) => { const c = o.top ?? '#2f7f5a'; g.fillStyle = '#fbf8f0'; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); for (const s of [-1, 1]) { P(g, [[b.cx + s * 34, b.y0 - 14], [b.cx + s * 54, b.y0 - 6], [b.cx + s * 60, b.y0 + 170], [b.cx + s * 8, b.y0 + 184], [b.cx, b.y0 + 84]]); fillLine(g, c, 3.5); } for (const k of [100, 126, 152]) ell(g, b.cx, b.y0 + k, 5, 5, '#e5c158', 2.5); P(g, [[b.cx - 6, b.y0 + 10], [b.cx - 26, b.y0], [b.cx - 26, b.y0 + 24], [b.cx, b.y0 + 13], [b.cx + 26, b.y0 + 24], [b.cx + 26, b.y0], [b.cx + 6, b.y0 + 10]]); fillLine(g, o.tie ?? '#b5243a', 3); g.fillStyle = o.pants ?? '#4a4038'; g.fillRect(b.x0 - 20, b.y1 - 44, b.w + 40, 80); line(g, [[b.x0 - 20, b.y1 - 44], [b.x1 + 20, b.y1 - 44]], 3); };
PROPS.teacup = (g, x, y) => { ell(g, x, y + 20, 34, 8, '#ffffff', 4.5); P(g, [[x - 25, y - 16], [x + 25, y - 16], ...qc([x + 25, y - 16], [x + 22, y + 18], [x, y + 18]), ...qc([x, y + 18], [x - 22, y + 18], [x - 25, y - 16])]); fillLine(g, '#ffffff', 4.5, FC); line(g, [[x - 21, y - 4], [x + 21, y - 4]], 6, '#3a7fb0'); line(g, qc([x + 24, y - 10], [x + 44, y - 4], [x + 20, y + 9]), 5, FC); };

// ---------- the history of the planet: costumes, hats and tools of every age, and its creatures (locked rick.js ink style; used by the worlds and, live, by the heroes of docs/index.html) ----------
const BARE = '#f3ece2', coat = (g, b, c) => { g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); }, belt = (g, b, y, c, w = 14) => line(g, [[b.x0 - 12, y], [b.x1 + 12, y]], w, c), fa = (g, pts, c, w = 5) => { P(g, pts); fillLine(g, c, w, FC); };
OUTFIT.pelt = (g, b, o) => { const c = o.top ?? '#b9783c'; coat(g, b, BARE); const h = []; for (let i = 0; i <= 8; i++) h.push([b.x1 + 20 - i * (b.w + 40) / 8, b.y1 - (i % 2 ? 34 : 4)]); fa(g, [[b.x0 - 20, b.y0 + 84], [b.x0 + 6, b.y0 - 10], [b.x0 + 46, b.y0 - 14], [b.x1 + 20, b.y0 + 92], ...h], c, 4); for (let i = 0; i < 9; i++) ell(g, b.x0 + 18 + (i * 41) % (b.w - 20), b.y0 + 84 + (i * 37) % (b.h - 130), 9, 7, mulc(c, 0.62), 0, i); belt(g, b, b.y0 + b.h * 0.62, '#5a3a24', 11); };
OUTFIT.tunic = (g, b, o) => { const c = o.top ?? '#efe2c4', t = o.trim ?? '#b5463a'; coat(g, b, c); fa(g, [[b.cx - 30, b.y0 - 12], [b.cx + 30, b.y0 - 12], [b.cx, b.y0 + 42]], BARE, 3); for (const k of [-34, 0, 34]) line(g, qc([b.cx + k, b.y0 + 110], [b.cx + k * 1.2, b.y0 + 170], [b.cx + k, b.y1 + 8]), 3, mulc(c, 0.76)); belt(g, b, b.y0 + b.h * 0.56, t); belt(g, b, b.y1 - 14, t, 9); };
OUTFIT.kilt = (g, b, o) => { coat(g, b, BARE); for (const [r, c] of [[74, '#d9a845'], [58, '#2f7fb8'], [42, '#d9a845'], [28, '#c8402e']]) { g.beginPath(); g.ellipse(b.cx, b.y0 - 6, r, r * 0.86, 0, 0, Math.PI); fillLine(g, c, 2.5, FC); } g.fillStyle = '#fbf8f0'; g.fillRect(b.x0 - 20, b.y0 + b.h * 0.58, b.w + 40, b.h); for (let k = -4; k <= 4; k++) line(g, [[b.cx + k * 16, b.y0 + b.h * 0.6], [b.cx + k * 20, b.y1 + 10]], 2.4, '#c9c0ae'); belt(g, b, b.y0 + b.h * 0.58, '#d9a845', 16); };
OUTFIT.lamellar = (g, b, o) => { const c = o.top ?? '#c08a62'; coat(g, b, c); for (let r = 0; r < 6; r++) for (let k = -3; k <= 3; k++) { const x = b.cx + k * 25 + (r % 2 ? 12 : 0), y = b.y0 + 34 + r * 24; P(g, [[x - 11, y - 11], [x + 11, y - 11], [x + 11, y + 10], [x - 11, y + 10]]); fillLine(g, mulc(c, r % 2 ? 0.9 : 1.08), 2.6, FC); ell(g, x, y - 2, 2.6, 2.6, '#7a3f2a', 0); } belt(g, b, b.y1 - 30, mulc(c, 0.62), 12); P(g, sup(b.cx, b.y0 + 4, 46, 18, 2, 2)); fillLine(g, '#b5463a', 4, FC); };
OUTFIT.gladiator = (g, b, o) => { coat(g, b, BARE); line(g, [[b.x0 - 6, b.y0 + 8], [b.x1 + 4, b.y0 + b.h * 0.56]], 20, FC); line(g, [[b.x0 - 6, b.y0 + 8], [b.x1 + 4, b.y0 + b.h * 0.56]], 13, '#8a5a32'); g.fillStyle = o.top ?? '#c8242c'; g.fillRect(b.x0 - 20, b.y0 + b.h * 0.66, b.w + 40, b.h); for (let k = -3; k <= 3; k++) line(g, [[b.cx + k * 22, b.y0 + b.h * 0.7], [b.cx + k * 25, b.y1 + 10]], 3, '#7a1420'); belt(g, b, b.y0 + b.h * 0.62, FC, 30); belt(g, b, b.y0 + b.h * 0.62, '#d9a845', 21); ell(g, b.cx, b.y0 + b.h * 0.62, 15, 15, '#f2d27a', 4); };
OUTFIT.mail = (g, b, o) => { const c = o.top ?? '#8f9aa6'; coat(g, b, c); for (let r = 0; r < 9; r++) for (let k = -5; k <= 5; k++) { g.beginPath(); g.arc(b.cx + k * 16 + (r % 2 ? 8 : 0), b.y0 + 14 + r * 18, 8, 0, Math.PI); g.lineWidth = 2.4; g.strokeStyle = mulc(c, 0.62); g.stroke(); } if (o.sash) { fa(g, [[b.cx - 40, b.y0 - 14], [b.cx + 40, b.y0 - 14], [b.cx + 46, b.y1 + 14], [b.cx - 46, b.y1 + 14]], o.sash, 4); ell(g, b.cx, b.y0 + 74, 20, 20, '#f2c14e', 4); } belt(g, b, b.y0 + b.h * 0.6, '#5a3a24', 15); };
OUTFIT.plumes = (g, b, o) => { const c = o.top ?? '#c98a3a'; coat(g, b, c); for (let r = 6; r >= 0; r--) for (let k = -3; k <= 3; k++) ell(g, b.cx + k * 26 + (r % 2 ? 13 : 0), b.y0 + 34 + r * 24, 15, 19, [c, mulc(c, 1.25), '#f3e6c4'][(r + k + 9) % 3], 3); P(g, sup(b.cx, b.y0 + 8, 52, 22, 2, 2)); fillLine(g, '#2f9a7a', 4, FC); for (const k of [-26, 0, 26]) ell(g, b.cx + k, b.y0 + 12, 7, 7, '#f2c14e', 3); belt(g, b, b.y1 - 34, '#c8242c', 15); };
OUTFIT.doublet = (g, b, o) => { const c = o.top ?? '#8a2f3a', t = o.trim ?? '#f2c14e'; coat(g, b, c); for (const k of [-48, -24, 24, 48]) { ell(g, b.cx + k, b.y0 + 78, 6, 32, t, 2.6); ell(g, b.cx + k, b.y0 + 158, 6, 26, t, 2.6); } for (let k = 0; k < 6; k++) ell(g, b.cx, b.y0 + 34 + k * 26, 5, 5, t, 2.4); belt(g, b, b.y0 + b.h * 0.57, FC, 12); for (let i = -3; i <= 3; i++) ell(g, b.cx + i * 15, b.y0 + 6, 11, 11, '#fbf8f0', 3); };
OUTFIT.sans = (g, b, o) => { coat(g, b, '#fbf8f0'); for (const s of [-1, 1]) { fa(g, [[b.cx + s * 26, b.y0 - 14], [b.cx + s * 100, b.y0 - 14], [b.cx + s * 100, b.y0 + 140], [b.cx + s * 30, b.y0 + 140]], o.top ?? '#2f4a8a', 3.5); } g.fillStyle = '#f3ead6'; g.fillRect(b.x0 - 20, b.y0 + 146, b.w + 40, b.h); for (let k = -5; k <= 5; k++) line(g, [[b.cx + k * 15, b.y0 + 150], [b.cx + k * 17, b.y1 + 10]], 5, k % 2 ? '#c8242c' : '#2f4a8a'); belt(g, b, b.y0 + 140, FC, 27); belt(g, b, b.y0 + 140, '#c8242c', 19); };
OUTFIT.space = (g, b, o) => { coat(g, b, '#f4f6f8'); for (const y of [0.3, 0.52, 0.78]) line(g, qc([b.x0 - 8, b.y0 + b.h * y], [b.cx, b.y0 + b.h * y + 12], [b.x1 + 8, b.y0 + b.h * y]), 3, '#b9c2cc'); fa(g, [[b.cx - 34, b.y0 + 56], [b.cx + 34, b.y0 + 56], [b.cx + 34, b.y0 + 108], [b.cx - 34, b.y0 + 108]], '#d3dae2', 4); for (const [k, c] of [[-18, '#d63a32'], [0, '#f2c14e'], [18, '#3a8fe0']]) ell(g, b.cx + k, b.y0 + 72, 6.5, 6.5, c, 2.5); line(g, [[b.cx - 22, b.y0 + 92], [b.cx + 22, b.y0 + 92]], 6, '#5a6a7a'); for (const s of [-1, 1]) ell(g, b.cx + s * 46, b.y0 + 34, 10, 10, s > 0 ? '#3a6fd1' : '#d63a32', 3); belt(g, b, b.y1 - 36, '#9aa6b2', 11); };

const dome = (g, c, h = 205, y = -56, w = 98) => hatTop(g, [[-w, y], ...qc([-w, y], [-w - 6, -h], [0, -h]), ...qc([0, -h], [w + 6, -h], [w, y]), ...qc([w, y], [0, y - 34], [-w, y])], c), onHead = (fn) => (g, cx, cy, o) => { g.save(); g.translate(cx, cy - 6); fn(g, o); g.restore(); };
HATS.wild = onHead((g, o) => { const c = o.hair ?? '#3a2418', q = []; for (let i = 0; i <= 14; i++) { const a = (176 + i * 188 / 14) * D2R, r = i % 2 ? 104 : 142 - (i % 4) * 6; q.push([Math.cos(a) * r, -16 + Math.sin(a) * r]); } for (let i = 5; i >= 0; i--) q.push([-76 + i * 30, i % 2 ? -46 : -72]); hatTop(g, q, c, 0.8); if (o.bone) { line(g, [[-34, -142], [44, -156]], 15, FC); line(g, [[-34, -142], [44, -156]], 8, '#fbf4e0'); for (const [x, y] of [[-38, -148], [-36, -134], [46, -163], [50, -149]]) ell(g, x, y, 8, 8, '#fbf4e0', 3.5); } });
HATS.nemes = onHead((g) => { const y = '#e8b83a', bl = '#2f5fa8', q = [[-92, -62], ...qc([-92, -62], [-106, -176], [0, -178]), ...qc([0, -178], [106, -176], [92, -62]), [132, 96], [88, 104], [84, -30], ...qc([84, -30], [0, -92], [-84, -30]), [-88, 104], [-132, 96]]; hatTop(g, q, y, 0.85); clip(g, q, () => { for (const s of [-1, 1]) for (let k = 0; k < 8; k++) line(g, [[s * 82, -70 + k * 25], [s * 142, -58 + k * 25]], 9, bl); for (let k = -2; k <= 2; k++) line(g, qc([k * 20, -180], [k * 34, -130], [k * 42, -84]), 8, bl); }); P(g, q); fillLine(g, null, 6, FC); line(g, qc([-90, -62], [0, -112], [90, -62]), 12, '#f2d27a'); line(g, qc([0, -98], [-22, -150], [6, -172]), 13, FC); line(g, qc([0, -98], [-22, -150], [6, -172]), 7, '#3f9a6a'); });
HATS.topknot = onHead((g, o) => { const c = o.hair ?? '#8a5a3e'; ell(g, 34, -172, 30, 32, c, 7); dome(g, c, 158, -50, 96); line(g, [[2, -158], [62, -176]], 7, '#7a3f2a'); });
HATS.galea = onHead((g) => { for (let k = 0; k < 9; k++) { const a = (200 + k * 17.5) * D2R; ell(g, Math.cos(a) * 128, -48 + Math.sin(a) * 138, 21, 30, k % 2 ? '#e0322e' : '#b51f26', 5, a + Math.PI / 2); } dome(g, '#d9a845', 172, -48, 102); for (const s of [-1, 1]) fa(g, [[s * 102, -50], [s * 110, 52], [s * 76, 66], [s * 82, -36]], '#c8953a', 6); line(g, qc([-102, -54], [0, -92], [102, -54]), 15, '#f2d27a'); line(g, qc([-102, -46], [0, -82], [102, -46]), 4, FC); });
HATS.norse = onHead((g) => { hatTop(g, [[-98, -52], ...qc([-98, -52], [-84, -168], [0, -222]), ...qc([0, -222], [84, -168], [98, -52]), ...qc([98, -52], [0, -86], [-98, -52])], '#8f9aa6'); line(g, qc([-98, -56], [0, -92], [98, -56]), 17, FC); line(g, qc([-98, -56], [0, -92], [98, -56]), 10, '#c9a24a'); line(g, [[0, -214], [0, -84]], 15, FC); line(g, [[0, -214], [0, -84]], 8, '#c9a24a'); fa(g, [[-11, -86], [11, -86], [8, -28], [-8, -28]], '#c9a24a', 5); });
HATS.eagle = onHead((g) => { for (let k = -4; k <= 4; k++) { const q = [[k * 16 - 11, -148], ...qc([k * 16 - 11, -148], [k * 30 - 20, -216], [k * 36, -268 + Math.abs(k) * 15]), ...qc([k * 36, -268 + Math.abs(k) * 15], [k * 30 + 18, -210], [k * 16 + 11, -148])]; fa(g, q, ['#2f9a7a', '#c8242c', '#f2c14e'][(k + 6) % 3], 5); } dome(g, '#b9783c', 184, -40, 110); for (let k = -3; k <= 3; k++) ell(g, k * 27, -86 - (9 - k * k) * 2.5, 15, 20, k % 2 ? '#d9a866' : '#f3e6c4', 4); fa(g, [[-40, -112], ...qc([-40, -112], [0, -150], [40, -112]), ...qc([40, -112], [26, -66], [0, -46]), ...qc([0, -46], [-26, -66], [-40, -112])], '#f2b733', 6); for (const s of [-1, 1]) { ell(g, s * 58, -128, 15, 15, '#fff', 5); ell(g, s * 55, -126, 6, 6, FC, 0); } });
HATS.plume = onHead((g, o) => { const c = o.hatCol ?? '#26304d'; fa(g, [[52, -138], ...qc([52, -138], [132, -240], [196, -196]), ...qc([196, -196], [206, -130], [70, -112])], '#f7f4ee', 6); line(g, qc([60, -126], [130, -180], [188, -182]), 4, '#b9b0a0'); hatTop(g, [[-104, -84], ...qc([-104, -84], [-132, -170], [-10, -168]), ...qc([-10, -168], [126, -166], [104, -84]), ...qc([104, -84], [0, -116], [-104, -84])], c); line(g, qc([-108, -78], [0, -110], [108, -78]), 21, FC); line(g, qc([-108, -78], [0, -110], [108, -78]), 13, mulc(c, 1.5)); });
HATS.phrygian = onHead((g) => { const q = [[-98, -50], ...qc([-98, -50], [-104, -176], [-8, -196]), ...qc([-8, -196], [96, -232], [122, -142]), ...qc([122, -142], [112, -112], [84, -128]), ...qc([84, -128], [102, -84], [98, -50]), ...qc([98, -50], [0, -84], [-98, -50])]; hatTop(g, q, '#d6282c'); line(g, qc([-98, -52], [0, -88], [98, -52]), 20, FC); line(g, qc([-98, -52], [0, -88], [98, -52]), 12, '#a81c22'); for (const [r, c] of [[24, '#d6282c'], [17, '#fff'], [9, '#2f5fc8']]) ell(g, -62, -106, r, r, c, r > 20 ? 5 : 0); });
HATS.bubble = onHead((g, o) => { ell(g, 0, 8, 138, 132, 'rgba(196,228,255,.22)', 20); ell(g, 0, 8, 138, 132, null, 11); g.beginPath(); g.ellipse(0, 8, 138, 132, 0, 0, 7); g.lineWidth = 12; g.strokeStyle = '#eef2f6'; g.stroke(); line(g, qc([-104, -30], [-84, -92], [-30, -108]), 15, 'rgba(255,255,255,.95)'); ell(g, -108, 2, 8, 12, 'rgba(255,255,255,.95)', 0); for (const s of [-1, 1]) fa(g, [[s * 128, -18], [s * 156, -14], [s * 156, 34], [s * 128, 36]], '#d3dae2', 6); });
Object.assign(HAIR_BEHIND, { bob: (g, cx, cy, o) => { const c = o.hair ?? '#1f1a1c', q = sup(cx, cy + 10, 124, 112, 2.4, 5); softShade(g, q, cx, cy, 130, c, mulc(c, 0.7)); inkRing(g, q, 8, 0.3, Math.PI * 0.5, FC); } }); HATS.bob = (g, cx, cy, o) => HATS.hair(g, cx, cy, o);

const stick = (g, x, y, a, b, w = 7, c = '#9a6a3a') => { line(g, [[x, y + b], [x, y - a]], w + 7, FC); line(g, [[x, y + b], [x, y - a]], w, c); };
PROPS.spear = (g, x, y) => { stick(g, x, y, 250, 170); fa(g, [[x - 17, y - 246], [x, y - 318], [x + 17, y - 246]], '#a9b0b8', 5); line(g, [[x - 11, y - 238], [x + 11, y - 226]], 6, '#e9dcc0'); };
PROPS.club = (g, x, y) => { fa(g, [[x - 9, y + 34], [x + 9, y + 34], ...qc([x + 9, y + 34], [x + 20, y - 60], [x + 34, y - 116]), ...qc([x + 34, y - 116], [x, y - 160], [x - 34, y - 116]), ...qc([x - 34, y - 116], [x - 20, y - 60], [x - 9, y + 34])], '#9a6a3a', 6); for (const [a, b] of [[-10, -108], [12, -92], [0, -126]]) ell(g, x + a, y + b, 6, 6, '#6a4426', 0); };
PROPS.torch = (g, x, y) => { stick(g, x, y, 60, 70, 11, '#7a4a28'); for (const [r, c, h] of [[34, '#ff6a1f', 100], [23, '#ffb02f', 74], [12, '#fff0a0', 46]]) { P(g, [[x - r, y - 74], ...qc([x - r, y - 74], [x - r * 0.9, y - 74 - h * 0.6], [x + 6, y - 74 - h]), ...qc([x + 6, y - 74 - h], [x + r * 1.1, y - 74 - h * 0.5], [x + r, y - 74]), ...qc([x + r, y - 74], [x, y - 46], [x - r, y - 74])]); fillLine(g, c, r > 30 ? 5 : 0, FC); } };
PROPS.wheat = (g, x, y) => { for (let k = -3; k <= 3; k++) { const q = qc([x + k * 3, y + 60], [x + k * 5, y - 40], [x + k * 21, y - 116 + Math.abs(k) * 7]); line(g, q, 9, FC); line(g, q, 4.5, '#d9a02f'); ell(g, x + k * 23, y - 130 + Math.abs(k) * 7, 10, 25, '#f2c14e', 4, k * 0.16); } line(g, [[x - 16, y + 8], [x + 16, y + 8]], 12, '#b5463a'); };
PROPS.sickle = (g, x, y) => { stick(g, x, y, 24, 34, 10); const q = [[x, y - 24], ...qc([x, y - 24], [x + 26, y - 130], [x + 110, y - 96]), ...qc([x + 110, y - 96], [x + 44, y - 92], [x + 12, y - 22])]; fa(g, q, '#b9a88a', 5); };
PROPS.gladius = (g, x, y) => { fa(g, [[x - 13, y - 22], [x + 13, y - 22], [x + 15, y - 150], [x, y - 182], [x - 15, y - 150]], '#d3dbe2', 5); line(g, [[x, y - 28], [x, y - 152]], 3, '#8f9aa6'); line(g, [[x - 28, y - 20], [x + 28, y - 20]], 17, FC); line(g, [[x - 28, y - 20], [x + 28, y - 20]], 9, '#d9a845'); line(g, [[x, y - 14], [x, y + 20]], 15, '#6a3f22'); ell(g, x, y + 26, 12, 12, '#d9a845', 4); };
PROPS.roundshield = (g, x, y) => { ell(g, x, y, 88, 88, '#c8402e', 7); for (const a of [0.25, 1.25]) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, 84, a * Math.PI, (a + 0.5) * Math.PI); g.closePath(); g.fillStyle = '#f3e6c4'; g.fill(); } ell(g, x, y, 88, 88, null, 7); ell(g, x, y, 24, 24, '#8f9aa6', 6); for (let k = 0; k < 8; k++) ell(g, x + Math.cos(k * 0.785) * 73, y + Math.sin(k * 0.785) * 73, 6, 6, '#8f9aa6', 3); };
PROPS.axe = (g, x, y) => { stick(g, x, y, 128, 74, 9); fa(g, [[x - 8, y - 128], [x + 12, y - 128], ...qc([x + 12, y - 128], [x + 52, y - 142], [x + 76, y - 168]), ...qc([x + 76, y - 168], [x + 98, y - 104], [x + 72, y - 46]), ...qc([x + 72, y - 46], [x + 46, y - 78], [x + 12, y - 88]), [x - 8, y - 88]], '#b4bec8', 6); };
PROPS.ulu = (g, x, y) => { stick(g, x, y, 150, 60, 11, '#8a5a32'); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) fa(g, [[x + s * 7, y - 142 + k * 26], [x + s * 36, y - 134 + k * 26], [x + s * 7, y - 122 + k * 26]], '#2a2a34', 3.5); };
PROPS.tricolor = (g, x, y) => { stick(g, x, y, 260, 150, 8); for (const [k, c] of [[0, '#2f4fb0'], [1, '#ffffff'], [2, '#d6282c']]) { const a = x + 6 + k * 58, w = (v) => 12 * Math.sin(v * 1.5); fa(g, [[a, y - 254 + w(k)], [a + 58, y - 254 + w(k + 1)], [a + 58, y - 142 + w(k + 1)], [a, y - 142 + w(k)]], c, 4); } };
PROPS.worldball = (g, x, y) => { const q = y - 52; ell(g, x, q, 56, 56, '#3a9ad0', 6); for (const [a, b, r, s] of [[-18, -18, 24, 17], [22, 6, 18, 24], [-14, 28, 17, 11]]) ell(g, x + a, q + b, r, s, '#6fb84e', 3.5, 0.5); ell(g, x, q, 56, 56, null, 6); g.beginPath(); g.arc(x, q, 68, 0.7, 3.9); g.lineWidth = 7; g.strokeStyle = '#d9a845'; g.stroke(); line(g, [[x - 20, y + 20], [x + 20, y + 20]], 12, '#8a5a32'); };
PROPS.charter = (g, x, y) => { fa(g, [[x - 62, y - 78], [x + 62, y - 78], [x + 58, y + 62], [x - 58, y + 62]], '#f3e2b0', 6); for (let k = 0; k < 7; k++) line(g, [[x - 46, y - 60 + k * 15], [x + 44 - (k * 17) % 30, y - 60 + k * 15]], 3.4, '#8a7048'); line(g, [[x, y + 60], [x, y + 86]], 8, '#3f7f4a'); ell(g, x, y + 104, 27, 27, '#3f8f4a', 6); ell(g, x, y + 104, 14, 14, '#68b86a', 3); };
PROPS.peacenews = (g, x, y) => { fa(g, [[x - 66, y - 112], [x + 66, y - 112], [x + 66, y + 22], [x - 66, y + 22]], '#fffaf0', 6); g.fillStyle = FC; g.font = 'bold 43px Georgia'; g.textAlign = 'center'; g.fillText('PEACE', x, y - 66); line(g, [[x - 54, y - 54], [x + 54, y - 54]], 4); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) line(g, [[x + s * 8, y - 40 + k * 14], [x + s * 54, y - 40 + k * 14]], 4, '#8a8278'); };
PROPS.watch = (g, x, y) => { line(g, qc([x, y + 4], [x - 40, y + 60], [x - 70, y + 20]), 4, '#d9a845'); ell(g, x, y - 34, 40, 40, '#d9a845', 6); ell(g, x, y - 34, 29, 29, '#fffdf4', 3); line(g, [[x, y - 34], [x, y - 54]], 5, FC); line(g, [[x, y - 34], [x + 14, y - 26]], 5, FC); ell(g, x, y - 80, 9, 8, '#d9a845', 4); };

/* ---- creatures: origin on the ground, about 780 units tall, t = phase of a 6 s loop ---- */
const wv = (t, k, o = 0) => Math.sin(Math.PI * 2 * (t * k + o)), fil = (g, c, w = 9) => fillLine(g, c, w, FC), blink = (t, n = 4) => (t * n) % 1 < 0.05;
const eyeOf = (g, x, y, r, t, look = 0, c = '#fff', n = 4) => { if (blink(t, n)) return line(g, [[x - r, y], [x + r, y]], 8, FC); ell(g, x, y, r, r * 1.12, c, 7); ell(g, x + r * (0.25 * wv(t, 1) + 0.35 * look), y + r * 0.1, r * 0.46, r * 0.5, FC, 0); ell(g, x + r * (0.25 * wv(t, 1) + 0.35 * look) - r * 0.14, y - r * 0.12, r * 0.14, r * 0.14, '#fff', 0); };
const CREATURES = {
  /** one of the first living cells: it swims on the spot, wags its tail and splits for a moment */
  first_life(g, t, look) { const sp = Math.max(0, wv(t, 1, -0.1)) ** 2, y = -390 + 46 * wv(t, 2), cell = (s, ph) => { g.save(); g.translate(s * sp * 175, y + s * sp * 36); g.rotate(0.14 * wv(t, 2, ph) + s * 0.1 * sp); g.scale(1 + 0.05 * wv(t, 4, ph), 1 - 0.05 * wv(t, 4, ph));
      const tail = [[0, 150]]; for (let i = 1; i <= 16; i++) tail.push([30 * wv(t, 9, -i * 0.09) * i / 9, 150 + i * 15]); line(g, tail, 21, FC); line(g, tail, 10, '#4fc99a'); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, q = a + 0.3 * wv(t, 12, k * 0.13); line(g, [[Math.cos(a) * 158, Math.sin(a) * 178], [Math.cos(q) * 206, Math.sin(q) * 228]], 9, FC); }
      const q = sup(0, 0, 164, 186, 2.2, 2.2); softShade(g, q, 0, 0, 180, '#7ef0b4', '#2fae84'); inkRing(g, q, 13, 0.35, Math.PI * 0.5, FC); ell(g, 20, 70, 62, 48, '#ffd24a', 7); ell(g, 30, 76, 24, 19, '#ff8a3a', 0); for (const [a, b, r] of [[-86, 62, 21], [-58, 118, 14], [92, 6, 14], [-106, -20, 11]]) ell(g, a, b, r, r, '#c8fff0', 5); ell(g, -74, -112, 34, 19, 'rgba(255,255,255,.75)', 0, -0.6);
      for (const k of [-1, 1]) eyeOf(g, k * 52, -44, 38, t, look, '#fff', 3); const o = Math.max(0, wv(t, 3, ph)); ell(g, 0, 16, 26, 7 + 15 * o, FC, 0); g.restore(); }; if (sp > 0.03) cell(-1, 0.5); cell(1, 0); },
  /** the great hunter of the first seas: lobes that ripple, two arms that grab */
  cambrian(g, t, look) { const y = -400 + 60 * wv(t, 1), dart = 60 * Math.max(0, wv(t, 2, 0.1)); g.save(); g.translate(dart - 20, y); g.rotate(-0.1 + 0.08 * wv(t, 1, 0.25)); const N = 9, px = (i) => 170 - i * 52, py = (i) => 14 * wv(t, 4, -i * 0.09), lobe = (i, s) => { const r = 0.45 * wv(t, 4, -i * 0.11 + (s < 0 ? 0.15 : 0)), L = 128 - Math.abs(i - 3) * 11; g.save(); g.translate(px(i), py(i)); g.scale(1, s); g.rotate(0.35 + r * 0.5); P(g, [[-34, 20], ...qc([-34, 20], [-70, 20 + L], [-14, 20 + L]), ...qc([-14, 20 + L], [40, 20 + L * 0.7], [34, 20])]); fil(g, s < 0 ? '#c8462f' : '#ff7a3f', 8); line(g, [[-6, 34], [-26, 6 + L]], 4, '#8a2a20'); g.restore(); };
    for (let i = N - 1; i >= 0; i--) lobe(i, -1); for (const s of [-1, 0, 1]) { g.save(); g.translate(px(N) + 20, py(N)); g.rotate(s * 0.55 + 0.25 * wv(t, 5)); P(g, [[10, -16], ...qc([10, -16], [-120, -60], [-168, 0]), ...qc([-168, 0], [-110, 46], [10, 16])]); fil(g, s ? '#ffb04a' : '#ff8f45', 8); g.restore(); } for (let i = N - 1; i >= 0; i--) lobe(i, 1);
    const b = []; for (let i = 0; i <= N; i++) b.push([px(i) + 30, py(i) - 74 + i * 4.5]); for (let i = N; i >= 0; i--) b.push([px(i) + 30, py(i) + 66 - i * 4]); P(g, b); fil(g, '#ff9550', 10); for (let i = 1; i < N; i++) line(g, qc([px(i) + 26, py(i) - 66 + i * 4], [px(i) + 2, py(i)], [px(i) + 26, py(i) + 58 - i * 4]), 6, '#c8462f');
    const gr = 0.55 * Math.max(0, wv(t, 3, 0.2)); for (const s of [-1, 1]) { g.save(); g.translate(286, 30); g.rotate(s * 0.22 + gr * s + 0.2); const q = []; for (let i = 0; i <= 8; i++) q.push([i * 21, 62 * Math.sin(i / 8 * 2.5) * (0.5 + gr)]); line(g, q, 42, FC); line(g, q, 27, s < 0 ? '#d9553a' : '#ffb04a'); q.forEach(([x, z], i) => i % 2 && line(g, [[x, z + 10], [x - 4, z + 42]], 9, FC)); g.restore(); }
    ell(g, 232, -4, 92, 80, '#ff9550', 10); for (const s of [-1, 1]) { const ex = 226 + s * 46, ez = -92 - 8 * wv(t, 3, s * 0.2); line(g, [[ex - s * 8, -58], [ex, ez]], 26, FC); line(g, [[ex - s * 8, -58], [ex, ez]], 14, '#ff9550'); eyeOf(g, ex, ez - 16, 41, t, look); } const m = Math.max(0, wv(t, 3, 0.2)); ell(g, 262, 26, 24, 9 + 17 * m, '#5a1420', 7); g.restore(); },
  /** a fish that does press-ups: out of the water, a look round, and a proud wag */
  landfall(g, t, look) { const u = (t * 2) % 1, up = smo(u < 0.5 ? u / 0.32 : (1 - u) / 0.34), h = up * 92, wag = wv(t, 5) * (0.3 + 0.7 * up); g.save(); g.translate(20, 0); g.scale(1.25, 1.25);
    const tail = qc([-120, -70 - h * 0.3], [-260, -56], [-330, -96 - 46 * wag]); line(g, tail, 104, FC); line(g, tail, 86, '#7fae62'); g.save(); g.translate(-326, -100 - 46 * wag); g.rotate(-0.3 * wag); P(g, [[20, -34], ...qc([20, -34], [-70, -120], [-112, -84]), ...qc([-112, -84], [-72, 0], [-106, 74]), ...qc([-106, 74], [-50, 78], [20, 34])]); fil(g, '#4f8a6a', 8); g.restore();
    const fin = (x, c, o) => { const k = [x + 52, -44 - h * 0.34], f = [x + 62 + 9 * o, -6]; for (const [w, q] of [[46, FC], [30, c]]) line(g, [[x, -66 - h * 0.7], k, f], w, q); for (let i = -2; i <= 2; i++) line(g, [[f[0] - 8, -8], [f[0] + 24 + i * 15, 2 - Math.abs(i) * 5]], 9, FC); }; fin(16, '#4f7a46', 0);
    const B = [[-170, -92 - h * 0.15], ...qc([-170, -92 - h * 0.15], [-40, -176 - h], [140, -150 - h]), ...qc([140, -150 - h], [176, -96 - h], [136, -58 - h]), ...qc([136, -58 - h], [-20, -16 - h * 0.45], [-170, -34])]; P(g, B); fil(g, '#7fae62', 10); clip(g, B, () => { ell(g, 0, -30 - h * 0.6, 190, 42, '#e6e2a8', 0, -h * 0.0016); for (let i = 0; i < 9; i++) ell(g, -130 + i * 32, -112 - h * (0.3 + i * 0.07) - (i % 2) * 20, 11, 8, '#4f7a46', 0); }); line(g, tail.slice(0, 4), 78, '#7fae62'); for (let i = 0; i < 4; i++) fa(g, [[-80 + i * 42, -126 - h * (0.45 + i * 0.1)], [-66 + i * 42, -168 - h * (0.45 + i * 0.1)], [-44 + i * 42, -130 - h * (0.5 + i * 0.1)]], '#4f8a6a', 6);
    g.save(); g.translate(128, -104 - h); g.rotate(-0.12 - 0.2 * up + 0.1 * wv(t, 3)); const gape = 0.28 * Math.max(0, wv(t, 2, 0.15)); g.save(); g.rotate(gape); P(g, [[-30, 4], ...qc([-30, 4], [90, 62], [186, 24]), [180, 4]]); fil(g, '#e6e2a8', 8); g.restore(); P(g, [[-52, -2], ...qc([-52, -2], [-30, -96], [60, -84]), ...qc([60, -84], [190, -54], [206, -6]), ...qc([206, -6], [200, 16], [150, 14]), [-20, 20]]); fil(g, '#7fae62', 10); ell(g, 178, -28, 6, 5, FC, 0); for (const k of [0, 1]) eyeOf(g, 34 + k * 54, -94 + k * 8, 30, t, look); g.restore(); fin(66, '#7fae62', 1); g.restore(); },
  /** the king: stomps, leans in and roars, and tries to clap with arms that are far too short */
  dinosaurs(g, t, look) { const ro = smo((wv(t, 1, -0.05) - 0.15) * 2.4), st = Math.abs(wv(t, 3)) * 18, skin = '#5f9a4a', dk = '#3f7236', be = '#e4dca0'; g.save(); g.translate(-46, 0); g.translate(2.4 * ro * wv(t, 90), 0); const leg = (x, o, c) => { const u = Math.max(0, wv(t, 3, o)) * 56, k = [x + 62, -176 - u * 0.5], a = [x - 4, -84 - u], f = [x + 22, -14 - u]; line(g, [[x, -300], k, a, f], 92, FC); line(g, [[x, -300], k], 74, c); line(g, [k, a], 46, c); line(g, [a, f], 38, c); P(g, sup(x + 56, -18 - u, 66, 21, 2.4, 4)); fil(g, c, 9); for (const i of [0, 1, 2]) fa(g, [[x + 76 + i * 15, -26 - u], [x + 98 + i * 15, -4 - u], [x + 70 + i * 15, -2 - u]], '#f3ecd0', 4); };
    const sw = 40 * wv(t, 2), tl = [[-60, -330 - st], ...qc([-60, -330 - st], [-260, -290], [-400, -400 - sw])]; for (let i = 0; i < tl.length; i++) ell(g, tl[i][0], tl[i][1], 82 - i * 4.9, 82 - i * 4.9, null, 14); for (let i = tl.length - 1; i >= 0; i--) ell(g, tl[i][0], tl[i][1], 82 - i * 4.9, 82 - i * 4.9, i % 4 === 2 ? dk : skin, 0); leg(-44, 0.5, dk);
    g.save(); g.translate(0, -st); g.rotate(-0.1 + 0.14 * ro); ell(g, 6, -350, 158, 118, skin, 11, -0.5); ell(g, 52, -318, 104, 76, be, 0, -0.62); for (const [a, b] of [[-88, -380], [-44, -424], [6, -452], [-20, -372]]) ell(g, a, b, 20, 13, dk, 0, -0.5);
    for (const s of [0, 1]) { const c = 20 * wv(t, 9, s * 0.5) * (1 - ro); for (const [w, q] of [[30, FC], [16, s ? skin : dk]]) line(g, [[138 - s * 24, -378 + s * 24], [176 - s * 22, -336 + s * 20 + c], [206 - s * 20, -366 + s * 20 + c]], w, q); } for (const [w, q] of [[168, FC], [146, skin]]) line(g, [[70, -430], [132, -548]], w, q);
    g.translate(140, -590); g.rotate(-0.06 - 0.3 * ro + 0.05 * wv(t, 2)); const op = 0.12 + 0.5 * ro; g.save(); g.translate(-10, 44); g.rotate(op); P(g, [[-40, -14], ...qc([-40, -14], [60, 66], [212, 26]), [214, -6]]); fil(g, skin, 10); P(g, [[20, -14], [206, -8], [196, 10], [30, 14]]); fil(g, '#b5343a', 5); for (let i = 0; i < 6; i++) fa(g, [[62 + i * 25, -6], [72 + i * 25, -36], [84 + i * 25, -6]], '#fffbe8', 4); g.restore();
    P(g, [[-96, 20], ...qc([-96, 20], [-104, -106], [10, -112]), ...qc([10, -112], [76, -92], [118, -66]), ...qc([118, -66], [246, -52], [240, 20]), ...qc([240, 20], [130, 50], [-20, 50])]); fil(g, skin, 11); for (let i = 0; i < 7; i++) fa(g, [[44 + i * 28, 32 - i * 1.5], [56 + i * 28, 68 - i * 3], [70 + i * 28, 30 - i * 1.5]], '#fffbe8', 4); ell(g, 208, -24, 9, 7, FC, 0); for (const k of [0, 1]) ell(g, -44 + k * 40, -96 - k * 9, 18, 12, dk, 0); eyeOf(g, 6, -52, 33, t, look, '#ffe98a'); eyeOf(g, 72, -46, 27, t, look, '#ffe98a'); line(g, [[-40, -102 + 12 * ro], [34, -78 + 14 * ro]], 15, FC); line(g, [[50, -76 + 14 * ro], [104, -82 + 8 * ro]], 15, FC);
    if (ro > 0.5) for (let i = -2; i <= 2; i++) { const a = 0.1 + i * 0.22; line(g, [[268 + Math.cos(a) * 20, 60 + Math.sin(a) * 90], [268 + Math.cos(a) * (70 + 20 * wv(t, 20)), 60 + Math.sin(a) * 190]], 9, '#fff'); } g.restore(); leg(40, 0, skin); g.restore(); },
  /** the small furry ones who outlive the giants: it watches the sky, hides its eyes, and peeks */
  asteroid(g, t, look) { const u = (t * 2) % 1, hide = smo((u - 0.34) / 0.08) * smo((0.8 - u) / 0.08), sh = (0.4 + hide) * 3 * wv(t, 80), fur = '#8a6244', li = '#e6cfae'; g.save(); g.translate(sh, 0); g.scale(1.22, 1.22 - 0.1 * hide); const tl = qc([-70, -40], [-250, -10], [-230, -190 + 30 * wv(t, 3)]); line(g, tl, 27, FC); line(g, tl, 15, '#d89a8a');
    for (const s of [-1, 1]) { ell(g, s * 74, -24, 56, 25, '#d89a8a', 8); for (const k of [-1, 0, 1]) line(g, [[s * 92 + k * 15, -14], [s * 104 + k * 15, -6]], 6, FC); } const q = sup(0, -170, 136, 168, 2.1, 2.8); softShade(g, q, 0, -170, 170, fur, mulc(fur, 0.7)); inkRing(g, q, 12, 0.35, Math.PI * 0.5, FC); ell(g, 0, -126, 84, 102, li, 0);
    g.save(); g.translate(0, -340); g.rotate(0.07 * wv(t, 1) * (1 - hide)); for (const s of [-1, 1]) { g.save(); g.translate(s * 104, -96 + 34 * hide); g.rotate(s * (0.2 + 0.5 * hide + 0.12 * Math.max(0, wv(t, 7, s * 0.2)))); ell(g, 0, -26, 54, 64, fur, 9); ell(g, 0, -20, 32, 40, '#eab0a0', 0); g.restore(); } const hd = sup(0, 0, 142, 118, 2.1, 2.1); softShade(g, hd, 0, 0, 150, fur, mulc(fur, 0.72)); inkRing(g, hd, 12, 0.35, Math.PI * 0.5, FC); ell(g, 0, 46, 82, 54, li, 0);
    for (const s of [-1, 1]) { ell(g, s * 54, -22, 42, 46, '#fff', 8); ell(g, s * 54 + 9 * look, -40, 21, 23, FC, 0); ell(g, s * 54 - 8 + 9 * look, -50, 8, 8, '#ffb84a', 0); for (const k of [-1, 0, 1]) line(g, [[s * 50, 42 + k * 10], [s * 150, 32 + k * 27 + 5 * wv(t, 20)]], 4, FC); } ell(g, 0, 24, 21, 16, '#e0707a', 7); ell(g, 0, 68, 16 + 4 * hide, 9 + 13 * (1 - hide), FC, 0); for (const s of [-1, 1]) fa(g, [[s * 1, 74], [s * 11, 74], [s * 10, 90], [s * 1, 90]], '#fff', 2.5); g.restore();
    for (const s of [-1, 1]) { const h = [s * (64 - 10 * hide), -212 - 158 * hide], k = [s * (142 + 12 * hide), -190 - 50 * hide]; for (const [w, c] of [[44, FC], [27, fur]]) line(g, qc([s * 104, -240], k, h), w, c); ell(g, h[0], h[1], 29, 25, '#eab0a0', 8); } g.restore(); },
  /** mammoth: rocks from foot to foot, swings its trunk and trumpets snow into the air */
  ice_age(g, t, look) { const s = wv(t, 2), fur = '#7a4a2c', dk = '#5a341f', tr = smo((wv(t, 1, -0.1) - 0.3) * 2.6); g.save(); g.scale(0.98, 0.98); g.translate(14 * s - 20, 0); const leg = (x, o, c) => { const u = Math.max(0, wv(t, 2, o)) * 32; line(g, [[x, -210], [x + 6, -40 - u]], 102, FC); line(g, [[x, -210], [x + 6, -40 - u]], 82, c); for (const k of [-1, 0, 1]) ell(g, x + 6 + k * 24, -14 - u, 12, 11, '#e6d8b8', 5); }; leg(-116, 0.5, dk); leg(70, 0, dk);
    const hang = (x0, x1, y, L, c, n, o) => { const q = [[x0, y - 70]]; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; q.push([x, y], [x + (x1 - x0) / n * 0.5 + 9 * wv(t, 2, i * 0.1 + o), y + L * (0.8 + 0.4 * ((i * 7) % 3) / 2)]); } q.push([x1, y - 70]); P(g, q); fil(g, c, 8); }; hang(-190, 150, -190, 78, dk, 9, 0); g.beginPath(); g.ellipse(-30, -340, 196, 172, -0.06, 0, 7); fil(g, fur, 12); for (let i = 0; i < 16; i++) { const a = -2.9 + i * 0.17, x = -30 + Math.cos(a) * 168, y = -340 + Math.sin(a) * 140; line(g, qc([x, y], [x - 8, y + 24], [x - 14 + 5 * wv(t, 2, i * 0.1), y + 48]), 7, dk); } leg(-64, 0, fur); leg(126, 0.5, fur); hang(-176, 120, -206, 54, fur, 8, 0.3); const tq = qc([-214, -350], [-262, -290], [-244 + 24 * wv(t, 4), -214]); line(g, tq, 27, FC); line(g, tq, 14, fur);
    g.save(); g.translate(150, -430); g.rotate(0.05 * s - 0.12 * tr); ell(g, 0, 0, 142, 146, fur, 12); ell(g, -6, -130, 84, 66, fur, 11); ell(g, -6, -112, 74, 52, fur, 0); for (let i = -3; i <= 3; i++) line(g, qc([i * 17, -188 + i * i * 2], [i * 22, -150], [i * 26 + 6 * wv(t, 3, i * 0.1), -104]), 8, dk); g.save(); g.translate(-104, -8); g.rotate(0.28 * wv(t, 3) + 0.15); ell(g, -30, 20, 48, 70, dk, 10); g.restore();
    const tx = 176 * tr, T = [[62, 30], [112, 90 - 90 * tr], [118 + tx * 0.6, 200 - 260 * tr], [80 + tx, 304 - 470 * tr + 16 * wv(t, 2)], [124 + tx * 1.1 + 30 * wv(t, 3) * (1 - tr), 352 - 560 * tr]]; const c = []; for (let i = 0; i < T.length - 1; i++) for (let k = 0; k < 6; k++) { const a = T[Math.max(0, i - 1)], b = T[i], d = T[i + 1], e = T[Math.min(T.length - 1, i + 2)], u = k / 6, f = (j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u ** 3); c.push([f(0), f(1)]); }
    c.forEach(([x, y], i) => ell(g, x, y, 50 - i * 1.15, 50 - i * 1.15, null, 13)); c.forEach(([x, y], i) => ell(g, x, y, 50 - i * 1.15, 50 - i * 1.15, i % 4 === 3 ? dk : fur, 0)); for (const [a, k] of [[30, 1], [104, 0.92]]) { const q = qc([a - 24, 84], [a - 10, 250 * k], [a + 130, 176 * k]); line(g, q, 48, FC); line(g, q, 31, '#fbf1d8'); } for (const k of [0, 1]) eyeOf(g, 14 + k * 74, -34, 29, t, look); for (const k of [0, 1]) line(g, [[-14 + k * 74, -84 + 6 * tr], [34 + k * 74, -78 - 8 * tr]], 15, dk); if (tr > 0.6) for (let i = 0; i < 9; i++) { const a = ((t * 9 + i * 0.37) % 1), d = -1.2 + i * 0.16; ell(g, 300 + tx * 0.2 + Math.cos(d) * a * 170, -210 + Math.sin(d) * a * 190 + 150 * a * a, 13 * (1 - a) + 4, 13 * (1 - a) + 4, '#fff', 5); } g.restore(); g.restore(); },
};
const smo = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const creature = (g, id, t, look = 0) => CREATURES[id](g, t, look);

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
