"""One command for the mechanical part of a video (run it from PowerShell, not Git Bash: Edge must launch from a normal console).

  python tools/make_video.py <slug> [steps] [--yes] [--frames 24,300,900]

Steps run in this order. Shortcuts:  audio = tighten timing captions   look = build stills   finish = build render qa mix final
Typical video:  voice -> voice --yes -> audio -> (write src/world.js, src/state.js, web/story.js with the printed word frames) -> look -> fix -> finish
  voice     ElevenLabs take from script.txt (prints the cost; spends credits only with --yes: ONE take per video, operator OK first)
  tighten   Raw/voice.mp3 -> Raw/voice_tight.wav            (video.json "tighten": {"thr": -52, "keep": 0.28})
  timing    Whisper word times -> work/words.json; prints the last word end and the TOTAL frames to put in story.js
  captions  work/words.json -> captions.ass                 (video.json "caption_fix")
  build     web/toon.js (cast) + web/main.js (engine/parts + src/world.js + src/state.js), syntax check
  stills    one frame from the middle of every shot (or --frames) -> stills/vN/ + stills/sheet_vN.jpg (check it BEFORE render)
  check     scene check: props through props, heads cut or hidden, subject blocked (tools/scene_check.mjs)
  render    every frame on the GPU -> frames/              (add --resume to keep frames already rendered)
  qa        silent preview + tools/study/qa_motion.py (must print RESULT: PASS)
  mix       tools/mix.py -> work/mix_raw.wav               (video.json "music", "beds", "cues")
  final     master to -14 LUFS / -2 dBTP, encode with glow + captions -> Rendered/<name>.mp4 (never overwrites: _v2, _v3...)

Examples:  python tools/make_video.py my_video voice            (shows the cost)
           python tools/make_video.py my_video voice --yes      (after the OK)
           python tools/make_video.py my_video audio            (tighten + Whisper + captions)
           python tools/make_video.py my_video look             (build + contact sheet)
           python tools/make_video.py my_video finish           (render, QA, mix, MP4)
           python tools/make_video.py my_video stills --frames 120,480
           python tools/make_video.py my_video mix final        (re-mix only)
"""
import math, sys, os, re, json, subprocess, shutil, glob, time, tempfile
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = os.path.join(ROOT, 'tools'); PARTS = os.path.join(ROOT, 'engine', 'parts')
PY = os.path.join(ROOT, '.venv', 'Scripts', 'python.exe') if os.name == 'nt' else os.path.join(ROOT, '.venv', 'bin', 'python')
if not os.path.exists(PY): PY = sys.executable
for d in (os.path.expanduser(r'~\tools\nodejs'), os.path.expanduser(r'~\tools\ffmpeg\bin')):   # portable installs on the render PC (~\tools)
    if os.path.isdir(d) and d not in os.environ['PATH']: os.environ['PATH'] = d + os.pathsep + os.environ['PATH']
STEPS = ['voice', 'tighten', 'timing', 'captions', 'build', 'stills', 'check', 'render', 'qa', 'mix', 'final']

def run(cmd, cwd=None, check=True):
    print('  $', ' '.join(str(c) for c in cmd)); r = subprocess.run([str(c) for c in cmd], cwd=cwd)
    if check and r.returncode: sys.exit(f'step failed (exit {r.returncode})')
    return r
def out(cmd, cwd=None): return subprocess.run([str(c) for c in cmd], cwd=cwd, capture_output=True, text=True, errors='replace')
def tempo_of(P):
    try: return float(json.load(open(os.path.join(P, 'video.json'), encoding='utf-8')).get('tempo', 1))
    except Exception: return 1.0
def total_of(P):   # output frames (story TOTAL stretched by the tempo)
    m = re.search(r'TOTAL\s*=\s*(\d+)', open(os.path.join(P, 'web', 'story.js'), encoding='utf-8').read()); return math.ceil(int(m.group(1)) / tempo_of(P))
