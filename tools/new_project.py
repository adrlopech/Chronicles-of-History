"""Start a new video: python tools/new_project.py <slug> [--from <earlier_slug>]
Creates projects/<slug>/ with:
  web/        engine runtime (index.html, lib/, toonbase.js, paint.js, motion.js); main.js and toon.js are BUILT by make_video.py
  src/world.js   this video's 3D sets (helpers available: see engine/parts/30_lib.js; materials M.* in engine/parts/10_mats.js)
  src/state.js   setSparks/worldState(W, f): applies worldAt(f) from story.js to the scene
  web/story.js   shots, cameras, lights, actors (cards), world state per frame
  <slug>_cast.js  new outfits/hats/props + CAST (design a NEW cast every video)
  video.json     name, voice, tighten, caption fixes, music, beds and SFX cues for tools/mix.py
  script.txt
--from copies an earlier video of OURS (src/, story.js, cast, video.json) as reference_* files to adapt: never the pack examples.
Then follow tools/make_video.py (voice -> audio -> write the files -> look -> finish).
"""
import sys, os, shutil, json
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
a = sys.argv[1:]
if not a: sys.exit(__doc__)
slug = a[0]; base = a[a.index('--from') + 1] if '--from' in a else None
p = os.path.join(root, 'projects', slug); w = os.path.join(p, 'web')
os.makedirs(w, exist_ok=False); os.makedirs(os.path.join(p, 'src')); os.makedirs(os.path.join(p, 'Raw'))
SKIP = {'main_template.js', 'roman.js'}   # storykit.js IS copied (shared helpers)          # pack example code stays out of our projects
for f in os.listdir(os.path.join(root, 'engine', 'web')):
    if f in SKIP: continue
    s = os.path.join(root, 'engine', 'web', f)
    (shutil.copytree if os.path.isdir(s) else shutil.copy)(s, os.path.join(w, f))
open(os.path.join(p, 'script.txt'), 'w').write('')
open(os.path.join(p, f'{slug}_cast.js'), 'w').write("// New outfits/hats/props for this video's cast (OUTFIT.x = ..., HATS.x = ..., PROPS.x = ...)\n\nexport const CAST = {};\n")
open(os.path.join(p, 'src', 'world.js'), 'w').write("// ---------- world: this video's sets ----------\n// add groups to `world`; helpers: box/tbox/add/cyl/sph/tube/sign/palm/windowPane/waterPlane...; materials: M.*\n")
open(os.path.join(p, 'src', 'state.js'), 'w').write('// ---------- per-frame world state ----------\nfunction worldState(W, f) {\n  waterU.t.value = f / 30;\n  runAnims(W, f);   // W.obj, W.rings, W.puffs, W.bolts + anim() callbacks (engine/parts/35_sets.js)\n}\n')
json.dump({"name": slug, "voice_id": "TX3LPaxmHKxFdv7VOQHJ", "tighten": {"thr": -52, "keep": 0.28}, "caption_fix": "",
           "music": [{"track": "music_NEW/NEW.mp3", "from": 0}], "beds": [], "cues": []}, open(os.path.join(p, 'video.json'), 'w'), indent=1)
if base:
    b = os.path.join(root, 'projects', base)
    for src, dst in [('src/world.js', 'src/reference_world.js'), ('src/state.js', 'src/reference_state.js'), ('web/story.js', 'web/reference_story.js'),
                     (f'{base}_cast.js', f'reference_{base}_cast.js'), ('video.json', 'reference_video.json')]:
        if os.path.exists(os.path.join(b, src)): shutil.copy(os.path.join(b, src), os.path.join(p, dst))
print('created', p, '(reference: ' + base + ')' if base else '')
print('music: pick a NEW track (check assets/audio/MUSIC_LOG.md), SFX library is in assets/audio/sfx_*')
