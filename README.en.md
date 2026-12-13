English | [中文](README.md)

# OpenDrama

**The second half of an AI short drama: from video prompts to a publishable episode, run unattended by coding agents.**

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

## Quick start

Needs Node 18+ (no npm packages), ffmpeg, a ComfyUI running your own video-model workflow, and at least one agent CLI.
Optional: `pip install faster-whisper numpy` (speech evidence for the gate), OpenFilm Studio (an alternative edit backend).

```bash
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
| `openfilm-short-drama-editing` | Director's-cut standard for modern urban short dramas in OpenFilm Studio (the author's own working version) |
| `openfilm-3d-historical-anime-editing` | Director's-cut standard for 3D costume, time-travel and system-flow dramas in OpenFilm Studio (the author's own working version) |

## Render backend

No workflow or model is bundled. Export your ComfyUI workflow in API format and tell OpenDrama which inputs to set
(`render.nodes` in the config: prompt, seconds, first picture, extra pictures, output node). Model paths with the
workflow author's sub-folders are mapped to your local files by name.

## Privacy

`.gitignore` ignores video, images, audio, configs and logs by default. Your novel, screenplays, character pictures,
voices and API keys stay in your project folder; OpenDrama reads them from config and environment only.

## Tests

```bash
npm test   # no network, no models: checks, picture order, import, render against a fake ComfyUI, edit → gate → final
```

## License

Apache-2.0, see [LICENSE](LICENSE). Third-party acknowledgements in [NOTICE](NOTICE).
