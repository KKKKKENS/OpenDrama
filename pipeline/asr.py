"""Local speech recognition (faster-whisper on CPU) as independent evidence for review agents.

usage: python -I asr.py <out.json> <video> [<video> ...] [--model large-v3-turbo] [--language zh]

Needs: pip install faster-whisper numpy, and ffmpeg on PATH. The model downloads on first use.
Writes {"<video name>": ["0.0-2.4s text (confidence -0.21)", ...]}.
"""
import json
import os
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

# Phrases whisper hallucinates on silence or music (mostly from subtitle credits in its training data).
HALLUCINATIONS = ('字幕', '志愿者', '请不吝', '明镜', '点赞', '订阅', '独播剧场', 'Subtitles by', 'Thanks for watching')


def main(argv):
    opts = {'--model': 'large-v3-turbo', '--language': 'zh'}
    files = []
    it = iter(argv[1:])
    for a in it:
        if a in opts:
            opts[a] = next(it)
        else:
            files.append(a)
    out, videos = files[0], files[1:]
    model = WhisperModel(opts['--model'], device='cpu', compute_type='int8')
    result = {}
    for f in videos:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'],
                             capture_output=True, check=True).stdout
        segs, _ = model.transcribe(np.frombuffer(raw, dtype=np.float32), language=opts['--language'])
        result[os.path.splitext(os.path.basename(f))[0]] = [
            f'{s.start:.1f}-{s.end:.1f}s {s.text.strip()} (confidence {s.avg_logprob:.2f})'
            for s in segs if not any(k in s.text for k in HALLUCINATIONS)
        ]
    with open(out, 'w', encoding='utf8') as fh:
        json.dump(result, fh, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main(sys.argv)
