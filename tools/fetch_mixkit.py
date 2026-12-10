"""Grow the audio library from Mixkit (free licences: Stock Music Free License / Sound Effects Free License).
  python tools/fetch_mixkit.py [--music-per 14] [--sfx-per 12]
Every file goes to its own folder assets/audio/{music|sfx}_<slug>/<slug>.mp3; assets/audio/CATALOG.csv lists all of them
(kind, category, title, artist, id, source url, seconds). Files already in the library (same Mixkit id) are skipped.
"""
import os, re, sys, csv, html, time, subprocess, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'assets', 'audio'); CAT = os.path.join(A, 'CATALOG.csv')
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
arg = lambda k, d: int(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
MUSIC_PER, SFX_PER = arg('--music-per', 14), arg('--sfx-per', 12)

MUSIC = ['mood/playful', 'mood/quirky', 'mood/happy', 'mood/dramatic', 'mood/mysterious', 'mood/cinematic', 'mood/sad', 'mood/epic', 'mood/inspiring',
         'tag/funny', 'tag/classical', 'tag/jazz', 'tag/piano', 'tag/orchestral', 'tag/acoustic', 'tag/adventure', 'tag/suspense', 'tag/documentary', 'tag/comedy']
SKIP_MUSIC = re.compile(r'trap|hip.?hop|christmas|santa|seasonal|holiday|wedding|yoga|meditat|worship|jihad|shahada|reggae|r&b|\btype\b|\blil\b|party|acid|pills|'
                        r'playboi|waka|haiti|dirty|whoop|a\$\$|birthday|mommy|grandma|kiss|love|romantic|lovers|marry|cowgirl|bottle|prayer|carol|ho ho', re.I)
SFX = ['whoosh', 'swoosh', 'transition', 'impact', 'thud', 'pop', 'click', 'switch', 'bell', 'chime', 'cartoon', 'toy', 'boing', 'laugh', 'crowd', 'applause',
       'gasp', 'footsteps', 'door', 'glass', 'metal', 'wood', 'paper', 'typewriter', 'clock', 'coin', 'cash-register', 'explosion', 'cannon', 'horse', 'sword',
       'arrow', 'fire', 'rain', 'thunder', 'wind', 'water', 'splash', 'ship', 'train', 'car', 'engine', 'magic', 'sparkle', 'electricity', 'machine', 'steam',
       'bird', 'dog', 'scream', 'drum', 'trumpet', 'fanfare', 'crash', 'punch', 'slap', 'squeak', 'writing', 'camera', 'win', 'fail', 'alarm', 'knock']
SKIP_SFX = re.compile(r'gore|blood|zombie|monster|sexy|moan|vomit|fart|toilet', re.I)

def get(url):
    for k in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()
        except Exception as e:
            if getattr(e, 'code', 0) == 404: return None
            time.sleep(1 + k)
    return None
def cards(page):
    """(title, artist, url) for every free Mixkit item on a listing page (premium Envato items are skipped)."""
    out = []
    for blk in page.split('data-audio-player-preview-url-value="')[1:]:
        u = re.match(r'(https://assets\.mixkit\.co/[^"]+)"', blk)
        if not u: continue
        blk = blk[:4000]
        t = re.search(r'item-grid-card__title[^>]*>\s*([^<]+)<', blk)
        a = re.search(r'>\s*by\s*(?:<[^>]+>\s*)*([^<\n]+?)\s*<', blk)
        out.append((html.unescape(t.group(1).strip()) if t else '', html.unescape(a.group(1).strip()) if a else '', u.group(1)))
    return out
def slug(s): return re.sub(r'[^a-z0-9]+', '_', s.lower()).strip('_')[:40] or 'x'
def dur(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True)
    try: return round(float(r.stdout.strip()), 1)
    except ValueError: return ''

rows = list(csv.DictReader(open(CAT, encoding='utf-8'))) if os.path.exists(CAT) else []
have = {r['id'] for r in rows}
log = open(os.path.join(A, 'MUSIC_LOG.md'), encoding='utf-8').read() if os.path.exists(os.path.join(A, 'MUSIC_LOG.md')) else ''
for m in re.finditer(r'music/(\d+)/', log): have.add('m' + m.group(1))
for m in re.finditer(r'(\w+) (\d+)[,.]', log.split('IDs:')[-1] if 'IDs:' in log else ''): have.add('s' + m.group(2))
names = set(os.listdir(A))
new = 0
for kind, cats, per, skip, base in [('music', MUSIC, MUSIC_PER, SKIP_MUSIC, 'https://mixkit.co/free-stock-music/'), ('sfx', SFX, SFX_PER, SKIP_SFX, 'https://mixkit.co/free-sound-effects/')]:
    for c in cats:
        page = get(base + c + '/')
        if not page: print('  (no page)', kind, c); continue
        got = 0
        for title, artist, url in cards(page.decode('utf-8', 'replace')):
            if got >= per: break
            mid = re.search(r'/(\d+)/[^/]*\.mp3', url); mid = mid and mid.group(1)
            key = ('m' if kind == 'music' else 's') + str(mid)
            if not mid or key in have or skip.search(title): continue
            name = slug(title); folder = f'{kind}_{name}'
            if folder in names: folder = f'{kind}_{name}_{mid}'; name = f'{name}_{mid}'
            data = get(url)
            if not data: continue
            os.makedirs(os.path.join(A, folder)); p = os.path.join(A, folder, name + '.mp3'); open(p, 'wb').write(data)
            names.add(folder); have.add(key); got += 1; new += 1
            rows.append({'folder': folder, 'kind': kind, 'category': c.split('/')[-1], 'title': title, 'artist': artist, 'id': key, 'url': url, 'seconds': dur(p),
                         'licence': 'Mixkit Stock Music Free License' if kind == 'music' else 'Mixkit Sound Effects Free License'})
        print(f'  {kind:5s} {c:22s} +{got}')
        with open(CAT, 'w', newline='', encoding='utf-8') as f:
            w = csv.DictWriter(f, fieldnames=['folder', 'kind', 'category', 'title', 'artist', 'id', 'url', 'seconds', 'licence']); w.writeheader(); w.writerows(rows)
print(f'{new} new files; catalog: {CAT}')
