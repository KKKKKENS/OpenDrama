// Final gate: one review of the finished episode before it may be published.
// Only the final cut is reviewed (reviewing every raw clip cost more than it caught).
//
// - The video is shrunk to 720p so any agent can open it quickly.
// - Local speech recognition (faster-whisper) is passed along as independent evidence of what is said,
//   because many agents cannot hear audio and some only see one frame per second.
// - Agents that cannot watch video get one frame per second as JPEGs plus the transcript.
// - The first line must be a verdict. "Hold" or no verdict at all means the episode does not pass:
//   a review that could not be done never lets an episode through.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runRole } from './agents.mjs';
import { fill } from './util.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const TEMPLATES = join(HERE, '..', '..', 'templates');

export const VERDICT = /(?:终审|VERDICT)\s*[:：]\s*\**\s*(可以上传|小问题可上传|先别上传|PASS|MINOR|HOLD)/i;
export function parseVerdict(text) {
  const m = VERDICT.exec(text ?? '');
  if (!m) return null;
  const v = m[1].toUpperCase();
  const level = v === '可以上传' || v === 'PASS' ? 'pass' : v === '小问题可上传' || v === 'MINOR' ? 'minor' : 'hold';
  return { level, pass: level !== 'hold', text: text.slice(m.index).trim() };
}

const run = (c, a, o = {}) => spawnSync(c, a, { encoding: 'utf8', windowsHide: true, maxBuffer: 1 << 26, ...o });

export function transcribe(cfg, video) {
  if (!cfg.gate.asr) return null;
  const out = join(dirname(video), 'asr.json');
  const r = run(cfg.gate.python, ['-I', join(HERE, '..', 'asr.py'), out, video, '--model', cfg.gate.asrModel, '--language', cfg.gate.asrLanguage], { timeout: 1800000 });
  if (!existsSync(out)) return `(speech recognition unavailable: ${(r.stderr || r.error?.message || '').trim().split('\n').pop()})`;
  const lines = Object.values(JSON.parse(readFileSync(out, 'utf8'))).flat();
  rmSync(out);
  return lines.join('\n') || '(no speech recognised)';
}

export function finalGate(cfg, { video, script, nextTitle, log = () => {} }) {
  const dir = mkdtempSync(join(tmpdir(), 'opendrama-gate-'));
  try {
    const small = join(dir, 'video.mp4');
    const r = run('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', 'scale=1280:-2,fps=30', '-c:v', 'libx264', '-crf', '25', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '128k', small]);
    if (!existsSync(small)) return { pass: false, level: 'hold', text: `VERDICT: HOLD (could not prepare the video: ${(r.stderr || '').trim().slice(-300)})` };
    copyFileSync(script, join(dir, 'script.md'));
    writeFileSync(join(dir, 'next.txt'), nextTitle, 'utf8');
    const asr = transcribe(cfg, small) ?? '(speech recognition turned off)';
    let frames = false;
    const tpl = readFileSync(join(TEMPLATES, `gate.${cfg.lang}.md`), 'utf8');
    const promptFor = (agent) => {
      let extra = '';
      if (!agent.seesVideo) {
        if (!frames) { mkdirSync(join(dir, 'frames')); run('ffmpeg', ['-v', 'error', '-y', '-i', small, '-vf', 'fps=1,scale=640:-2', join(dir, 'frames', '%04d.jpg')]); frames = true; }
        extra = readFileSync(join(TEMPLATES, `gate-frames.${cfg.lang}.md`), 'utf8');
      }
      return fill(tpl, { asr, next: nextTitle, extra });
    };
    const res = runRole(cfg, 'gate', promptFor, { cwd: dir, addDirs: [dir], timeoutMs: cfg.gate.timeoutMinutes * 60000 }, log, (x) => !!parseVerdict(x.out));
    const v = parseVerdict(res.out);
    if (!v) return { pass: false, level: 'hold', text: `VERDICT: HOLD (no review could be done)\n\n${res.out.slice(-1500)}` };
    return { ...v, text: `${v.text}\n\n(reviewed by ${res.agent})` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
