<div align="center">

<img src="docs/assets/banner.svg" alt="OpenDrama" width="100%">

### The second half of an AI short drama: from video prompts to a publishable episode, run unattended by coding agents

[![License](https://img.shields.io/badge/license-PolyForm_Noncommercial_1.0.0-3b6fd6)](LICENSE)
[![Release](https://img.shields.io/badge/release-v2.2.3-2f9e6b)](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.3)
[![Node](https://img.shields.io/badge/node-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Web](https://img.shields.io/badge/web_app-drama.thexingqiaoai.com-d9822b)](https://drama.thexingqiaoai.com)

[简体中文](README.md) | English | [Releases](https://github.com/KKKKKENS/OpenDrama/releases) | [Issues](https://github.com/KKKKKENS/OpenDrama/issues)

</div>

<table align="center">
<tr>
<td align="center" width="33%">
<h3>🌐 Web app</h3>
<a href="https://drama.thexingqiaoai.com"><b>Open the workbench →</b></a><br>
<sub>Zero install: OpenDrama Studio in your browser</sub>
</td>
<td align="center" width="33%">
<h3>💻 Windows desktop</h3>
<a href="https://github.com/KKKKKENS/OpenDrama/releases/download/v2.2.3/OpenDrama-Desktop-2.2.3-win-portable.exe"><b>Download v2.2.3 .exe →</b></a><br>
<sub>Single-file portable · 106.8 MB · <a href="https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.3">release notes</a></sub>
</td>
<td align="center" width="33%">
<h3>🎬 Demo episode</h3>
<a href="https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4"><b>Watch the 34 s episode →</b></a><br>
<sub>Rendered on an RTX 4060 · 1280×720 with audio · 11.2 MB</sub>
</td>
</tr>
</table>

## 🎬 Demo

***The Reverse Pawnshop · Ep. 01***: 100% original, rendered end-to-end locally on a single **NVIDIA RTX 4060 8 GB** with zero cloud video APIs.

<table>
<tr>
<th width="50%">Animated preview (click for the full MP4 with audio)</th>
<th width="50%">Hero still (cross-shot character &amp; set consistency)</th>
</tr>
<tr>
<td><a href="https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4"><img src="docs/demo/sample-ep01-preview.gif" alt="The Reverse Pawnshop Ep. 01 — end-to-end preview"></a></td>
<td><a href="https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4"><img src="docs/demo/sample-ep01-poster.jpg" alt="The Reverse Pawnshop Ep. 01 — poster"></a></td>
</tr>
</table>

- **Full episode**: [`sample-ep01.mp4`](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4) (34.7 s · 1280×720 @ 24 fps · 11.2 MB; Mandarin dialogue, original score, bilingual subtitles)
- **Process**: character &amp; set references → `opendrama check` machine verification → `opendrama render` local ComfyUI multi-reference AV generation → local underscore + bilingual subtitles + −14 LUFS mastering

<details>
<summary><b>Hardware and timings</b></summary>

Single **RTX 4060 8 GB**, **~60 min total**: 5× `Qwen-Image 2.1` character/set refs ~7.3 min + 5× `MiniMax H3 Ref2VA` clips via `opendrama render` ~50.3 min + `MiniMax Music 3` instrumental score ~2.7 min + `FFmpeg` edit &amp; −14.1 LUFS mastering 15 s. Full screenplay, prompts and re-runnable edit script are in [`examples/sample-ep01/`](examples/sample-ep01/).

</details>

**v2.2.3:** Seedream images no longer carry an "AI generated" watermark. When you post AI content, whether it needs a label is up to you as the publisher, under each platform's rules. [v2.2.3 notes](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.3) · [v2.2.2 notes](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.2) · [v2.2.1 notes](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.1)

## 🆕 v2.2.0: Dual-Engine Studio

- **MiniMax H3 Ref2VA on your local GPU** (8GB+ VRAM recommended, tested on RTX 4060 8GB): int8 hybrid H3 + int8 Qwen3-VL text encoder + fp32 audio VAE with low-VRAM attention / feed-forward chunking. Picture and native lip-synced audio in one pass, no external TTS.
- **Qwen-Image 2.1 multi-reference consistency**: 3–4 character, prop and set references per shot keep faces and locations stable across shots and episodes.
- **Unattended episodes**: per-shot checkpoint resume, one silent ComfyUI restart-and-retry on technical failures, per-episode cache cleanup; local CPU faster-whisper subtitle timing, 2-pass loudness normalization with BGM ducking, and two masters (CN publishable + RawH3 bare cut).
- **New template**: the standalone runner in [`templates/h3-ref2va-8gb/`](templates/h3-ref2va-8gb/) and the [local GPU H3 guide (8GB+ VRAM recommended)](docs/h3-ref2va-8gb-guide.md). The H3 JSON exported in web step 4 now carries a `local_h3_ref2va` block the runner reads as is.
- **Cloud Seedance cost preview and paid-retry guard**: per-shot and batch CNY estimates when the video endpoint is Xingqiao; a new paid render after a stop needs confirmation, and double or overlapping submits are blocked.
- Web workbench [drama.thexingqiaoai.com](https://drama.thexingqiaoai.com) and the Windows portable app [v2.2.3](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.3) updated together; still source-available and free for non-commercial use under PolyForm Noncommercial 1.0.0.

## ✨ Highlights

- 🧵 **Three lanes in parallel**: prep, render and edit run side by side; the GPU never waits for an agent.
- 🔁 **Crash-safe**: every step leaves files behind. Run it again and finished steps are skipped.
- 🔋 **Out of quota is not a failure**: each role has an ordered list of agents (Claude Code, Codex, Gemini CLI, …); one runs out, the next takes over.
- 🔍 **Machine checks before rendering**: reference pictures, `<Picture N>` order, Chinese outside dialogue, anonymous people on screens. Fail = no GPU spent.
- 🛡️ **The gate reviews the final cut only, and never passes by default**: one frame per second plus local speech recognition for agents that cannot watch video; no verdict counts as hold.
- ☁️ **Cloud or local engine**: no GPU? Switch to cloud Seedance for per-shot or batch MP4s, with a cost preview and duplicate-billing guard. Have a local GPU (8GB+ VRAM recommended, tested on RTX 4060 8GB)? Run MiniMax H3 Ref2VA in local ComfyUI for lip-synced audio and video in one pass.
- 🔑 **BYOK, zero lock-in**: official APIs, any OpenAI-compatible gateway, vLLM, Ollama, local ComfyUI. Since v2.1.0 cloud video can use its own provider and key.
- 🧩 **Plugs into shuohao-skills**: import the `novel-storyboard` H3 export pack and carry on from there.

## 🖥️ Screenshots

<p align="center"><img src="docs/screenshots/01-pipeline-overview-dark.png" alt="OpenDrama Studio — 3-lane concurrent pipeline overview (dark studio theme)"></p>

<table>
<tr>
<th width="50%">Shot prompt verification &amp; final-gate rework</th>
<th width="50%">BYOK / optional Xingqiao AI config &amp; skills registry (light theme)</th>
</tr>
<tr>
<td><img src="docs/screenshots/02-episode-inspector-gate-rework.png" alt="Episode inspector and final gate rework"></td>
<td><img src="docs/screenshots/03-config-skills-light.png" alt="BYOK API config and skills matrix"></td>
</tr>
</table>

## 🚀 Quick start

### Option 1: Web app (zero install)

Open **[drama.thexingqiaoai.com](https://drama.thexingqiaoai.com)**, enter your API in BYOK settings, and choose "Cloud Seedance" in step 4 to render, preview and download MP4s per shot in the browser. No local GPU needed.

### Option 2: Windows desktop

Download **[OpenDrama-Desktop-2.2.3-win-portable.exe](https://github.com/KKKKKENS/OpenDrama/releases/download/v2.2.3/OpenDrama-Desktop-2.2.3-win-portable.exe)** (106.8 MB, single-file portable) and double-click it.

> [!NOTE]
> This portable `.exe` is unsigned. On first launch Windows SmartScreen may prompt: click **More info → Run anyway**.

### Option 3: CLI pipeline (local GPU + ComfyUI, unattended)

Needs Node 18+ (no npm packages for the CLI), ffmpeg, a ComfyUI running your own video-model workflow, and at least one agent CLI. Optional: `pip install faster-whisper numpy` (speech evidence for the gate), OpenFilm Studio (an alternative edit backend).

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

<details>
<summary><b>Run the Studio preview locally (3 commands)</b></summary>

```bash
git clone https://github.com/KKKKKENS/OpenDrama.git && cd OpenDrama
npm run studio:install
npm run studio
```

Open `http://127.0.0.1:5178`. OpenDrama Studio (Experimental Preview) is a local visual production console that reads your live workspace config, `examples/demo`, skills, and real `pipeline/lib/verify.mjs` checks, while offering interactive previews of the 3-lane pipeline, final-gate rework, and BYOK settings generation. Actual GPU rendering and episode delivery are executed by the CLI (`opendrama run`). Only the Studio UI needs frontend dependencies; the core CLI pipeline (`pipeline/opendrama.mjs`) remains **zero-dependency Node 18+**.

</details>

## 📈 Field numbers

Used by the author on a 60-episode AI short drama (as of 2026-12-12):

| Screenplays | Finished unattended | Final reviews | Hold | Minor | Pass | Could not review (hold) |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| 61 | **35** | 60 | **23** | 33 | 3 | 1 |

Rendering, editing, export and review were all done by the pipeline, across four different agents as quotas ran out. Holds were mostly changed faces, strangers on screens, and lines that did not match subtitles. The project's screenplays and footage are not public.

## 📚 Details

<details>
<summary><b>⚙️ How it works</b></summary>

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

</details>

<details>
<summary><b>📁 Project folder</b></summary>

```
my-drama/
  opendrama.config.json        agents, roles, ComfyUI workflow nodes, edit backend (do not commit to a public repo)
  cast.json                    characters and sets (used to attach reference pictures)
  refs/<character>/<look>/front-full.v1.png, face-front.v1.png
  episodes/ep001/
    script.md                  final screenplay
    episode.json               segments: one segment = one video generation
    prompts/S1-01.txt          prompt per segment
    clips/S1-01.mp4            rendered clip
    edit/                      edit workspace; edit/agent.log is the edit agent's output
    review/gate.md             final-gate verdict (gate-failed.md when it did not pass)
    fix/plan.md                rework plan
  final/ep001.mp4              only episodes that passed the gate land here
```

Reference picture rules (upload order = the `<Picture N>` numbers in the prompt): one person gets face + full body; two or
more get full body only, plus a face for anyone named in `faces`; one picture per set; characters on screens, photos or
reflections (`screen`) get full body only. At most 5 per segment. The rules live in `pipeline/lib/refs.mjs`, shared by
render and check.

</details>

<details>
<summary><b>🎛️ Render backends</b></summary>

**Local ComfyUI.** No workflow or model is bundled. Export your ComfyUI workflow in API format and tell OpenDrama which
inputs to set (`render.nodes` in the config: prompt, seconds, first picture, extra pictures, output node):

```json
"nodes": {
  "prompt": ["253", "prompt"], "seconds": ["55", "value"], "output": "181",
  "firstImage": ["18", "image"],
  "extraImages": { "node": "199", "input": "ref_images.ref_image_{i}" }
}
```

Model paths with the workflow author's sub-folders are mapped to your local files by name.

**Cloud Seedance (web and desktop).** Step 4 switches between Cloud Seedance and local ComfyUI. The cloud engine picks
I2V when a keyframe exists and T2V otherwise, with live task polling, inline video preview and 1-click MP4 download per shot.

</details>

<details>
<summary><b>🧰 Skills</b></summary>

| Skill | What it does |
|---|---|
| `drama-edit` | Editing standard: 3-second hook, strip AI-made music, commercially safe music on the beat, bilingual subtitles, −14 LUFS; modern-urban and 3D-costume references; OpenFilm or ffmpeg backend |
| `drama-final-gate` | Final review: what to flag, what not, verdict format, known false alarms |
| `drama-pipeline` | Lets an agent run, monitor and debug the pipeline |
| `openfilm-short-drama-editing` | Director-grade editing workflow for modern urban short dramas in OpenFilm Studio (the author's working version) |
| `openfilm-3d-historical-anime-editing` | Director-grade editing workflow for 3D historical/costume anime short dramas in OpenFilm Studio (the author's working version) |

</details>

<details>
<summary><b>🔑 BYOK &amp; optional Xingqiao AI relay</b></summary>

OpenDrama is strictly **BYOK (Bring Your Own Key)** and local-first, with zero vendor lock-in:

- **Official providers**: connect directly to OpenAI, Anthropic, or Google Gemini via their official CLIs or API keys.
- **Custom &amp; local endpoints**: point to any OpenAI-compatible gateway, vLLM, Ollama, or local ComfyUI setup.
- **Optional aggregated relay (Xingqiao AI)**: if you prefer one API key across GPT, Claude, Gemini, and DeepSeek, or have no local GPU and want native **Seedance** cloud video and **Seedream** image generation, you may optionally use **[Xingqiao AI (thexingqiaoai.com)](https://thexingqiaoai.com/)**, an aggregated relay maintained by the author as an optional convenience (OpenDrama Studio can generate the settings for you). The pipeline passes the `env` block from `opendrama.config.json` to the agents it starts (the file is ignored by .gitignore; never commit secrets). For Claude Code:

```json
{ "agents": { "claude": { "env": {
  "ANTHROPIC_BASE_URL": "https://api.thexingqiaoai.com",
  "ANTHROPIC_AUTH_TOKEN": "<your-api-key>",
  "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-opus-5-5"
} } } }
```

Add `env` to the agent of the same name that is already in your config. `ANTHROPIC_BASE_URL` has no `/v1` at the end, and the pipeline does not read `.env` files.

**v2.1.0: a separate provider for cloud video.** The "Cloud Video Model (Seedance)" block in BYOK settings has three modes: "Follow settings above" (default; existing configs keep working), "Xingqiao AI" (another vendor for text, Xingqiao for video), and "Custom" (your own video base URL and video API key). The video key is stored only in local storage; in "Xingqiao AI" mode the shared key is reused only when the text provider is also Xingqiao, so another vendor's key is never sent to Xingqiao. See the [v2.1.0 release notes](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.0).

**Models available on Xingqiao AI:**

| Type | Models |
|---|---|
| Seedance cloud video | `dreamina-seedance-2-5-260628`, `dreamina-seedance-2-5-flash-261115`, `dreamina-seedance-2-0-260128`, `dreamina-seedance-2-0-fast-260128`, `dreamina-seedance-2-0-mini-260615` |
| Seedream cloud image | `dola-seedream-5-5-261028`, `dola-seedream-5-0-pro-260628`, `dola-seedream-5-0-flash-260915`, `seedream-5-0-260128`, `seedream-4-5-251128`, `seedream-4-0-250828` |

> Disclosure: `thexingqiaoai.com` is an optional, maintainer-operated relay service. You are free to use any official provider, custom OpenAI-compatible gateway, or local model with zero lock-in.

</details>

<details>
<summary><b>🤝 Relation to shuohao-skills</b></summary>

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

</details>

<details>
<summary><b>🔒 Privacy</b></summary>

`.gitignore` ignores video, images, audio, configs, `.env`, and logs by default. Your novel, screenplays, character pictures,
voices and API keys stay in your project folder; OpenDrama reads them from config and environment only.

</details>

<details>
<summary><b>🧪 Tests</b></summary>

```bash
npm test             # no network, no models: checks, picture order, import, render against a fake ComfyUI, edit → gate → final
npm run studio:build # verify OpenDrama Studio TypeScript & production bundle
```

</details>

## 🤔 FAQ

<details>
<summary>I have no GPU. Can I still use it?</summary>

Yes. Use the [web app](https://drama.thexingqiaoai.com) or the Windows desktop app, switch step 4 to "Cloud Seedance", and enter an API that serves Seedance (for example the optional [Xingqiao AI](https://thexingqiaoai.com), or your own compatible gateway). Available models are listed under "BYOK &amp; optional Xingqiao AI relay" above.

</details>

<details>
<summary>Windows SmartScreen blocks the .exe. What now?</summary>

The current build is not code-signed. Click **More info → Run anyway**.

</details>

<details>
<summary>Do I have to use Xingqiao AI?</summary>

No. It is an optional, maintainer-operated relay with zero lock-in. Official APIs, any OpenAI-compatible gateway, vLLM, Ollama and local ComfyUI all work directly.

</details>

<details>
<summary>Do I need shuohao-skills first?</summary>

No. Without it the prep agent writes `episode.json` and prompts from `script.md` (see `templates/prep.en.md`). With it, `opendrama import` takes its H3 export pack directly.

</details>

<details>
<summary>Why is there no <code>acting</code> skill?</summary>

An `acting` skill for writing character performance in Seedance prompts circulates online and works well, but we could not find its author or licence, so we do not include or redistribute it.

</details>

<details>
<summary>The run crashed / an agent ran out of quota.</summary>

Run the same command again. Every step leaves files, so finished steps are skipped; when an agent runs out of quota the next one takes over, and if all are out it waits for the reset time they print. `opendrama status` shows where each episode is.

</details>

<details>
<summary>Can I use it commercially? Who owns the videos I make?</summary>

OpenDrama is source-available and free for personal, study, research and noncommercial use. Commercial use of the software itself (selling a modified version, running it as a paid service, building it into a commercial product, commercial use inside a company and so on) needs a license first: email admin.thexingqiaoai@gmail.com.

Videos, scripts, images, prompts and other output you create with OpenDrama are yours and may be used commercially without restriction. See [COMMERCIAL.md](COMMERCIAL.md).

</details>

<details>
<summary>Custom workflows or studio deployment for a team?</summary>

For studios or MCN teams needing bespoke character-consistency LoRA pipelines, multi-GPU ComfyUI orchestration, or custom internal Studio deployment, please open a thread on [GitHub Issues](https://github.com/KKKKKENS/OpenDrama/issues) describing your pipeline requirements, or email admin.thexingqiaoai@gmail.com. Commercial licensing goes through the same address.

</details>

## 🙏 Acknowledgements

- [**shuohao-skills**](https://github.com/eternityspring/shuohao-skills) by [@eternityspring](https://x.com/eternityspring) (Apache-2.0): the whole first half, including `character-refs` for real character reference pictures. OpenDrama does not include or rewrite these skills.
- [ComfyUI](https://github.com/comfyanonymous/ComfyUI), [FFmpeg](https://ffmpeg.org), [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [OpenFilm Studio](https://openfilm.dev), and agents such as Claude Code, Codex CLI and Gemini CLI. Licences are listed in [NOTICE](NOTICE).

## 📝 License

Source-available, free for non-commercial use: [PolyForm Noncommercial 1.0.0](LICENSE).

- Free for personal, study, research and noncommercial use.
- Commercial use of the software itself (selling a modified version, a paid service, commercial integration and so on) needs a license: email admin.thexingqiaoai@gmail.com.
- Output you create with OpenDrama (videos, scripts, images, prompts and so on) belongs to you and may be used commercially without restriction.
- Versions up to and including v2.1.0 were released under Apache-2.0.

See [COMMERCIAL.md](COMMERCIAL.md). Third-party acknowledgements in [NOTICE](NOTICE).
