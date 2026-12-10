"""TikTok Content Posting API (Direct Post) for The Chronicles of History.

Keys in .env (never in Git): TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REDIRECT_URI (a localhost URI registered in Login Kit,
e.g. http://localhost:3455/callback/), TIKTOK_USERNAME (the Chronicles account: any other account is refused).
Token: data/tiktok_token.json (access 2 h, refresh 180 days and rotating: every refresh stores the new one).
What the API cannot do (docs read 2026-12-10): schedule a post (it publishes on upload) or take a cover image (only a frame: video_cover_timestamp_ms).
An unaudited client may only post SELF_ONLY, to a private account. TikTok caps posts at about 15 a day per account.
"""
import hashlib, http.server, json, math, os, secrets, sys, time, urllib.parse, webbrowser
from pathlib import Path
import requests

BASE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE))
from config.settings import settings  # noqa: E402  (loads .env)
from services.media import ffmpeg_duration  # noqa: E402

AUTH_URL = 'https://www.tiktok.com/v2/auth/authorize/'
API = 'https://open.tiktokapis.com/v2'
TOKEN_FILE = BASE / 'data' / 'tiktok_token.json'
SCOPES = 'user.info.basic,video.publish,video.upload'
CHUNK = 10_000_000


def _env(k, default=None):
    v = os.getenv(k, default)
    if not v: raise SystemExit(f'{k} is missing in .env')
    return v


def _save(tok):
    tok['saved_at'] = int(time.time()); TOKEN_FILE.parent.mkdir(exist_ok=True); TOKEN_FILE.write_text(json.dumps(tok, indent=1), encoding='utf-8')


def authorize():
    """Opens the TikTok consent page in the browser and catches the code on the localhost redirect (desktop PKCE: hex SHA-256, as the docs say)."""
    key, secret, redirect = _env('TIKTOK_CLIENT_KEY'), _env('TIKTOK_CLIENT_SECRET'), _env('TIKTOK_REDIRECT_URI', 'http://localhost:3455/callback/')
    u = urllib.parse.urlparse(redirect)
    verifier = secrets.token_urlsafe(64)[:96]; challenge = hashlib.sha256(verifier.encode()).hexdigest(); state = secrets.token_urlsafe(16)
    url = AUTH_URL + '?' + urllib.parse.urlencode({'client_key': key, 'scope': SCOPES, 'response_type': 'code', 'redirect_uri': redirect, 'state': state,
                                                     'code_challenge': challenge, 'code_challenge_method': 'S256'})
    got = {}

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query); got.update({k: v[0] for k, v in q.items()})
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers()
            self.wfile.write('<h2>Listo, ya puedes cerrar esta pestaña.</h2>'.encode())
        def log_message(self, *a): pass

    srv = http.server.HTTPServer((u.hostname, u.port), H)
    print('Opening TikTok sign-in. If the browser does not open, paste this URL:\n' + url); webbrowser.open(url)
    while 'code' not in got and 'error' not in got: srv.handle_request()
    if got.get('error'): raise SystemExit(f"TikTok refused: {got.get('error')} {got.get('error_description', '')}")
    if got.get('state') != state: raise SystemExit('State mismatch: authorization aborted')
    r = requests.post(API + '/oauth/token/', data={'client_key': key, 'client_secret': secret, 'code': got['code'], 'grant_type': 'authorization_code',
                                                   'redirect_uri': redirect, 'code_verifier': verifier}, timeout=30)
    tok = r.json()
    if 'access_token' not in tok: raise SystemExit(f'Token exchange failed: {tok}')
    _save(tok); print('Token saved:', TOKEN_FILE, '| scopes:', tok.get('scope'))
    return tok


