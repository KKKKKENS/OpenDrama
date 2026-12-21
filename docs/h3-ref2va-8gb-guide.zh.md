# 有本地显卡跑 MiniMax H3 Ref2VA（推荐 8GB+ 显存）

简体中文 | [English](h3-ref2va-8gb-guide.md)

OpenDrama v2.2 有两套出片引擎。**云端 Seedance** 不要显卡（网页工作台自带 Key 即可）。**本地 MiniMax H3 Ref2VA**
有本地显卡就能跑（推荐 8GB+ 显存，**RTX 4060 8GB** 实测），画面和**原生对口型音频**（对白、语气、环境声）在同一次采样里生成，
不用再接外部 TTS 或对口型工具。

本文讲本地引擎和独立运行器 [`templates/h3-ref2va-8gb/`](../templates/h3-ref2va-8gb/)。它来自一整季无人值守出片的真实配置，
所有个人路径都已去掉。

## 每一步在哪跑

| 环节 | 在哪 | 说明 |
|---|---|---|
| 角色 / 道具 / 场景参考图 | 显卡，Qwen-Image 2.1（其他出图模型也行） | 每镜 3–4 张 |
| 逐镜画面 + 原生音频 | 显卡，`MiniMaxH3ReferenceToVideo` | 768×1376、24fps、最多 141 帧（约 5.9 秒） |
| RawH3 裸拼母版 | CPU，FFmpeg | 无字幕、保留 H3 原声，进剪映 / PR 二剪 |
| 字幕时间轴 | CPU，faster-whisper int8 | 只取时间，显示剧本原文 |
| 响度与 BGM 闪避 | CPU，FFmpeg | 两遍 loudnorm 到 -12.5 LUFS，BGM -24 dB，标了 `bgm_lift` 的镜头抬到 -18 dB |
| CN 发布母版 | CPU，FFmpeg + libass | 烧字幕 + 最终混音 |

## 8G 档参数

| 项目 | 取值 |
|---|---|
| 视频模型 | `minimax_h3_hybrid_fl2va_ref2va_b25-49-int8.safetensors`（int8 混合） |
| 文本编码器 | `qwen3vl_32b_minimax_h3_int8_convrot.safetensors`（int8 Qwen3-VL） |
| 视频 VAE | `minimax_h3_video_vae_fp16.safetensors` |
| 音频 VAE | `minimax_h3_audio_vae_fp32.safetensors` |
| 放大模型 | `h3_upscaler_lms_v0.1_fp32.safetensors`（用完即卸载） |
| 尺寸 / 长度 | 768×1376，24fps 下 141 帧 |
| 采样 | `SelfLiftH3Sampler`，12 步，第 6 步切换，低清阶段 0.6 |
| 低显存 | `MiniMaxLowVRAMAttention` 分 2 块，`MiniMaxChunkFeedForward` 分 2 块（阈值 4096） |
| 注意力 | `ModelAttentionBackend` + `BlockSparseAttention`（没有这两个节点就设 `sparse_attention: false`） |
| Sigma shift | 视频 12.0，音频 3.0 |

16 GB 内存的机器连续跑久了，ComfyUI 会被换页到磁盘、越跑越慢。每集之间重启一次 ComfyUI（`--restart-between`）就能稳住单镜耗时。

## 准备

- ComfyUI，装好 MiniMax H3 节点和上面的模型文件，以及 VideoHelperSuite（`VHS_VideoCombine`）和 H3 SelfLift 采样节点。
  正式渲染前运行器会读 `/object_info`，缺哪个节点直接列出来停下，不会白跑显卡。
- Python 3.10+ 和 `requests`；要字幕对齐再装 `faster-whisper`、`numpy`
  （`pip install requests faster-whisper numpy`），并准备本地 faster-whisper 模型（推荐 large-v3-turbo）。
- 带 libass 的 FFmpeg，放进 `PATH`。
- 中文字幕字体：Windows 用 `Microsoft YaHei`，Linux/macOS 用 `Noto Sans CJK SC`（配置项 `subtitle_font`）。

## 剧集格式

可以照 [`episode.example.json`](../templates/h3-ref2va-8gb/episode.example.json) 自己写：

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

也可以直接用 [OpenDrama Studio](https://drama.thexingqiaoai.com) 步骤 4 导出的 **H3 JSON**。v2.2.0 起导出包自带
`local_h3_ref2va` 段（参数档、`ref_paths`、逐镜 `h3_prompt`、`refs`、`seed`、`frames`、字幕分句），把参考图放到 JSON 旁边的
`refs/` 里，原样交给运行器即可。

省显卡的几条规矩：

- 每镜至少 1 张、最多 4 张参考图；一张都没有的 Ref2VA 任务会被 ComfyUI 拒掉。每镜都让角色入画（一只手、一个背影、远处的小人都行）。
- 有名有姓的角色出现在屏幕里、照片里或远处，也要挂上他的参考图，否则 H3 会自己编一个陌生人。
- 台词写在 `<d>…</d>` 里，同时抄进 `canonical_cn_subtitle`；Whisper 只负责时间。

## 运行

```bash
cd templates/h3-ref2va-8gb
cp config.example.json config.json   # 填 ComfyUI 目录、BGM、whisper 模型

# 1. 只生成每镜工作流，不连 ComfyUI、不占显卡
python run_h3_ref2va.py --config config.json --episode my-ep01.json --dry-run

# 2. 渲染并完成后期（崩了直接重跑，已合格的镜头会跳过）
python run_h3_ref2va.py --config config.json --episode my-ep01.json my-ep02.json --restart-between

# 3. 只用已有片段重出母版（比如改了字幕）
python run_h3_ref2va.py --config config.json --episode my-ep01.json --post-only
```

每集输出在 `out_root/<EP>/`：

- `<EP>_CN_9x16.mp4`：1080×1920，烧好字幕、混好音，可以直接发
- `<EP>_RawH3_9x16.mp4`：1080×1920，无字幕、H3 原声，方便自己二剪
- `clips/` 逐镜片段，`build/` ASS 字幕和 `whisper_timestamps.json`，`logs/` 每镜实际提交的工作流，
  `build_summary.json` 记录耗时、重试、响度和清理结果

## 无人值守保护

- **断点续跑**：已有片段带画面和声音、长度对得上，就跳过不再渲染。
- **只重试一次，静默进行**：技术性失败（崩溃、爆显存、空文件）重试一次。配置了 `comfy_python` 和 `comfy_main` 时，
  会先在后台静默重启 ComfyUI（Windows 下 `CREATE_NO_WINDOW`，不弹黑窗）。运行器只会停掉它自己启动的 ComfyUI 进程。
- **每集清缓存**：卸载模型（`/free`），只删本集的 ComfyUI 输出子目录、ComfyUI `temp/` 和上传的参考图副本（前缀 `od_h3_<EP>_`）。
  你的参考图和母版不会被动。

## 许可证

OpenDrama 源码公开，非商用免费，采用 PolyForm Noncommercial 1.0.0。拿软件本身做商用需要先获得授权（见 [COMMERCIAL.md](../COMMERCIAL.md)）。
你做出来的视频归你。模型、ComfyUI 节点和 LoRA 各有各的许可证，发布前请自行确认。
