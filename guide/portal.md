# Web portal

The public site (GitHub Pages, folder `docs/`): home with the story fan and the library, press kit, privacy policy, terms, 404. No cookies, no analytics, nothing loaded from other hosts.

| Task | Command |
|---|---|
| Add new videos to the site (reads the channel's public RSS feed, copies each cover to `docs/assets/recent/<id>.jpg`, keeps `docs/data/videos.json`) and the stories coming up (`docs/data/schedule.json`, from the batch manifests in `data/batches/`) | `PYTHONPATH=. .venv/bin/python scripts/update_site_videos.py` |
| Rebuild every page (CSS, JS, sitemap) | `python3 scripts/build_portal.py` |
| Check internal links and anchors | `python3 docs/check_portal.py` |
| Redraw the era pictures and the treasure map (art engine; each picture is framed by `VIEWBOX` in the script) | `cd remotion_studio && NODE_PATH=$PWD/node_modules node_modules/.bin/esbuild ../scripts/web_art.tsx --bundle --platform=node --outfile=/tmp/web_art.cjs && node /tmp/web_art.cjs ../docs/assets` |

After a publishing session: `update_site_videos.py`, `build_portal.py`, commit and push to `main`; Pages deploys in about a minute.
Run it right after scheduling a week too: the "Sealed and waiting" cards and the countdown come from the scheduled videos, and each card opens by itself in the visitor's browser once its hour has passed.

- **Text:** all in English, in `scripts/build_portal.py`.
- **Home, in order:** hero (with the next story and a live countdown), I the story fan, II *This week* (countdown, the publishing days with the times in the visitor's own time zone, an `.ics` calendar file, the sealed stories coming up), III the library, IV the eight series (episodes so far, the next one; a click filters the library), V the workshop numbers, VI eras, VII how it is made, VIII maps, IX colour styles, X FAQ.
- **Publishing rhythm:** read at build time from `PUBLISH_DAYS` and `DEFAULT_SLOTS_UTC` in `scripts/genera_batch.py`, so the calendar, the countdown and `docs/chronicles.ics` follow the batch when it changes.
- **Library:** `docs/data/videos.json` drives the story fan (newest five), the featured card and the filterable shelf (by era and by series). Each card links to the video on YouTube.
- **Press kit:** `docs/presskit.html`; brand files in `docs/assets/brand/` (copy from `assets/brand/` when the brand changes and rebuild the ZIP).

- **Fresh files for visitors:** `site.css` and `site.js` are linked with a fingerprint of their content (`site.css?v=...`), so a browser that cached the old file fetches the new one after each build.
- **Numbers of the workshop** (characters, animals, structures, actions) are counted from `remotion_studio/src/chronicle/art/vocab.ts` at build time: they follow the engine.
- **Preview locally:** `python3 -m http.server 8765 --directory docs` (or the `portal` entry of `.claude/launch.json`).
