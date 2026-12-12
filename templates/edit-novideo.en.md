## Note: you cannot watch video or hear audio
- Picture: extract frames with ffmpeg and look at them (at least one every 0.5 s per segment).
- Sound: run `python -I <OpenDrama>/pipeline/asr.py <out.json> <videos...>` for local speech recognition to check where lines start and end; use ffmpeg silencedetect and ebur128 for noise, clipping and loudness.
- In your edit notes, say which judgements came from frames and which from audio data.
