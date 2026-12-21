---
name: drama-pipeline
description: >-
  运行和照看 OpenDrama 无人值守短剧流水线：剧本 → 分段和视频提示词 → 机器核对 → ComfyUI 渲染 → agent 剪辑 →
  导出 → 终审 → 返工一轮。会看进度、查卡在哪、导入 novel-storyboard 的投产包、修 episode.json。
  Use when asked to run, resume, check on or debug an AI short-drama production pipeline
  (跑流水线、看看第几集到哪了、为什么卡住、导入分镜投产包、opendrama).
metadata:
  license: PolyForm-Noncommercial-1.0.0
  part-of: OpenDrama
---

# Running the OpenDrama pipeline

The CLI is `node <OpenDrama>/pipeline/opendrama.mjs`; below it is written `opendrama`.
It finds `opendrama.config.json` in the current folder or above, or takes `--config <file>`.

## Where things stand

```bash
opendrama status          # one line per episode
opendrama doctor          # ffmpeg, faster-whisper, ComfyUI, agents
```

Stages: `script` → `prepared` → `ready` → `rendered` → `done`; `gate-failed` (one fix round follows),
`failed-after-fix` (waits for a human), `rendering-elsewhere` (another lane claimed it with `.claimed`).

Logs: `<root>/pipeline.log` (everything) and per episode `episodes/epNNN/` (`prep-agent.log`, `edit/agent.log`,
`review/`, `fix/plan.md`).

## Common jobs

| Job | Command |
|---|---|
| Whole run, unattended | `opendrama run 1 60` (re-run after any crash; finished steps are skipped) |
| Keep it alive | `opendrama watchdog 1 60` (restarts ComfyUI via `render.startCmd` and the pipeline) |
| Use novel-storyboard's output | `opendrama import pack/manifest.json 1 --prefix E01-` |
| Check prompts before spending GPU | `opendrama check 1` |
| Re-render two segments | delete `clips/S1-02.mp4`, `clips/S1-05.mp4`, then `opendrama render 1` |
| Re-edit after fixing by hand | delete `review/gate-failed.md`, then `opendrama edit 1` |
| Review any video | `opendrama gate cut.mp4 script.md --next "…"` |

## Local GPU MiniMax H3 Ref2VA runner (standalone, 8GB+ VRAM recommended)

For a local GPU (8GB+ VRAM recommended, tested on an RTX 4060 8GB) there is also a standalone Python runner in
`templates/h3-ref2va-8gb/` that renders a whole episode with MiniMax H3 Ref2VA (picture + native lip-synced audio
in one pass) and finishes it on the CPU (Whisper subtitle timing, 2-pass loudnorm, BGM ducking, CN + RawH3 masters).
It reads its own episode JSON or the H3 JSON exported from OpenDrama Studio step 4. Guide:
`docs/h3-ref2va-8gb-guide.md`.

| Job | Command |
|---|---|
| Check workflows without touching ComfyUI/GPU | `python templates/h3-ref2va-8gb/run_h3_ref2va.py --config config.json --episode ep.json --dry-run` |
| Render + finish an episode | `python templates/h3-ref2va-8gb/run_h3_ref2va.py --config config.json --episode ep.json` |
| Rebuild masters from existing clips | add `--post-only` |

Do not start a second render while another job owns the GPU; the runner submits to whatever ComfyUI is at `comfy_url`.

## When something is stuck

- **Prep failed three times**: read the last lines of `pipeline.log`; the check messages say exactly what is wrong
  (picture count, missing reference picture, Chinese outside `<d>`, anonymous person on a screen). Fix `episode.json`
  or the prompt, then `opendrama check N`; once it passes the pipeline picks it up.
- **Render never finishes a segment**: the episode is skipped after `render.maxRounds` so the GPU keeps working on
  others. Look at the ComfyUI error in `pipeline.log`; usually a missing model file or out of memory (fewer pictures).
- **Every agent out of quota**: the pipeline waits for the reset time the agent printed. Add another agent to the role's
  list in the config to keep going; the change is read at the next attempt.
- **Gate says hold twice**: the episode stays out of `final/`. Read `review/gate-failed*.md` and `fix/plan.md`,
  decide, and re-run the step you need.

## Rules
- Never change dialogue in `script.md` or in `<d>…</d>`; the screenplay is locked once prep starts.
- Do not hand-create `.ready`; let `opendrama check` / prep do it so the checks always run.
- Do not delete `clips/_v1/` or `review/`; they are the record of what was fixed.
