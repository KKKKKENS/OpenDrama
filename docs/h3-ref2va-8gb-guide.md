# MiniMax H3 Ref2VA on a Local GPU (8GB+ VRAM recommended)

[简体中文](h3-ref2va-8gb-guide.zh.md) | English

OpenDrama v2.2 has two render engines. **Cloud Seedance** needs no GPU (bring your own key in the web workbench).
**Local MiniMax H3 Ref2VA** runs on your local GPU (8GB+ VRAM recommended, tested on an **RTX 4060 8GB**) and generates picture and
**native lip-synced audio** (dialogue, delivery, ambience) in one sampling pass, so no external TTS or lip-sync
tool is needed.

This guide covers the local engine and the standalone runner in [`templates/h3-ref2va-8gb/`](../templates/h3-ref2va-8gb/).
It is the same setup used to render a full season unattended, with every machine-specific path removed.

## What runs where

| Stage | Where | Notes |
|---|---|---|
| Character / prop / set references | GPU, Qwen-Image 2.1 (any image model works) | 3–4 references per shot |
| Picture + native audio per shot | GPU, `MiniMaxH3ReferenceToVideo` | 768×1376, 24 fps, up to 141 frames (~5.9 s) |
| RawH3 master (all shots, original audio) | CPU, FFmpeg | bare cut for Jianying / Premiere |
| Subtitle timing | CPU, faster-whisper int8 | timing only; the script text is displayed |
| Loudness + BGM ducking | CPU, FFmpeg | 2-pass loudnorm to -12.5 LUFS, BGM at -24 dB, -18 dB on `bgm_lift` shots |
| CN master | CPU, FFmpeg + libass | burned subtitles + final mix |

## The 8GB profile

| Setting | Value |
|---|---|
| Video model | `minimax_h3_hybrid_fl2va_ref2va_b25-49-int8.safetensors` (int8 hybrid) |
| Text encoder | `qwen3vl_32b_minimax_h3_int8_convrot.safetensors` (int8 Qwen3-VL) |
| Video VAE | `minimax_h3_video_vae_fp16.safetensors` |
| Audio VAE | `minimax_h3_audio_vae_fp32.safetensors` |
| Upscaler | `h3_upscaler_lms_v0.1_fp32.safetensors` (unloaded after use) |
| Size / length | 768×1376, 141 frames at 24 fps |
| Sampler | `SelfLiftH3Sampler`, 12 steps, transition at step 6, low-res pass at 0.6 |
| Low-VRAM | `MiniMaxLowVRAMAttention` head chunks 2, `MiniMaxChunkFeedForward` chunks 2 (threshold 4096) |
| Attention | `ModelAttentionBackend` + `BlockSparseAttention` (set `sparse_attention: false` if you do not have them) |
| Sigma shift | video 12.0, audio 3.0 |

On 16 GB of system RAM, long sessions slow down as ComfyUI gets paged out. Restarting ComfyUI between episodes
(`--restart-between`) keeps segment times steady.

## Requirements

- ComfyUI with the MiniMax H3 nodes and model files above, plus VideoHelperSuite (`VHS_VideoCombine`) and the
  H3 SelfLift sampler node. Before rendering, the runner reads `/object_info` and stops with the list of missing node
  types, so you never spend GPU time on a workflow that cannot run.
- Python 3.10+ with `requests`; for subtitle timing `faster-whisper` and `numpy`
  (`pip install requests faster-whisper numpy`) and a local faster-whisper model (large-v3-turbo recommended).
- FFmpeg with libass on `PATH`.
- A Chinese font for subtitles: `Microsoft YaHei` on Windows, `Noto Sans CJK SC` on Linux/macOS (`subtitle_font`).

## Episode format

Either write an episode JSON like [`episode.example.json`](../templates/h3-ref2va-8gb/episode.example.json):

```json
{
  "episode_id": "EP01",
  "title": "雨夜便利店 · 第 1 集",
  "ref_paths": { "lin_xia": "refs/lin_xia_full.png", "store": "refs/env_convenience_store_night.png" },
  "shots": [
    {
      "shot_id": "S03", "seed": 20261203, "frames": 141, "refs": ["lin_xia", "store"], "bgm_lift": true,
      "h3_prompt": "<Picture 1> is Lin Xia. <Picture 2> is the store. ... says in Mandarin: <d>你先坐下。</d>",
      "canonical_cn_subtitle": ["你先坐下"]
    }
  ]
}
```

or export **H3 JSON** from [OpenDrama Studio](https://drama.thexingqiaoai.com) step 4. Since v2.2.0 the export carries a
`local_h3_ref2va` block (profile, `ref_paths`, per-shot `h3_prompt`, `refs`, `seed`, `frames`, subtitle clauses);
put your reference images next to the JSON under `refs/` and pass the file to the runner as is.

Rules that save GPU time:

- Every shot needs 1–4 references; ComfyUI rejects a Ref2VA job with none. Put a character in every shot (a hand,
  a back, a small figure in the distance).
- A named character who appears on a screen, in a photo or far away still needs their reference, or H3 invents a
  stranger.
- Keep dialogue inside `<d>…</d>` and repeat it in `canonical_cn_subtitle`; Whisper only provides timing.

## Running it

```bash
cd templates/h3-ref2va-8gb
cp config.example.json config.json   # fill in ComfyUI folders, BGM, whisper model

# 1. Build every workflow without contacting ComfyUI or the GPU
python run_h3_ref2va.py --config config.json --episode my-ep01.json --dry-run

# 2. Render and finish (re-run after any crash; valid shots are skipped)
python run_h3_ref2va.py --config config.json --episode my-ep01.json my-ep02.json --restart-between

# 3. Rebuild masters from existing clips (e.g. after editing subtitles)
python run_h3_ref2va.py --config config.json --episode my-ep01.json --post-only
```

Output per episode in `out_root/<EP>/`:

- `<EP>_CN_9x16.mp4`: 1080×1920, burned subtitles, final mix, ready to post
- `<EP>_RawH3_9x16.mp4`: 1080×1920, no subtitles, original H3 audio, for your own edit
- `clips/` per-shot clips, `build/` ASS subtitles + `whisper_timestamps.json`, `logs/` the exact workflow per shot,
  `build_summary.json` timings, retries, loudness and cleanup

## Unattended safeguards

- **Checkpoint resume**: a shot whose clip has video + audio and the requested length is skipped.
- **One retry, silently**: a technical failure (crash, OOM, empty file) gets one retry. If `comfy_python` and
  `comfy_main` are set, ComfyUI is restarted in the background first (`CREATE_NO_WINDOW` on Windows, no console
  window). The runner only ever stops the ComfyUI process it started itself.
- **Cache cleanup per episode**: models are unloaded (`/free`) and only this episode's ComfyUI output subfolder,
  ComfyUI `temp/` and the uploaded reference copies (prefixed `od_h3_<EP>_`) are deleted. Your references and masters
  are never touched.

## License

OpenDrama is source-available and free for non-commercial use under the PolyForm Noncommercial License 1.0.0.
Commercial use of the software needs a license (see [COMMERCIAL.md](../COMMERCIAL.md)). Videos you make are yours.
Models, ComfyUI nodes and LoRAs keep their own licenses; check them before publishing.
