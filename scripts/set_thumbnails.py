#!/usr/bin/env python3
"""Sets the cover of every video of one or more batch manifests as its YouTube thumbnail.

  PYTHONPATH=. .venv/bin/python scripts/set_thumbnails.py data/batches/week_2026-12-02.json [more manifests...]

Custom thumbnails need a channel verified by phone (https://www.youtube.com/verify); until then YouTube answers 403 `forbidden`
and the batch uploads keep the frame YouTube picks. Run this once the channel is verified to put the covers on videos already uploaded.
"""
import json
import sys
from pathlib import Path

from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload

from services.youtube import youtube_service


def main() -> int:
    entries = [e for path in sys.argv[1:] for e in json.loads(Path(path).read_text(encoding="utf-8"))]
    if not entries:
        print(__doc__)
        return 1
    yt = youtube_service.get_authenticated_client()
    failed = 0
    for e in entries:
        if not e.get("video_id") or not e.get("cover") or not Path(e["cover"]).is_file():
            print(f"skip {e.get('video_id')}: no video id or cover file")
            continue
        try:
            yt.thumbnails().set(videoId=e["video_id"], media_body=MediaFileUpload(e["cover"], mimetype="image/png")).execute()
            print(f"ok   {e['video_id']}  {e.get('title', '')[:60]}")
        except HttpError as err:
            failed += 1
            reason = (json.loads(err.content).get("error", {}).get("errors") or [{}])[0].get("reason")
            print(f"FAIL {e['video_id']}  HTTP {err.resp.status} {reason}" + ("  (verify the channel by phone: https://www.youtube.com/verify)" if reason == "forbidden" else ""))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
