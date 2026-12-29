"""Frame-by-frame motion analysis of one video.
Per frame: cut score, global camera motion (affine fit to dense optical flow: pan x/y, zoom, roll),
local (non-camera) motion = residual flow after removing the camera, split by screen region.
Caption band (burned-in one-word captions) is masked so caption pops don't count as motion.
Usage: python3 motion.py video.mp4 out.npz
"""
import sys, os, subprocess, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor

W, H = 180, 320
ys, xs = np.mgrid[4:H - 4:6, 4:W - 4:6]
pts = np.stack([xs.ravel(), ys.ravel()], 1).astype(np.float32)
cap = np.zeros((H, W), bool); cap[int(0.57 * H):int(0.77 * H)] = True   # caption band
REG = {"top": (0, 0.33), "mid": (0.33, 0.57), "bot": (0.77, 1.0)}

def pair(prev, f):
    """measurements for one pair of consecutive frames: (row, moving mask)"""
    small_a = cv2.resize(prev, (18, 32), interpolation=cv2.INTER_AREA).astype(np.float32)
    small_b = cv2.resize(f, (18, 32), interpolation=cv2.INTER_AREA).astype(np.float32)
    diff = float(np.mean(np.abs(small_a - small_b)))
    flow = cv2.calcOpticalFlowFarneback(prev, f, None, 0.5, 3, 15, 3, 5, 1.2, 0)
    fv = flow[ys, xs].reshape(-1, 2)
    keep = ~cap[ys, xs].ravel()
    A, inl = cv2.estimateAffinePartial2D(pts[keep], pts[keep] + fv[keep], method=cv2.RANSAC, ransacReprojThreshold=0.8)
    if A is None: A = np.array([[1, 0, 0], [0, 1, 0]], np.float32)
    sc = float(np.hypot(A[0, 0], A[1, 0])); rot = float(np.degrees(np.arctan2(A[1, 0], A[0, 0])))
    gx = A[0, 0] * np.arange(W)[None, :] + A[0, 1] * np.arange(H)[:, None] + A[0, 2] - np.arange(W)[None, :]
    gy = A[1, 0] * np.arange(W)[None, :] + A[1, 1] * np.arange(H)[:, None] + A[1, 2] - np.arange(H)[:, None]
    res = np.hypot(flow[..., 0] - gx, flow[..., 1] - gy)
    mov = (res > 0.5) & ~cap
    r = [diff, float(A[0, 2]), float(A[1, 2]), sc, rot, float(np.mean(np.hypot(gx, gy))),
         float(mov.sum() / (~cap).sum()), float(res[~cap].mean()), float(inl.mean()) if inl is not None else 0.0]
    for k, (a, bb) in REG.items():
        m = mov[int(a * H):int(bb * H)]; r.append(float(m.mean()))
    c = mov[:, W // 4: 3 * W // 4]; r.append(float(c.mean())); r.append(float(np.concatenate([mov[:, :W // 4], mov[:, 3 * W // 4:]], 1).mean()))
    return r, mov

def stretch(buf):
    """a run of consecutive frames: each pair only needs its own two frames, so runs go to separate processes"""
    cv2.setNumThreads(1); F = np.frombuffer(buf, np.uint8).reshape(-1, H, W); rows, heat = [], np.zeros((H, W), np.float64)
    for k in range(1, len(F)): r, mov = pair(F[k - 1], F[k]); rows.append(r); heat += mov
    return rows, heat

if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={W}:{H}:flags=area", "-pix_fmt", "gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    B = W * H; N = len(raw) // B; L = 60; jobs = [raw[i * B:min(i + L + 1, N) * B] for i in range(0, max(N - 1, 0), L)]
    with ProcessPoolExecutor(max(1, min(8, (os.cpu_count() or 4) // 2))) as ex: res = list(ex.map(stretch, jobs))
    rows = [r for rs, _ in res for r in rs]; n = len(rows); heat = sum((h for _, h in res), np.zeros((H, W), np.float64))
    cols = "diff tx ty scale rot glob_mag moving_frac res_mean inlier top mid bot center sides".split()
    np.savez_compressed(out, data=np.array(rows, np.float32), cols=np.array(cols), heat=heat / max(n, 1))
    print(src, n, "frames")
