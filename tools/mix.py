"""Generic mix: python tools/mix.py projects/<slug>
Reads projects/<slug>/video.json ("music", "beds", "cues", optional "music_db"/"sfx_db"/"bed_db") and Raw/voice_tight.wav,
writes work/mix_raw.wav (not mastered: make_video.py masters it to -14 LUFS / -2 dBTP).
Audio files come from assets/audio/<folder>/<file> (see assets/audio/MUSIC_LOG.md). All times are in frames (30 fps).
  music: [{"track": "music_x/x.mp3", "from": 0, "to": 1073, "offset_s": 0}]   one entry per cue; crossfades at the joins
  beds:  [{"sfx": "crowd_talk", "from": 0, "to": 772, "db": -28}]           looped ambience, dB under the voice
  cues:  [[frame, "sfx_name", gain_db], ...]                               gain relative to sfx_db (default -12 under the voice)
"""
import subprocess, numpy as np, os, sys, json, re
SR, FPS = 48000, 30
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

def main(proj):
    cfg = json.load(open(os.path.join(proj, 'video.json'), encoding='utf-8'))
    total = int(re.search(r'TOTAL\s*=\s*(\d+)', open(os.path.join(proj, 'web', 'story.js'), encoding='utf-8').read()).group(1))
    N = int(total / FPS * SR) + SR // 10
    voice = load(os.path.join(proj, 'Raw', 'voice_tight.wav'))[:N]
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
    for fr, name, g in cfg.get('cues', []):
        if name not in cache:
            c = load(sfx_path(name)); a = np.abs(c[:, 0]) > 0.01
            cache[name] = c * (VR * db(sfx_db) / rms(c[a] if a.any() else c))
        i = int(fr / FPS * SR)
        if i >= N: continue
        c = fade(cache[name][: N - i].copy(), 0, 0.15) * db(g); fx[i: i + len(c)] += c

    for b in cfg.get('beds', []):
        c = load(sfx_path(b['sfx'])); c = c * (VR * db(b.get('db', bed_db)) / rms(c))
        i = int(b.get('from', 0) / FPS * SR); L = (int(b['to'] / FPS * SR) if 'to' in b else N) - i
        seg = fade(np.tile(c, (L // len(c) + 1, 1))[:L].copy(), 0.1, 0.2); fx[i: i + len(seg)] += seg[: N - i]

    env = np.convolve(act.astype(np.float32), np.ones(SR // 5) / (SR // 5), 'same')
    duck = 1 - 0.3 * np.clip(env * 2, 0, 1)
    mix = V + mus * duck[:, None] + fx
    mix /= max(1.0, float(np.abs(mix).max()) / 0.95)
    os.makedirs(os.path.join(proj, 'work'), exist_ok=True)
    subprocess.run([FF, '-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', os.path.join(proj, 'work', 'mix_raw.wav')], input=mix.astype(np.float32).tobytes(), check=True)
    n = len(cfg.get('cues', [])); print(f'mix: {n} SFX cues ({n / (total / FPS) * 10:.1f} per 10 s, target ~8), voice {20 * np.log10(VR):.1f} dBFS')

if __name__ == '__main__':
    main(os.path.abspath(sys.argv[1]))
