# h3-ref2va-8gb

Standalone runner for **MiniMax H3 Ref2VA** on a local GPU (8GB+ VRAM recommended, tested on RTX 4060 8GB): picture + native lip-synced
audio per shot in ComfyUI, then CPU-only finishing (faster-whisper subtitle timing, 2-pass loudnorm, BGM ducking)
into a publishable CN master and a RawH3 bare cut.

有本地显卡（推荐 8GB+ 显存，RTX 4060 8GB 实测）即可跑 **MiniMax H3 Ref2VA** 的独立运行器：逐镜画面 + 原生对口型音频一次出，
后期全部走 CPU（Whisper 字幕对齐、两遍响度标准化、BGM 闪避），输出 CN 发布版和 RawH3 裸拼二剪版。

| File | What it is |
|---|---|
| `run_h3_ref2va.py` | the runner (`--dry-run`, `--post-only`, `--no-whisper`, `--restart-between`) |
| `comfy_ctl.py` | ComfyUI status, optional silent start/restart, upload, per-episode cleanup |
| `config.example.json` | machine settings (copy to `config.json`) |
| `episode.example.json` | episode format (original demo story) |

Guide: [English](../../docs/h3-ref2va-8gb-guide.md) · [简体中文](../../docs/h3-ref2va-8gb-guide.zh.md)

```bash
python run_h3_ref2va.py --config config.json --episode episode.example.json --dry-run
```
