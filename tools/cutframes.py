"""list frames QA counts as hard cuts: python tools/cutframes.py <slug>"""
import subprocess, sys, numpy as np
v = f'projects/{sys.argv[1]}/work/preview.mp4'
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', 'scale=36:64:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout
V = np.frombuffer(raw, np.uint8).reshape(-1, 64, 36, 3).astype(np.float32)
H = np.array([np.concatenate([np.histogram(f[..., c], 16, (0, 256))[0] for c in range(3)]) / f[..., 0].size for f in V])
d1 = np.abs(H[1:] - H[:-1]).sum(1); d8 = np.abs(H[8:] - H[:-8]).sum(1); i = 0
while i < len(d8):
    if d8[i] > 0.9:
        j = i
        while j < len(d8) and d8[j] > 0.9: j += 1
        seg = d1[i:j + 8]; k = i + int(seg.argmax()); print('cut' if seg.max() / max(seg.sum(), 1e-6) > 0.5 else 'soft', k + 1, round(float(seg.max() / seg.sum()), 2)); i = j + 8
    else: i += 1
