# Editing with plain ffmpeg

No editor app needed. Write the edit as a script so it can be re-run after a fix.

## Shape of the script
1. **Cut list** at the top: one row per shot, `segment id, in, out, grade, speed, mute`.
2. **Trim** each shot: `-ss in -to out` on input, re-encode to a common format (1920×1080, 30 or 60 fps, yuv420p, 48 kHz).
3. **Voice**: for clips with dialogue, separate vocals first (Demucs `htdemucs` or MDX-Net), then use the vocal stem as
   the clip's audio; for clips without dialogue, use silence.
4. **Join** with the concat demuxer or a `concat` filter.
5. **Music and effects**: mix with `amix` / `adelay`, duck music under dialogue with `sidechaincompress`.
6. **Subtitles**: write an `.ass` file (two styles: Chinese line, smaller English line; outline, no box) and burn with `ass=`.
7. **Title and end cards**: PNG or short clips made with `drawtext` or an image, overlaid with `overlay=enable='between(t,a,b)'`.
8. **Loudness**: two-pass `loudnorm=I=-14:TP=-1:LRA=11`.

## Checks
- `ffmpeg -i out.mp4 -af ebur128 -f null -` for loudness.
- `ffmpeg -ss T -i out.mp4 -frames:v 1 frame.png` at every scene change, joke and overlay; look at them.
- Speech recognition on the result (`pipeline/asr.py`) and compare with the screenplay.
