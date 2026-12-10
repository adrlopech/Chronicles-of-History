# Chronicles V2: assistant instructions

Revamp of The Chronicles of History (YouTube and TikTok `@chroniclesofhistorytv`, channel id `UCgD3S0sVUW-HWYm9b8PiRRA`).
The videos copy the **Ricks Clips look** (@RicksClips3000): 2D bean-head characters acting inside detailed, inked 3D sets,
one continuous camera flight, narrated, with 1-2 word captions. The engine is the open-source Ricks Clips Style Kit by @caesarscales (MIT, see LICENSE and THIRD_PARTY_NOTICES.md).
This folder replaces the Remotion engine of the old `Chronicle` project; nothing here publishes to Silicon Verdict.

## Read first, every session
1. **RULEBOOK.md**: mandatory on every video, with its pre-delivery checklist. Where it conflicts with another doc, it wins.
2. docs/01_STYLE_BIBLE.md, docs/05_LESSONS_AND_FEEDBACK.md, docs/07_RICKS_DEEP_STUDY.md (the measured study), then docs/02 and docs/03 before writing a script.
3. docs/04_PIPELINE.md for the steps, blender/README.md for the Blender sets.

## Channel rules (on top of the rulebook)
- **Topic lane: true history stories** (a real person, a trick, a twist). Facts must be verifiable: no invented dates, names or quotes. Check the topic is not already saturated on YouTube.
- **One-minute floor:** no video under 61 s (`FLOOR_SECONDS` in config/settings.py). Aim 62-80 s. `services/youtube.py` refuses anything shorter.
- **Calendar:** 2 videos on Monday, Wednesday and Friday (6 a week), at 16:00 and 22:00 UTC. Schedule with `scripts/upload.py --publish-at`.
- **Channel guard:** an upload with a token of another channel is refused (`YOUTUBE_CHANNEL_ID`); a Silicon Verdict token always is.
- **ElevenLabs:** one take per video; say the credit cost and wait for the operator's OK before `--yes`.
- `reference/` holds frames and data from Ricks Clips videos for study only: never publish or reuse it.
- Secrets (`.env`, `client_secrets.json`, `token.json`, `data/token.json`) never go into Git or anywhere public.

## Layout
- `characters/` the locked character renderer (`rick.js`) and extra outfits/hats/props (`rick_ext.js`); add history costumes there.
- `engine/web/` three.js world, ink, depth of field, grade; `main_template.js` is copied into each project.
- `blender/` real 3D sets rendered with EEVEE on the GPU (`RENDER_BLENDER.bat`).
- `tools/` voice (tts.py), tightening, word timing (Whisper), captions, project scaffold, renders, QA (`tools/study/qa_motion.py`).
- `kit/example/soldier/` the worked example (a Roman soldier on a bridge): the pattern for story.js and the sound cue table.
- `projects/<slug>/` one folder per video (`python tools/new_project.py <slug> --from tesla_boat`).
- **`tools/make_video.py <slug> voice|audio|look|finish`** runs the mechanical pipeline (run from PowerShell). The engine is split into `engine/parts/` (shared) + each project's `src/world.js`, `src/state.js`, `web/story.js`, `video.json` (music, beds, SFX cues for `tools/mix.py`). Reusable audio lives in `assets/audio/` with `MUSIC_LOG.md`.
- `config/`, `services/`, `scripts/` the channel layer kept from Chronicle: settings, YouTube upload with the two guards, analytics, the video history DB (`data/history.db`), OAuth (`scripts/authenticate_yt.py`), TikTok Studio helpers (`scripts/tiktok_studio.js`, steps in guide/publishing.md).

## Machine
Made to run on the operator's Windows PC (Ryzen 7 5800X3D, 32 GB, RTX 4060). On Windows use `python`, not `python3`.
Requirements: Python 3.11+, Node.js LTS, ffmpeg (`winget install ffmpeg`), Blender 4.5 LTS, Microsoft Edge (the browser renderer uses it). Setup steps are in README.md.
