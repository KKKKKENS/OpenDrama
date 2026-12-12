# Task: "{title}" episode {ep} failed the final gate: write a fix plan and fix the prompts to re-render

Work unattended until done. Do not ask questions.

## Sources
- Gate notes: `{failed}` (may contain false alarms; ignore items marked unsure).
- Edit project: `{edit}` (map finished-cut times to segment ids and in-segment times).
- Episode: `{dir}` (episode.json, prompts/, clips/); screenplay `{script}`.

## Method
1. For each note: find the segment and time, extract frames with ffmpeg and look yourself. Real or false alarm?
2. What editing can solve (other in/out points, trimming, cropping, covering) goes into the plan for the editor. **Re-render only what editing cannot save**: a door open that must be shut, a stranger appears, a face changes, a prop vanishes, action contradicts the story. **At most {max} segments.**
3. For each re-render: copy the prompt to `prompts/_v1/<id>.txt` first, then edit the original. Keep its structure, picture numbers and dialogue; only pin down what went wrong.
4. A stranger on a screen, photo or reflection: prefer showing nobody. If the story needs the person, add them to the segment's `chars` and `screen` and add a `<Subject N>`.

## Write
- `{plan}`: note | segment and time | what the frames show | action (edit / re-render / none) and how.
- `{rerender}`: `{"segments": ["S1-02"]}`, an empty list when nothing needs re-rendering.
Do not touch clips, do not render.
