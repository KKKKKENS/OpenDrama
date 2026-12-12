#!/usr/bin/env node
// OpenDrama command line. Node 18+, no npm dependencies.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './lib/config.mjs';
import { episode, listEpisodes } from './lib/episode.mjs';
import { finalGate } from './lib/gate.mjs';
import { importPack } from './lib/importer.mjs';
import { comfyUp, renderEpisode } from './lib/render-comfyui.mjs';
import { editAndGate, prepEpisode, runPipeline } from './lib/run.mjs';
import { makeLogger } from './lib/util.mjs';
import { verifyEpisode } from './lib/verify.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flag = (name, def = null) => { const i = argv.indexOf(name); return i >= 0 ? argv.splice(i, 2)[1] : def; };
const configFile = flag('--config');
const [cmd, ...args] = argv;
const cfg = () => loadConfig(configFile);
const nums = (a, b) => { const x = Number(a), y = Number(b ?? a); if (!x || !y) throw new Error('episode numbers are required'); return [x, y]; };

const HELP = `opendrama <command>

  init <folder>                 create a project folder with a config and an example episode
  doctor                        check ffmpeg, python + faster-whisper, ComfyUI and the configured agents
  status                        one line per episode: where it stands
  import <manifest.json> <ep>   import novel-storyboard's H3 export pack as episode <ep> [--prefix E01-]
  check <ep>                    run the machine checks on an episode (no rendering)
  prep <ep>                     write segments + prompts with the prep agent, then check
  render <ep> [ids]             render missing segments on ComfyUI (ids: S1-01,S1-02)
  edit <ep>                     edit + export + final gate for a rendered episode
  gate <video.mp4> <script.md>  run only the final gate on any video [--next <title>]
  run <from> <to>               the whole unattended pipeline for a range of episodes
  watchdog <from> <to>          keep ComfyUI and the pipeline running (restart when they stop)

  --config <file>               use this config instead of the nearest opendrama.config.json`;

function status() {
  const c = cfg();
  for (const n of listEpisodes(c)) {
    const ep = episode(c, n);
    const segs = ep.segments();
    console.log(`${ep.id}  ${ep.stage().padEnd(20)} ${segs.length ? `${segs.length - ep.missing().length}/${segs.length} clips` : ''}`);
  }
}

function doctor() {
  const c = cfg();
  const ok = (b, msg) => console.log(`${b ? '✓' : '✗'} ${msg}`);
  const has = (bin, a = ['-version']) => !spawnSync(bin, a, { shell: process.platform === 'win32', stdio: 'ignore' }).status;
  ok(has('ffmpeg'), 'ffmpeg on PATH');
  ok(!spawnSync(c.gate.python, ['-I', '-c', 'import faster_whisper, numpy'], { stdio: 'ignore' }).status, `${c.gate.python} with faster-whisper (speech evidence for the gate${c.gate.asr ? '' : ', turned off'})`);
  for (const [name, a] of Object.entries(c.agents)) ok(has(a.cmd, ['--version']), `agent ${name}: ${a.cmd}`);
  for (const [role, chain] of Object.entries(c.roles)) ok(chain.length > 0 || role === 'prep', `role ${role}: ${chain.join(' → ') || '(none)'}`);
  ok(!!c.render.workflow && existsSync(c.render.workflow), `render workflow ${c.render.workflow ?? '(not set)'}`);
  if (c.edit.backend === 'openfilm') ok(has(c.edit.openfilm, ['--help']), `OpenFilm CLI: ${c.edit.openfilm}`);
  return comfyUp(c.render.url).then((up) => ok(up, `ComfyUI at ${c.render.url}`));
}

function init(folder) {
  const dst = resolve(folder ?? '.');
  if (existsSync(join(dst, 'opendrama.config.json'))) throw new Error(`${dst} already has opendrama.config.json`);
  mkdirSync(dst, { recursive: true });
  cpSync(join(HERE, '..', 'examples', 'demo'), dst, { recursive: true });
  cpSync(join(HERE, '..', 'config.example.json'), join(dst, 'opendrama.config.json'));
  console.log(`created ${dst}\nnext: edit opendrama.config.json (agents, ComfyUI workflow), then \`opendrama doctor\` and \`opendrama check 1\``);
}

async function watchdog(from, to) {
  const c = cfg();
  const log = makeLogger(join(c.root, 'watchdog.log'), '[watchdog] ');
  let child = null, down = 0;
  log('start');
  for (;;) {
    if (await comfyUp(c.render.url)) down = 0;
    else if (++down >= 2 && c.render.startCmd) { log(`ComfyUI down for 10 minutes, running startCmd`); spawnSync(c.render.startCmd, { shell: true, timeout: 120000, windowsHide: true }); down = 0; }
    if (!child || child.exitCode !== null) {
      const eps = Array.from({ length: to - from + 1 }, (_, i) => episode(c, from + i));
      if (eps.every((ep) => ['done', 'failed-after-fix'].includes(ep.stage()))) { log('every episode is done or waits for a human'); return; }
      if (child) log(`pipeline exited (${child.exitCode}), restarting`);
      child = spawn(process.execPath, [join(HERE, 'opendrama.mjs'), 'run', String(from), String(to), ...(configFile ? ['--config', configFile] : [])], { stdio: 'inherit', windowsHide: true });
    }
    await new Promise((r) => setTimeout(r, 300000));
  }
}

try {
  switch (cmd) {
    case 'init': init(args[0]); break;
    case 'doctor': await doctor(); break;
    case 'status': status(); break;
    case 'import': {
      const c = cfg(), ep = episode(c, nums(args[1])[0]);
      const r = importPack(c, ep, args[0], { episodePrefix: flag('--prefix') });
      console.log(`imported ${r.segments} segments into ${ep.dir}${r.missing.length ? `\nmissing ${r.missing.length} pictures: ${r.missing.join(', ')}` : ''}`);
      break;
    }
    case 'check': {
      const c = cfg(), ep = episode(c, nums(args[0])[0]), errs = verifyEpisode(c, ep);
      console.log(errs.length ? `✗ ${errs.length} problems\n  ${errs.join('\n  ')}` : `✓ ${ep.id} passes every check`);
      process.exitCode = errs.length ? 1 : 0;
      break;
    }
    case 'prep': { const c = cfg(); process.exitCode = (await prepEpisode(c, episode(c, nums(args[0])[0]))) ? 0 : 1; break; }
    case 'render': {
      const c = cfg(), ep = episode(c, nums(args[0])[0]);
      await renderEpisode(c, ep, makeLogger(join(c.root, 'pipeline.log'), `[${ep.id}] `), args[1] ? args[1].split(',') : null);
      break;
    }
    case 'edit': { const c = cfg(); process.exitCode = (await editAndGate(c, episode(c, nums(args[0])[0]))) ? 0 : 1; break; }
    case 'gate': {
      const c = cfg(), next = flag('--next', c.gate.nextTitle);
      const g = finalGate(c, { video: resolve(args[0]), script: resolve(args[1]), nextTitle: next, log: makeLogger(null) });
      console.log(g.text);
      process.exitCode = g.pass ? 0 : 2;
      break;
    }
    case 'run': { const c = cfg(); await runPipeline(c, ...nums(args[0], args[1])); break; }
    case 'watchdog': await watchdog(...nums(args[0], args[1])); break;
    default: console.log(HELP);
  }
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exitCode = 1;
}
