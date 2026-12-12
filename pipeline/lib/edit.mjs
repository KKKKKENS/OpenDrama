// Edit one episode with an agent, then export it.
// Backends: "openfilm" (OpenFilm Studio's `openfilm` CLI, a separate product you install yourself) or
// "ffmpeg" (the agent assembles the cut with ffmpeg and writes edit/out.mp4).
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runRole } from './agents.mjs';
import { TEMPLATES } from './gate.mjs';
import { changed, fill, readText, snapshot, waitLock, writeText } from './util.mjs';

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'skills', 'drama-edit', 'SKILL.md');
const tpl = (cfg, name) => readFileSync(join(TEMPLATES, `${name}.${cfg.lang}.md`), 'utf8');

export function editNotes(ep) {
  const D = ep.load();
  const rows = D.segments.map((s) => `${s.id} | ${s.seconds}s | ${s.desc ?? ''}`.trimEnd());
  const extra = readText(join(ep.dir, 'edit-notes.md')).trim();
  return `Segments (file name = segment id = screenplay order)\n${rows.join('\n')}\n${extra ? `\n${extra}\n` : ''}`;
}

export function editPrompt(cfg, ep, { redo = false } = {}) {
  const D = ep.load();
  const backend = cfg.edit.backend;
  const ref = cfg.edit.reference ? resolve(cfg.root, cfg.edit.reference) : '';
  const body = fill(tpl(cfg, 'edit'), {
    title: cfg.title, ep: ep.n, script: ep.script, notes: join(ep.edit, 'notes.txt'),
    clips: backend === 'openfilm' ? join(ep.edit, 'assets', 'clips') : ep.clips,
    skill: SKILL, next: ep.nextTitle(), loudness: cfg.edit.loudness,
    style: D.editStyle ?? cfg.edit.style ?? '',
    reference: ref ? fill(tpl(cfg, 'edit-reference'), { reference: ref }) : '',
    backend: fill(tpl(cfg, `edit-${backend}`), { openfilm: cfg.edit.openfilm, out: join(ep.edit, 'out.mp4'), loudness: cfg.edit.loudness }),
  });
  return redo ? fill(tpl(cfg, 'edit-redo'), { failed: join(ep.review, 'gate-failed-1.md'), plan: join(ep.fix, 'plan.md') }) + '\n\n' + body : body;
}

function exportOpenfilm(cfg, ep, t0) {
  const of = cfg.edit.openfilm;
  const sh = process.platform === 'win32';
  spawnSync(of, ['open', '.'], { cwd: ep.edit, shell: sh, timeout: 60000, windowsHide: true, env: { ...process.env, OPENFILM_NO_BROWSER: '1' } });
  spawnSync(of, ['render', '--fps', String(cfg.edit.fps), `--loudness=${cfg.edit.loudness}`], { cwd: ep.edit, shell: sh, timeout: 3 * 3600000, windowsHide: true });
  return readdirSync(ep.edit).filter((f) => f.endsWith('.mp4') && statSync(join(ep.edit, f)).mtimeMs > t0).map((f) => join(ep.edit, f))[0] ?? null;
}

/** Returns the exported mp4, or null. */
export async function editEpisode(cfg, ep, log, { redo = false } = {}) {
  const { release, waited } = await waitLock(ep.editLock, 60000, () => log('another process is editing this episode, waiting'));
  try {
    if (waited && (existsSync(ep.final) || existsSync(ep.gateFail))) { log('already edited by another process, skipping'); return null; }
    const backend = cfg.edit.backend;
    mkdirSync(ep.edit, { recursive: true });
    if (backend === 'openfilm') {
      mkdirSync(join(ep.edit, 'assets', 'clips'), { recursive: true });
      for (const s of ep.segments()) if (existsSync(ep.clip(s.id))) copyFileSync(ep.clip(s.id), join(ep.edit, 'assets', 'clips', `${s.id}.mp4`));
    }
    writeText(join(ep.edit, 'notes.txt'), editNotes(ep));
    const prompt = editPrompt(cfg, ep, { redo });
    writeText(join(ep.edit, 'prompt.md'), prompt);
    const target = backend === 'openfilm' ? join(ep.edit, 'film.html') : join(ep.edit, 'out.mp4');
    const before = snapshot(target);
    const res = runRole(cfg, 'edit', (agent) => (agent.seesVideo ? prompt : prompt + '\n\n' + tpl(cfg, 'edit-novideo')),
      { cwd: ep.edit, addDirs: [ep.dir, ...(cfg.edit.reference ? [resolve(cfg.root, cfg.edit.reference)] : [])], timeoutMs: cfg.edit.timeoutHours * 3600000 },
      log, () => changed(target, before));
    writeText(join(ep.edit, 'agent.log'), res.out);
    if (!changed(target, before)) { log(`edit produced no new ${target}`); return null; }
    if (backend === 'ffmpeg') return target;
    log('exporting');
    const mp4 = exportOpenfilm(cfg, ep, Date.now());
    if (!mp4) log('export failed');
    return mp4;
  } finally { release(); }
}
