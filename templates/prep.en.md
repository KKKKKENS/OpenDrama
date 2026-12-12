# Task: "{title}" episode {ep}: segments + video prompts

Work unattended until done. Do not ask questions. {problem}

## Sources
- Screenplay (locked: **do not change a word of dialogue or the plot**): `{script}`. Previous episode: `{prev}` (if it exists).
- Cast and places: `{cast}`; reference pictures in `{refs}/<dir>/<look>/front-full.vN.png` and `face-front.vN.png`.
- Reuse character and place keys from earlier episodes' `episode.json` exactly.
- If skills such as acting or novel-storyboard are installed, read them first and write performance and shots their way.

## Write (all in `{dir}`)
1. `episode.json`: `{"ep": {ep}, "next": "next episode title", "segments": [...]}`. Each segment: `id` (e.g. S1-01, screenplay order), `seconds`, `chars` (cast.json keys, **always include the place key**), `desc` (one line for the editor), `prompt` (`prompts/<id>.txt`), and `faces` / `noFace` / `screen` / `looks` when needed.
2. `prompts/<id>.txt`: one video prompt per segment. Reference pictures are numbered `<Picture N>` in upload order (rules below).
3. Characters or places new in this screenplay: add them to cast.json and make reference pictures with whatever image tool you have (characters: full body on white, portrait orientation, plus a front face made from that full body; places: 16:9, no people, no text). Without an image tool, list them in `{dir}/missing-refs.md`.

## Picture order (must equal the render upload order)
- Follow the order of `chars`. One person: face + full body. Two or more: full body only; put whoever speaks or matters most in `faces` to add their face. A place is one picture, called `(the location)`.
- At most {maxRefs} pictures per segment and {maxFaces} people with faces.
- Form: `<Subject 1> is …, defined by <Picture 1> (front face) and <Picture 2> (full body).`

## Hard rules
- {minSeconds}–{maxSeconds} seconds per segment, one main action each; split busy moments.
- **People on screens, photos, reflections or far away need reference pictures too**: add them to `chars` and `screen` and write them as `<Subject N>`. Never write "a blurred figure"; the model invents a stranger. If there is no room, show nobody.
- Clothes, props and left/right positions stay fixed within a scene and are written the same way in every segment.
- Say who each character looks at; nobody looks into the lens.
- Transformations and reveals: split into "light fills the frame" and "the light clears to reveal".
- Segments without dialogue say no human voice; a segment with dialogue has one speaker, the line inside `<d>…</d>` with end punctuation.
- Prompt text in English (dialogue inside `<d>` excepted), no music, no readable text in frame.
- Touch no other files, do not render, do not create `.ready`.
