# Editing in OpenFilm Studio

OpenFilm Studio is a separate product (openfilm.dev) with its own licence; OpenDrama only drives its command line.
Always run `openfilm` first and read its built-in `film` and `media` skills; they are the source of truth for the format.

Lessons from editing a few dozen episodes:

- `film.html` is the project. Clips are `<video src="assets/clips/S1-01.mp4#t=in,out" at="start">`.
- Put crop geometry in the clip's inline `style` (`left`, `top`, `width`, `height`, `object-fit: cover`);
  OpenFilm reads geometry from inline style, not from CSS classes.
- Colour grades as static CSS `filter` classes per scene. Never keyframe `scale` on `<video>`.
- Overlays (title, stamps, end card, callouts) are HTML pages with `window.film = { duration, frame(t) }`,
  a pure function of `t`.
- Subtitles: one `<track kind="captions" src="captions/bilingual.vtt">` as the first `<section>` in `<body>` (below the
  video it is hidden). Style with `::cue` (no background, dark outline and shadow) and `::cue(c.en)` for the English line.
  Remove auto-generated sidecar tracks that split bilingual lines.
- Run `openfilm look` one at a time; two at once collide on the shared cache. Check with `--loudness=-14` until there
  are zero warnings, then look at full-resolution frames at the timestamps that matter.
- Music and effects: `openfilm get music-search` / `sfx-search` (its free library). Delete unused auditioned files from `assets/`.
- Do not render in the agent; the pipeline exports with `openfilm render --fps 60 --loudness=-14`.
