<p align="center">
  <img src="docs/og-image.png" alt="The Chronicles of History" width="760">
</p>

<h1 align="center">The Chronicles of History</h1>

<p align="center">
  <b>True history, drawn alive.</b> One-minute stories about real people, real tricks and real twists.<br>
  <a href="https://www.youtube.com/@chroniclesofhistorytv">YouTube</a> ·
  <a href="https://www.tiktok.com/@chroniclesofhistorytv">TikTok</a> ·
  <a href="https://adrlopech.github.io/Chronicles-of-History/">Website</a>
</p>

---

This is **V2** of the channel: bean-headed 2D characters acting inside inked 3D sets,
in one continuous camera flight, narrated, with big 1-2 word captions. Everything renders on one home PC.
The engine is built on the [Ricks Clips Style Kit](THIRD_PARTY_NOTICES.md) by @caesarscales (MIT) and replaces the Remotion engine of V1.

## This week (14-18 Dec 2026)

| | Story | Out (UTC) |
|---|---|---|
| <img src="docs/assets/week/poyais.jpg" width="70"> | The man who sold a country that didn't exist (Poyais, 1822) | Mon 14, 16:00 |
| <img src="docs/assets/week/clever_hans.jpg" width="70"> | The horse that fooled Berlin's experts (Clever Hans) | Mon 14, 22:00 |
| <img src="docs/assets/week/chess_turk.jpg" width="70"> | The chess robot with a man inside (The Turk) | Wed 16, 16:00 |
| <img src="docs/assets/week/moon_hoax.jpg" width="70"> | The newspaper that found bat-men on the Moon (1835) | Wed 16, 22:00 |
| <img src="docs/assets/week/roulette_computer.jpg" width="70"> | Two professors took a computer to Las Vegas (1961) | Fri 18, 16:00 |
| <img src="docs/assets/week/cottingley_fairies.jpg" width="70"> | Two girls fooled the creator of Sherlock Holmes (1917) | Fri 18, 22:00 |

## How a video is made

```
checked true story → script → one voice take (ElevenLabs) → word-by-word timing (Whisper)
→ cast and 3D sets → render (Edge + three.js, or Blender EEVEE) → motion check
→ mix to −14 LUFS → cover → scheduled upload to YouTube and TikTok
```

| Rule | Value |
|---|---|
| Length | 62-80 s (never under 61 s) |
| Hard cuts | 2 at most; everything else is a flight through doors, lenses or windows |
| Format | 1080×1920, 30 fps |
| Sound | −14 LUFS, true peak ≤ −2 dBTP |
| Calendar | Monday, Wednesday and Friday, 16:00 and 22:00 UTC |

The full rules, with the pre-delivery checklist, are in [RULEBOOK.md](RULEBOOK.md).

## Layout

| Folder | What's inside |
|---|---|
| `characters/` | The character renderer (`rick.js`) and period outfits, hats and props (`rick_ext.js`) |
| `engine/` | three.js world, ink, depth of field, grade; `engine/parts/` is shared by every video |
| `blender/` | Real 3D sets rendered with EEVEE on the GPU |
| `tools/` | Voice, timing, captions, mix, QA, covers (`cover.py`) and the pipeline (`make_video.py`) |
| `projects/<slug>/` | One video: `src/world.js`, `src/state.js`, `web/story.js`, `video.json`, `meta.json` |
| `config/`, `services/`, `scripts/` | Channel layer: settings, YouTube and TikTok upload with their guards, analytics |
| `docs/` | Style guides and studies, and the public website (GitHub Pages) |

## Setup (Windows)

1. Install **Python 3.11+**, **Node.js LTS**, **Git**, **Blender 4.5 LTS** and ffmpeg (`winget install ffmpeg`). Edge ships with Windows.
2. In this folder:
   ```powershell
   python -m venv .venv
   .venv\Scripts\pip install -r requirements.txt
   npm install
   ```
3. Put your keys in `.env` and authorize the channels:
   ```powershell
   .venv\Scripts\python scripts\authenticate_yt.py
   .venv\Scripts\python scripts\authenticate_tt.py
   ```

## Usage

New project and pipeline (from PowerShell):
```powershell
python tools\new_project.py <slug> --from tesla_boat
python tools\make_video.py <slug> voice
python tools\make_video.py <slug> look
python tools\make_video.py <slug> finish
```

Cover (1080×1920, saved next to the final mp4):
```powershell
node tools\cover_chars.mjs <slug>
python tools\cover.py <slug>
```

Scheduled YouTube upload (sets the cover as the thumbnail):
```powershell
.venv\Scripts\python scripts\upload.py projects\<slug>\Rendered\<name>.mp4 projects\<slug>\meta.json --publish-at 2026-12-14T16:00:00Z
```
It refuses a video under 61 s or a token from another channel. To set covers on videos already uploaded: `scripts\set_thumbnails.py`.
TikTok is scheduled from TikTok Studio (steps in [guide/publishing.md](guide/publishing.md)); `scripts\upload_tiktok.py` uses the official API.

## Secrets

`.env`, `client_secrets.json`, `token.json`, `data/token.json` and `data/tiktok_token.json` are in `.gitignore` and are never pushed.
The `reference/` folder (frames from other channels, for study only) is never published either.

## License

MIT. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
