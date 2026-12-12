// Reference pictures for one segment, in upload order. The order IS the <Picture N> numbering of the prompt,
// so the same function is used for rendering and for checking. A mismatch here is the most common silent failure
// of multi-reference video models: the model gets the right faces under the wrong names.
//
// Two ways to say which pictures a segment uses:
//   images: ["frames/E01-01/f1.png", ...]          explicit list (e.g. imported from novel-storyboard's export)
//   chars:  ["A", "B", "P"]                         keys of cast.json; pictures are picked by the rules below
//
// Rules for chars (learned the hard way on a 16 GB GPU):
//   - one person: front face + full body (noFace: ["A"] drops the face picture)
//   - two or more people: full body only; faces: ["A"] adds the face of whoever matters most in the shot
//   - places (cast entry kind "place"): one picture, labelled "the location"
//   - screen: ["C"]: a character seen on a monitor, photo, reflection or far away: full body only, never a face
//   - looks: { "A": "pajamas" } takes refs/<dir>/pajamas/ (face falls back to default/ when the look has none)
import { existsSync, readdirSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { readJson } from './util.mjs';

export function loadCast(cfg) {
  const f = join(cfg.root, 'cast.json');
  return existsSync(f) ? readJson(f) : {};
}

/** Newest version of a view in a folder: front-full.v1.png, front-full.v2.png … → v2. */
export function latest(dir, view) {
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir).filter((x) => x.startsWith(view + '.v') && /\.v\d+\.png$/.test(x));
  files.sort((a, b) => +a.match(/\.v(\d+)\./)[1] - +b.match(/\.v(\d+)\./)[1]);
  return files.length ? join(dir, files.at(-1)) : null;
}

/** @returns {{n:number, file:string|null, key?:string, name?:string, kind:'face'|'full'|'location'|'image'}[]} */
export function pickRefs(cfg, ep, seg, cast = loadCast(cfg)) {
  if (Array.isArray(seg.images)) {
    return seg.images.map((f, i) => ({ n: i + 1, file: isAbsolute(f) ? f : resolve(ep.dir, f), kind: 'image' }));
  }
  const keys = [...(seg.chars ?? [])];
  const screen = new Set(seg.screen ?? []);
  const isPlace = (k) => cast[k]?.kind === 'place';
  const people = keys.filter((k) => !isPlace(k) && !screen.has(k));
  const out = [];
  for (const k of keys) {
    const c = cast[k];
    if (!c) { out.push({ key: k, name: k, kind: 'full', file: null }); continue; }
    const base = join(cfg.root, 'refs', c.dir ?? k);
    const look = seg.looks?.[k];
    const dir = look ? join(base, look) : join(base, 'default');
    const expect = (view) => join(dir, `${view}.v1.png`);
    if (isPlace(k)) { out.push({ key: k, name: c.name, kind: 'location', file: latest(dir, 'front-full'), expect: expect('front-full') }); continue; }
    const wantFace = !screen.has(k) && (people.length < 2 ? !(seg.noFace ?? []).includes(k) : (seg.faces ?? []).includes(k));
    if (wantFace) out.push({ key: k, name: c.name, kind: 'face', file: latest(dir, 'face-front') ?? latest(join(base, 'default'), 'face-front'), expect: expect('face-front') });
    out.push({ key: k, name: c.name, kind: 'full', file: latest(dir, 'front-full'), expect: expect('front-full') });
  }
  return out.map((r, i) => ({ ...r, n: i + 1 }));
}
