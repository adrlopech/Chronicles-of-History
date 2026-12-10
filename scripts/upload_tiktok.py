#!/usr/bin/env python3
"""Post a finished video to TikTok with the Content Posting API (Direct Post). It goes out when the upload ends: the API cannot schedule.

    python scripts/upload_tiktok.py <video.mp4> --title "caption #history" --privacy PUBLIC_TO_EVERYONE            # shows the plan, posts nothing
    python scripts/upload_tiktok.py <video.mp4> --title "..." --privacy PUBLIC_TO_EVERYONE --cover-s 12.5 --yes   # posts

--privacy has no default on purpose (TikTok's rules): pick one of the options the account offers (printed in the dry run).
--cover-s picks the frame TikTok shows as cover (the API takes no image; upload the PNG cover by hand in TikTok Studio if wanted).
Checks: the token must belong to TIKTOK_USERNAME, the video must last at least 61 s and fit the account's maximum.
"""
import argparse, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from services import tiktok  # noqa: E402
from services.media import ffmpeg_duration  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('--title', required=True); ap.add_argument('--privacy', required=True)
ap.add_argument('--cover-s', type=float, default=0.0); ap.add_argument('--no-comments', action='store_true'); ap.add_argument('--no-duet', action='store_true'); ap.add_argument('--no-stitch', action='store_true')
ap.add_argument('--yes', action='store_true', help='really post (without it, only the plan is shown)')
a = ap.parse_args()
info = tiktok.creator_info(); tiktok.check_account(info)
print(f"Account @{info['creator_username']} ({info['creator_nickname']}) | privacy options {info['privacy_level_options']} | max {info['max_video_post_duration_sec']} s")
print(f"Video {a.video} ({ffmpeg_duration(a.video) or 0:.1f} s) | privacy {a.privacy} | cover at {a.cover_s} s | comments {'off' if a.no_comments else 'on'}")
print(f'Title: {a.title}')
if not a.yes: sys.exit('Dry run: nothing posted. Add --yes to post now (it publishes immediately).')
st = tiktok.post_video(a.video, a.title, a.privacy, cover_ms=a.cover_s * 1000, disable_comment=a.no_comments, disable_duet=a.no_duet, disable_stitch=a.no_stitch)
print('Result:', st)
