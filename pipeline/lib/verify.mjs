// Machine checks before anything is rendered. Rendering is the expensive step (minutes of GPU per segment),
// so an episode is only marked ready when every check passes. Returns a list of problems; empty means pass.
import { existsSync, readFileSync } from 'node:fs';
import { loadCast, pickRefs } from './refs.mjs';

const CJK = /[㐀-鿿]/;
const stripDialogue = (t) => t.replace(/<d>[\s\S]*?<\/d>/g, '');

// People on screens, photos, reflections or far away who are not tied to a <Subject N>:
// the model invents a stranger for them. Sentences that say there is nobody are fine.
const MEDIA = /\b(monitors?|CCTV|security (?:feed|camera|screen)|camera feed|footage|photo(?:graph)?s?|portrait|picture frame|reflections?|reflected|TV|television|tablet|phone screen|in the distance|far end|distant)\b/i;
const PERSON = /\b(figures?|silhouettes?|person|someone|somebody|stranger|man|woman|girl|boy|faces?)\b/i;
const NEG = /\b(no|without|outside|never|not|nobody|none|free of|conceals?|hides?)\b/i;
export function anonymousPeople(text) {
  return stripDialogue(text).split(/(?<=[.!?])\s+/).filter((s) => {
    if (NEG.test(s)) return false;
    if (/\b(blurred|indistinct|faceless|unrecogni[sz]able|anonymous|shadowy|unidentified|featureless)\b/i.test(s) && PERSON.test(s)) return true;
    const i = s.search(MEDIA);
    if (i < 0 || /\b(his|her|their|its)\s+$/i.test(s.slice(0, i))) return false;
    const rest = s.slice(i);
    return PERSON.test(rest) && !/<Subject \d+>/.test(rest);
  });
}

/** Check that the prompt's <Picture N> citations match the upload order exactly. */
export function checkPictures(text, refs) {
  const errs = [];
  const cited = new Set([...text.matchAll(/<Picture (\d+)>/g)].map((m) => +m[1]));
  if (!cited.size) return errs; // prompt does not use numbered pictures: nothing to match
  for (const n of cited) if (n > refs.length) errs.push(`<Picture ${n}> cited but only ${refs.length} pictures are uploaded`);
  for (const r of refs) if (!cited.has(r.n)) errs.push(`picture ${r.n} (${r.name ?? r.file} ${r.kind}) is uploaded but never cited`);
  // "<Subject i> is …, defined by <Picture a> (front face) and <Picture b> (full body)." must agree with the upload kinds
  const KIND = { 'front face': 'face', 'full body': 'full', 'the location': 'location' };
  for (const m of text.matchAll(/defined by (.*)$/gm)) {
    for (const p of m[1].matchAll(/<Picture (\d+)> \((front face|full body|the location)\)/g)) {
      const r = refs[+p[1] - 1];
      if (r && r.kind !== 'image' && r.kind !== KIND[p[2]] && !(r.kind === 'full' && p[2] === 'the location')) {
        errs.push(`<Picture ${p[1]}> is called "${p[2]}" in the prompt but the upload is ${r.name} ${r.kind}`);
      }
    }
  }
  return errs;
}

export function verifyEpisode(cfg, ep) {
  const E = cfg.episodes;
  if (!existsSync(ep.json)) return ['episode.json is missing'];
  let D;
  try { D = ep.load(); } catch (e) { return [`episode.json is not valid JSON: ${e.message}`]; }
  const segs = D.segments ?? [];
  const errs = [];
  if (segs.length < E.minSegments || segs.length > E.maxSegments) errs.push(`${segs.length} segments (allowed ${E.minSegments}–${E.maxSegments})`);
  const ids = new Set();
  const cast = loadCast(cfg);
  for (const s of segs) {
    const at = (m) => errs.push(`${s.id}: ${m}`);
    if (!s.id || !/^[\w.-]+$/.test(s.id)) { errs.push(`segment id "${s.id}" must be letters, digits, dot, dash or underscore`); continue; }
    if (ids.has(s.id)) at('duplicate id');
    ids.add(s.id);
    if (!(s.seconds >= E.minSeconds && s.seconds <= E.maxSeconds)) at(`seconds ${s.seconds} (allowed ${E.minSeconds}–${E.maxSeconds})`);
    const refs = pickRefs(cfg, ep, s, cast);
    if (!refs.length && !s.textOnly) at('no reference pictures (set textOnly: true if that is intended)');
    if (refs.length > E.maxRefs) at(`${refs.length} reference pictures (max ${E.maxRefs})`);
    for (const r of refs) if (!r.file || !existsSync(r.file)) at(`missing picture for ${r.name ?? r.key ?? '?'} ${r.kind} (${r.file ?? r.expect ?? 'no cast.json entry'})`);
    if (s.chars) {
      const faces = new Set(refs.filter((r) => r.kind === 'face').map((r) => r.key));
      if (faces.size > E.maxFacesPerSegment) at(`${faces.size} faces in one segment (max ${E.maxFacesPerSegment})`);
      for (const k of s.screen ?? []) if (!s.chars.includes(k)) at(`screen character ${k} is not in chars`);
    }
    const pf = ep.prompt(s);
    if (!existsSync(pf)) { at(`prompt file missing (${pf})`); continue; }
    const text = readFileSync(pf, 'utf8');
    if (!text.trim()) at('prompt is empty');
    if (E.englishPrompt && CJK.test(stripDialogue(text))) at('prompt has Chinese text outside <d>…</d> (dialogue only goes inside <d>)');
    if (/<d>\s*<\/d>|:\s*<\/d>/.test(text)) at('empty dialogue block');
    for (const e of checkPictures(text, refs)) at(e);
    for (const x of anonymousPeople(text)) at(`someone appears on a screen, photo, reflection or far away without a <Subject N> (the model will invent a stranger): "${x.trim().slice(0, 140)}"`);
  }
  return errs;
}
