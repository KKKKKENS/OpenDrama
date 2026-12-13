---
name: openfilm-3d-historical-anime-editing
description: >-
  Director-grade OpenFilm Studio editing workflow for 3D animated Chinese
  historical/costume time-travel and system-flow short dramas (3D古装/历史穿越/系统流漫剧).
  Activate when editing 3D ancient/costume
  comedy-shuangju episodes with raw AI 3D clips, system voice-over + HUD panels,
  vertical calligraphy character cards, Chinese-cinematic CC0 BGM, and minimalist
  ink-black cinema outros. Do not use for modern urban/live-action short dramas
  (use openfilm-short-drama-editing instead).
---

# OpenFilm 3D Historical & System-Flow Anime Drama Workflow

Follow this director's cut standard when editing 3D Chinese historical time-travel / system-flow漫剧 in OpenFilm Studio. Always run `openfilm` first and read OpenFilm's `film` and `media` skills before editing `film.html`.

## 1. Viral 3D GuoMan Pacing & QC Discipline

- **Golden 3-Second Smash-Cut Opening**: Never open with slow linear build-up. Create a 2–3 shot reverse-cut sequence in the first 2.5–3s (e.g., head lift → judge desk-slam → eyes snapping open) to establish immediate life-or-death stakes and fix any delayed AI SFX timing.
- **Tight Shot Cadence (~2–3s avg)**: Trim dead lead-in/lead-out air tightly around every spoken line (0.15–0.3s breath). Keep human dialogue at native `speed="1"`; disembodied System VO may run at `speed="1.05–1.14"` for snappier comedic rhythm.
- **Strict QC Artifact Removal**: Always check episode QC notes (the QC verdict and the final cut list) before cutting—trim out AI limb twists, disappearing props, unwanted giggles, and off-script panting.
- **Rock-Steady Video**: Never animate CSS `scale` on `<video>` (causes 24fps subpixel jitter). Differentiate acts with subtle static CSS `filter` tones only.

## 2. Audio Hygiene, Vocal Separation & 4-Phase CC0 Score

- **Strip Baked-In AI BGM**: Isolate dialogue on all spoken raw clips using local ONNX MDX-Net (`UVR-MDX-NET-Voc_FT.onnx` via `onnxruntime` + NumPy STFT/ISTFT), normalize consistently, and remux with `ffmpeg -c:v copy`. Always listen back to the vocal audit reel to confirm deep male voices remain full-bodied.
- **Clean Mutes & Zero Quiet-Clip Warnings**: Mute non-dialogue / System-VO / flawed-audio clips (`muted`) instead of layering `-50 dB` room-tone beds that trigger OpenFilm level warnings and muddy silence drops.
- **Avoid Weeping Folk / Cheap MIDI Stock**: Do not use sluggish sorrowful folk loops or cheap 8-bit MIDI flute tracks. Curate commercial-safe OpenFilm CC0 BGM in a 4-phase emotional arc with measured 0.1s beat-sync:
  1. **Crisis / Courtroom Tension**: Deep taiko + sparse guqin pulse building via accelerating ritual drums straight into the Title Card slam.
  2. **System Awakening**: Clean music-free bed (only sci-fi shimmer, crisp ding, and magic sparkle) so sassy System VO lands cleanly.
  3. **Comedy Counterattack**: Sleek playful pizzicato groove that **hard-cuts to dead silence ("拉闸")** + dry freeze-pop right before a System fact-check punchline.
  4. **Reversal Climax → Cliffhanger**: Xiao flute lead-in dropping on the exact reveal frame into driving guzheng + strings, hard-cutting on the closing twist into dark sub-bass guzheng tension, then pure dead silence for the final deadpan line.
- **Layered Cinema SFX**: Split crisp primary hits (trimmed wooden gavel crack, rapid wooden abacus clacking, knee-on-stone thud, Peking-opera gong/drum sting) and secondary sub-layers (trailer sub-boom, hologram shimmer, sparkle) across two non-overlapping audio tracks.

## 3. High-Fashion 3D GuoMan Visual Packaging (Deterministic HTML Pages)

Every overlay page must be a pure function of `t` (`window.film = { duration, frame(t) }`), editable as DOM elements, and kept completely clear of faces and the bottom subtitle zone (`bottom: 0–180px`):

- **Vertical Calligraphy Character Intro Cards**: On each main character's first dominant shot, slide in a borderless vertical-rl calligraphy plate (`STXingkai` ivory name + fine gold vertical hairline + `STZhongsong` role + tiny red square cinnabar seal `官/令/商/匠`) over subtle radial ink mist in open negative space.
- **Calligraphy Title Card Slam**: Metallic warm-gold `STXingkai` title + crimson episode pill + refined English subtitle in the lower half over a bottom vignette, leaving the protagonist's comic reaction clear above.
- **Cyber-Ancient Holographic System HUDs**: Translucent obsidian-navy glass with glowing cyan (quest/tip), gold-cyan (reward), or urgent crimson-cyan (deadline/punishment) frame, corner brackets, subtle scanlines, light sweep, and animated progress bar—positioned opposite the protagonist's face to match in-scene blue lighting.
- **Deduction / Logic Callouts**: When a key contradiction lands (e.g., conflicting dates/clues), pop compact dark-gold ledger pills along the top safe margin capped with a tilted crimson seal stamp.
- **Minimalist Matte-Ink Cinema Outro (Strict Aesthetic Rule)**:
  - **NEVER** use tech grids, glowing orbs, loud red banners, neon yellow/cyan text, cartoon boing sounds, or bright gong crashes on the ending card.
  - Use a crisp **1.5–1.8s pure matte obsidian-black card** (`#070708`), centered ivory `STXingkai` calligraphy (`未完待续`) paired with a tiny red cinnabar episode seal (`壹`/`贰`…), whisper-thin gold hairlines, one quiet `STZhongsong` metadata line (`第 X 集 · <集名> | 下集 · <下集名>`), and understated tracked-out English (`EPISODE XX · TO BE CONTINUED`).
  - End with a short deadpan silence beat followed by a hard cut to matte black + **one restrained, dry low drum thud**.

## 4. OpenFilm Caption Layering & Verification

- **Top-Track Bilingual Captions**: Place `<section id="track-captions"><track kind="captions" src="captions/bilingual.vtt" srclang="zh" label="中英双语"></section>` as the **very first `<section>`** in `<body>` (above overlays and video—placing it below video hides captions). Style WebVTT with single-line CSS rules (`background: none`, crisp dark drop shadow, `line:85% align:center`, warm-cream `<c.en>` English line, glowing cyan `<c.sys>` for `【系统】` cues).
- **Clean Assets & Sequential Look**: Delete all unused auditioned files from `assets/`. Run `openfilm look --loudness=-14` and targeted full-res `openfilm look <timestamps>` sequentially—confirm zero warnings, zero track overlaps, deterministic frames, clean caption rendering, and unobstructed overlays before presenting.
