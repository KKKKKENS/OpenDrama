## 补充：你看不了视频、听不了声音
- 画面：用 ffmpeg 按段抽帧成图片自己看（每段至少每 0.5 秒一帧）。
- 声音：用 `python -I <OpenDrama>/pipeline/asr.py <输出.json> <视频...>` 做本地语音识别，核对台词起止；用 ffmpeg 的 silencedetect、ebur128 判断杂音、爆音和响度。
- 在剪辑说明里写清楚哪些判断靠看帧，哪些靠声音数据。
