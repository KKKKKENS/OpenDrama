# Edit Notes — `sample-ep01` (《逆时当铺 · 最后一秒》)

- **Final output**: `final/sample-ep01.mp4` (published to GitHub Release `v1.0.0`)
- **Duration**: 34.71 s (30.78 s drama + 3.80 s ink-black cliffhanger end card)
- **Video**: 1280×720, 24 fps, H.264 High@L4.1, `yuv420p`, `+faststart`, ~2.58 Mbps (11.19 MB)
- **Audio**: AAC-LC 192 kbps, 48 kHz stereo; two-pass EBU R128 loudness **−14.1 LUFS**, LRA 7.9 LU, True Peak **−1.0 dBFS**
- **Hardware**: Single local NVIDIA GeForce RTX 4060 8 GB (`MiniMax H3 Ref2VA` int8 + `Qwen-Image 2.1` + `MiniMax Music 3`)
- **Total GPU production time**: ~60 min end-to-end (~7.3 min for 5 reference images + ~50.3 min for 5 AV clips + ~2.7 min for original BGM + 15 s FFmpeg assembly)

## Cut List

| Shot | Source Duration | In → Out | Kept | Subtitle Cue (Relative) | Notes |
|---|---:|---:|---:|---|---|
| `S1-01` | 6.58 s | 0.25 → 6.45 s | 6.20 s | 2.30–6.05 s | Cold-open hook (Su Qing bursts in + slams watch); opening title overlay at 0.30–2.20 s |
| `S1-02` | 6.58 s | 0.40 → 6.48 s | 6.08 s | 2.38–5.95 s | Shen Mo lifts glowing pocket watch by brass chain under Edison lamp |
| `S1-03` | 7.29 s | 0.35 → 6.95 s | 6.60 s | 2.95–6.45 s | Counter two-shot cutting to OTS Su Qing confrontation |
| `S1-04` | 7.29 s | 0.30 → 6.20 s | 5.90 s | 2.55–5.45 s | Slow push-in on Shen Mo holding glowing blue pocket watch; 0.74 s silence beat after reveal |
| `S1-05` | 6.58 s | 0.45 → 6.45 s | 6.00 s | 2.20–5.75 s | Tight cyan/amber close-up on Su Qing; hard cut to end card after 0.51 s beat |
| `END` | — | — | 3.80 s | — | Ink-black cinema end card with next episode title (`下集：《三年前的雨夜》`) |

## Sound & QA Verification

- **Dialogue verification**: Local CPU `pipeline/asr.py` (`faster-whisper large-v3-turbo`) verified all 5 Mandarin lines match `script.md` word-for-word with word-level timestamp alignment for bilingual ASS subtitles.
- **BGM & ducking**: Locally generated copyright-free instrumental neo-noir score (`MiniMax Music 3`), seamlessly crossfade-extended to 34.58 s and sidechain-ducked under dialogue (`ratio 4.5`, `lowpass 11 kHz`).
- **Visual inspection**: Verified 7 extracted frames across all 5 shots, opening title overlay, bilingual subtitles, and end card — consistent character faces/wardrobe, cohesive antique clockshop lighting, sharp legible typography, zero edge glitches.
