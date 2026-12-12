// The unattended pipeline. Three lanes run side by side so the GPU never waits for an agent:
//   1. prep    screenplay → segments + prompts (an agent), then machine checks → .ready
//   2. render  first ready episode with missing clips → ComfyUI (one episode at a time per machine)
//   3. edit    rendered episode → agent edit → export → final gate → final/  (one fix round if the gate says hold)
// Every step leaves files behind; run it again after a crash and finished steps are skipped.
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { runRole } from './agents.mjs';
import { editEpisode } from './edit.mjs';
import { episode } from './episode.mjs';
import { finalGate } from './gate.mjs';
import { verifyEpisode } from './verify.mjs';
import { renderEpisode } from './render-comfyui.mjs';
import { TEMPLATES } from './gate.mjs';
import { fill, makeLogger, readJson, sleep, writeText } from './util.mjs';

const tpl = (cfg, name) => readFileSync(join(TEMPLATES, `${name}.${cfg.lang}.md`), 'utf8');
const epLog = (cfg, ep) => makeLogger(join(cfg.root, 'pipeline.log'), `[${ep.id}] `);

/** Screenplay counts as locked once it has not changed for 90 seconds (a writer agent may still be saving it). */
const settled = (f) => existsSync(f) && Date.now() - statSync(f).mtimeMs > 90000;

export async function prepEpisode(cfg, ep, log = epLog(cfg, ep)) {
  if (existsSync(ep.ready)) return true;
  if (!(cfg.roles.prep ?? []).length) {
    const errs = verifyEpisode(cfg, ep);
    if (!errs.length) { writeText(ep.ready, 'machine checks passed\n'); log('checks passed, ready to render'); return true; }
    log(`checks failed and no prep agent is configured:\n  ${errs.join('\n  ')}`);
    return false;
  }
  let why = existsSync(ep.json) ? verifyEpisode(cfg, ep).join('; ') : '';
  if (existsSync(ep.json) && !why) { writeText(ep.ready, 'machine checks passed\n'); return true; }
  for (let t = 1; t <= 3; t++) {
    const prompt = fill(tpl(cfg, 'prep'), {
      title: cfg.title, ep: ep.n, id: ep.id, dir: ep.dir, script: ep.script,
      prev: episode(cfg, ep.n - 1).script, root: cfg.root, cast: join(cfg.root, 'cast.json'), refs: join(cfg.root, 'refs'),
      minSeconds: cfg.episodes.minSeconds, maxSeconds: cfg.episodes.maxSeconds, maxRefs: cfg.episodes.maxRefs,
      maxFaces: cfg.episodes.maxFacesPerSegment,
      problem: why ? fill(tpl(cfg, 'prep-retry'), { problem: why }) : '',
    });
    writeText(join(ep.dir, 'prep-prompt.md'), prompt);
    log(`prep attempt ${t}`);
    const r = runRole(cfg, 'prep', prompt, { cwd: ep.dir, addDirs: [cfg.root] }, log, () => existsSync(ep.json));
    writeText(join(ep.dir, 'prep-agent.log'), r.out);
    const errs = verifyEpisode(cfg, ep);
    if (!errs.length) { writeText(ep.ready, 'machine checks passed\n'); log('prepared and checked, ready to render'); return true; }
    why = errs.join('; ');
    log(`checks failed: ${why}`);
  }
  log('prep failed three times, this episode waits for a human');
  return false;
}

