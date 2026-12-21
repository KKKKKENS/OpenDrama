// templates/h3-ref2va-8gb: dry-run workflow build (never contacts ComfyUI) and a CPU-only post pass
// (RawH3 + subtitles + loudnorm + CN master) on tiny synthetic clips. Needs python 3.10+ (requests) and ffmpeg.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TPL = join(ROOT, 'templates', 'h3-ref2va-8gb');
const PY = ['python3', 'python'].find((p) => spawnSync(p, ['-c', 'import requests'], { stdio: 'ignore' }).status === 0);
if (!PY) { console.log('- h3 template test skipped (no python with requests)'); process.exit(0); }

const errs = [];
const check = (cond, msg) => { if (!cond) errs.push(msg); };
const tmp = mkdtempSync(join(tmpdir(), 'opendrama-h3-'));
const run = (args) => spawnSync(PY, [join(TPL, 'run_h3_ref2va.py'), ...args], { encoding: 'utf8', cwd: tmp });
// Unreachable port: a dry run must never need ComfyUI.
writeFileSync(join(tmp, 'config.json'), JSON.stringify({ comfy_url: 'http://127.0.0.1:9', out_root: join(tmp, 'out') }));

try {
  // 1. native episode JSON
  let r = run(['--config', join(tmp, 'config.json'), '--episode', join(TPL, 'episode.example.json'), '--dry-run']);
  check(r.status === 0, `dry run failed: ${r.stderr || r.stdout}`);
  const logs = join(tmp, 'out', 'EP01', 'logs');
  const files = existsSync(logs) ? readdirSync(logs).filter((f) => f.endsWith('_workflow.json')) : [];
  check(files.length === 3, `3 workflows expected, got ${files.length}`);
  if (files.length) {
    const wf = JSON.parse(readFileSync(join(logs, 'S02_workflow.json'), 'utf8'));
    const ref2va = wf.ref2va?.inputs ?? {};
    check(wf.ref2va?.class_type === 'MiniMaxH3ReferenceToVideo', 'Ref2VA node present');
    check(Object.keys(ref2va).filter((k) => k.startsWith('ref_images.')).length === 4, 'S02 wires four references');
    check(wf.avae?.inputs.vae_name === 'minimax_h3_audio_vae_fp32.safetensors', 'fp32 audio VAE');
    check(wf.clip?.inputs.clip_name.includes('int8'), 'int8 text encoder');
    check(wf.lowvram_attn?.inputs.head_chunks === 2 && wf.chunk_ff?.inputs.chunks === 2, 'low-VRAM chunking on');
    check(ref2va.width === 768 && ref2va.height === 1376 && ref2va.length === 141, '8GB profile size/length');
    check(wf.save?.inputs.audio?.[0] === 'dec_a', 'audio decoded into the same clip');
  }

  // 2. OpenDrama Studio H3 JSON export (opendrama-h3-v1 + local_h3_ref2va)
  const studio = {
    schema_version: 'opendrama-h3-v1',
    episode: { episode_number: 3, title_zh: '测试导出' },
    local_h3_ref2va: {
      profile: { width: 768, height: 1376, frame_rate: 24, steps: 12, models: { audio_vae: 'minimax_h3_audio_vae_fp32.safetensors' } },
      ref_paths: { c1: 'refs/c1.png', env_main: 'refs/env_main.png' },
      shots: [{ shot_id: 'SH-01', seed: 1, frames: 97, refs: ['c1', 'env_main'], h3_prompt: 'A test shot.', canonical_cn_subtitle: ['测试'] }],
    },
  };
  writeFileSync(join(tmp, 'studio.json'), JSON.stringify(studio));
  r = run(['--config', join(tmp, 'config.json'), '--episode', join(tmp, 'studio.json'), '--dry-run']);
  check(r.status === 0, `studio export dry run failed: ${r.stderr || r.stdout}`);
  const swf = join(tmp, 'out', 'EP03', 'logs', 'SH-01_workflow.json');
  check(existsSync(swf) && JSON.parse(readFileSync(swf, 'utf8')).ref2va.inputs.length === 97, 'studio export frames honoured');

  // 3. post-only pass on synthetic clips (CPU): RawH3 + CN masters
  if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0) {
    const ep = { episode_id: 'EPT', title: '后期测试', ref_paths: { a: 'a.png' }, shots: [
      { shot_id: 'A', frames: 49, refs: ['a'], h3_prompt: 'x', canonical_cn_subtitle: ['第一句', '第二句'] },
      { shot_id: 'B', frames: 49, refs: ['a'], h3_prompt: 'x', canonical_cn_subtitle: [], bgm_lift: true },
    ] };
    writeFileSync(join(tmp, 'ept.json'), JSON.stringify(ep));
    const clips = join(tmp, 'out', 'EPT', 'clips');
    mkdirSync(clips, { recursive: true });
    for (const id of ['A', 'B']) {
      spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=384x688:rate=24:duration=2.04',
        '-f', 'lavfi', '-i', 'sine=frequency=330:duration=2.04', '-shortest', '-c:v', 'libx264', '-c:a', 'aac', join(clips, `${id}.mp4`)]);
    }
    writeFileSync(join(tmp, 'post.json'), JSON.stringify({ comfy_url: 'http://127.0.0.1:9', out_root: join(tmp, 'out'), output_width: 360, output_height: 640 }));
    r = run(['--config', join(tmp, 'post.json'), '--episode', join(tmp, 'ept.json'), '--post-only', '--no-whisper']);
    check(r.status === 0, `post-only failed: ${r.stderr || r.stdout}`);
    check(existsSync(join(tmp, 'out', 'EPT', 'EPT_CN_9x16.mp4')), 'CN master written');
    check(existsSync(join(tmp, 'out', 'EPT', 'EPT_RawH3_9x16.mp4')), 'RawH3 master written');
    const ass = join(tmp, 'out', 'EPT', 'build', 'ept_cn.ass');
    check(existsSync(ass) && readFileSync(ass, 'utf8').includes('第二句'), 'script text burned as subtitles');
  }
} catch (e) { errs.push(e.stack); }
rmSync(tmp, { recursive: true, force: true });
if (errs.length) { console.error('✗ h3 template test failed:\n' + errs.join('\n')); process.exit(1); }
console.log('✓ h3 template test passed');
