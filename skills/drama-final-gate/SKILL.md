---
name: drama-final-gate
description: >-
  AI 短剧成片终审：上传前把整集扫一遍，对照剧本只抓观众一眼能看出的明显问题（台词缺失或和字幕不符、人物变脸、
  多人少人、手变形、口型和声音对不上、黑屏卡顿、乱码字、片尾下集标题），给出三档结论：可以上传 / 小问题可上传 /
  先别上传。看不了视频的模型用每秒一帧加本地语音识别来审。Use when reviewing a finished AI short-drama episode
  before publishing (终审、成片审核、上传前检查、final review, QC an episode).
metadata:
  license: PolyForm-Noncommercial-1.0.0
  part-of: OpenDrama
---

# Final gate for AI short dramas

One review of the finished episode, right before it is published. Not a frame-by-frame audit: reviewing every raw clip
cost more than it caught. One pass over the final cut catches what viewers would actually notice.

## Run it

```bash
node pipeline/opendrama.mjs gate episode.mp4 script.md --next "Next episode title"
```

Exit code 0 = may publish, 2 = hold. The pipeline runs the same gate after every edit.

What the command does:
1. Shrinks the video to 720p so any agent can open it fast.
2. Runs local speech recognition (`pipeline/asr.py`, faster-whisper on CPU, offline) and gives the transcript to the
   reviewer as independent evidence. Many agents cannot hear; some see only one frame per second.
3. For agents that cannot watch video, extracts one frame per second as JPEGs.
4. Tries the agents in `roles.gate` in order; an agent out of quota hands over to the next.
5. No verdict, or "hold", means the episode does not pass. A review that could not happen never lets an episode through.

## Reviewing by hand (or as the agent)

Skim once, picture and sound, against the screenplay. Report only obvious problems, each with a timestamp:
- missing, wrong or mismatched lines vs subtitles
- subtitle typos, subtitles over faces
- a face changes, the wrong person, people appear or vanish
- broken hands and bodies
- mouth moves with no sound, sound with a closed mouth
- black frames, stutter, jumping volume
- garbled text in frame
- end card's next-episode title

Not problems: house style choices (a title card between two lines, the end card's teaser line), homophone typos in the
speech recognition, a cut slightly shorter than the screenplay's estimate.

## Verdict format

First line, exactly one of:
- `终审：可以上传` / `VERDICT: PASS`
- `终审：小问题可上传` / `VERDICT: MINOR` (small issues, can publish)
- `终审：先别上传` / `VERDICT: HOLD`

plus one sentence of reason. Line two says "cannot hear audio" if that is the case. Then at most 8 problems, worst first,
"unsure" where unsure. No praise.

## Known false alarms
- Whisper hears "subtitles by …" or a broadcaster's tagline over music or silence. The ASR script filters the common ones;
  treat any similar line over an end card as unsure.
- A reviewer seeing one frame per second can miss short glitches and can mistake motion blur for a deformed hand.
  Mark such findings unsure.