def out_frame(P, f): return int(round(int(f) / tempo_of(P)))   # story frame -> output frame
def next_dir(base, prefix):
    n = 1
    while os.path.exists(os.path.join(base, f'{prefix}{n}')): n += 1
    return n

def step_voice(P, cfg, a):
    cmd = [PY, os.path.join(TOOLS, 'tts.py'), 'script.txt', 'Raw/voice.mp3', '--voice', cfg['voice_id']]
    if os.path.exists(os.path.join(P, 'Raw', 'voice.mp3')) and '--yes' in a: sys.exit('Raw/voice.mp3 already exists: one take per video. Delete it yourself only if the operator asked for a new take.')
    if '--force-script' not in a:   # RULEBOOK 68: no voice is paid for a script that fails the gate
        r = subprocess.run([PY, os.path.join(TOOLS, 'script_check.py'), os.path.basename(os.path.normpath(P))], stdin=subprocess.DEVNULL)
        if r.returncode: sys.exit('script_check did NOT pass: fix script.txt first (RULEBOOK 65-68)')
    os.makedirs(os.path.join(P, 'Raw'), exist_ok=True)
    run(cmd + (['--yes'] if '--yes' in a else []), cwd=P, check=False)
    if '--yes' not in a: print('\n  Voice NOT generated. Tell the operator the cost above, wait for the OK, then re-run with: voice --yes'); sys.exit(0)

def step_tighten(P, cfg, a):
    t = cfg.get('tighten', {}); cmd = [PY, os.path.join(TOOLS, 'tighten_voice.py'), 'Raw/voice.mp3', 'Raw/voice_tight.wav']
    for k in ('thr', 'keep', 'speed'):
        if k in t: cmd += [f'--{k}', t[k]]
    run(cmd, cwd=P)
    if t.get('cut'):   # video.json tighten.cut: [[a, b]] seconds of the tightened voice taken out (whole sentences, silence on both sides)
        import soundfile as sf, numpy as np
        f = os.path.join(P, 'Raw', 'voice_tight.wav'); y, sr = sf.read(f)
        for x, z in sorted(t['cut'], reverse=True): y = np.concatenate([y[:int(x * sr)], y[int(z * sr):]])
        sf.write(f, y, sr)

def step_timing(P, cfg, a):
    run([PY, os.path.join(TOOLS, 'timing.py'), 'Raw/voice_tight.wav', 'script.txt', '--out', 'work'], cwd=P)
    run([PY, os.path.join(TOOLS, 'align_words.py'), P])   # script spelling on the measured times
    w = json.load(open(os.path.join(P, 'work', 'words.json'), encoding='utf-8'))
    end = w[-1]['e']; total = int(round((end + 0.3) * 30))
    print(f'\n  {len(w)} words, last word ends {end:.2f} s -> TOTAL = {total} frames ({total / 30:.1f} s; floor for uploads is 61 s)')
    print('  word start frames: ' + ' '.join(f"{x['w']}@{int(x['s'] * 30)}" for x in w))

def step_captions(P, cfg, a):
    src, t = 'work/words.json', tempo_of(P)
    if t != 1:   # captions follow the stretched voice
        w = json.load(open(os.path.join(P, src), encoding='utf-8'))
        for x in w: x['s'] /= t; x['e'] /= t
        src = 'work/words_tempo.json'; json.dump(w, open(os.path.join(P, src), 'w', encoding='utf-8'))
    cmd = [PY, os.path.join(TOOLS, 'captions.py'), src, 'captions.ass']
    if cfg.get('caption_fix'): cmd += ['--fix', cfg['caption_fix']]
    run(cmd, cwd=P)
    run([PY, os.path.join(TOOLS, 'check_captions.py'), P])
    if not os.path.isdir(os.path.join(P, 'fonts')): shutil.copytree(os.path.join(TOOLS, 'fonts'), os.path.join(P, 'fonts'))