def token():
    if not TOKEN_FILE.is_file(): raise SystemExit('No TikTok token: run python scripts/authenticate_tt.py')
    tok = json.loads(TOKEN_FILE.read_text(encoding='utf-8'))
    if time.time() < tok['saved_at'] + tok['expires_in'] - 300: return tok['access_token']
    r = requests.post(API + '/oauth/token/', data={'client_key': _env('TIKTOK_CLIENT_KEY'), 'client_secret': _env('TIKTOK_CLIENT_SECRET'),
                                                   'grant_type': 'refresh_token', 'refresh_token': tok['refresh_token']}, timeout=30)
    new = r.json()
    if 'access_token' not in new: raise SystemExit(f'Refresh failed ({new}): run python scripts/authenticate_tt.py again')
    _save(new); return new['access_token']   # refresh tokens rotate: the old one is dead now


def _post(path, body=None):
    r = requests.post(API + path, headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json; charset=UTF-8'}, json=body or {}, timeout=60)
    j = r.json(); err = j.get('error', {})
    if err.get('code') not in (None, 'ok'): raise RuntimeError(f"{path}: {err.get('code')} {err.get('message')}")
    return j['data']


def creator_info():
    return _post('/post/publish/creator_info/query/')


def check_account(info):
    """Channel guard: only the Chronicles account set in TIKTOK_USERNAME may post."""
    want = _env('TIKTOK_USERNAME').lstrip('@').lower()
    if info.get('creator_username', '').lower() != want:
        raise SystemExit(f"Refused: the token belongs to @{info.get('creator_username')}, not @{want}")


def post_video(video, title, privacy, cover_ms=0, disable_comment=False, disable_duet=False, disable_stitch=False, log=print):
    """Direct Post of a local MP4. Publishes straight away (the API has no schedule). Returns the final status."""
    video = Path(video); info = creator_info(); check_account(info)
    if privacy not in info['privacy_level_options']: raise SystemExit(f"Privacy {privacy} not offered for this account: {info['privacy_level_options']}")
    dur = ffmpeg_duration(video) or 0
    if dur < settings.FLOOR_SECONDS: raise SystemExit(f'Refused: {dur:.1f} s is under the {settings.FLOOR_SECONDS:.0f} s floor')
    if dur > info.get('max_video_post_duration_sec', 600): raise SystemExit(f"Too long for this account ({dur:.0f} s > {info['max_video_post_duration_sec']} s)")
    size = video.stat().st_size
    chunk, n = (size, 1) if size < 2 * CHUNK else (CHUNK, size // CHUNK)   # the last chunk carries the remainder (up to 128 MB)
    data = _post('/post/publish/video/init/', {
        'post_info': {'title': title, 'privacy_level': privacy, 'disable_comment': disable_comment, 'disable_duet': disable_duet, 'disable_stitch': disable_stitch,
                      'video_cover_timestamp_ms': int(cover_ms), 'brand_content_toggle': False, 'brand_organic_toggle': False},
        'source_info': {'source': 'FILE_UPLOAD', 'video_size': size, 'chunk_size': chunk, 'total_chunk_count': n}})
    pid, up = data['publish_id'], data['upload_url']; log(f'publish_id {pid}: uploading {size / 1e6:.1f} MB in {n} chunk(s)')
    with open(video, 'rb') as fh:
        for i in range(n):
            a = i * chunk; b = size - 1 if i == n - 1 else a + chunk - 1; fh.seek(a); part = fh.read(b - a + 1)
            for attempt in range(4):
                r = requests.put(up, data=part, headers={'Content-Type': 'video/mp4', 'Content-Length': str(len(part)), 'Content-Range': f'bytes {a}-{b}/{size}'}, timeout=300)
                if r.status_code in (201, 206): break
                if r.status_code < 500 or attempt == 3: raise RuntimeError(f'Chunk {i + 1}/{n} failed: HTTP {r.status_code} {r.text[:200]}')
                time.sleep(5 * (attempt + 1))
    log('uploaded; TikTok is processing (it can take a few minutes)')
    for _ in range(60):
        time.sleep(10); st = _post('/post/publish/status/fetch/', {'publish_id': pid}); s = st.get('status')
        if s in ('PUBLISH_COMPLETE', 'FAILED', 'SEND_TO_USER_INBOX'): log(f'status {s} {st.get("fail_reason", "")}'); return st
    log('still processing after 10 min: check TikTok Studio'); return st
