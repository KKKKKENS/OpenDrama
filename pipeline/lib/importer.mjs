// Import an H3 production pack exported by novel-storyboard (eternityspring/shuohao-skills):
//   node novel-storyboard.mjs export <storyboard.json> --script <script.json> --out pack --frames <dir>
// The pack has manifest.json at its root and one folder per segment with prompt.md and f1..fN.png.
// Each segment becomes one OpenDrama segment; pictures keep their Picture order.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { readJson, writeText } from './util.mjs';

/** prompt.md = a header for humans, a line with ---, then the H3 prompt itself. */
export const promptBody = (md) => {
  const i = md.search(/^---\s*$/m);
  return (i >= 0 ? md.slice(i).replace(/^---\s*\n/, '') : md).trim() + '\n';
};

export function importPack(cfg, ep, manifestFile, { episodePrefix = null } = {}) {
  const base = dirname(resolve(manifestFile));
  // paths inside the manifest are relative to the folder export was run from; try both that and the pack folder
  const find = (rel) => [resolve(base, rel), resolve(base, '..', rel), resolve(rel)].find(existsSync) ?? null;
  let rows = readJson(manifestFile);
  if (episodePrefix) rows = rows.filter((r) => r.segment.startsWith(episodePrefix));
  if (!rows.length) throw new Error('manifest has no segments' + (episodePrefix ? ` starting with ${episodePrefix}` : ''));
  const segments = [];
  const missing = [];
  for (const r of rows) {
    const pf = find(r.prompt);
    if (!pf) throw new Error(`prompt not found: ${r.prompt}`);
    writeText(join(ep.prompts, `${r.segment}.txt`), promptBody(readFileSync(pf, 'utf8')));
    const images = [];
    (r.pictures ?? []).forEach((rel, i) => {
      const src = find(rel);
      const dst = join(ep.dir, 'frames', r.segment, `f${i + 1}.png`);
      if (src) { mkdirSync(dirname(dst), { recursive: true }); copyFileSync(src, dst); } else missing.push(rel);
      images.push(`frames/${r.segment}/f${i + 1}.png`);
    });
    segments.push({ id: r.segment, seconds: r.seconds, images, desc: `${r.cuts ?? images.length} cuts` });
  }
  const old = existsSync(ep.json) ? readJson(ep.json) : {};
  writeText(ep.json, JSON.stringify({ ...old, ep: ep.n, source: 'novel-storyboard export', segments }, null, 2) + '\n');
  return { segments: segments.length, missing };
}
