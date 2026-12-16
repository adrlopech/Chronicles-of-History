# 09. Benchmark audit and improvement plan (14 Dec 2026)

Scope: how our engine compares with the top of the history / 2.5D niche, and the 8 changes worth coding next.
The measured benchmark is still docs/07 (Ricks Clips, 19 videos measured frame by frame). The web research for this audit
found no public production breakdowns for Oversimplified, Armchair Historian or Kings and Generals, so for those channels this
doc relies on what is visible on screen plus the general 2.5D/HD-2D techniques, not on their own statements.

## 1. What we have today (engine audit)

| Area | Implemented | Where |
|---|---|---|
| 2D in 3D | Characters are canvas-drawn cards (`Card`, MeshBasicMaterial, unlit by rule 20), billboarded to the camera, with a real sun shadow (alpha-tested depth material) plus a soft blob under the feet | `engine/parts/40_post.js`, `50_tail.js` `drawActors` |
| Light | Hemisphere + one directional sun with 2048 px shadow map; per-shot light presets (sky, fog, sat, lift, gain, vignette) | `20_core.js`, `40_post.js` `applyLight` |
| Look | Normal/depth ink outlines (world only, never on cards), grade, vignette, white flash; 48-tap depth of field with per-shot focus | `40_post.js` ink + DOF shaders |
| Atmosphere | Linear fog only; one-off FX pools: rings, puffs (dust/smoke), bolts (sparks) | `35_sets.js`, `storykit.js` |
| Camera | Eased segments (`move`/`orbit`/`follow`), 10-frame blended transitions, handheld noise, impact shake (`KICKS`), roll | `storykit.js` `buildCamera` |
| Characters | 16 expressions, blink, look, walk cycle, arm poses and props, `squash`, `headTilt`, `lean`; mouth flap via `talk` | `characters/rick.js`, `storykit.js` |
| Diegetic UI | Signs, painted banners and text on canvas textures | `30_lib.js` `sign`, `paint.js` `banner` |
| Sound | Music cues with crossfades, looped beds, hand-placed SFX cues, fixed 30% duck under the voice, master to −14 LUFS | `tools/mix.py`, `video.json` |
| QA | Motion check (moving frames, dead time, composition change ≤ 2.2 s), hard-cut count | `tools/study/qa_motion.py`, `tools/cutframes.py` |

## 2. Diagnosis: what we lack against the top of the niche

1. **Paper cut-outs, not actors in the room.** Cards are unlit and only touch the set through a blob and a hard shadow.
   HD-2D games solve the same problem with contact shadows, light wrap, bloom, fog and volumetrics layered in post.
   Ours read as stickers when the set is dark or coloured.
2. **The air is empty.** No persistent particles (dust motes, embers, snow, rain, candle haze), no height fog, no light shafts, no bloom
   on lamps and windows. Period interiors (taverns, labs, courts) look clean and digital.
3. **No motion blur.** Fast eased moves and whips are rendered as sharp frames at 30 fps, so the "fast in" of every composition strobes
   instead of streaking. Ricks's whips read as one smear.
