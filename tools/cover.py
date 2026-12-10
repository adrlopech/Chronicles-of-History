"""Eye-catching vertical cover (1080x1920) for YouTube Shorts and TikTok.
1) node tools/cover_chars.mjs <slug>   draws the hero characters with the project's own toon.js -> work/cover_char.png
2) python tools/cover.py <slug>        composes: blurred set frame + colour sunburst + sticker-outlined hero + tilted title banner + year stamp
Settings: "cover" in projects/<slug>/video.json {bg, theme, top, big, sub, badge, chars, video, hero_w?, hero_y?}.
Writes projects/<slug>/Rendered/<video>.png (scripts/upload.py sets it as the thumbnail). Text stays out of TikTok's bottom 25 % and right-side buttons."""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops

ROOT = Path(__file__).resolve().parent.parent
FONT = str(ROOT / 'tools' / 'fonts' / 'LilitaOne.ttf')
W, H = 1080, 1920
slug = sys.argv[1]; P = ROOT / 'projects' / slug
cfg = json.loads((P / 'video.json').read_text(encoding='utf-8'))['cover']
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
theme = hexrgb(cfg.get('theme', '#e8443a'))

# 1. background: the set, blurred and darkened, tinted to the theme
bg = Image.open(P / 'frames' / f"f{cfg['bg']:04d}.jpg").convert('RGB').resize((W, H)).filter(ImageFilter.GaussianBlur(9))
bg = ImageEnhance.Brightness(ImageEnhance.Color(bg).enhance(1.3)).enhance(0.55)
bg = Image.blend(bg, Image.new('RGB', (W, H), tuple(int(c * 0.45) for c in theme)), 0.35)
# 2. sunburst + glow behind the hero
cx, cy = W // 2, int(H * 0.52)
rays = Image.new('L', (W, H), 0); rd = ImageDraw.Draw(rays); n = 22
for i in range(n):
    a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 0.5) / n
    rd.polygon([(cx, cy), (cx + 2400 * math.cos(a0), cy + 2400 * math.sin(a0)), (cx + 2400 * math.cos(a1), cy + 2400 * math.sin(a1))], fill=95)
glow = Image.new('L', (W, H), 0); ImageDraw.Draw(glow).ellipse((cx - 520, cy - 520, cx + 520, cy + 520), fill=200); glow = glow.filter(ImageFilter.GaussianBlur(150))
bg = Image.composite(Image.new('RGB', (W, H), theme), bg, rays.filter(ImageFilter.GaussianBlur(2)))
bg = Image.composite(Image.new('RGB', (W, H), tuple(min(255, c + 90) for c in theme)), bg, glow)
# vignette
vig = Image.new('L', (W, H), 0); ImageDraw.Draw(vig).ellipse((-250, -150, W + 250, H + 150), fill=255); vig = ImageChops.invert(vig.filter(ImageFilter.GaussianBlur(160)))
bg = Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), bg, vig.point(lambda v: v * 0.85))

# 3. hero with a sticker outline (white + ink) and a drop shadow
ch = Image.open(P / 'work' / 'cover_char.png').convert('RGBA'); ch = ch.crop(ch.getbbox())
bx = cfg.get('box', [0, 0, 1, cfg.get('crop', 0.6)])  # waist-up by default: the face leads
ch = ch.crop((int(ch.width * bx[0]), int(ch.height * bx[1]), int(ch.width * bx[2]), int(ch.height * bx[3])))
k = min(cfg.get('hero_w', 1060) / ch.width, cfg.get('hero_h', 1300) / ch.height); ch = ch.resize((int(ch.width * k), int(ch.height * k)), Image.LANCZOS)
a = ch.split()[3]; pad = 40
A = Image.new('L', (ch.width + 2 * pad, ch.height + 2 * pad), 0); A.paste(a, (pad, pad))
white = A.filter(ImageFilter.MaxFilter(25)); ink = white.filter(ImageFilter.MaxFilter(9))
sticker = Image.new('RGBA', A.size, (0, 0, 0, 0))
sticker.paste((20, 14, 24, 255), (0, 0), ink); sticker.paste((255, 255, 255, 255), (0, 0), white); sticker.alpha_composite(ch, (pad, pad))
hx = (W - sticker.width) // 2 + cfg.get('hero_x', 0); hy = H - sticker.height + pad + 30  # the cut edge sits below the frame
shadow = Image.new('RGBA', sticker.size, (0, 0, 0, 0)); shadow.putalpha(ink.point(lambda v: v * 0.55)); shadow = shadow.filter(ImageFilter.GaussianBlur(18))
img = bg.convert('RGBA')
for lay, (ox, oy) in ((shadow, (hx + 18, hy + 26)), (sticker, (hx, hy))):  # paste allows off-canvas offsets
    L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L.paste(lay, (ox, oy)); img.alpha_composite(L)

