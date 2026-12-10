#!/usr/bin/env python3
"""Sign in the Chronicles TikTok account once (opens the browser): python scripts/authenticate_tt.py
Writes data/tiktok_token.json and prints the account it belongs to."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from services import tiktok  # noqa: E402

tiktok.authorize()
info = tiktok.creator_info()
print(f"Account: @{info.get('creator_username')} ({info.get('creator_nickname')}) | privacy options: {info.get('privacy_level_options')} | max {info.get('max_video_post_duration_sec')} s")
tiktok.check_account(info)
print('OK: it is the Chronicles account')
