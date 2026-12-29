# THE RICKS CLIPS STYLE RULEBOOK (Chronicles V2)

Chronicles changes only two rules: the topic lane (A2: true history) and the length (B8: at least 61 s). Everything else is the Ricks look, unchanged.

**Follow 100% of the time, on every video, unless you explicitly decide otherwise for that video.**
Distilled from two frame-by-frame passes over 19 Ricks Clips videos (~33,000 frames, all measured), his channel's view data,
and every correction made along the way. Evidence and numbers: docs/07. If a rule here conflicts with any other doc, this file wins.

Every video must pass the **PRE-DELIVERY CHECKLIST** at the bottom before anything goes to the render PC.

---

## A. IDEA AND TITLE (this decides 4M vs 32M, not the craft)
1. **Never an explainer.** Every video is a STORY: a specific person, a clever trick or loophole, and a twist. ("The Science Behind Slot Machines" got 123K; "Why Cashiers Keep Winning The Lottery" got 8M.)
2. **Chronicles lane: true history stories.** A real person from the past, a clever trick, invention, con or loophole, and a twist (Ricks's own biggest hit is a history story: the ancient jar that warned an empire). Cons, heists, fortunes, sieges, inventions and old-tech mechanisms. Every fact must be verifiable: no invented dates, names or quotes.
3. **Title test**: write 3 titles using a hit pattern and pick the most impossible-sounding one. If it could be a school lesson, rewrite it.
   - "The [specific object/person] That [did something impossible]"
   - "Why [perfect/obvious thing] Doesn't Work"
   - "The [job/place/rule] Nobody [expected]"
   - "Why [group] [did an odd thing]"
   - "The [X] That Breaks [a law/rule]"
4. Before writing, search YouTube for the topic. If copycat videos already exist, find a fresher angle or another story.

## B. SCRIPT
5. **Hook (sentence 1, about 3 s, 8–20 words)** uses one formula: action + absurd detail / paradox / "you" challenge / rule-legend. It must pass the triple hook: context, lean, snapback (docs/03).
6. Skeleton: hook → "You see," context → the hero gets mocked in short quoted joke lines → time-marker escalation → a "Wait, …?" beat → twist → "You see," + one everyday analogy → final physical image that calls back to the hook. **No CTA.**
7. A joke about every 10 s (hyperbolic comparisons). Present tense. Use "you" where possible. Specific numbers everywhere.
8. **Chronicles floor: every video lasts at least 61 s** (monetisation; `FLOOR_SECONDS`, checked again before upload). Aim for 62–80 s: about 230–290 words at about 3.7 words/s. If the voice comes out short, add a story beat; never pad with silence.
9. **Every clause must be actable**: a verb a character can do or a thing the camera can show. Rewrite abstract sentences.
10. Explain how the conflict started. Never let the ending drag.
11. Use v3 audio tags for expressiveness ([excited], [whispers], [amazed], questions). Aim for a lively, ~12-semitone delivery, not a monotone.

## C. VOICE AND AUDIO
12. **ElevenLabs: one take only. State the credit cost first and wait for an OK.**
13. Tighten with silence-only trimming (tools/tighten_voice.py). **Never clip a word.** The video may run longer instead.
14. Compress the voice (~3:1, 5–6 dB loudness range) so every word is equally present.
15. Music: a real downloaded track (new one every video), light/playful, continuous, mood shift at the twist, **~20 dB under the voice**.
16. SFX: real files only, **~8 hits per 10 s, ~12 dB under the voice**. Whooshes on camera moves, chimes/glock on reveals, cartoon foley locked to actions (squeaks, bloops, scrapes, thuds, register dings). About 1 in 3 scene changes gets a hit. Whooshes on camera moves come from the auto layer (`"auto": {"whoosh": true}` in video.json, rule 54); hand cues are for foley, reveals and special whooshes.
17. Master to -14 LUFS, true peak -2 dBTP. End about 0.3 s after the last word.

## D. CHARACTERS AND CAST
18. Locked style only (characters/rick.js): white round head, thick dark-brown brush outline, pear body, chunky limbs, expressive Ricks faces, brows always visible, hats worn on the crown.
19. **New cast every video.** Show a design sheet and get an OK before building.
20. **Faces stay PURE WHITE in every scene.** Characters are rendered unlit (white base + fixed soft shade). Scene lights, tints and color grades never touch characters.
21. Extras: **3+ characters on screen in ≥ 25% of frames** (crowds, rivals, witnesses). Every shot has someone who can react.
22. Visible-but-slight face glow (screen blend 0.4).
22b. **ONLY the characters are 2D cards. EVERYTHING else is real 3D geometry with the ink outline**: coins, chips, banknotes, paper, smoke, dust puffs,
    sweat drops, sparkles, flies/bugs, lamps, props, signs, "!" marks, energy rings, confetti. No flat 2D stickers/particles, ever.

## E. MOTION: SOMETHING HAPPENS EVERY FRAME
23. Build a **word-by-word action timeline** first: every clause gets (a) a story action and (b) a camera move. No clause without both.
24. Every shot stacks **at least 4 of the 7 layers, always including A or D, plus F and G**:
    - **A. Story action**: the character does exactly what the narrator says, ON that word.
    - **B. Face**: the expression changes every 0.3–0.8 s based on meaning; eyes dart; blinks; mouth flaps on quoted lines.
    - **C. Body**: sway, weight shifts, fidgets, props in hand move.
    - **D. Reactors**: others laugh, lean in, walk in, point, fall over.
    - **E. Props/FX**: sparks, glints, pours, smoke, steam, glow-ups, paper flutter, impacts, money raining.
    - **F. Living environment**: water, weather, flames, clocks, birds/bugs, smoke, twinkles, crowds. Always on.
    - **G. Parallax**: foreground objects close to the lens while the camera glides.
25. Something new starts about every 1 s (a gesture, an entrance, an FX pop, a prop move).
26. **No procedural wiggle as a substitute for acting.** No beat-pulsed nods or hops on syllables (his motion is measured flat around words).
27. Every noun and verb in the narration gets a visual. Abstract ideas become **labelled physical props** (a box labelled "LAW").

## F. CAMERA AND TRANSITIONS
28. **One continuous flight.** The camera moves on ≥ 83% of frames and never parks. A fast eased move (0.3–0.6 s) brings in each composition, then a slow drift with ±1–3° roll. Add subtle handheld noise, plus a real shake on impacts.
29. **New composition every ≤ 2.2 s**, done with camera moves, not cuts. **Hard cuts ≤ 2 per video, on a word onset.**
30. Transition toolkit (rotate them):
    - moving dissolve (6–10 f, both shots moving the same way)
    - pull-back reveal from a macro detail
    - tilt-up reveal (detail → face)
    - follow the object
    - orbit
    - foreground wipe
    - push through a door/window or into an object
    - look-through iris (mirror, porthole)
    - speed whip with motion blur
    - X-ray/cutaway dive
31. Alternate scale: macro → wide → face. Never two medium shots in a row. Typical head size is small (~7% of frame width); save big close-ups for reactions and punchlines.
32. **No body-part-only frames** (feet, legs, torso with no face): every frame shows a face or a named story object in action, with context around it (Ricks never does this).
    No hat-only or cropped-face frames, no over-zoom, no slow straight-line moves, and never an empty set. A no-face frame is allowed only as a macro of a named object doing something, inside a move that returns to a character.
33. White flashes: 0–1 per video, only for literal light (explosion, lightning).

## G. LOOK AND WORLD
34. Bright overall (target brightness ≈ 0.64). Night = saturated readable blue, not dark grey.
35. **≥ 4 distinct hue families per frame** (complementary accents in costumes, props and signs). Never a one-color grade or a heavy orange tint.
36. Dense, detailed, inked 3D sets. Backgrounds readable but softened by depth of field, never empty dark voids.
37. **3–6 in-world signs/labels per video** that carry a joke or a fact.
38. Captions: 1–2 words, Lilita One, white with a black outline, centred at y ≈ 1250–1350 of 1920 (tools/captions.py).

## H. STRUCTURE BEATS ON SCREEN
39. **Hook frame 0 = the hook happening**, the camera already moving fast, and a second visual beat (reveal, impact, glow, follow) by 2.5 s. Never an establishing shot.
40. **"You see," explanations stay physical**: a mechanism tour, the hero demonstrating, metaphor props, a flashback reenactment in a new set, or the camera diving into what's described. Never a talking head.
41. **Ending = the biggest spectacle of the video**, then reaction faces or an ironic sign, then cut ~0.3 s after the last word.

## I. PROCESS
42. Render on your own PC (RENDER.bat). The cloud is only for checking stills and previews.
43. Before the package goes out: render a still from the middle of EVERY shot, check the contact sheet, and run the QA gate on a preview.
44. Files: `<Projects>\<Project>\{Raw,Claude,Rendered}`, voiceovers also in a `Voiceovers` folder, never overwrite a previous render (name it _v2, _v3).
45. Never take the easy route. If a shot feels flat, add story actions, reactors, FX, environment and parallax, not more camera wiggle.
46. After each upload: log the stats and a diagnosis in docs/06, add corrections to docs/05, and update this rulebook if a rule changes.
47. Private tool: never copy into the public skill. Never commit API keys.

---

## PRE-DELIVERY CHECKLIST (all must be YES)
- [ ] Story with a person, a trick and a twist, not an explainer; the title passes the title test (A1–A4)
- [ ] The hook passes the triple hook and the visual hook rule (B5, H39)
- [ ] Every clause has a story action + camera move on the timeline (E23)
- [ ] Every shot has ≥ 4 motion layers incl. A/D + F + G (E24)
- [ ] New cast approved; faces pure white; extras in ≥ 25% of frames (D19–D21)
- [ ] Only characters are 2D; every particle/prop/FX is real 3D (D22b); no feet/legs/body-only frames (F32)
- [ ] ≥ 4 hue families, bright, 3–6 in-world signs (G34–G37)
- [ ] Mid-shot stills of EVERY shot checked: no empty, cropped, hat-only or over-zoomed frames (I43)
- [ ] `python3 tools/study/qa_motion.py preview.mp4` → **PASS** (≥ 95% moving, ≤ 4.5% dead, longest dead ≤ 0.7 s, moving area ≥ 30%, composition change ≤ 2.2 s, ≤ 2 hard cuts)
- [ ] Audio: one voice take, compressed, music ~20 dB under, ~8 SFX per 10 s at ~-12 dB, -14 LUFS, no clipped words
- [ ] Ending = spectacle + reaction/sign, cut ~0.3 s after the last word
- [ ] Output named so nothing old is overwritten

## 48. Nothing ships without the full gate
Before any RENDER.bat goes to the PC:
- (a) a low-res moving proxy of the WHOLE video passes `qa_motion.py`
- (b) no motion is quantised coarser than 0.02
- (c) every set has had a detail pass and is compared side by side with Ricks frames
- (d) every new voice was auditioned and approved
- (e) the pre-delivery checklist is ticked line by line

"Go" or "run it" does not skip this.

## 49. THE SETS ARE THE MAIN ATTRACTION
Sets must be as detailed as possible. Never slack off on the sets. The bar is docs/08 (Celyxi study). Every set must have:
- real architecture (trim, mullions, siding, porches)
- a textured ground with 3D clutter
- props in every corner
- something alive (animals, birds, people)
- haze and depth of field
- story-driven light or weather

Every "it's like…" analogy is shown as its own designed character and set. Compare stills side by side with `reference/celyxi/` before approving.

## 50. Fresh background music every video
Never reuse a music track from a previous video. Keep a music log (video → track → licence) and check it before every mix.
- Pick a NEW track that fits the story's mood (casino = swing/jazz, heist = sneaky pizzicato, business rise = upbeat funk, etc.).
- If nothing in your folder fits, find 3 free-licence options (Pixabay / Mixkit / Freesound CC), pick one, and add it to the folder.
- Credit CC BY tracks in the description.
- The music can change mood at the twist (two cues) instead of one loop the whole way.

## 51. Every camera key stays inside the set
A camera fitted to "include everyone" can fly backwards through a wall or above a ceiling. Clamp every camera key inside the set's
walls and ceiling, and scan every frame for it before rendering.

## 52. Motion blur is automatic
The engine averages sub-frames across a half-frame shutter whenever the camera moves faster than ~20 px per frame
(`engine/parts/50_tail.js`), never across a hard cut. Actors and the world stay at frame f; only the camera moves inside the shutter.
Leave it on. A story can tune it with `export const MOTION_BLUR = { px: 10, max: 12, shutter: 0.5 }` or turn it off with `false`.

## 53. Every set has air
Each light preset declares its atmosphere: `atmo: 'dust' | 'embers' | 'snow' | 'rain' | 'haze'` with `atmoAmt` (0–1), optional
`atmoCol`/`atmoSize`, and, outdoors or in big halls, ground fog: `hfog` (density, ~0.1–0.3), `hfogTop` (m), `hfogCol`, `hfogStart` (m).
Interiors default to dust, fires and forges to embers, candle rooms and casinos to haze. Sets without air set `atmoAmt: 0` so the
blend between sets fades it. Particles and fog never touch the cards (faces stay pure white, rule 20).

## 54. The auto sound layer
`video.json` gets `"auto": {"whoosh": true, "twist": <frame of the reveal word>, "sidechain": true}`. The mixer then reads the camera
(`tools/camera_events.mjs`), drops a whoosh on each fast move (sized by speed, panned with the move, never within 12 frames of a hand cue),
dips the music for the second before the twist and hits a stinger on it, and ducks the music smoothly under the voice.
Hand cues may pan: `[frame, "sfx", dB, -0.6]` or `[frame, "sfx", dB, {"at": [x, y, z]}]` to follow a point in the set.

## 55. Nobody freezes: the idle layer
Create the card factory with the frame: `K.cardMaker(T, CAST, out, 1.15, f)`. Every actor then blinks, lets its eyes drift and
breathes (±1.1% squash about the feet, its own rhythm seeded by name) unless the call sets `blink`, `look` or `breath: false` itself.
This is life between actions, not acting: rule 26 still holds, every beat still needs a story action.

## 56. Mouths follow the voice
`make_video.py build` writes `web/mouth.js` from the existing take (`tools/mouth.py`, no voice is generated). In story.js:
`import { MOUTH } from './mouth.js'` and give the speaker on screen `talk: K.talkAt(MOUTH, f, from, to)` for the frames of their
quoted line. Five mouth steps: closed (the expression's mouth), small, mid, o, wide. Everyone else keeps the closed mouth.
`talk: true/false` still works for crowd chatter.

## 57. Characters sit in the set
Cards get a contact shadow that is dark and tight on the floor and fades as the actor lifts (`ground` sets the floor height), plus
a light wrap: 5 px of the set's colour bleed into the silhouette edge (`wrap` in the light preset, default 0.3, 0 turns it off).
The wrap touches the outline only; faces stay pure white (rule 20).

## 58. Geography goes on a map, never in a caption
When the story moves between places, show it on the map kit (`engine/parts/36_map.js`): `mapBoard(G, {title, land, labels})`
puts a parchment chart on a board, `MAP.route()` draws a dashed route with a ship, coach or pawn riding its tip, `MAP.pin()`
drops a labelled pin, `MAP.stamp()` slams a year seal. Drive them in worldAt with `W.maps = { name: { routes, pins, stamps } }`
(0..1 each). Coasts are simplified shapes (`blobLand` for invented places like Poyais); real places keep their real relative
positions. Pair each stamp with a camera kick and a hit cue.

## 59. Light glows, sun rays only toward the sun
`bloom` (0..1, `bloomThr` default 0.97) in a light preset makes lamps, bulbs, glints and the sun glow; `shafts` (0..1) adds rays
from the sun when it is in front of the camera (set `az`/`el` so it is). Cards never bloom and never get glow on them (rule 20).
Use bloom 0.4-0.8 on lamp-lit and sunny sets, shafts 0.5-0.8 on outdoor shots facing the sun, 0 indoors.

## 60. Nothing passes through anything: run the scene check
`make_video.py <slug> check` (part of `look` and `finish`) walks the whole video and lists, with output frame ranges:
props passing through props (a moving object, or a small prop whose centre sits inside something big), solids cutting through
an actor's head, heads more than 35% hidden behind a solid, and the camera's subject blocked by a wall or prop. Fix every line
before the render: move the prop or the actor, raise the camera, or shift the path. Opt outs, only when it is meant: actor extra
`{check: false}` (a deliberate peek), `mesh.userData.noCheck = true` (effects), `export const CHECK_OK = ['shot id']` in story.js
(a wipe past a door frame). Ships: passengers stand at `deck()` spots between the masts; sails hang above head height.

## 61. Words stay sharp in motion blur
Motion blur moves the world and the actors with the shutter, so whatever the camera tracks stays sharp and only the rest
smears. Any readable text on screen (everything made with `sign()`, and meshes registered with `text(mesh)`) is never allowed
to smear more than 4 px: the shutter closes down for that frame.

## 62. Pace: tempo
`"tempo": 0.75` in video.json plays the whole story 25% slower without touching story.js: the engine renders in-between frames,
the existing take is stretched with ffmpeg atempo (pitch kept, no new voice), captions and every cue follow. story.js and
video.json keep story frames; `--frames` for stills also takes story frames. Default 1. Check the result stays under ~90 s.

## 63. Not everything in one room: use the ready-made scenes
Twelve whole sets are ready (docs/10_SCENES.md): street, ship at sea, courtroom, throne room, army camp, desert dig, castle,
railway station, market square, prison, snowy mountain, press room. A video moves through at least two different places when
the story does; build them with `setX(x, z, opts)` in world.js and place them with `K.place(name, x, z, opts)` in story.js
(spots for actors, named cameras, the matching light preset). Change the options (seed, colours, names) so two videos never
look the same, add the story's own props on top, and run the scene check.

## 64. Sets look used, lit and alive (the look layer)
Every toon material is weathered (tone per piece, organic stains, run-off streaks on walls, damp and moss at the base, worn floors,
ruts, puddles with a damp rim) and takes light by its kind (varnish, oiled or rusty metal, gold, glass reflect the sky; puddles catch
lamp glints). Light preset keys: wear, moss, wet, gloss, clouds, wind, windDir, waves, atmo (dust, motes, leaves, sand, snow, blizzard,
rain, embers, haze). Set builders add the life: cloth() for flags, sails, banners, pages and flaps; rope() for rigging, chains and
lines; flame() lights, flickers, sparks and smokes; emitter() for steam, spray and fountains; lightShaft() and halo() for visible
light; lkWear()/lkRuts() where people walk and carts roll. Sails only belly away from the mast, their corners stay tied, rigging
stays clear of the canvas: the scene check tests cloth and ropes every frame. Keep the ink: realism comes from wear, light and motion,
never from dropping the outlines.
Light and depth keys (per scene, each one can be switched off if a shot gets slow): reflect (y of the water or puddle plane: a real
half-resolution mirror pass; null = sky tint only), envMaps (cube map per set for glass and polished metal, captured once), fireShadow
(the nearest fire casts soft, moving shadows), relief (parallax depth of bricks, cobbles, boards; 0 = flat), bounce (warm-cool fill in
shade), rim (edge light against the sun), cloudShadow (clouds drifting over the ground), godRays (sun beams that follow the sun:
sunShaft() through windows and between roofs). Big stone work is real geometry (mergeBoxes: pyramid courses, obelisk blocks, castle
stones); stones that only stand out of a wall use flatNd so they catch light without filling the wall with ink.

## 65. The hook is an impossible action, never a date (measured, 22 Dec 2026)
Mean retention of our first six videos in this style: 116% at 3 s, 110% at 5 s, 89% at 10 s, 70% at 20 s, 63% at 30 s, 38% at the end.
All of them opened with "In [year]". The first sentence is now somebody doing something, plus the part that cannot be true.
The year comes later, once. The story object is on screen at frame 0, large.

## 66. Seconds 5 to 20: a second surprise, not a biography
This is where most viewers leave. The second sentence adds a new surprise. By 10 s something goes wrong or somebody doubts the hero.
Who the person was is told in half a sentence, attached to an action.

## 67. Pace, dialogue and jokes
About 3.5 words per second: few full stops, at most 9 written pauses. At least one spoken line (better two or three) and a joke about every 10 s.
A spoken line is a documented quote, or the question the viewer is asking. Never invent words for a real, named person.

## 68. No mould
Do not repeat "You see", "Wait" and "Today" from video to video (one at most). Change the structure between neighbours, and make the last line
send the viewer back to the first. **`python tools/script_check.py <slug>` must pass before any voice is paid for** (`make_video.py <slug> voice` runs it).

## 69. Bodies act, silhouettes differ
Use `act` (docs/10_SCENES.md) so people hammer, carry, run, kneel or phone instead of standing with an arm up. The story object is drawn about
1.5 times larger than life (`propS`). The lead has a colour and a silhouette nobody else has (`build`, `cape`, `skirt`, hat). Props fit the period.
Run `node tools/cast_sheet.mjs <slug>` and show the sheet before building. Do not use the same set in two neighbouring videos.