async function fixEpisode(cfg, ep, log) {
  mkdirSync(ep.fix, { recursive: true });
  renameSync(ep.gateFail, join(ep.review, 'gate-failed-1.md'));
  const prompt = fill(tpl(cfg, 'fix'), {
    title: cfg.title, ep: ep.n, dir: ep.dir, script: ep.script, edit: ep.edit,
    failed: join(ep.review, 'gate-failed-1.md'), plan: join(ep.fix, 'plan.md'), rerender: join(ep.fix, 'rerender.json'),
    max: cfg.fix.maxRerender,
  });
  const role = (cfg.roles.fix ?? []).length ? 'fix' : 'prep';
  log('gate said hold, asking for a fix plan');
  const r = runRole(cfg, role, prompt, { cwd: ep.dir, addDirs: [cfg.root] }, log, () => existsSync(join(ep.fix, 'rerender.json')));
  writeText(join(ep.fix, 'agent.log'), r.out);
  let ids = readJson(join(ep.fix, 'rerender.json'), { segments: [] }).segments ?? [];
  ids = ids.map((x) => (typeof x === 'string' ? x : x.id)).slice(0, cfg.fix.maxRerender);
  const errs = verifyEpisode(cfg, ep);
  if (errs.length) { log(`fixed prompts fail the checks (${errs.join('; ')}), not re-rendering`); ids = []; }
  mkdirSync(join(ep.clips, '_v1'), { recursive: true });
  for (const id of ids) if (existsSync(ep.clip(id))) renameSync(ep.clip(id), join(ep.clips, '_v1', `${id}.mp4`));
  writeText(join(ep.fix, 'done'), ids.join(','));
  log(`re-rendering ${ids.length} segments${ids.length ? `: ${ids.join(', ')}` : ''}`);
  if (ids.length) await renderEpisode(cfg, ep, log, ids);
  await editAndGate(cfg, ep, log, { redo: true });
}

export async function editAndGate(cfg, ep, log = epLog(cfg, ep), { redo = false } = {}) {
  const mp4 = await editEpisode(cfg, ep, log, { redo });
  if (!mp4) return false;
  log('final gate');
  const g = finalGate(cfg, { video: mp4, script: ep.script, nextTitle: ep.nextTitle(), log });
  writeText(g.pass ? ep.gatePass : ep.gateFail, g.text + '\n');
  log(g.text.split('\n')[0]);
  if (g.pass) { mkdirSync(join(cfg.root, 'final'), { recursive: true }); copyFileSync(mp4, ep.final); log(`→ ${ep.final}`); return true; }
  if (cfg.gate.sampleCopyOnFail) { mkdirSync(join(cfg.root, 'final'), { recursive: true }); copyFileSync(mp4, ep.final.replace(/\.mp4$/, '.hold.mp4')); }
  return false;
}

export async function runPipeline(cfg, from, to) {
  const log = makeLogger(join(cfg.root, 'pipeline.log'));
  const eps = Array.from({ length: to - from + 1 }, (_, i) => episode(cfg, from + i));
  log(`pipeline start, episodes ${from}–${to}`);

  async function prepLane() {
    for (const ep of eps) {
      while (!settled(ep.script) && !existsSync(ep.json)) await sleep(20000);
      if (!(await prepEpisode(cfg, ep))) return; // stop: later episodes usually depend on this one's new characters
    }
  }
  async function renderLane() {
    const tried = new Set();
    for (;;) {
      let left = false, pick = null;
      for (const ep of eps) {
        if (!existsSync(ep.ready)) { left = true; continue; }
        if (ep.rendered()) continue;
        left = true;
        if (existsSync(ep.claimed) || tried.has(ep.n)) continue;
        pick = ep; break;
      }
      if (!left) return;
      if (!pick) { await sleep(60000); continue; }
      await renderEpisode(cfg, pick, epLog(cfg, pick));
      if (!pick.rendered() && !existsSync(pick.claimed)) tried.add(pick.n); // do not loop forever on a segment that never renders
    }
  }
  async function editLane() {
    for (const ep of eps) {
      while (!(existsSync(ep.ready) && ep.rendered())) await sleep(60000);
      if (existsSync(ep.final)) continue;
      const l = epLog(cfg, ep);
      if (!existsSync(ep.gateFail)) await editAndGate(cfg, ep, l);
      if (existsSync(ep.gateFail) && cfg.fix.enabled && !existsSync(join(ep.fix, 'done'))) await fixEpisode(cfg, ep, l);
      l(existsSync(ep.final) ? 'done' : 'not published, waiting for a human (see review/)');
    }
  }
  await Promise.all([prepLane(), renderLane(), editLane()]);
  log('pipeline finished');
}