def step_build(P, cfg, a):
    run([PY, os.path.join(TOOLS, 'build_toon.py'), P])
    run([PY, os.path.join(TOOLS, 'mouth.py'), P])   # web/mouth.js from the existing take (no voice is generated)
    wj = os.path.join(P, 'work', 'words.json')   # web/words.js: [word, start frame, end frame] so cuts land on the real sentence starts
    W_ = json.load(open(wj, encoding='utf-8')) if os.path.exists(wj) else []
    open(os.path.join(P, 'web', 'words.js'), 'w', encoding='utf-8').write('export const WORDS = ' + json.dumps([[w['w'], round(w['s'] * 30, 1), round(w['e'] * 30, 1)] for w in W_]) + ';\n')
    shutil.copy(os.path.join(ROOT, 'engine', 'web', 'storykit.js'), os.path.join(P, 'web', 'storykit.js'))
    shutil.copy(os.path.join(ROOT, 'engine', 'web', 'acting.js'), os.path.join(P, 'web', 'acting.js'))
    pieces = [os.path.join(PARTS, '00_head.js'), os.path.join(PARTS, '08_look.js'), os.path.join(PARTS, '10_mats.js'), os.path.join(PARTS, '20_core.js'), os.path.join(PARTS, '30_lib.js'), os.path.join(PARTS, '35_sets.js'), os.path.join(PARTS, '35_life.js'), os.path.join(PARTS, '36_map.js'), os.path.join(PARTS, '37_scenes.js'), os.path.join(PARTS, '38_scenes2.js'),
              os.path.join(P, 'src', 'world.js'), *sorted(glob.glob(os.path.join(P, 'src', 'world_*.js'))), os.path.join(PARTS, '40_post.js'), os.path.join(P, 'src', 'state.js'), os.path.join(PARTS, '50_tail.js'), os.path.join(PARTS, '55_check.js')]
    js = ''.join(open(f, encoding='utf-8').read().rstrip('\n') + '\n' for f in pieces)
    js = js.replace('__TEMPO__', repr(float(cfg.get('tempo', 1))))   # video.json "tempo": 0.75 = 25% slower
    open(os.path.join(P, 'web', 'main.js'), 'w', encoding='utf-8').write(js)
    for f in ('main.js', 'story.js'):
        r = subprocess.run(['node', '--input-type=module', '--check'], input=open(os.path.join(P, 'web', f), encoding='utf-8').read(), capture_output=True, text=True, encoding='utf-8', timeout=60)
        if r.returncode: sys.exit(f'syntax error in web/{f}:\n{r.stderr[-1500:]}')
    print(f'  web/main.js built ({js.count(chr(10))} lines), syntax OK')

