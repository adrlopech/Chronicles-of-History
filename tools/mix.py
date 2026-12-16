"""Generic mix: python tools/mix.py projects/<slug>
Reads projects/<slug>/video.json ("music", "beds", "cues", optional "music_db"/"sfx_db"/"bed_db") and Raw/voice_tight.wav,
writes work/mix_raw.wav (not mastered: make_video.py masters it to -14 LUFS / -2 dBTP).
Audio files come from assets/audio/<folder>/<file> (see assets/audio/MUSIC_LOG.md). All times are in frames (30 fps).
  music: [{"track": "music_x/x.mp3", "from": 0, "to": 1073, "offset_s": 0}]   one entry per cue; crossfades at the joins
  beds:  [{"sfx": "crowd_talk", "from": 0, "to": 772, "db": -28}]           looped ambience, dB under the voice
  cues:  [[frame, "sfx_name", gain_db], ...]                               gain relative to sfx_db (default -12 under the voice)
         optional 4th item: pan -1..1, or {"at": [x, y, z]} to pan with a point in the set (needs work/camera_events.json)
  auto:  {"whoosh": true, "twist": 1363, "sidechain": true, ...}             auto sound layer (see AUTO below)
"""
import subprocess, numpy as np, os, sys, json, re
SR, FPS = 48000, 30
TEMPO = 1.0   # video.json "tempo": story frames run at FPS * TEMPO per output second
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'assets', 'audio')
FF = os.environ.get('FFMPEG', 'ffmpeg')

