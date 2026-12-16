"""Voice-driven mouth: python tools/mouth.py projects/<slug>
Reads the existing take Raw/voice_tight.wav (never generates voice) and writes web/mouth.js:
  export const MOUTH = [0, 0.25, 0.75, ...]   one value 0..1 per frame (30 fps), how open the mouth is.
Stories use it with storykit talkAt(MOUTH, f, from, to) for the speaker on screen during a quoted line.
Without a voice file it writes an empty list, so the import never breaks.
"""
import json, os, subprocess, sys
import numpy as np

SR, FPS = 16000, 30
FF = os.environ.get('FFMPEG', 'ffmpeg')


def mouth(wav):
    raw = subprocess.run([FF, '-v', 'error', '-i', wav, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    # speech band only (200-3500 Hz) so breaths and low rumble do not open the mouth
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR); X[(fr < 200) | (fr > 3500)] = 0; x = np.fft.irfft(X, len(x)).astype(np.float32)
    hop = SR // FPS; n = len(x) // hop
    rms = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12)
    dbv = 20 * np.log10(rms)
    voiced = dbv > dbv.max() - 38
    if not voiced.any(): return [0.0] * n
    lo, hi = np.percentile(dbv[voiced], 20), np.percentile(dbv[voiced], 95)
    v = np.clip((dbv - lo) / max(hi - lo, 1e-3), 0, 1) * voiced
    v = np.convolve(v, [0.25, 0.5, 0.25], 'same')          # soften frame-to-frame chatter
    v = np.append(v[1:], 0)                                  # open one frame early: lips lead the sound
    return [round(float(t) * 4) / 4 for t in v]


def main(proj):
    wav = os.path.join(proj, 'Raw', 'voice_tight.wav')
    m = mouth(wav) if os.path.exists(wav) else []
    os.makedirs(os.path.join(proj, 'web'), exist_ok=True)
    with open(os.path.join(proj, 'web', 'mouth.js'), 'w', encoding='utf-8') as fh:
        fh.write('// built by tools/mouth.py from Raw/voice_tight.wav: mouth opening per frame (0..1)\nexport const MOUTH = ' + json.dumps(m, separators=(',', ':')) + ';\n')
    open_ = sum(1 for t in m if t >= 0.4)
    print(f'mouth: {len(m)} frames, open on {open_ / max(len(m), 1):.0%}')


if __name__ == '__main__':
    main(os.path.abspath(sys.argv[1]))
