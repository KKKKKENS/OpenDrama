# Sample Episode 01 — 《逆时当铺 · 最后一秒》 (*The Reverse Pawnshop · Ep. 01*)

A 100% original, copyright-free 5-shot micro-drama produced end-to-end on a single local **NVIDIA RTX 4060 8 GB** using the open-source **OpenDrama** pipeline:

1. **Cast & Location References**: Generated locally via ComfyUI (`Qwen-Image 2.1`) — 2 original characters (`苏晴 / Su Qing`, `沈默 / Shen Mo`) + 1 neo-noir set (`逆时当铺 / Time Pawnshop`).
2. **Pre-Render Machine Verification (`opendrama check 1`)**: Verified cast reference order, `<Picture N>` bindings, English-outside-dialogue formatting, and zero anonymous background figures before touching the GPU.
3. **Multi-Reference Audio-Video Rendering (`opendrama render 1`)**: Rendered all 5 shots (`S1-01` – `S1-05`, 1248×704 @ 24 fps, native synchronized Mandarin dialogue & foley) via local ComfyUI (`MiniMax H3 Ref2VA` int8 + `SelfLiftH3Sampler` + `BlockSparseAttention`).
4. **Original Score & FFmpeg Assembly (`edit.mjs`)**: Locally generated instrumental neo-noir underscore (`MiniMax Music 3`), vocal-clear audio ducking, bilingual Chinese/English ASS subtitles, minimalist cinema title & cliffhanger end cards, and two-pass EBU R128 loudness normalization (`-14 LUFS`, `≤ -1 dBTP`).

## Files in This Example

- `cast.json` — Cast & location registry used by `pipeline/lib/refs.mjs`
- `episodes/ep001/script.md` — Original bilingual screenplay
- `episodes/ep001/episode.json` — 5-segment storyboard manifest
- `episodes/ep001/prompts/S1-01.txt` … `S1-05.txt` — Multi-reference H3 video-audio prompts
- `edit.mjs` — Re-runnable FFmpeg assembly script (follows `skills/drama-edit/references/ffmpeg.md`)
- `edit-notes.md` — Shot-by-shot cut list, timing, loudness & QA notes

> Raw reference images (`refs/`), rendered clips (`clips/`), local `opendrama.config.json`, and `workflow-api.json` are excluded by `.gitignore` to keep the repository lightweight and private-by-default. Watch or download the full finished MP4 from the [v1.0.0 GitHub Release](https://github.com/KKKKKENS/OpenDrama/releases/tag/v1.0.0).

## Run Checks Locally

```bash
# Copy config.example.json into this directory as opendrama.config.json,
# add your own refs/ and workflow-api.json, then run:
node ../../pipeline/opendrama.mjs check 1
node ../../pipeline/opendrama.mjs render 1
```
