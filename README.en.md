English | [中文](README.md)

# OpenDrama

**The second half of an AI short drama: from video prompts to a publishable episode, run unattended by coding agents.**

| Free Online Web Workbench (Zero Install) | Download Windows Portable `.exe` (v2.0.0) | Watch 34s Real RTX 4060 Demo MP4 |
|---|---|---|
| [**Launch Free Online Web Workbench →**](https://drama.thexingqiaoai.com)<br>Zero install — explore OpenDrama Studio right in your browser | [**Download Windows Portable `.exe` (106.8 MB) →**](https://github.com/KKKKKENS/OpenDrama/releases/download/v2.0.0/OpenDrama-Desktop-2.0.0-win-portable.exe)<br>Single-file portable build · [v2.0.0 Release Notes](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.0.0) | [**Watch 34s Real RTX 4060 Demo MP4 →**](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4)<br>1280×720 finished episode with audio & bilingual subtitles (11.2 MB) |

> [!IMPORTANT]
> **What's New in v2.0.0 — Built-in Xingqiao AI Seedance Cloud Video Rendering & Step 4 Dual-Engine Switcher ([Release Notes](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.0.0))**
> - **Direct In-Browser / Desktop MP4 Generation**: Built-in [Xingqiao AI](https://thexingqiaoai.com) Seedance cloud video rendering (auto I2V when a keyframe exists, T2V otherwise) with live task polling, inline video preview, and 1-click MP4 download per shot.
> - **Step 4 Cloud Seedance / Local ComfyUI Dual-Engine Switcher**: Zero-GPU users can switch straight to the Cloud Seedance engine for per-shot or batch MP4 rendering, while local GPU users switch seamlessly to local ComfyUI — paired with a dedicated cloud video model selector in BYOK Settings.

> [!TIP]
> **No local GPU?** [Xingqiao AI](https://thexingqiaoai.com) now supports native **Seedance** cloud video (`dreamina-seedance-2-5-260628`, `dreamina-seedance-2-5-flash-261115`, `dreamina-seedance-2-0-260128`, etc.) and **Seedream** image generation (`dola-seedream-5-5-261028`, `dola-seedream-5-0-pro-260628`, `seedream-5-0-260128`, etc.) — run the full workflow in the cloud via the [OpenDrama Web Workbench](https://drama.thexingqiaoai.com) with zero local GPU.

> **Windows SmartScreen note**: This open-source portable `.exe` is unsigned; on first launch Windows SmartScreen may prompt — click **More info → Run anyway** to run.

### End-to-End Real-Machine Demo: *The Reverse Pawnshop · Ep. 01* (Rendered Locally on RTX 4060 8GB)

> **100% original real-hardware production**: character & set references → `opendrama check` machine verification → `opendrama render` local ComfyUI multi-reference AV generation → local underscore + bilingual subtitles + −14 LUFS mastering — rendered end-to-end locally on a single **NVIDIA RTX 4060 8 GB** with zero cloud video APIs.

| Animated Highlight Preview (Click for Full 35s HD MP4 with Audio) | Hero Still (Cross-Shot Character & Set Consistency) |
|---|---|
| [![The Reverse Pawnshop Ep. 01 — End-to-End Preview](docs/demo/sample-ep01-preview.gif)](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4) | [![The Reverse Pawnshop Ep. 01 — Poster](docs/demo/sample-ep01-poster.jpg)](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4) |

- **Watch / Download Full Finished MP4 (Mandarin dialogue + original score + bilingual subtitles)**: [`sample-ep01.mp4` (34.7 s · 1280×720 @ 24 fps · 11.2 MB)](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4)
- **Real-Machine Stats**: Rendered end-to-end locally on **RTX 4060 8 GB** via OpenDrama in **~60 min total** (5× `Qwen-Image 2.1` character/set refs ~7.3 min + 5× `MiniMax H3 Ref2VA` clips via `opendrama render` ~50.3 min + `MiniMax Music 3` instrumental score ~2.7 min + `FFmpeg` edit & −14.1 LUFS mastering 15 s). Full screenplay, prompts, and re-runnable edit script are in [`examples/sample-ep01/`](examples/sample-ep01/).

> [!NOTE]
> **OpenDrama Studio (Experimental Preview)** is included in `studio/`: a local visual production console that reads your live workspace config, `examples/demo`, skills, and real `pipeline/lib/verify.mjs` checks, while offering interactive previews of the 3-lane pipeline, final-gate rework, and BYOK `.env` generation. Actual GPU rendering and episode delivery are executed by the CLI (`opendrama run`).

### OpenDrama Studio (Experimental Preview)

![OpenDrama Studio — 3-Lane Concurrent Pipeline Overview (Dark Studio Theme)](docs/screenshots/01-pipeline-overview-dark.png)

| Shot Prompt Verification & Final-Gate Rework | BYOK / Optional Xingqiao AI Config & Skills Registry (Light Paper Theme) |
|---|---|
| ![Episode Inspector and Final Gate Rework](docs/screenshots/02-episode-inspector-gate-rework.png) | ![BYOK API Config and Skills Matrix](docs/screenshots/03-config-skills-light.png) |

#### 3-Command Studio Quick Start

```bash
git clone https://github.com/KKKKKENS/OpenDrama.git && cd OpenDrama
npm run studio:install
npm run studio
```

Open `http://127.0.0.1:5178` in your browser. Only the Studio UI needs frontend dependencies; the core CLI pipeline (`pipeline/opendrama.mjs`) remains **zero-dependency Node 18+**.

---

## How it works

Most short-drama skills stop at screenplay, storyboard and prompts. What is left is still manual: render segment by
segment, babysit the GPU, cut dozens of AI clips into an episode, strip the music the model made up, check subtitles,
and watch once more for faces that changed. OpenDrama turns that half into a pipeline that runs by itself:

![OpenDrama pipeline](docs/assets/pipeline.en.svg)

```
screenplay ─► segments + video prompts ─► machine checks ─► ComfyUI render ─► agent edit ─► export ─► final gate ─► final/
              (prep agent)                (fail = no GPU)    (missing only)    (skill-driven)          (pass / minor / hold)
                                                                       └── hold: fix plan → re-render only what editing cannot save → re-edit → re-review
```

- **Three lanes in parallel**: prep, render and edit run side by side; the GPU never waits for an agent.
- **Crash-safe**: every step leaves files behind. Run it again and finished steps are skipped.
- **Out of quota is not a failure**: each role (prep, edit, gate) has an ordered list of agents (Claude Code, Codex,
  Gemini CLI, …). One runs out, the next takes over; all out, it waits for the reset time they print.
- **Machine checks before rendering**: reference pictures present, upload order matching every `<Picture N>`, no Chinese
  outside dialogue, no anonymous people on screens or in reflections (the model invents a stranger for them).
- **The gate reviews the final cut only, and never passes by default**: agents that cannot watch video get one frame per
  second plus local speech recognition; no verdict counts as hold.

## Field numbers

Used by the author on a 60-episode AI short drama (as of 2026-12-12):

- 61 screenplays, **35 episodes finished unattended**: rendering, editing, export and review all by the pipeline,
  across four different agents as quotas ran out.
- 60 final reviews: **23 hold**, 33 minor, 3 pass, 1 could not review (treated as hold). Holds were mostly changed faces,
  strangers on screens, and lines that did not match subtitles.

The project's screenplays and footage are not public.

## BYOK & Optional Xingqiao AI Relay

OpenDrama is strictly **BYOK (Bring Your Own Key)** and local-first, with zero vendor lock-in:

- **Official Providers**: Connect directly to OpenAI, Anthropic, or Google Gemini via their official CLIs or API keys.
- **Custom & Local Endpoints**: Point to any OpenAI-compatible gateway, vLLM, Ollama, or local ComfyUI setup.
- **Optional Aggregated Relay (Xingqiao AI)**: If you prefer one API key across GPT, Claude, Gemini, and DeepSeek — or have no local GPU and want native **Seedance** cloud video and **Seedream** image generation — you may optionally use **[Xingqiao AI (thexingqiaoai.com)](https://thexingqiaoai.com/)**, an aggregated relay maintained by the author as an optional convenience (also available as a 1-click `.env` preset in OpenDrama Studio):

```bash
# Optional local .env in your drama project folder (ignored by .gitignore; never commit secrets)
OPENDRAMA_API_BASE_URL=https://thexingqiaoai.com/v1
OPENDRAMA_API_KEY=<your-api-key>
```

> Disclosure: `thexingqiaoai.com` is an optional, maintainer-operated relay service. You are free to use any official provider, custom OpenAI-compatible gateway, or local model with zero lock-in.

## Relation to shuohao-skills

For the first half (novel adaptation, cast, art bible, screenplay, staging, storyboard, character reference pictures)
we recommend [**shuohao-skills**](https://github.com/eternityspring/shuohao-skills) by
[@eternityspring](https://x.com/eternityspring) (Apache-2.0). OpenDrama does **not** include or rewrite those skills;
it picks up where they stop:

```bash
node novel-storyboard.mjs export my-storyboard.json --script my-script.json --out pack --frames frames
opendrama import pack/manifest.json 1 --prefix E01-
opendrama run 1 1
```

Without shuohao-skills, the prep agent writes `episode.json` and prompts from `script.md` (see `templates/prep.en.md`).

## CLI Quick start

**Hardware / Rendering options (choose one):**
- **No local GPU (Zero-GPU Cloud Workflow)**: No local GPU or ComfyUI required. Connect **[Xingqiao AI (thexingqiaoai.com)](https://thexingqiaoai.com)** with the [OpenDrama Web Workbench](https://drama.thexingqiaoai.com) to run Seedance cloud video and Seedream image generation through the full workflow in the cloud with zero local GPU:
  - **Seedance cloud video**: `dreamina-seedance-2-5-260628`, `dreamina-seedance-2-5-flash-261115`, `dreamina-seedance-2-0-260128`, `dreamina-seedance-2-0-fast-260128`, `dreamina-seedance-2-0-mini-260615`
  - **Seedream cloud image**: `dola-seedream-5-5-261028`, `dola-seedream-5-0-pro-260628`, `dola-seedream-5-0-flash-260915`, `seedream-5-0-260128`, `seedream-4-5-251128`, `seedream-4-0-250828`
- **Local GPU (Local ComfyUI CLI)**: Needs Node 18+ (no npm packages for CLI), ffmpeg, a ComfyUI running your own video-model workflow, and at least one agent CLI. Optional: `pip install faster-whisper numpy` (speech evidence for the gate), OpenFilm Studio (an alternative edit backend).

```bash
git clone https://github.com/KKKKKENS/OpenDrama.git opendrama
node opendrama/pipeline/opendrama.mjs init my-drama   # project with one original demo episode
cd my-drama
# edit opendrama.config.json: agents, roles, render.workflow and node ids; set "lang": "en" for English prompts
node ../opendrama/pipeline/opendrama.mjs doctor
node ../opendrama/pipeline/opendrama.mjs check 1
node ../opendrama/pipeline/opendrama.mjs run 1 10
node ../opendrama/pipeline/opendrama.mjs status
```

Install the skills by copying or linking `skills/*` into `~/.claude/skills/`, `~/.codex/skills/` or similar.

| Skill | What it does |
|---|---|
| `drama-edit` | Editing standard: 3-second hook, strip AI-made music, commercially safe music on the beat, bilingual subtitles, −14 LUFS; modern-urban and 3D-costume references; OpenFilm or ffmpeg backend |
| `drama-final-gate` | Final review: what to flag, what not, verdict format, known false alarms |
| `drama-pipeline` | Lets an agent run, monitor and debug the pipeline |
| `openfilm-short-drama-editing` | Director-grade editing workflow for modern urban short dramas in OpenFilm Studio (the author's working version) |
| `openfilm-3d-historical-anime-editing` | Director-grade editing workflow for 3D historical/costume anime short dramas in OpenFilm Studio (the author's working version) |

## Render backend

No workflow or model is bundled. Export your ComfyUI workflow in API format and tell OpenDrama which inputs to set
(`render.nodes` in the config: prompt, seconds, first picture, extra pictures, output node). Model paths with the
workflow author's sub-folders are mapped to your local files by name.

## Privacy

`.gitignore` ignores video, images, audio, configs, `.env`, and logs by default. Your novel, screenplays, character pictures,
voices and API keys stay in your project folder; OpenDrama reads them from config and environment only.

## Custom Workflows & Studio Deployment

For studios or MCN teams needing bespoke character-consistency LoRA pipelines, multi-GPU ComfyUI orchestration, or custom internal Studio deployment, please open a thread on [GitHub Issues](https://github.com/KKKKKENS/OpenDrama/issues) describing your pipeline requirements.

## Tests

```bash
npm test             # no network, no models: checks, picture order, import, render against a fake ComfyUI, edit → gate → final
npm run studio:build # verify OpenDrama Studio TypeScript & production bundle
```

## License

Apache-2.0, see [LICENSE](LICENSE). Third-party acknowledgements in [NOTICE](NOTICE).
