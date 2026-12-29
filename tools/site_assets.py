#!/usr/bin/env python3
"""Builds every image of the home page from the projects: python tools/site_assets.py [film|worlds|planet|made|cast ...]   (no argument = all, about a minute)
  film    assets/film/w<beat>.bin, p<beat>.bin   PER stills of a Short per beat, landscape and portrait (sizes as uint32, then the webp files), and .webp, the still used without motion
  worlds  assets/world/<slug>.mp4 and .webp      projects/site_worlds: a living 5 s loop per story and its first frame (tools/site_loops.mjs)
  planet  assets/planet.webp, chron*.webp        projects/site_planet, and the Chronicler who walks on it (tools/site_cast.mjs)
  people  cast.js                                the character code, their acting and the cast of the page (projects/site_worlds/people.js), drawn live
  made    assets/made/{sketch,set,full}.webp     one frame drawn, built and acted
  cast    assets/week/<slug>.jpg, assets/cast/<slug>.webp for videos of data/schedule.json that miss them"""
import json, os, struct, subprocess, sys, tempfile
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

R = Path(__file__).resolve().parent.parent; A = R / 'docs/assets'; what = set(sys.argv[1:]) or {'film', 'worlds', 'planet', 'made', 'people', 'cast'}
SHORT, PER = 'crown_jewels', 18
BEATS = [(0.3, 7.4), (15.8, 24.2), (30.6, 39.6), (41.2, 46.6), (51.2, 56.6), (57.0, 66.6)]   # seconds of the Short; keep in step with the beats of index.html
def webp(im, q): b = BytesIO(); im.save(b, 'WEBP', quality=q, method=5); return b.getvalue()
def put(p, im, q=74): p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(webp(im, q))
def wide(d, jobs, w=1920, h=1080, **env):   # renders into d
    j = Path(d) / 'jobs.json'; j.write_text(json.dumps(jobs)); subprocess.run(['node', 'tools/site_wide.mjs', d, str(j), str(w), str(h)], cwd=R, check=True, env={**os.environ, **env}, stdout=subprocess.DEVNULL)