4. **Mouths are faked.** `talk: f % 6 < 3` flaps on a fixed rhythm, not on the voice. Quoted lines and on-screen speakers do not sync.
5. **Idle life is opt-in.** Blink/look/bob exist but each story.js must call them for every actor; background characters often freeze.
6. **No map kit.** History stories (Poyais voyage, the Turk's tour, Las Vegas trip) need a route, a pin, a date stamp.
   Map channels make this their signature; we have to hand-build it in each `world.js`.
7. **Sound is hand-placed.** Every whoosh is a manual cue. Nothing ties camera speed to a whoosh, the twist to a stinger, or an actor's
   screen position to the pan. Density varies from video to video (mix.py reports it, but does not fix it).

## 3. Top 8 improvements (impact vs code complexity)

| # | Improvement | Visual impact | Complexity | Files to touch |
|---|---|---|---|---|
| 1 | Motion blur by sub-frame accumulation | High | Low | `engine/parts/50_tail.js`, `tools/render_pc.mjs` |
| 2 | Atmosphere kit: GPU particle field + height fog | High | Medium | `engine/parts/35_sets.js`, `20_core.js`, `storykit.js` `LIGHT` |
| 3 | Auto sound layer: whooshes from camera speed, twist stinger, actor pan | High | Medium | `storykit.js` (export), `tools/mix.py`, `video.json` |
| 4 | Automatic idle layer for every actor (breath, blink, look, settle) | Med-High | Low | `storykit.js` `cardMaker` |
| 5 | Card integration: contact AO + light wrap from the set | Med-High | Medium | `40_post.js` (card material + new pass) |
| 6 | Map and route kit (parchment board, animated route, pins, labels, date stamp) | High for history | Med-High | new `engine/parts/36_map.js`, `paint.js` |
| 7 | Voice-driven lip-sync for on-screen speakers | Medium | Low | `tools/wf.py` or new `tools/visemes.py`, `storykit.js`, `rick.js` |
| 8 | Bloom + sun shafts on practical lights | Medium | Medium | `40_post.js` (two passes) |

```
impact
 high │ 1        2  3     6
      │    4        5
 med  │    7           8
      └──────────────────────── complexity
        low      medium    high
```

### 1. Motion blur by sub-frame accumulation
- `renderFrame(f)` is deterministic in `f`, so render `f + k/N` for k = 0..N-1 and average in a float target (shutter 180°: k/N in [−0.25, 0.25]).
- Adaptive: compute camera speed from `camAt(f)` vs `camAt(f+1)`; use N = 1 when slow, N = 4-6 on whips and fast eases. Keeps render time down.
- Add an accumulation `WebGLRenderTarget` + a tiny average shader after the DOF pass; `render_pc.mjs` needs no change if `renderFrame` does the loop.
- Rule to add: "whips get blur; faces stay readable at rest" (blur only where the camera moves).

### 2. Atmosphere kit
- One `THREE.Points` field per set (5-20 k points, `ShaderMaterial`), positions from a seeded hash, drift = f(frame) so renders stay deterministic.
- Presets: `dust` (interiors, lit by the sun colour), `embers` (fires, additive), `snow`, `rain` (streaks), `haze` (candle rooms).
- Soft particles: fade by scene depth from `rtNd` to avoid hard intersections; skip them in the ink pass (`ndSkip`).
- Height fog: add `fogHeight`/`fogDensity` to light presets and blend in the sky and ink pass with depth + world height.
- Prompt change (docs/04, RULEBOOK): every set declares `atmo: 'dust'|'embers'|...` in its `LIGHT` preset.

### 3. Auto sound layer
- Export from `buildCamera`: frames where camera speed crosses a threshold (start of each fast move) and every `cut`/`tr` transition.
- `mix.py` reads `work/camera_events.json` and drops a `whoosh`/`whoosh_soft` sized by speed, skipping any within 12 frames of a hand cue;
  keep the docs/07 rule "about 1 in 3 scene changes carries a hit".
- `video.json`: new `"twist": frame` → 0.4 s music dip + stinger on the frame; `"beds"` gain automation follows shot sets.
- Pan: actors export their screen x on cue frames; SFX tied to an actor get a constant-power pan of ±0.4.
- Replace the fixed 30% duck with a smoothed sidechain (attack 30 ms, release 250 ms).

### 4. Automatic idle layer
- In `cardMaker`, when the caller does not set them: `blink: blinkAt(f, seed)`, `look: look(f, seed, .3)`, breathing via
  `squash: 0.012 * sin(f * 0.12 + seed)`, and a small settle after any pose change (overshoot 3 frames).
- Seed from the actor name so every character breathes out of phase. Rule: no character is ever frozen on screen.

### 5. Card integration
- Contact AO: replace the round blob with an elongated, depth-aware gradient under the feet, darker at the toes, scaled by height above ground.
- Light wrap: in a pass after ink, bleed 2-4 px of the blurred background colour into the card silhouette edge (cards found by the nd mask: rgb = 0, depth > 0).
- Optional rim on the body only (mask the face circle on the card canvas). **This changes rule 20** ("scene lights never touch characters"):
  needs your decision; the face stays pure white either way.

### 6. Map and route kit
- `mapBoard({w, h, era})`: parchment plane with canvas-drawn coastlines, compass rose, ink border (`paint.js` textures).
- `route(points, f0, f1)`: dashed line drawn over time (`drawRange`), with a moving token (ship, carriage, card of the character).
- `pin(x, z, label)`: pin that drops with a bounce + a hanging label card; `dateStamp('1822')`: year card that slams in with a KICK and a stinger.
- The camera flies into the map from the set (a table map, a scroll) and back out, so it stays one continuous flight.
- Prompt change: scripts with a journey or a place name get one map beat.

### 7. Voice-driven lip-sync
- From `Raw/voice_tight.wav` compute a per-frame envelope (RMS, 30 fps) → `work/mouth.json`; words.json gives which lines are quoted.
- `storykit.talkAt(f)` returns 0..1; `rick.js` gets 3 mouth shapes (closed / mid / open) instead of the boolean flap.
- Only for the speaker on screen during a quoted line; everyone else keeps the closed mouth.

### 8. Bloom and sun shafts
- Bloom: threshold the colour target on emissive materials only (lamps, windows, screens, fire), 2-level blur, add before the grade.
- Shafts: screen-space radial blur from the sun's screen position, masked by sky depth, strength per light preset (`shafts: 0..1`).
- Cards are excluded from the bloom source so faces stay pure white.

## 4. Status
- Done (14 Dec 2026): 1 motion blur (rule 52), 2 atmosphere kit + ground fog (rule 53), 3 auto sound layer (rule 54).
  Tested on a copy of roulette_computer: QA PASS, 1 hard cut, render 0.10 s/frame with blur vs 0.07 without, mix −14.5 LUFS.
- Done (14 Dec 2026): 4 idle layer (rule 55), 7 voice-driven mouths (rule 56), 5 contact shadow + light wrap (rule 57).
  Tested on a copy of roulette_computer: QA PASS, render 197 s for 2,306 frames (cards redraw more often).
- Done (14 Dec 2026): 6 map and route kit (rule 58), 8 bloom and sun shafts (rule 59). Tested on a copy of poyais: QA PASS.
  All 8 improvements are in.

## 5. Suggested order
1. Motion blur (1) + idle layer (4): one afternoon each, visible on every frame of every video.
2. Atmosphere kit (2) + auto sound layer (3): the biggest jump in "feel" per hour of code.
3. Map kit (6): the history-specific signature, after the above are stable.
