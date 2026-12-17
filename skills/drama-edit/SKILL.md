---
name: drama-edit
description: >-
  剪 AI 短剧：把一集的 AI 视频片段剪成能上传的成片：黄金 3 秒开场、紧凑节奏、人声分离去掉片段自带的乱配乐、
  可商用配乐卡点、中英双语字幕、片名卡和片尾卡、-14 LUFS 响度。剪辑后端可以是 OpenFilm Studio 或 ffmpeg。
  Use when editing an AI-generated short-drama episode from raw clips (剪短剧、剪辑这一集、AI 短剧剪辑、
  assemble episode, edit AI drama clips), unattended or with a human.
metadata:
  license: PolyForm-Noncommercial-1.0.0
  part-of: OpenDrama
---

# AI short-drama editing

Raw AI clips are not a film. Each clip has dead air at both ends, music the model made up, the odd glitch, and
dialogue that may be cut off. This skill turns one episode's clips into a cut that holds a phone viewer, keeps every
line of the screenplay, and passes a final review.

Read the genre reference that fits before you start:
- `references/modern-urban.md`: modern live-action romance, revenge, CEO and hidden-identity dramas
- `references/costume-3d.md`: 3D animated costume, time-travel and "system" dramas

And the backend you edit with:
- `references/openfilm.md`: OpenFilm Studio (`film.html`, `openfilm look`)
- `references/ffmpeg.md`: plain ffmpeg with a re-runnable edit script

## 1. Structure and pacing

- **Something happens in the first 3 seconds.** Open on a hook: a smash cut to a reaction, a clue, an action. Never open
  on a slow establishing shot, and never spoil the episode's payoff in the cold open.
- **Title card within 20 seconds.** It may sit between two lines of dialogue.
- **Screenplay order, every line.** Dialogue is never changed or dropped. If a clip lost a line, say so in the edit notes;
  do not paper over it.
- **Cut the air.** Keep 0.15–0.5 s of breath around a line. Split long silent stretches with reaction shots.
  Cut on action between scenes; use short time and place stamps (`Two hours earlier · rented room`) when the story jumps.
- **Average shot length about 2–3 s** for comedy and confrontation, longer only for a deliberate emotional hold.
- **End on the hook.** The last line lands, a beat of silence, hard cut to the end card.

## 2. Picture

- **Never animate `scale` on AI video.** AI footage already moves a little; a CSS or ffmpeg zoom on top makes it wobble.
  Keep clips rock-steady.
- **Native speed.** Speech and movement stay at 1×. 0.8× only for a silent close-up, never combined with zoom.
- **Crop to hide edge glitches** (a stray hand, a garbled sign) instead of re-rendering.
- **One quiet colour grade per scene**, static, to separate scenes (warm interior vs. cold exterior). No flashy LUTs.

## 3. Sound

- **Strip the model's music.** Most AI clips carry made-up music under the voices. On clips with dialogue, separate the
  voice (MDX-Net or Demucs, on CPU is fine) and drop the rest; mute clips without dialogue completely and add
  deliberate foley instead.
- **Listen to deep male voices after separation.** They get thinned over low drums. Rescue short windows with a vocal-band
  EQ (about 210 Hz–5.5 kHz) and a tight fade.
- **Mute stray voices** in shots that should be silent, and trim gibberish at clip heads and tails.
- **Loudness −14 LUFS integrated, true peak at or below −1 dBTP.**

## 4. Music and beats

- **Only commercially usable music**: CC0 or an equal licence, from the editor's own library or a verified free source.
  Never a copyrighted pop song. Delete auditioned tracks you did not use.
- **Pick by mood, not by default:** bright acoustic pop for sweet romance; sleek synth bass for hidden power and threat;
  piano and cello before an emotional turn; hard electronic drops for the face-slap and reveal beats.
- **Hit the beat on the picture.** Measure the drop (0.1 s RMS jumps) and set the in-point so the drop lands on the
  impact frame. Cut the music to dead silence just before a key line and let a heartbeat or a single hit carry it.

## 5. Text on screen

- **Bilingual subtitles** (Chinese first line, smaller English second line), no background box, a crisp outline and
  shadow, kept out of faces. Subtitles are a caption track or burned in, never drawn inside other overlays.
- **Title card, chapter stamps, end card:** minimal, consistent across episodes; copy the approved episode's packaging and
  change the words. The end card names the next episode exactly as given.
- **Overlays are deterministic** (a pure function of time) so the cut renders the same every time.

## 6. Before you hand it over

- Loudness check with zero warnings.
- Look at frames around every scene change, every joke and every overlay. Tighten what drags.
- Read every subtitle against the screenplay.
- Write `edit-notes.md` (or the name your task gives): total length, title card time, music and effects per section,
  in/out points per clip and why, anything still wrong. Write what you are not sure about; the final gate reads it.