def shot_mids(P):
    s = open(os.path.join(P, 'web', 'story.js'), encoding='utf-8').read()
    return sorted({(int(x) + int(y)) // 2 for x, y in re.findall(r"\ba:\s*(\d+),\s*b:\s*(\d+)", s)})

def step_stills(P, cfg, a):
    frames = a[a.index('--frames') + 1] if '--frames' in a else ','.join(map(str, shot_mids(P)))
    frames = ','.join(str(out_frame(P, x)) for x in frames.split(','))   # given in story frames (as in story.js)
    n = next_dir(os.path.join(P, 'stills'), 'v'); d = os.path.join('stills', f'v{n}')
    r = out(['node', os.path.join(TOOLS, 'stills.mjs'), d, frames], cwd=P); print(r.stdout[-2000:], r.stderr[-1500:])
    if 'PAGE ERROR' in r.stdout or 'ERR ' in r.stdout or r.returncode: sys.exit('the page threw an error (see above)')
    cols = 6 if frames.count(',') > 12 else 5
    run([PY, os.path.join(TOOLS, 'sheet.py'), d, os.path.join('stills', f'sheet_v{n}.jpg'), cols], cwd=P)
    print(f'  look at stills/sheet_v{n}.jpg before the full render (one sheet, fix everything at once)')

def step_render(P, cfg, a):
    total = total_of(P); t = time.time(); env = dict(os.environ)
    if '--resume' in a: env['RESUME'] = '1'
    elif os.path.isdir(os.path.join(P, 'frames')): shutil.rmtree(os.path.join(P, 'frames'))
    r = subprocess.run(['node', os.path.join(TOOLS, 'render_pc.mjs'), 'frames', f'0-{total - 1}'], cwd=P, env=env)
    if r.returncode: sys.exit('render failed')
    print(f'  {total} frames in {time.time() - t:.0f} s')

def encode_parts(P, vf, enc, dst, parts):
    """frames/ -> dst (video only): JPEG reading and filters are single-threaded in ffmpeg, so `parts` stretches run at once and are joined without re-encoding.
    vf may hold {t}: the start second of the stretch (captions need the real clock)"""
    n = 0
    while os.path.exists(os.path.join(P, 'frames', f'f{n:04d}.jpg')): n += 1
    if not n: sys.exit('no frames to encode: run render first')
    cuts = [n * i // parts for i in range(parts + 1)]; tmp = tempfile.mkdtemp(prefix='parts_', dir=os.path.join(P, 'work'))
    def one(i):
        return subprocess.run([str(x) for x in ['ffmpeg', '-y', '-v', 'error', '-framerate', 30, '-start_number', cuts[i], '-i', 'frames/f%04d.jpg', '-filter_complex', vf.replace('{t}', f'{cuts[i] / 30:.6f}'), '-map', '[v]',
                               '-frames:v', cuts[i + 1] - cuts[i], *enc, os.path.join(tmp, f'{i}.mp4')]], cwd=P, capture_output=True, text=True, errors='replace')
    try:
        with ThreadPoolExecutor(parts) as ex: rs = list(ex.map(one, range(parts)))
        bad = next((r.stderr[-800:] for r in rs if r.returncode), None)
        if bad is None:
            open(os.path.join(tmp, 'list.txt'), 'w').write(''.join(f"file '{i}.mp4'\n" for i in range(parts)))
            r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', os.path.join(tmp, 'list.txt'), '-c', 'copy', os.path.join(P, dst)], capture_output=True, text=True, errors='replace')
            if r.returncode: bad = r.stderr[-800:]
        return bad
    finally: shutil.rmtree(tmp, ignore_errors=True)

def step_qa(P, cfg, a):
    os.makedirs(os.path.join(P, 'work'), exist_ok=True)
    bad = encode_parts(P, '[0:v]scale=540:960[v]', ['-c:v', 'libx264', '-crf', 22, '-pix_fmt', 'yuv420p', '-threads', 3], 'work/preview.mp4', 6)
    if bad: sys.exit('preview failed: ' + bad)
    r = out([PY, os.path.join(TOOLS, 'study', 'qa_motion.py'), 'work/preview.mp4'], cwd=P); print(r.stdout[-2500:], r.stderr[-800:])
    if 'RESULT: PASS' not in r.stdout: print('  QA did NOT pass: add story actions, reactors, background life or faster composition changes (not just more camera).')

def step_check(P, cfg, a):
    r = subprocess.run(['node', os.path.join(TOOLS, 'scene_check.mjs'), '2'], cwd=P, capture_output=True, text=True, encoding='utf-8', errors='replace')
    print(r.stdout[-6000:], r.stderr[-1500:])
    if r.returncode: print('  scene check did NOT pass: move the actor or prop (or give the actor {check: false} if it is meant to be hidden). Frames are output frames.')

def step_mix(P, cfg, a):
    run([PY, os.path.join(TOOLS, 'mix.py'), P])

def step_final(P, cfg, a):
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', out(['ffmpeg', '-hide_banner', '-i', 'work/mix_raw.wav', '-af', 'ebur128', '-f', 'null', '-'], cwd=P).stderr)
    gain = -14.4 - float(m[-1]) if m else 8.0          # bring it near -14 first, limit the peaks, then loudnorm finishes (-3 dBTP leaves room for AAC)
    run(['ffmpeg', '-y', '-v', 'error', '-i', 'work/mix_raw.wav', '-af', f'volume={gain:.1f}dB,alimiter=limit=0.5:attack=2:release=60:level=false,loudnorm=I=-14:TP=-4.5:LRA=11', '-ar', 48000, 'mix.wav'], cwd=P)
    os.makedirs(os.path.join(P, 'Rendered'), exist_ok=True)
    name = cfg.get('name', os.path.basename(P)); dst = os.path.join('Rendered', f'{name}.mp4'); k = 2
    while os.path.exists(os.path.join(P, dst)): dst = os.path.join('Rendered', f'{name}_v{k}.mp4'); k += 1
    vf = "[0:v]format=gbrp,split[a][b];[b]curves=all='0/0 0.5/0 1/1',gblur=sigma=20[g];[a][g]blend=all_mode=screen:all_opacity=0.4,format=yuv420p,setpts=PTS+{t}/TB,ass=captions.ass:fontsdir=fonts,setpts=PTS-STARTPTS[v]"
    # the graphics card encodes (VMAF 99.7 against 99.5 for x264 crf 18, file about 25% bigger); without NVENC, x264 as before
    nv = ['-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr', '-b:v', 0, '-cq', 23, '-profile:v', 'high', '-spatial-aq', 1, '-temporal-aq', 1, '-rc-lookahead', 32, '-bf', 3, '-b_ref_mode', 'middle']
    bad = encode_parts(P, vf, nv, 'work/video.mp4', 4)
    if bad:
        print('  NVENC not available, using x264'); bad = encode_parts(P, vf, ['-c:v', 'libx264', '-preset', 'medium', '-crf', 18], 'work/video.mp4', 1)
        if bad: sys.exit('final video failed: ' + bad)
    run(['ffmpeg', '-y', '-v', 'error', '-i', 'work/video.mp4', '-i', 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', dst], cwd=P)
    os.remove(os.path.join(P, 'work', 'video.mp4'))
    r = out(['ffmpeg', '-hide_banner', '-i', dst, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], cwd=P)
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr); pk = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r.stderr)
    print(f'  -> {dst}   loudness {I[-1] if I else "?"} LUFS (target -14), true peak {pk[-1] if pk else "?"} dBTP (max -2)')

def main():
    a = sys.argv[1:]
    if not a or a[0].startswith('-'): sys.exit(__doc__)
    P = os.path.join(ROOT, 'projects', a[0])
    if not os.path.isdir(P): sys.exit(f'no project {P} (create it with tools/new_project.py)')
    cfg = json.load(open(os.path.join(P, 'video.json'), encoding='utf-8'))
    PRE = {'audio': ['tighten', 'timing', 'captions'], 'look': ['build', 'stills', 'check'], 'finish': ['build', 'check', 'render', 'qa', 'mix', 'final']}
    words = [x for x in a[1:] if not x.startswith('--') and not re.fullmatch(r'[\d,]+', x)]
    for s in words:
        if s not in STEPS and s not in PRE: sys.exit(f'unknown step "{s}". Steps: {" ".join(STEPS)}; shortcuts: audio look finish')
    steps = {t for s in words for t in PRE.get(s, [s])}
    if not steps: sys.exit(__doc__)
    qa = None   # QA only reports (it never stops the video), so it runs beside mix and final
    for s in STEPS:
        if s == 'qa' and 'qa' in steps and steps & {'mix', 'final'}:
            qa = subprocess.Popen([PY, os.path.abspath(__file__), P, 'qa'], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env={**os.environ, 'PYTHONIOENCODING': 'utf-8'})
        elif s in steps:
            print(f'\n== {s}', flush=True); globals()[f'step_{s}'](P, cfg, a)
    if qa:
        print(qa.communicate()[0].decode('utf-8', 'replace').replace('\nall done.', '').rstrip())
        if qa.returncode: sys.exit('QA could not run (see above); the video itself is done')
    print('\nall done.')

if __name__ == '__main__':
    main()
