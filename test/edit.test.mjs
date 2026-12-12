// Edit → final gate → final/ with stand-in agents (plain node scripts) and tiny ffmpeg test clips. Needs ffmpeg on PATH.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../pipeline/lib/config.mjs';
import { episode } from '../pipeline/lib/episode.mjs';
import { editAndGate } from '../pipeline/lib/run.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) { console.log('- edit test skipped (no ffmpeg)'); process.exit(0); }
const tmp = mkdtempSync(join(tmpdir(), 'opendrama-edit-'));
const proj = join(tmp, 'demo');
cpSync(join(ROOT, 'examples', 'demo'), proj, { recursive: true });
const script = (code) => ({ cmd: process.execPath, args: ['-e', code], shell: false });
const config = (verdict) => ({
  title: 'demo', gate: { asr: false },
  agents: {
    editor: script("let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{require('fs').copyFileSync('../clips/S1-01.mp4','out.mp4');console.log(s.includes('drama-edit')?'read skill':'no skill')})"),
    reviewer: { ...script(`console.log(${JSON.stringify(verdict)})`), seesVideo: true },
  },
  roles: { edit: ['editor'], gate: ['reviewer'] },
});
writeFileSync(join(proj, 'opendrama.config.json'), JSON.stringify(config('终审：可以上传，测试')));
const cfg = loadConfig(join(proj, 'opendrama.config.json'));
const ep = episode(cfg, 1);
mkdirSync(ep.clips, { recursive: true });
for (const s of ep.segments()) spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=24:duration=1', '-c:v', 'libx264', ep.clip(s.id)]);
writeFileSync(ep.ready, 'test');

const errs = [];
const check = (v, m) => { if (!v) errs.push(m); };
const quiet = () => {};
try {
  check(await editAndGate(cfg, ep, quiet), 'passing gate publishes');
  check(existsSync(ep.final), 'final/ep001.mp4 exists');
  check(/可以上传/.test(readFileSync(ep.gatePass, 'utf8')), 'gate.md written');
  check(/read skill/.test(readFileSync(join(ep.edit, 'agent.log'), 'utf8')), 'edit prompt names the skill');
  rmSync(ep.final); rmSync(ep.gatePass); rmSync(join(ep.edit, 'out.mp4'));
  const cfg2 = loadConfig(join(proj, 'opendrama.config.json'));
  cfg2.agents.reviewer = { ...script("console.log('终审：先别上传，人物变脸')"), seesVideo: true };
  check(!(await editAndGate(cfg2, ep, quiet)), 'hold does not publish');
  check(!existsSync(ep.final) && existsSync(ep.gateFail), 'gate-failed.md written, nothing in final/');
  check(ep.stage() === 'gate-failed', `stage gate-failed, got ${ep.stage()}`);
} catch (e) { errs.push(e.stack); }
rmSync(tmp, { recursive: true, force: true });
console.log(errs.length ? `✗ edit test\n  ${errs.join('\n  ')}` : '✓ edit test passed');
process.exitCode = errs.length ? 1 : 0;
