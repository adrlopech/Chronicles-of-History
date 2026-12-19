#!/usr/bin/env python3
"""Upload a finished video to YouTube (The Chronicles of History).

    python scripts/upload.py projects/<slug>/Rendered/<name>.mp4 projects/<slug>/meta.json
    python scripts/upload.py <video.mp4> <meta.json> --publish-at 2026-12-14T16:00:00Z    # scheduled (private until then)
    python scripts/upload.py <video.mp4> <meta.json> --privacy unlisted

meta.json: {"title": "...", "description": "...", "tags": ["history", "..."]}
A cover next to the video (<video>.png or .jpg) is set as the thumbnail if present. For a Short this only sets the horizontal image:
the vertical one shown in Studio and on the Shorts shelf must be uploaded in YouTube Studio (guide/publishing.md).
Two checks always run before the upload (services/youtube.py): the video lasts at least FLOOR_SECONDS (61 s)
and the token belongs to the Chronicles channel.
"""
import argparse
import json
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from services.youtube import upload_video_resumable, youtube_service  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("meta")
    ap.add_argument("--privacy", default="public", choices=["public", "unlisted", "private"])
    ap.add_argument("--publish-at", default=None, help="RFC 3339 UTC, e.g. 2026-12-14T16:00:00Z")
    args = ap.parse_args()

    video = Path(args.video).resolve()
    meta = json.loads(Path(args.meta).read_text(encoding="utf-8"))
    if not video.is_file():
        sys.exit(f"Missing video: {video}")
    if not meta.get("title"):
        sys.exit("meta.json needs a title")

    privacy = "private" if args.publish_at else args.privacy
    print(f"Uploading {video.name}\n  title: {meta['title']}\n  privacy: {privacy}  publish at: {args.publish_at or 'now'}")
    url = upload_video_resumable(
        file_path=str(video),
        title=meta["title"],
        description=meta.get("description", ""),
        tags=[t.lstrip("#") for t in meta.get("tags", [])],
        privacy_status=privacy,
        is_short=True,
        publish_at=args.publish_at,
    )
    print(f"Uploaded: {url}")
    for cover in (video.with_suffix(".png"), video.with_suffix(".jpg")):
        if cover.is_file():
            try:
                youtube_service.set_thumbnail(url.rsplit("/", 1)[-1], str(cover))
                print(f"Cover set: {cover.name}")
            except Exception as exc:  # the video is already up: a missing cover is reported, never fatal
                print(f"Cover NOT set ({str(exc)[:200]})")
            break


if __name__ == "__main__":
    main()
