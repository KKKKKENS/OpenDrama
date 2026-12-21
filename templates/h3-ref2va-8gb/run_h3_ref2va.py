#!/usr/bin/env python3
"""
OpenDrama · MiniMax H3 Ref2VA episode runner (8GB VRAM profile)

Renders a whole episode unattended with MiniMax H3 Reference-to-Video+Audio in a local
ComfyUI, then finishes it on the CPU:

  1. per shot: upload 1-4 reference images (Qwen-Image 2.1 character / prop / set refs)
     and render picture + native lip-synced audio in one pass (int8 H3 + int8 Qwen3-VL +
     fp32 audio VAE, low-VRAM attention and feed-forward chunking; tested on an RTX 4060 8GB)
  2. checkpoint resume: shots that already pass the technical check are skipped; a technical
     crash gets one retry after a silent ComfyUI restart (only if the runner manages ComfyUI)
  3. RawH3 master: all shots concatenated, original H3 audio, no subtitles (for your NLE)
  4. subtitles: local CPU faster-whisper (int8) supplies timing only; the script text is shown
  5. audio: 2-pass loudnorm of the dialogue, BGM normalised and ducked under it, limiter
  6. CN master: burned ASS subtitles + final mix
  7. cleanup: models unloaded, this episode's ComfyUI outputs / temp / uploaded copies removed

Input: either a native episode JSON (see episode.example.json) or the H3 JSON exported from
OpenDrama Studio step 4 (schema opendrama-h3-v1 with a local_h3_ref2va block).

Use --dry-run to build and save every ComfyUI workflow without touching ComfyUI or the GPU.

Source-available under the PolyForm Noncommercial License 1.0.0 (see the repository LICENSE).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

# ---------------------------------------------------------------------------
# Defaults (the battle-tested 8GB profile). Override any of them in the config file
# or per episode under "h3_params".
# ---------------------------------------------------------------------------
DEFAULT_PARAMS = {
    "unet": "minimax_h3_hybrid_fl2va_ref2va_b25-49-int8.safetensors",
    "clip": "qwen3vl_32b_minimax_h3_int8_convrot.safetensors",
    "video_vae": "minimax_h3_video_vae_fp16.safetensors",
    "audio_vae": "minimax_h3_audio_vae_fp32.safetensors",
    "upscaler": "h3_upscaler_lms_v0.1_fp32.safetensors",
    "width": 768,
    "height": 1376,
    "length": 141,  # frames, 4n+1; 141 @ 24 fps ~ 5.9 s
    "frame_rate": 24.0,
    "steps": 12,
    "transition_step": 6,
    "lowres_scale": 0.6,
    "highres_tiling": False,
    "shift_video": 12.0,
    "shift_audio": 3.0,
    "attention_head_chunks": 2,  # MiniMaxLowVRAMAttention
    "ff_chunks": 2,  # MiniMaxChunkFeedForward
    "ff_seq_threshold": 4096,
    "sparse_attention": True,  # ModelAttentionBackend + BlockSparseAttention
    # Optional LoRA chain: [{"name": "my_motion_lora.safetensors", "strength": 0.5}, ...]
    "loras": [],
}

DEFAULT_CONFIG = {
    "comfy_url": "http://127.0.0.1:8188",
    "comfy_python": "",
    "comfy_main": "",
    "comfy_args": ["--listen", "127.0.0.1", "--port", "8188", "--disable-auto-launch"],
    "comfy_output_dir": "",
    "comfy_input_dir": "",
    "comfy_temp_dir": "",
    "out_root": "./h3_render",
    "bgm_path": "",
    "whisper_model": "",  # local folder of a faster-whisper model; empty = search the HF cache
    "subtitle_font": "Microsoft YaHei",  # e.g. "Noto Sans CJK SC" on Linux/macOS
    "target_lufs": -12.5,
    "bgm_base_db": -24.0,
    "bgm_lift_db": -18.0,
    "output_width": 1080,
    "output_height": 1920,
    "shot_timeout_s": 2400,
    "h3_params": {},
}


def log(msg: str) -> None:
    print(msg, flush=True)


# ---------------------------------------------------------------------------
# Config + episode loading
# ---------------------------------------------------------------------------
def load_config(path: str | None) -> dict:
    cfg = json.loads(json.dumps(DEFAULT_CONFIG))
    if path:
        with open(path, "r", encoding="utf-8") as f:
            user = json.load(f)
        cfg.update({k: v for k, v in user.items() if not k.startswith("_")})
        base = os.path.dirname(os.path.abspath(path))
        for key in ("out_root", "bgm_path", "whisper_model"):
            if cfg.get(key) and not os.path.isabs(cfg[key]):
                cfg[key] = os.path.normpath(os.path.join(base, cfg[key]))
    return cfg


def load_episode(path: str) -> dict:
    """Return a normalised episode: episode_id, title, ref_root, ref_paths, h3_params, shots[]."""
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    ref_root = os.path.dirname(os.path.abspath(path))

    if data.get("schema_version") == "opendrama-h3-v1":
        block = data.get("local_h3_ref2va")
        if not block:
            raise ValueError("This H3 JSON has no local_h3_ref2va block. Re-export it from OpenDrama Studio v2.2+.")
        ep_no = int(data.get("episode", {}).get("episode_number", 1))
        profile = block.get("profile", {})
        params = {k: profile[k] for k in ("width", "height", "frame_rate", "steps", "transition_step", "lowres_scale")
                  if k in profile}
        models = profile.get("models", {})
        for src, dst in (("unet", "unet"), ("text_encoder", "clip"), ("video_vae", "video_vae"),
                         ("audio_vae", "audio_vae"), ("upscaler", "upscaler")):
            if models.get(src):
                params[dst] = models[src]
        return {
            "episode_id": f"EP{ep_no:02d}",
            "title": data.get("episode", {}).get("title_zh") or data.get("episode", {}).get("title_en") or f"EP{ep_no:02d}",
            "ref_root": ref_root,
            "ref_paths": block["ref_paths"],
            "h3_params": params,
            "shots": block["shots"],
        }

    for key in ("episode_id", "ref_paths", "shots"):
        if key not in data:
            raise ValueError(f"{path}: missing '{key}'")
    return {
        "episode_id": data["episode_id"],
        "title": data.get("title") or data.get("title_cn") or data["episode_id"],
        "ref_root": os.path.join(ref_root, data["ref_root"]) if data.get("ref_root") else ref_root,
        "ref_paths": data["ref_paths"],
        "h3_params": data.get("h3_params", {}),
        "shots": data["shots"],
    }


# ---------------------------------------------------------------------------
# ComfyUI workflow (API format)
# ---------------------------------------------------------------------------
def build_h3_ref2va_workflow(prompt: str, ref_names: list[str], seed: int, filename_prefix: str,
                             p: dict, length: int) -> dict:
    wf: dict = {
        "unet": {"class_type": "UNETLoader", "inputs": {"unet_name": p["unet"], "weight_dtype": "default"}},
        "clip": {"class_type": "CLIPLoader", "inputs": {"clip_name": p["clip"], "type": "minimax", "device": "default"}},
        "vvae": {"class_type": "VAELoader", "inputs": {"vae_name": p["video_vae"]}},
        "avae": {"class_type": "VAELoader", "inputs": {"vae_name": p["audio_vae"]}},
    }
    model_ref = ["unet", 0]
    for i, lora in enumerate(p.get("loras") or []):
        nid = f"lora_{i}"
        wf[nid] = {"class_type": "LoraLoaderModelOnly",
                   "inputs": {"model": model_ref, "lora_name": lora["name"], "strength_model": float(lora.get("strength", 1.0))}}
        model_ref = [nid, 0]
    if p.get("sparse_attention", True):
        wf["attn_backend"] = {"class_type": "ModelAttentionBackend",
                              "inputs": {"model": model_ref, "attention": "comfy kitchen attention"}}
        wf["sparse"] = {"class_type": "BlockSparseAttention", "inputs": {
            "model": ["attn_backend", 0], "selection": "sol-attn", "selection.tau": 1.3, "start_percent": 0.2,
            "end_percent": 1.0, "dense_blocks": "", "min_tokens": 12288, "extra_tokens": 256,
            "sink_conditioning": "exact_kv_and_rows", "verbose": False}}
        model_ref = ["sparse", 0]
    wf["shift"] = {"class_type": "MiniMaxH3SigmaShift",
                   "inputs": {"model": model_ref, "shift_video": float(p["shift_video"]), "shift_audio": float(p["shift_audio"])}}
    wf["lowvram_attn"] = {"class_type": "MiniMaxLowVRAMAttention",
                          "inputs": {"model": ["shift", 0], "head_chunks": int(p["attention_head_chunks"])}}
    wf["chunk_ff"] = {"class_type": "MiniMaxChunkFeedForward", "inputs": {
        "model": ["lowvram_attn", 0], "chunks": int(p["ff_chunks"]), "seq_threshold": int(p["ff_seq_threshold"])}}
    wf["ref2va"] = {"class_type": "MiniMaxH3ReferenceToVideo", "inputs": {
        "prompt": prompt, "width": int(p["width"]), "height": int(p["height"]), "length": int(length),
        "ref_image_size": "max", "clip": ["clip", 0], "vae": ["vvae", 0], "audio_vae": ["avae", 0]}}
    wf["neg"] = {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["ref2va", 0]}}
    wf["sampler_sel"] = {"class_type": "KSamplerSelect", "inputs": {"sampler_name": "euler"}}
    wf["sched"] = {"class_type": "BasicScheduler", "inputs": {
        "model": ["chunk_ff", 0], "scheduler": "simple", "steps": int(p["steps"]), "denoise": 1.0}}
    wf["sample"] = {"class_type": "SelfLiftH3Sampler", "inputs": {
        "seed": int(seed), "cfg": 1.0, "transition_step": int(p["transition_step"]),
        "lowres_scale": float(p["lowres_scale"]), "rho": 0.0, "w_min": 0.5, "w_max": 1.0,
        "upscaler_model": p["upscaler"], "highres_tiling": bool(p["highres_tiling"]), "upscaler_unload": True,
        "model": ["chunk_ff", 0], "positive": ["ref2va", 0], "negative": ["neg", 0], "vae": ["vvae", 0],
        "latent_image": ["ref2va", 1], "sampler": ["sampler_sel", 0], "sigmas": ["sched", 0]}}
    wf["dec_v"] = {"class_type": "VAEDecode", "inputs": {"samples": ["sample", 0], "vae": ["vvae", 0]}}
    wf["dec_a"] = {"class_type": "VAEDecodeAudio", "inputs": {"samples": ["sample", 0], "vae": ["avae", 0]}}
    wf["save"] = {"class_type": "VHS_VideoCombine", "inputs": {
        "frame_rate": float(p["frame_rate"]), "loop_count": 0, "filename_prefix": filename_prefix,
        "format": "video/h264-mp4", "pix_fmt": "yuv420p", "crf": 18, "save_metadata": True,
        "trim_to_audio": False, "pingpong": False, "save_output": True,
        "images": ["dec_v", 0], "audio": ["dec_a", 0]}}
    for idx, name in enumerate(ref_names):
        nid = f"ref_{idx}"
        wf[nid] = {"class_type": "LoadImage", "inputs": {"image": name}}
        wf["ref2va"]["inputs"][f"ref_images.ref_image_{idx}"] = [nid, 0]
    return wf


def run_comfy_video(comfy, shot_id: str, wf: dict, out_path: str, timeout_s: int) -> float:
    import requests

    r = requests.post(f"{comfy.url}/prompt", json={"prompt": wf}, timeout=30)
    if r.status_code != 200:
        raise RuntimeError(f"[{shot_id}] ComfyUI rejected the workflow ({r.status_code}): {r.text[:1500]}")
    pid = r.json()["prompt_id"]
    log(f"[{shot_id}] queued {pid}")
    t0, last_log, conn_err = time.time(), 0.0, 0
    while time.time() - t0 < timeout_s:
        try:
            hist = requests.get(f"{comfy.url}/history/{pid}", timeout=15).json()
            conn_err = 0
        except requests.RequestException as e:
            conn_err += 1
            if conn_err >= 5:
                raise RuntimeError(f"[{shot_id}] ComfyUI unreachable while polling: {e}")
            time.sleep(5)
            continue
        if pid in hist:
            status = hist[pid].get("status", {})
            if status.get("status_str") == "error":
                raise RuntimeError(f"[{shot_id}] ComfyUI execution failed: {json.dumps(status, ensure_ascii=False)[:1500]}")
            for node_out in hist[pid].get("outputs", {}).values():
                for key in ("gifs", "videos"):
                    if node_out.get(key):
                        info = node_out[key][0]
                        if not comfy.output_dir:
                            raise RuntimeError("Set comfy_output_dir in the config so the runner can collect clips.")
                        src = os.path.join(comfy.output_dir, info.get("subfolder", ""), info["filename"])
                        os.makedirs(os.path.dirname(out_path), exist_ok=True)
                        shutil.copy2(src, out_path + ".tmp")
                        os.replace(out_path + ".tmp", out_path)
                        elapsed = time.time() - t0
                        log(f"[{shot_id}] done in {elapsed:.0f}s -> {out_path}")
                        return elapsed
            raise RuntimeError(f"[{shot_id}] No video in ComfyUI history output")
        if time.time() - last_log >= 60:
            log(f"[{shot_id}] ... {time.time() - t0:.0f}s")
            last_log = time.time()
        time.sleep(4)
    raise TimeoutError(f"[{shot_id}] timed out after {timeout_s}s")


# ---------------------------------------------------------------------------
# Media helpers (CPU only)
# ---------------------------------------------------------------------------
def ffmpeg(*args: str) -> None:
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "warning", *args], check=True)


def probe(path: str, min_bytes: int = 50_000) -> dict | None:
    if not os.path.exists(path) or os.path.getsize(path) < min_bytes:
        return None
    try:
        out = subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries",
             "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate",
             "-of", "json", path], text=True, timeout=30)
    except (subprocess.SubprocessError, OSError):
        return None
    data = json.loads(out)
    streams = data.get("streams", [])
    return {
        "duration": float(data.get("format", {}).get("duration", 0.0)),
        "video": next((s for s in streams if s.get("codec_type") == "video"), None),
        "audio": next((s for s in streams if s.get("codec_type") == "audio"), None),
        "size_bytes": os.path.getsize(path),
    }


def clip_ok(path: str, expected_s: float) -> dict | None:
    """Technical check used for resume: has video + audio and roughly the requested length."""
    info = probe(path)
    if not info or not info["video"] or not info["audio"]:
        return None
    if abs(info["duration"] - expected_s) > 1.5 or info["size_bytes"] < 100_000:
        return None
    return info


def measure_loudness(path: str, target: float) -> dict:
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af",
                           f"loudnorm=I={target}:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True, encoding="utf-8", errors="replace")
    m = re.search(r"\{\s*\"input_i\"[\s\S]*?\}", proc.stderr)
    if not m:
        raise RuntimeError(f"Could not parse loudnorm output:\n{proc.stderr[-800:]}")
    return json.loads(m.group(0))


# ---------------------------------------------------------------------------
# Whisper timing (local CPU, int8) + script-text subtitles
# ---------------------------------------------------------------------------
_WHISPER = None


def whisper_model(cfg: dict):
    global _WHISPER
    if _WHISPER is not None:
        return _WHISPER
    from faster_whisper import WhisperModel

    path = cfg.get("whisper_model") or ""
    if not path:
        hub = os.path.join(os.path.expanduser("~"), ".cache", "huggingface", "hub")
        for folder in ("models--mobiuslabsgmbh--faster-whisper-large-v3-turbo",
                       "models--Systran--faster-whisper-large-v3", "models--Systran--faster-whisper-medium",
                       "models--Systran--faster-whisper-small"):
            snaps = os.path.join(hub, folder, "snapshots")
            if os.path.isdir(snaps):
                subs = [os.path.join(snaps, d) for d in os.listdir(snaps)]
                if subs:
                    path = subs[0]
                    break
    if not path:
        raise RuntimeError("No local faster-whisper model found; set whisper_model or run with --no-whisper.")
    model_name = os.path.basename(path.rstrip("/\\"))
    log(f"[WHISPER] loading local CPU int8 model: {model_name}")
    _WHISPER = WhisperModel(path, device="cpu", compute_type="int8", local_files_only=True)
    return _WHISPER


def transcribe(model, mp4: str) -> dict:
    import numpy as np

    pcm = subprocess.check_output(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", mp4, "-vn", "-ac", "1",
                                   "-ar", "16000", "-f", "f32le", "pipe:1"])
    segments, _ = model.transcribe(np.frombuffer(pcm, dtype=np.float32), language="zh", beam_size=5,
                                   word_timestamps=True, vad_filter=False)
    segs = []
    for seg in segments:
        words = [{"start": round(w.start, 3), "end": round(w.end, 3), "word": w.word} for w in (seg.words or [])]
        segs.append({"start": round(seg.start, 3), "end": round(seg.end, 3), "text": seg.text.strip(), "words": words})
    return {"segments": segs}


def clean_chars(text: str) -> str:
    return re.sub(r"[\s，。！？、…—「」『』（）\(\)\[\]\.,!\?\-~:;\"']", "", text.replace("\\N", ""))


def align_clauses(clauses: list[str], wdata: dict, dur: float, offset: float) -> list[tuple[float, float, str]]:
    """Place script clauses on Whisper word timings (the text shown is always the script)."""
    clauses = [c for c in (clauses or []) if c and c.strip()]
    if not clauses:
        return []
    segs = wdata.get("segments", [])
    words = [w for s in segs for w in s.get("words", [])]
    chars = []
    for w in words:
        cw = clean_chars(w.get("word", ""))
        if not cw:
            continue
        ws, we = float(w["start"]), max(float(w["start"]) + 0.02, float(w["end"]))
        step = (we - ws) / len(cw)
        chars.extend((ch, ws + i * step, ws + (i + 1) * step) for i, ch in enumerate(cw))
    if chars:
        t0, t1 = max(0.04, chars[0][1] - 0.05), min(dur - 0.08, chars[-1][2] + 0.16)
    elif segs:
        t0, t1 = max(0.04, float(segs[0]["start"]) - 0.05), min(dur - 0.08, float(segs[-1]["end"]) + 0.16)
    else:
        t0, t1 = 0.25, max(1.0, dur - 0.35)
    if t1 <= t0 + 0.4:
        t0, t1 = 0.2, max(1.0, dur - 0.25)
    n = len(clauses)
    if n == 1:
        return [(offset + t0, offset + t1, clauses[0])]
    weights = [max(1, len(clean_chars(c))) for c in clauses]
    total = sum(weights)
    bounds, cum = [t0], 0
    for i in range(n - 1):
        cum += weights[i]
        frac = cum / total
        split = None
        if len(chars) >= 4:
            exp = int(round(frac * len(chars)))
            nxt = clean_chars(clauses[i + 1])[:1]
            best = 999
            for ci in range(max(1, exp - 4), min(len(chars) - 1, exp + 4) + 1):
                if nxt and chars[ci][0] == nxt and abs(ci - exp) < best:
                    best, split = abs(ci - exp), chars[ci][1]
        if split is None:
            split = t0 + frac * (t1 - t0)
        split = max(bounds[-1] + 0.55, min(t1 - 0.55 * (n - 1 - i), split))
        bounds.append(split)
    bounds.append(t1)
    cues = []
    for i, txt in enumerate(clauses):
        st, en = bounds[i], bounds[i + 1] - (0.03 if i < n - 1 else 0.0)
        cues.append((offset + st, offset + min(dur - 0.05, max(en, st + 0.35)), txt))
    return cues


def ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    cs = min(99, int(round((sec - int(sec)) * 100)))
    return f"{int(sec // 3600)}:{int(sec % 3600 // 60):02d}:{int(sec % 60):02d}.{cs:02d}"


def write_ass(cfg: dict, title: str, cues: list, path: str) -> None:
    w, h = int(cfg["output_width"]), int(cfg["output_height"])
    font_size = round(h * 0.0302)
    margin_v = round(h * 0.151)
    head = (
        "[Script Info]\n"
        f"Title: {title}\nScriptType: v4.00+\nPlayResX: {w}\nPlayResY: {h}\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, "
        "Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, "
        "MarginR, MarginV, Encoding\n"
        f"Style: Default,{cfg['subtitle_font']},{font_size},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,"
        f"100,100,2,0,1,4.5,1.5,2,64,64,{margin_v},1\n\n"
        "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )
    with open(path, "w", encoding="utf-8-sig") as f:
        f.write(head)
        for st, en, txt in cues:
            f.write(f"Dialogue: 0,{ass_time(st)},{ass_time(en)},Default,,0,0,0,,{txt}\n")
    log(f"[SUB] {len(cues)} cues -> {path}")


# ---------------------------------------------------------------------------
# Episode
# ---------------------------------------------------------------------------
def render_episode(cfg: dict, ep: dict, args, comfy) -> dict:
    t_start = time.time()
    ep_id = ep["episode_id"]
    p = {**DEFAULT_PARAMS, **cfg.get("h3_params", {}), **ep.get("h3_params", {})}
    fps = float(p["frame_rate"])
    out_dir = os.path.join(cfg["out_root"], ep_id)
    clips_dir, logs_dir, build_dir = (os.path.join(out_dir, d) for d in ("clips", "logs", "build"))
    for d in (clips_dir, logs_dir, build_dir):
        os.makedirs(d, exist_ok=True)
    log(f"=== {ep_id}: {ep['title']} ({len(ep['shots'])} shots) ===")

    refs = {}
    for key, rel in ep["ref_paths"].items():
        path = rel if os.path.isabs(rel) else os.path.join(ep["ref_root"], rel)
        refs[key] = path
        if not args.dry_run and not args.post_only and (not os.path.exists(path) or os.path.getsize(path) < 10_000):
            raise FileNotFoundError(f"[{ep_id}] missing or tiny reference '{key}': {path}")
    for shot in ep["shots"]:
        unknown = [r for r in shot.get("refs", []) if r not in refs]
        if unknown:
            raise ValueError(f"[{shot['shot_id']}] refs not in ref_paths: {unknown}")
        if not 1 <= len(shot.get("refs", [])) <= 4:
            raise ValueError(f"[{shot['shot_id']}] needs 1-4 refs (an empty ref list is rejected by ComfyUI)")

    out_subdir = f"opendrama_h3/{ep_id}"
    upload_prefix = f"od_h3_{ep_id}_"

    # ---- Step 1: render shots (resume + one technical retry) ----
    timings: dict = {}
    retried: list = []
    if not args.post_only:
        if not args.dry_run:
            comfy.ensure()
            sample_wf = build_h3_ref2va_workflow("x", ["x"], 1, "x", p, int(p["length"]))
            missing = comfy.missing_nodes({n["class_type"] for n in sample_wf.values()})
            if missing:
                raise RuntimeError(f"ComfyUI is missing node types: {', '.join(missing)} (see docs/h3-ref2va-8gb-guide.md)")
        uploaded: dict = {}
        for shot in ep["shots"]:
            sid = shot["shot_id"]
            length = int(shot.get("frames", p["length"]))
            out_mp4 = os.path.join(clips_dir, f"{sid}.mp4")
            if clip_ok(out_mp4, length / fps):
                log(f"[{sid}] already rendered and valid -> skip")
                timings[sid] = 0.0
                continue
            for attempt in range(2):
                try:
                    if args.dry_run:
                        names = [f"{upload_prefix}{os.path.basename(refs[r])}" for r in shot["refs"]]
                    else:
                        comfy.ensure()
                        for r in shot["refs"]:
                            if attempt > 0 or r not in uploaded:
                                uploaded[r] = comfy.upload_image(refs[r], upload_prefix)
                        names = [uploaded[r] for r in shot["refs"]]
                    wf = build_h3_ref2va_workflow(shot["h3_prompt"], names, int(shot.get("seed", 42)),
                                                  f"{out_subdir}/{sid}", p, length)
                    with open(os.path.join(logs_dir, f"{sid}_workflow.json"), "w", encoding="utf-8") as f:
                        json.dump(wf, f, ensure_ascii=False, indent=2)
                    if args.dry_run:
                        log(f"[{sid}] dry run: workflow saved ({len(names)} refs, {length} frames)")
                        break
                    timings[sid] = round(run_comfy_video(comfy, sid, wf, out_mp4, int(cfg["shot_timeout_s"])), 1)
                    if not clip_ok(out_mp4, length / fps):
                        raise RuntimeError(f"[{sid}] technical check failed on {out_mp4}")
                    break
                except Exception as e:  # noqa: BLE001 - one retry on any technical failure
                    log(f"[ERR] {sid} attempt {attempt + 1}/2: {e}")
                    if os.path.exists(out_mp4) and not clip_ok(out_mp4, length / fps):
                        os.remove(out_mp4)
                    if attempt == 0:
                        retried.append(sid)
                        comfy.restart(f"technical retry for {sid}")
                        uploaded.clear()
                    else:
                        raise
        if args.dry_run:
            log(f"=== {ep_id}: dry run finished; workflows in {logs_dir} ===")
            return {"episode_id": ep_id, "dry_run": True, "workflows": logs_dir}
        comfy.free_vram()

    # ---- Step 2: RawH3 master ----
    W, H = int(cfg["output_width"]), int(cfg["output_height"])
    shot_ids = [s["shot_id"] for s in ep["shots"]]
    clips = [os.path.join(clips_dir, f"{sid}.mp4") for sid in shot_ids]
    durs, offsets, cur = {}, {}, 0.0
    for sid, cp in zip(shot_ids, clips):
        info = probe(cp, min_bytes=1)
        if not info or not info["audio"]:
            raise RuntimeError(f"[{sid}] clip missing or has no audio: {cp}")
        durs[sid], offsets[sid] = info["duration"], cur
        cur += info["duration"]
    total = cur
    raw_out = os.path.join(out_dir, f"{ep_id}_RawH3_9x16.mp4")
    inputs, parts, cat = [], [], []
    for i, cp in enumerate(clips):
        inputs += ["-i", cp]
        parts.append(f"[{i}:v]scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},"
                     f"fps={fps:g},setsar=1[v{i}];[{i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[a{i}];")
        cat.append(f"[v{i}][a{i}]")
    ffmpeg(*inputs, "-filter_complex", "".join(parts) + "".join(cat) + f"concat=n={len(clips)}:v=1:a=1[v][a]",
           "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", raw_out)
    log(f"[{ep_id}] RawH3 master: {raw_out} ({total:.1f}s)")

    # ---- Step 3: subtitles (Whisper timing, script text) ----
    cues = []
    wcache_path = os.path.join(build_dir, "whisper_timestamps.json")
    wcache = json.load(open(wcache_path, encoding="utf-8")) if os.path.exists(wcache_path) else {}
    spoken = [s for s in ep["shots"] if s.get("canonical_cn_subtitle")]
    if spoken and not args.no_whisper:
        todo = [s["shot_id"] for s in spoken if s["shot_id"] not in wcache]
        if todo:
            model = whisper_model(cfg)
            for sid in todo:
                log(f"[WHISPER] timing {sid}")
                wcache[sid] = transcribe(model, os.path.join(clips_dir, f"{sid}.mp4"))
            with open(wcache_path, "w", encoding="utf-8") as f:
                json.dump(wcache, f, ensure_ascii=False, indent=2)
    for s in spoken:
        sid = s["shot_id"]
        cues += align_clauses(s["canonical_cn_subtitle"], wcache.get(sid, {}), durs[sid], offsets[sid])
    ass_path = os.path.join(build_dir, f"{ep_id.lower()}_cn.ass")
    write_ass(cfg, f"{ep_id} {ep['title']}", cues, ass_path)

    # ---- Step 4: audio (2-pass loudnorm, BGM ducked under dialogue) ----
    target = float(cfg["target_lufs"])
    raw_wav, norm_wav, mix_wav = (os.path.join(build_dir, n) for n in ("dialogue_raw.wav", "dialogue_norm.wav", "final_mix.wav"))
    ffmpeg("-i", raw_out, "-vn", "-c:a", "pcm_f32le", "-ar", "48000", "-ac", "2", raw_wav)
    ln = measure_loudness(raw_wav, target)
    ffmpeg("-i", raw_wav, "-af",
           f"loudnorm=I={target}:TP=-1.5:LRA=9:measured_I={ln['input_i']}:measured_TP={ln['input_tp']}:"
           f"measured_LRA={ln['input_lra']}:measured_thresh={ln['input_thresh']}:offset={ln['target_offset']}:linear=true",
           "-c:a", "pcm_f32le", "-ar", "48000", "-ac", "2", norm_wav)
    bgm = cfg.get("bgm_path") or ""
    if bgm and os.path.exists(bgm):
        bgm_norm = os.path.join(build_dir, "bgm_norm.wav")
        ffmpeg("-stream_loop", "-1", "-i", bgm, "-t", f"{total + 0.5:.3f}", "-af",
               f"loudnorm=I={target}:TP=-2.0:LRA=11,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo",
               "-c:a", "pcm_f32le", bgm_norm)
        base = 10 ** (float(cfg["bgm_base_db"]) / 20)
        lift = 10 ** (float(cfg["bgm_lift_db"]) / 20)
        windows = [f"between(t,{offsets[s['shot_id']]:.3f},{offsets[s['shot_id']] + durs[s['shot_id']]:.3f})"
                   for s in ep["shots"] if s.get("bgm_lift")]
        vol = f"{base:.4f}+{lift - base:.4f}*min(1,{'+'.join(windows)})" if windows else f"{base:.4f}"
        ffmpeg("-i", norm_wav, "-i", bgm_norm, "-filter_complex",
               f"[1:a]volume='{vol}':eval=frame,afade=t=in:st=0:d=0.6,afade=t=out:st={max(0.5, total - 0.85):.3f}:d=0.85[b];"
               "[0:a][b]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.92:attack=3:release=40[m]",
               "-map", "[m]", "-c:a", "pcm_f32le", "-ar", "48000", "-ac", "2", mix_wav)
    else:
        log("[AUDIO] no bgm_path set; CN master uses the normalised dialogue only")
        shutil.copy2(norm_wav, mix_wav)
    final_ln = measure_loudness(mix_wav, target)
    log(f"[AUDIO] raw I={ln['input_i']} LUFS -> final I={final_ln['input_i']} LUFS, TP={final_ln['input_tp']} dBTP")

    # ---- Step 5: CN master (burned subtitles + mix) ----
    cn_out = os.path.join(out_dir, f"{ep_id}_CN_9x16.mp4")
    ass_esc = os.path.abspath(ass_path).replace("\\", "/").replace(":", "\\:")
    ffmpeg("-i", raw_out, "-i", mix_wav, "-vf", f"subtitles='{ass_esc}'", "-map", "0:v:0", "-map", "1:a:0",
           "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
           "-ar", "48000", "-movflags", "+faststart", cn_out)
    for path in (cn_out, raw_out):
        info = probe(path)
        if not info or not info["video"] or not info["audio"] or int(info["video"]["width"]) != W or int(info["video"]["height"]) != H:
            raise RuntimeError(f"Master failed verification: {path}")

    # ---- Step 6: cleanup ----
    cleanup = {}
    if not args.no_cleanup and not args.post_only:
        comfy.free_vram()
        cleanup = comfy.cleanup(out_subdir, upload_prefix)

    summary = {
        "episode_id": ep_id,
        "title": ep["title"],
        "elapsed_sec": round(time.time() - t_start, 1),
        "duration_sec": round(total, 3),
        "render_timings_sec": timings,
        "retried_shots": retried,
        "loudness": {"raw_i": ln["input_i"], "final_i": final_ln["input_i"], "final_tp": final_ln["input_tp"]},
        "masters": {"cn": cn_out, "raw_h3": raw_out, "subtitles": ass_path},
        "cleanup": cleanup,
    }
    with open(os.path.join(out_dir, "build_summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    log(f"=== {ep_id} complete in {summary['elapsed_sec']}s: {cn_out} + {raw_out} ===")
    return summary


def main() -> int:
    ap = argparse.ArgumentParser(description="OpenDrama MiniMax H3 Ref2VA episode runner (8GB VRAM profile)")
    ap.add_argument("--config", help="runner config JSON (see config.example.json)")
    ap.add_argument("--episode", nargs="+", required=True, help="episode JSON(s) or OpenDrama Studio H3 JSON export(s)")
    ap.add_argument("--dry-run", action="store_true", help="build and save workflows only; never contacts ComfyUI")
    ap.add_argument("--post-only", action="store_true", help="skip rendering; build masters from existing clips")
    ap.add_argument("--no-whisper", action="store_true", help="spread subtitles evenly instead of Whisper timing")
    ap.add_argument("--no-cleanup", action="store_true", help="keep ComfyUI outputs and uploaded references")
    ap.add_argument("--restart-before", action="store_true", help="silently restart ComfyUI before the first episode")
    ap.add_argument("--restart-between", action="store_true", help="silently restart ComfyUI between episodes")
    args = ap.parse_args()

    from comfy_ctl import Comfy

    cfg = load_config(args.config)
    os.makedirs(cfg["out_root"], exist_ok=True)
    comfy = Comfy(cfg, os.path.join(cfg["out_root"], "_logs"))
    if args.restart_before and not args.dry_run and not args.post_only:
        comfy.restart("before first episode")
    results = []
    for i, path in enumerate(args.episode):
        if i > 0 and args.restart_between and not args.dry_run and not args.post_only:
            comfy.restart("between episodes")
        results.append(render_episode(cfg, load_episode(path), args, comfy))
    with open(os.path.join(cfg["out_root"], "batch_summary.json"), "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    return 0


if __name__ == "__main__":
    sys.exit(main())
