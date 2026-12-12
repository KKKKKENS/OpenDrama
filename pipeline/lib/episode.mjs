// Episode folder layout and state. State lives in plain files, so a crash or restart loses nothing:
// run the pipeline again and every finished step is skipped.
//
// <root>/
//   cast.json                       optional: characters and places, for automatic reference pictures
//   refs/<dir>/<look>/front-full.vN.png, face-front.vN.png
//   episodes/ep001/
//     script.md                     the locked screenplay (dialogue is never changed downstream)
//     episode.json                  segments: one segment = one video generation
//     prompts/<id>.txt              one prompt per segment
//     clips/<id>.mp4                rendered segments
//     edit/                         the editor's workspace (OpenFilm project or ffmpeg work)
//     review/                       gate.md (passed) or gate-failed.md
//     fix/                          plan.md, rerender.json, done
//     .ready                        machine checks passed, may render
//     .claimed                      another render lane (e.g. a cloud GPU) owns this episode
//     log.txt
//   final/ep001.mp4                 only episodes that passed the final gate
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pad, readJson, readText } from './util.mjs';

export function episode(cfg, n) {
  const id = `ep${pad(n)}`;
  const dir = join(cfg.root, 'episodes', id);
  const p = {
    n, id, dir,
    script: join(dir, 'script.md'),
    json: join(dir, 'episode.json'),
    prompts: join(dir, 'prompts'),
    clips: join(dir, 'clips'),
    edit: join(dir, 'edit'),
    review: join(dir, 'review'),
    fix: join(dir, 'fix'),
    ready: join(dir, '.ready'),
    claimed: join(dir, '.claimed'),
    editLock: join(dir, '.edit.lock'),
    log: join(dir, 'log.txt'),
    final: join(cfg.root, 'final', `${id}.mp4`),
    gatePass: join(dir, 'review', 'gate.md'),
    gateFail: join(dir, 'review', 'gate-failed.md'),
  };
  p.load = () => readJson(p.json);
  p.segments = () => (existsSync(p.json) ? p.load().segments ?? [] : []);
  p.clip = (sid) => join(p.clips, `${sid}.mp4`);
  p.prompt = (seg) => join(p.dir, seg.prompt ?? join('prompts', `${seg.id}.txt`));
  p.missing = () => p.segments().filter((s) => !existsSync(p.clip(s.id)));
  p.rendered = () => existsSync(p.json) && p.segments().length > 0 && p.missing().length === 0;
  p.stage = () => {
    if (existsSync(p.final)) return 'done';
    if (existsSync(p.gateFail)) return existsSync(join(p.fix, 'done')) ? 'failed-after-fix' : 'gate-failed';
    if (existsSync(p.ready) && p.rendered()) return 'rendered';
    if (existsSync(p.ready)) return existsSync(p.claimed) ? 'rendering-elsewhere' : 'ready';
    if (existsSync(p.json)) return 'prepared';
    if (existsSync(p.script)) return 'script';
    return 'empty';
  };
  p.nextTitle = () => {
    const meta = existsSync(p.json) ? p.load() : {};
    return meta.next || readText(join(dir, 'next.txt')).trim() || cfg.gate.nextTitle;
  };
  return p;
}

export function listEpisodes(cfg) {
  const d = join(cfg.root, 'episodes');
  if (!existsSync(d)) return [];
  return readdirSync(d).map((x) => Number((x.match(/^ep(\d+)$/) || [])[1])).filter(Boolean).sort((a, b) => a - b);
}