def load(path):
    raw = subprocess.run([FF, '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-9)
def db(d): return 10 ** (d / 20)
def fade(x, a=0.0, b=0.0):
    if a: k = min(len(x), int(a * SR)); x[:k] *= np.linspace(0, 1, k)[:, None]
    if b: k = min(len(x), int(b * SR)); x[len(x) - k:] *= np.linspace(1, 0, k)[:, None]
    return x
def sfx_path(n): return os.path.join(A, f'sfx_{n}', f'{n}.mp3')

# auto sound layer: whooshes on fast camera moves (sized by speed, panned with the move), a dip + stinger on the twist,
# and a smooth sidechain duck. Camera data comes from tools/camera_events.mjs (run automatically).
AUTO = {'whoosh': False, 'whoosh_min_px': 150, 'whoosh_gap': 40, 'whoosh_clear': 12, 'whoosh_db': -2,
        'whoosh_sfx': [[400, 'air_woosh'], [1500, 'fast_whoosh'], [1e9, 'cinematic_whoosh_fast_transition']],
        'twist': None, 'twist_sfx': 'cinematic_mystery_trailer_drum_hit', 'twist_db': 0, 'twist_dip_db': -14,
        'sidechain': False, 'duck_depth': 0.3}
def pan_gain(p):  # constant power, p in -1..1 (scalar or array)
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return np.cos(a) * np.sqrt(2), np.sin(a) * np.sqrt(2)
def apply_pan(x, p):
    gl, gr = pan_gain(p); y = x.copy()
    y[:, 0] *= gl; y[:, 1] *= gr; return y
def screen_x(cam, pt):
    """horizontal screen position (-1 left .. 1 right) of a world point for one camera row [pos3, look3, fov, roll]"""
    pos, look = np.array(cam[:3]), np.array(cam[3:6]); fwd = look - pos; fwd /= np.linalg.norm(fwd)
    right = np.cross(fwd, [0, 1, 0]); n = np.linalg.norm(right); right = right / n if n > 1e-6 else np.array([1, 0, 0])
    v = np.array(pt) - pos; z = max(float(v @ fwd), 0.1); tan = np.tan(np.radians(cam[6]) / 2) * 1080 / 1920
    return float(np.clip((v @ right) / z / tan, -1, 1))
def camera_events(proj):
    path = os.path.join(proj, 'work', 'camera_events.json')
    node = os.environ.get('NODE', 'node')
    subprocess.run([node, os.path.join(ROOT, 'tools', 'camera_events.mjs'), proj], check=True)
    return json.load(open(path, encoding='utf-8'))
def peak_index(c):
    e = np.convolve(np.abs(c).mean(1), np.ones(SR // 50) / (SR // 50), 'same'); return int(e.argmax())

def main(proj):
    cfg = json.load(open(os.path.join(proj, 'video.json'), encoding='utf-8'))
    global FPS, TEMPO
    TEMPO = float(cfg.get('tempo', 1)); FPS = 30 * TEMPO   # all cue frames are story frames
    total = int(re.search(r'TOTAL\s*=\s*(\d+)', open(os.path.join(proj, 'web', 'story.js'), encoding='utf-8').read()).group(1))
    N = int(total / FPS * SR) + SR // 10
    vpath = os.path.join(proj, 'Raw', 'voice_tight.wav')
    if TEMPO != 1:   # stretch the existing take (pitch kept); no new voice is generated
        vpath2 = os.path.join(proj, 'work', 'voice_tempo.wav')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', vpath, '-af', f'atempo={TEMPO}', '-ar', str(SR), vpath2], check=True); vpath = vpath2
    voice = load(vpath)[:N]
    V = np.zeros((N, 2), np.float32); V[:len(voice)] = voice
    act = np.abs(V[:, 0]) > 0.02; VR = rms(V[act])
    music_db, sfx_db, bed_db = cfg.get('music_db', -20), cfg.get('sfx_db', -12), cfg.get('bed_db', -28)

    mus = np.zeros((N, 2), np.float32)
    for k, m in enumerate(cfg.get('music', [])):
        t = load(os.path.join(A, m['track'])); body = t[SR * 2: SR * 30] if len(t) > SR * 32 else t
        t = t * (VR * db(m.get('db', music_db)) / rms(body))
        i = int(m.get('from', 0) / FPS * SR); j = int(m['to'] / FPS * SR) if 'to' in m else N
        o = int(m.get('offset_s', 0) * SR); last = k == len(cfg['music']) - 1
        seg = t[o: o + (j - i) + (0 if last else int(0.25 * SR))].copy()
        seg = fade(seg, 0.2 if k else 0, 0.5 if last else 0.35)
        mus[i: i + len(seg)] += seg[: N - i]

    fx = np.zeros((N, 2), np.float32); cache = {}
    auto = {**AUTO, **cfg.get('auto', {})}
    needs_cam = auto['whoosh'] or any(len(c) > 3 and isinstance(c[3], dict) for c in cfg.get('cues', []))
    ev = camera_events(proj) if needs_cam else None
    for cue in cfg.get('cues', []):
        fr, name, g = cue[:3]; pan = cue[3] if len(cue) > 3 else 0
        if isinstance(pan, dict): pan = screen_x(ev['cam'][min(fr, len(ev['cam']) - 1)], pan['at']) * 0.8
        if name not in cache:
            c = load(sfx_path(name)); a = np.abs(c[:, 0]) > 0.01
            cache[name] = c * (VR * db(sfx_db) / rms(c[a] if a.any() else c))
        i = int(fr / FPS * SR)
        if i >= N: continue
        c = fade(cache[name][: N - i].copy(), 0, 0.15) * db(g)
        if pan: c = apply_pan(c, pan)
        fx[i: i + len(c)] += c

    n_auto = 0
    if auto['whoosh']:
        hand = [c[0] for c in cfg.get('cues', [])]; last = -10 ** 9
        for m in sorted(ev['moves'], key=lambda m: m['fp']):
            if m['px'] < auto['whoosh_min_px'] or m['fp'] - last < auto['whoosh_gap']: continue
            if any(abs(h - m['fp']) < auto['whoosh_clear'] for h in hand): continue
            name = next(n for lim, n in auto['whoosh_sfx'] if m['px'] < lim)
            if name not in cache:
                c = load(sfx_path(name)); a_ = np.abs(c[:, 0]) > 0.01
                cache[name] = c * (VR * db(sfx_db) / rms(c[a_] if a_.any() else c))
            c = cache[name]; i = max(0, int(m['fp'] / FPS * SR) - peak_index(c))
            if i >= N: continue
            c = fade(c[: N - i].copy(), 0, 0.15) * db(auto['whoosh_db'])
            c = apply_pan(c, np.linspace(-0.5, 0.5, len(c)) * m['dir'])   # sweep across with the move
            fx[i: i + len(c)] += c; last = m['fp']; n_auto += 1
    tw = auto['twist']
    if tw is not None:
        name = auto['twist_sfx']; c = load(sfx_path(name)); a_ = np.abs(c[:, 0]) > 0.01
        c = c * (VR * db(sfx_db) / rms(c[a_] if a_.any() else c)) * db(auto['twist_db']); i = int(tw / FPS * SR)
        if i < N: c = fade(c[: N - i].copy(), 0, 0.2); fx[i: i + len(c)] += c

    for b in cfg.get('beds', []):
        c = load(sfx_path(b['sfx'])); c = c * (VR * db(b.get('db', bed_db)) / rms(c))
        i = int(b.get('from', 0) / FPS * SR); L = (int(b['to'] / FPS * SR) if 'to' in b else N) - i
        seg = fade(np.tile(c, (L // len(c) + 1, 1))[:L].copy(), 0.1, 0.2); fx[i: i + len(seg)] += seg[: N - i]

    if auto['sidechain']:   # envelope follower on voice activity, 10 ms blocks: attack 30 ms, release 250 ms
        B = SR // 100; nb = N // B + 1; blk = np.pad(act.astype(np.float32), (0, nb * B - N)).reshape(nb, B).max(1)
        env_b = np.zeros(nb, np.float32); e = 0.0; ka, kr = 1 - np.exp(-10 / 30), 1 - np.exp(-10 / 250)
        for k in range(nb): x = blk[k]; e += (x - e) * (ka if x > e else kr); env_b[k] = e
        env = np.interp(np.arange(N), np.arange(nb) * B, env_b)
        duck = 1 - auto['duck_depth'] * env
    else:
        env = np.convolve(act.astype(np.float32), np.ones(SR // 5) / (SR // 5), 'same')
        duck = 1 - auto['duck_depth'] * np.clip(env * 2, 0, 1)
    if tw is not None:      # music drops out just before the reveal and comes back after the stinger
        t = np.arange(N) / SR; T0 = tw / FPS; lo = db(auto['twist_dip_db'])
        dip = np.interp(t, [T0 - 0.8, T0 - 0.5, T0 + 0.4, T0 + 1.4], [1, lo, lo, 1])
        duck = duck * dip
    mix = V + mus * duck[:, None] + fx
    mix /= max(1.0, float(np.abs(mix).max()) / 0.95)
    os.makedirs(os.path.join(proj, 'work'), exist_ok=True)
    subprocess.run([FF, '-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', os.path.join(proj, 'work', 'mix_raw.wav')], input=mix.astype(np.float32).tobytes(), check=True)
    n = len(cfg.get('cues', [])) + n_auto + (tw is not None)
    print(f'mix: {n} SFX cues ({n_auto} auto whooshes{", twist stinger" if tw is not None else ""}; {n / (total / FPS) * 10:.1f} per 10 s, target ~8), voice {20 * np.log10(VR):.1f} dBFS')

if __name__ == '__main__':
    main(os.path.abspath(sys.argv[1]))
