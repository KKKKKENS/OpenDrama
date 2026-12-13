---
name: openfilm-short-drama-editing
description: >-
  Director-grade workflow for editing modern urban/live-action Chinese AI short dramas
  (e.g., 豪门/掉马/先婚后爱爽剧) in OpenFilm Studio. Activate when editing modern short-drama
  episodes in OpenFilm with raw AI clips, editing notes (剪辑备注), bilingual subtitles,
  vocal separation, and modern Douyin/Hongguo-style royalty-free BGM. For 3D animated
  historical/costume time-travel or system-flow漫剧, use openfilm-3d-historical-anime-editing instead.
---

# OpenFilm AI Short-Drama Director's Cut Workflow

Follow this end-to-end editing standard when assembling AI-generated short drama episodes in OpenFilm Studio. Always run `openfilm` first and read OpenFilm's built-in `film` and `media` skills before editing `film.html`.

## 1. Creative Structure & Pacing (Never Plain Linear Slideshow)

- **Spoiler-Free Suspense Hook**: Avoid generic screaming cold opens or spoiling the climax reveal. Open with high-intrigue mystery (e.g., a key clue/SMS on black, a sudden smash-cut to a stunned reaction or symbolic detail) that creates dramatic irony without giving away the final payoff.
- **Non-Linear & Match-Cut Momentum**: Use crisp minimalist chapter/time stamps (e.g., `两小时前 · <地点>` → `晚 7:30 · <地点>`) and action match-cuts between scenes.
- **True Shot-Reverse-Shot & Intercutting**: Never let AI clips play out awkwardly long silent pauses or static multi-clip monologues. Split long pauses with silent reaction cutaways, insert tight detail shots during confrontations, place a brief memory-flash callback at the recognition beat, and cross-cut climactic action with stunned reactions.
- **Tight Runtime**: Trim dead lead-in/lead-out air around dialogue (keep only 0.2–0.5s natural reaction breath). Honor every trim, crop, mute, and flaw note in `剪辑备注.txt`.

## 2. Zero-Jitter Video & Clean Visual Packaging

- **Never Animate `scale` on `<video>`**: AI footage (24fps) already contains subtle camera motion; CSS `scale` keyframes (`pushSlow`/`pushFast`) cause Chromium subpixel jitter/wobble. Keep `<video>` elements rock-steady without zoom animations.
- **Native Framerate Discipline**: Keep all moving, panning, and dialogue shots at `speed="1"`. Use `speed="0.8"` only on select steady, silent close-ups (e.g., pouring wine) and never pair slow-motion with CSS zoom.
- **Inline CSS Cropping**: When cropping out edge artifacts (e.g., stray hands/glitches), set `left`, `top`, `width`, `height`, and `object-fit: cover` directly in the clip's inline `style="..."` attribute (OpenFilm reads box geometry from inline `style`, not CSS classes).
- **Scene Color Tone**: Differentiate acts cleanly with subtle static CSS `filter` grades per scene (warm golden-hour vs. rich banquet contrast vs. cool high-contrast thriller).
- **Bespoke Deterministic Overlays**: Write all title cards, timestamps, SMS/namecard/document callouts, paint-out patches, and minimalist outro cards as deterministic HTML pages (`window.film = { duration, frame(t) }`, pure function of `t`). Visually verify alignment with `openfilm look`.

## 3. Clean Vocal Separation & Audio Hygiene

- **Strip Baked-In AI BGM**: AI clips commonly contain clashing background music. Before assembling, audit clip audio and isolate dialogue on spoken clips using local ONNX MDX-Net (`Politrees/UVR_resources` `UVR-MDX-NET-Voc_FT.onnx` via `onnxruntime` + NumPy STFT/ISTFT), normalizing quiet whispers gently and remuxing with `ffmpeg -c:v copy` (zero video re-encode). Replace non-dialogue clips with clean silence + intentional foley.
- **Audit Deep Male Voices**: Always listen back to separated vocal reels. If a deep male line sits over heavy low drums and gets attenuated by MDX-Net, rescue that short window via surgical vocal-band EQ (`210Hz–5.5kHz` + spectral denoise + tight fade) blended into the vocal track.
- **Check Clip Flaws**: Mute clips noted as having phantom voices; trim gibberish heads/tails cleanly.

## 4. Modern Douyin / Hongguo Style Royalty-Free BGM & Beat-Drop Sync ("卡点")

- **Avoid Dated Stock Tropes**: Avoid old documentary pizzicato strings, tribal frame drums, or cheesy vocal-rap tracks with English profanity. Match current Douyin/Hongguo hit short-drama aesthetics:
  - **甜宠 / 先婚后爱**: Bright modern acoustic-guitar pop / warm chill-pop groove.
  - **豪门压抑 / 暗流**: Sleek neo-noir synth bass, dark cyberpunk synthwave, or minimal pulsing synth arpeggios.
  - **虐心 / 逼迫威胁**: Modern aching piano + solo cello for emotional contrast before the turn.
  - **扣腕护妻 / 高燃打脸 / 掉马反转**: Pure instrumental Phonk, dark electro-house / Vina-House drops with crisp dead-silence cut-outs ("拉闸") + heartbeat right before key lines/cliffhangers, ending on a hard impact hit at the final cut to black.
- **Frame-Accurate Beat Drops**: Measure exact 0.1s RMS jump timestamps on chosen BGM tracks and set `#t=in,out` so the main bass drop hits on the exact visual impact frame (e.g., wrist grab, 90-degree bow, red wine spill).
- **100% Commercial Copyright Safety**: Never use copyrighted Douyin/streaming pop songs. Use OpenFilm's free CC0 library (`openfilm get music-search` / `sfx-search`), user-provided Pixabay/CC0 assets, or verified royalty-free/CC0 online sources when the local library is insufficient. Keep `assets/` clean—delete any auditioned tracks not referenced in `film.html`.

## 5. Native Borderless Bilingual Subtitles & Verification

- **Native Caption Track**: Output timed Chinese + English cues to a dedicated `<track kind="captions" src="captions/bilingual.vtt">` (do not draw subtitles inside HTML pages, and remove auto-reflow sidecar `.vtt` tracks that split bilingual lines). Style with `STYLE ::cue` (`background: none`, crisp dark outline + drop shadow) and `::cue(c.en)` for a refined smaller warm-cream English second line.
- **Sequential `openfilm look` Verification**: Run `openfilm look` sequentially (never run two `openfilm look` commands concurrently—they collide on `.film/cache/look/.mix.wav`). Check determinism, zero audio-level warnings, `--loudness=-14`, and visually read every overlay, crop, subtitle, title, and outro frame before presenting the cut.
