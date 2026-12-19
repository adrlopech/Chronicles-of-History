"""Variety for covers: picks a pose and a palette per video so that no two covers of the same publishing week share either.
The choice is stored in data/cover_log.json ({slug: {week, pose, palette}}) and reused on re-runs (delete the entry to re-pick).
Week = "cover".week in video.json (the Monday of the publishing week, e.g. "2026-12-21"); without it, the Monday of the current week.
Usage: python tools/cover_pick.py <slug>   -> prints the JSON of the choice (cover_chars.mjs and cover.py call it)."""
import json, sys, hashlib, datetime
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
LOG = ROOT / 'data' / 'cover_log.json'

# poses: arms, face, tilt (degrees, + = leans right), side of the frame (-1 left, 0 centre, 1 right), mirror
POSES = {  # crop = how much of the body shows (0.45 face close-up, 0.6 waist, 0.8 knees)
    'point':    {'R': 'point', 'L': 'hip', 'expr': 'smugsmile', 'rot': -4, 'side': -1, 'flip': False, 'crop': 0.62},
    'crossed':  {'R': 'cross', 'L': 'cross', 'expr': 'stern', 'rot': 0, 'side': 0, 'flip': False, 'crop': 0.58},
    'gasp':     {'R': 'mouth', 'L': 'hang', 'expr': 'shock', 'rot': 10, 'side': -1, 'flip': False, 'crop': 0.48},
    'think':    {'R': 'chin', 'L': 'hip', 'expr': 'think', 'rot': -7, 'side': 1, 'flip': True, 'crop': 0.6},
    'wave':     {'R': 'wave', 'L': 'hip', 'expr': 'beam', 'rot': 6, 'side': -1, 'flip': False, 'crop': 0.8},
    'thumbs':   {'R': 'thumb', 'L': 'thumb', 'expr': 'grin', 'rot': -5, 'side': 0, 'flip': False, 'crop': 0.66},
    'both':     {'R': 'point', 'L': 'point', 'expr': 'laugh', 'rot': 3, 'side': 0, 'flip': False, 'crop': 0.7},
    'shrug':    {'R': 'holdUp', 'L': 'holdUp', 'expr': 'nervous', 'rot': -10, 'side': 1, 'flip': False, 'crop': 0.62},
    'sly':      {'R': 'chin', 'L': 'point', 'expr': 'sly', 'rot': 12, 'side': 1, 'flip': True, 'crop': 0.5},
}
# palettes: theme (sunburst + banner), banner text, top/sub text
PALETTES = {
    'gold':    {'theme': '#e5c158', 'big': '#fff7d6', 'line': '#ffffff'},
    'red':     {'theme': '#d8343a', 'big': '#ffe440', 'line': '#ffffff'},
    'blue':    {'theme': '#2f7fd8', 'big': '#ffe440', 'line': '#ffffff'},
    'green':   {'theme': '#2f9e56', 'big': '#ffe440', 'line': '#ffffff'},
    'purple':  {'theme': '#8a4fd0', 'big': '#ffe440', 'line': '#ffffff'},
    'orange':  {'theme': '#ef7d22', 'big': '#ffffff', 'line': '#ffe8a0'},
    'teal':    {'theme': '#1fa6a0', 'big': '#ffe440', 'line': '#ffffff'},
    'pink':    {'theme': '#e0508e', 'big': '#ffffff', 'line': '#ffe8f0'},
    'navy':    {'theme': '#2c3f8f', 'big': '#ffd23a', 'line': '#ffffff'},
    'crimson': {'theme': '#9a1f3a', 'big': '#ffd23a', 'line': '#ffffff'},
}

def monday(d): return (d - datetime.timedelta(days=d.weekday())).isoformat()

def pick(slug, cfg):
    log = json.loads(LOG.read_text(encoding='utf-8')) if LOG.exists() else {}
    week = cfg.get('week') or monday(datetime.date.today())
    e = log.get(slug)
    if e and e.get('week') == week and e.get('pose') in POSES and e.get('palette') in PALETTES: return e
    others = [v for k, v in log.items() if k != slug and v.get('week') == week]
    seed = int(hashlib.md5(slug.encode()).hexdigest(), 16)
    def choose(names, used, forced):
        if forced in names: return forced
        order = names[seed % len(names):] + names[:seed % len(names)]
        return next((n for n in order if n not in used), order[0])
    pose = choose(list(POSES), {o['pose'] for o in others}, cfg.get('pose'))
    pal = choose(list(PALETTES), {o['palette'] for o in others}, cfg.get('palette'))
    log[slug] = {'week': week, 'pose': pose, 'palette': pal}
    LOG.parent.mkdir(exist_ok=True); LOG.write_text(json.dumps(log, indent=1), encoding='utf-8')
    return log[slug]

def choice(slug):
    cfg = json.loads((ROOT / 'projects' / slug / 'video.json').read_text(encoding='utf-8-sig'))['cover']
    e = pick(slug, cfg)
    return {**e, 'poseDef': POSES[e['pose']], 'paletteDef': PALETTES[e['palette']]}

if __name__ == '__main__': print(json.dumps(choice(sys.argv[1])))