# 4. title: small line, then a tilted colour banner with the big words, then a sub line
d = ImageDraw.Draw(img)
def fit(text, size, maxw):
    while True:
        f = ImageFont.truetype(FONT, size)
        if d.textlength(text, font=f) <= maxw or size < 40: return f
        size -= 4
def outlined(layer, xy, text, f, fill, stroke=12):
    dd = ImageDraw.Draw(layer); x, y = xy
    dd.text((x + 7, y + 9), text, font=f, fill=(0, 0, 0, 200), stroke_width=stroke + 2, stroke_fill=(0, 0, 0, 200))
    dd.text((x, y), text, font=f, fill=fill, stroke_width=stroke, stroke_fill=(17, 12, 20, 255))
y = 120
f1 = fit(cfg['top'], 92, 900); w1 = d.textlength(cfg['top'], font=f1); outlined(img, ((W - w1) / 2, y), cfg['top'], f1, (255, 255, 255, 255), 10); y += int(f1.size * 1.15)
# banner
fb = fit(cfg['big'], 190, 900); tw = d.textlength(cfg['big'], font=fb); bh = int(fb.size * 1.25); bw = int(tw + 90)
ban = Image.new('RGBA', (bw + 60, bh + 60), (0, 0, 0, 0)); bd = ImageDraw.Draw(ban)
bd.rounded_rectangle((38, 42, bw + 38, bh + 42), 26, fill=(0, 0, 0, 170))
bd.rounded_rectangle((30, 30, bw + 30, bh + 30), 26, fill=theme + (255,), outline=(17, 12, 20, 255), width=10)
outlined(ban, (30 + (bw - tw) / 2, 30 + (bh - fb.size * 1.12) / 2), cfg['big'], fb, (255, 228, 64, 255), 12)
ban = ban.rotate(4, expand=True, resample=Image.BICUBIC); img.alpha_composite(ban, ((W - ban.width) // 2, y - 20)); y += ban.height - 30
if cfg.get('sub'):
    f3 = fit(cfg['sub'], 70, 920); w3 = d.textlength(cfg['sub'], font=f3); outlined(img, ((W - w3) / 2, y), cfg['sub'], f3, (255, 255, 255, 255), 9)
# 5. year stamp
if cfg.get('badge'):
    s = 230; st = Image.new('RGBA', (s + 40, s + 40), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
    pts = [(s / 2 + 20 + (s / 2 if k % 2 == 0 else s / 2.6) * math.cos(math.pi * k / 12), s / 2 + 20 + (s / 2 if k % 2 == 0 else s / 2.6) * math.sin(math.pi * k / 12)) for k in range(24)]
    sd.polygon([(x + 6, y2 + 8) for x, y2 in pts], fill=(0, 0, 0, 170)); sd.polygon(pts, fill=(255, 228, 64, 255), outline=(17, 12, 20, 255), width=8)
    fy = ImageFont.truetype(FONT, 78); tw = sd.textlength(cfg['badge'], font=fy); sd.text(((s + 40 - tw) / 2, (s + 40) / 2 - 50), cfg['badge'], font=fy, fill=(17, 12, 20, 255))
    st = st.rotate(-12, expand=True, resample=Image.BICUBIC); img.alpha_composite(st, (-10 if cfg.get('badge_left') else W - st.width + 10, int(H * cfg.get('badge_y', 0.36))))
out = P / 'Rendered' / (cfg['video'] + '.png'); img.convert('RGB').save(out, optimize=True)
print(out, round(out.stat().st_size / 1e6, 2), 'MB')
