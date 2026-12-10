#!/usr/bin/env python3
"""Set the covers of already-uploaded YouTube videos: python scripts/set_thumbnails.py [data/batches/youtube_ids.json]
The JSON maps slug -> [video_id, cover_path, publish_at]. Needs a channel allowed to use custom thumbnails (phone-verified: youtube.com/verify)."""
import json, sys
from pathlib import Path
BASE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE))
from services.youtube import youtube_service  # noqa: E402

ids = json.loads(Path(sys.argv[1] if len(sys.argv) > 1 else BASE / 'data/batches/youtube_ids.json').read_text(encoding='utf-8'))
for slug, (vid, cover, _) in ids.items():
    try:
        youtube_service.set_thumbnail(vid, str(BASE / cover)); print(f'{slug}: cover set')
    except Exception as exc:
        print(f'{slug}: cover NOT set ({str(exc)[:160]})')