with tempfile.TemporaryDirectory() as d:
    d = d.replace('\\', '/'); D = Path(d)
    if 'film' in what:
        fr = [[round((a + (b - a) * (i + .5) / PER) * 30) for i in range(PER)] for a, b in BEATS]; wide(d, {SHORT: sum(fr, [])}, 1280, 720); (A / 'film').mkdir(exist_ok=True)
        for b, l in enumerate(fr):
            for k, ims, q in (('w', [Image.open(D / f'{SHORT}_{f:04d}.jpg') for f in l], 54), ('p', [Image.open(R / f'projects/{SHORT}/frames/f{f:04d}.jpg').convert('RGB').resize((540, 960), Image.LANCZOS) for f in l], 54)):
                data = [webp(i, q) for i in ims]; (A / f'film/{k}{b}.bin').write_bytes(struct.pack(f'<{PER}I', *map(len, data)) + b''.join(data)); (A / f'film/{k}{b}.webp').write_bytes(data[PER // 2])
    if 'worlds' in what:
        subprocess.run(['node', 'tools/site_loops.mjs', d], cwd=R, check=True, env={'WORKERS': '4', 'CRF': '32', **os.environ}); (A / 'world').mkdir(exist_ok=True)
        for f in D.glob('*.mp4'): (A / f'world/{f.name}').write_bytes(f.read_bytes()); put(A / f'world/{f.stem}.webp', Image.open(D / f'{f.stem}.jpg'), 72)
    if 'made' in what:
        wide(d, {'berners_street': [1204], 'berners_street:empty': [1204]}); full, st = (Image.open(D / f'berners_street{e}_1204.jpg').convert('RGB').resize((1600, 900), Image.LANCZOS) for e in ('', '_empty'))
        g = np.asarray(st.convert('L').filter(ImageFilter.GaussianBlur(.7))).astype(float); bl = np.asarray(st.convert('L').filter(ImageFilter.GaussianBlur(7))).astype(float)
        k = np.clip(g / np.maximum(bl, 1), 0, 1) ** 3.2; tone = np.where(bl < 80, .84 + .16 * ((np.add.outer(np.arange(900), np.arange(1600)) // 3) % 3 > 0), 1)   # pencil: dark lines, hatched shadows
        rnd = np.random.default_rng(3).normal(1, .018, k.shape); paper, ink = np.array([250, 240, 214]), np.array([46, 58, 104]); m = np.clip(k * tone * rnd, 0, 1)[..., None]
        put(A / 'made/sketch.webp', Image.fromarray((ink + (paper - ink) * m).clip(0, 255).astype('uint8')), 66); put(A / 'made/set.webp', st); put(A / 'made/full.webp', full)
    if 'planet' in what:
        wide(d, {'site_planet': [0, 1]}, 2600, 2600, INK='5.5', WORKERS='1'); B, W = (np.asarray(Image.open(D / f'site_planet_000{i}.jpg').convert('RGB')).astype(float) for i in (0, 1))
        a = 1 - np.clip((W - B).mean(2) / 255, 0, 1); a[a < .05] = 0; a[a > .93] = 1; rgb = np.where(a[..., None] > .02, B / np.maximum(a[..., None], .02), 0).clip(0, 255)   # same picture on black and on white: the difference is the transparency
        put(A / 'planet.webp', Image.fromarray(np.dstack([rgb, a * 255]).astype('uint8'), 'RGBA').resize((2200, 2200), Image.LANCZOS), 80)
        subprocess.run(['node', 'tools/site_cast.mjs', d], cwd=R, check=True); box = (250, 500, 650, 1300); sheet = Image.new('RGBA', (10 * 260, 520))
        for i in range(10): sheet.paste(Image.open(D / f'chron{i}.png').crop(box).resize((260, 520), Image.LANCZOS), (i * 260, 0))
        put(A / 'chron.webp', sheet, 86); put(A / 'chron_wave.webp', Image.open(D / 'chron_wave.png').crop(box).resize((260, 520), Image.LANCZOS), 88)
if 'people' in what:
    rd = lambda p: (R / p).read_text('utf-8'); cut = lambda s: s[:s.index('export const CAST')] if 'export const CAST' in s else s
    body = '\n'.join([*(rd(f'characters/{n}.js') for n in ('rick', 'rick_ext', 'wardrobe')), cut(rd('projects/moon_hoax/moon_hoax_cast.js')), cut(rd('projects/clever_hans/clever_hans_cast.js')),
                      'const { play, ACT, walker, blend } = (() => {' + rd('engine/web/acting.js').replace('export ', '') + 'return { play, ACT, walker, blend }; })();'])
    out = '// Built by tools/site_assets.py people: do not edit. Character style from the open-source Ricks Clips Style Kit by @caesarscales (MIT)\n' + body.replace('export const', 'const') + '\n' + rd('projects/site_worlds/people.js')
    out = '\n'.join(l.strip() for l in out.split('\n') if l.strip() and not l.strip().startswith('//') or l.startswith('// Built')); (R / 'docs/cast.js').write_text(out, 'utf-8', newline='\n'); print('cast.js', len(out) // 1024, 'KB')
if 'cast' in what:
    for v in json.loads((R / 'docs/data/schedule.json').read_text('utf-8')):
        s = v['slug']; cover, cast = A / f'week/{s}.jpg', A / f'cast/{s}.webp'
        if not cover.exists(): Image.open(R / f'projects/{s}/Rendered/{s}.png').convert('RGB').resize((540, 960), Image.LANCZOS).save(cover, quality=84, optimize=True)
        if not cast.exists():
            im = Image.open(R / f'projects/{s}/work/cover_char.png').convert('RGBA'); im = im.crop(im.getbbox()); im.thumbnail((640, 640), Image.LANCZOS); im.save(cast, 'WEBP', quality=88, method=6)
for n in ('film', 'world', 'made'): print(n, sum(f.stat().st_size for f in (A / n).iterdir()) // 1024, 'KB')
