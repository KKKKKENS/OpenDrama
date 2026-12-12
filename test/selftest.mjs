// Self test: no network, no models, no GPU. `node test/selftest.mjs`
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runRole, quotaWaitMs } from '../pipeline/lib/agents.mjs';
import { loadConfig } from '../pipeline/lib/config.mjs';
import { episode } from '../pipeline/lib/episode.mjs';
import { parseVerdict } from '../pipeline/lib/gate.mjs';
import { importPack, promptBody } from '../pipeline/lib/importer.mjs';
import { pickRefs } from '../pipeline/lib/refs.mjs';
import { buildGraph } from '../pipeline/lib/render-comfyui.mjs';
import { fill, tryLock } from '../pipeline/lib/util.mjs';
import { anonymousPeople, verifyEpisode } from '../pipeline/lib/verify.mjs';
import { editPrompt } from '../pipeline/lib/edit.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const t = (name, fn) => {
  try { fn(); pass++; } catch (e) { fail++; console.log(`✗ ${name}\n    ${e.message}`); }
};
const eq = (a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`expected ${y}\n    got      ${x}`); };
const ok = (v, msg = 'expected true') => { if (!v) throw new Error(msg); };

const tmp = mkdtempSync(join(tmpdir(), 'opendrama-test-'));
const proj = join(tmp, 'demo');
cpSync(join(ROOT, 'examples', 'demo'), proj, { recursive: true });
const cfgJson = JSON.parse(readFileSync(join(ROOT, 'config.example.json'), 'utf8'));
writeFileSync(join(proj, 'opendrama.config.json'), JSON.stringify(cfgJson));
const cfg = loadConfig(join(proj, 'opendrama.config.json'));
const ep = episode(cfg, 1);
const png = (p) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, 'x'); };

t('fill leaves unknown placeholders and JSON braces alone', () => eq(fill('{a} {b} {"x": 1}', { a: 1 }), '1 {b} {"x": 1}'));

t('verdicts parse in Chinese and English, hold does not pass', () => {
  eq(parseVerdict('前言\n终审：小问题可上传，字幕一处错字').level, 'minor');
  eq(parseVerdict('**终审：** 先别上传，人物变脸').pass, false);
  eq(parseVerdict('VERDICT: PASS clean').pass, true);
  eq(parseVerdict('looks fine to me'), null);
});

t('quota wait comes from the agent message', () => {
  eq(quotaWaitMs('limit reached. Resets in 2h 10m.'), (130 + 5) * 60000);
  eq(quotaWaitMs('usage limit', 30), 30 * 60000);
});

t('lock: held by a live pid is refused, stale lock is taken over', () => {
  const f = join(tmp, 'a.lock');
  const rel = tryLock(f); ok(rel, 'first lock');
  eq(tryLock(f), null);
  rel();
  writeFileSync(f, '999999');
  const r2 = tryLock(f); ok(r2, 'stale lock taken'); r2();
});

t('demo episode fails the checks while reference pictures are missing', () => {
  const errs = verifyEpisode(cfg, ep);
  ok(errs.length && errs.every((e) => /missing picture/.test(e)), errs.join('\n'));
});

for (const d of ['linxia', 'zhouxu']) { png(join(proj, 'refs', d, 'default', 'front-full.v1.png')); png(join(proj, 'refs', d, 'default', 'face-front.v1.png')); }
png(join(proj, 'refs', 'place-store', 'default', 'front-full.v1.png'));
png(join(proj, 'refs', 'zhouxu', 'default', 'front-full.v2.png'));

t('demo episode passes once pictures exist', () => eq(verifyEpisode(cfg, ep), []));

t('picture order: one person face+full, two people full only plus faces, place last, newest version', () => {
  const segs = ep.segments();
  eq(pickRefs(cfg, ep, segs[0]).map((r) => `${r.key}:${r.kind}`), ['L:face', 'L:full', 'S:location']);
  const r = pickRefs(cfg, ep, segs[1]);
  eq(r.map((x) => `${x.key}:${x.kind}`), ['Z:face', 'Z:full', 'L:full', 'S:location']);
  ok(r[1].file.endsWith('front-full.v2.png'), 'newest version picked');
});

t('checks catch wrong picture count, Chinese outside dialogue, anonymous people', () => {
  const D = JSON.parse(readFileSync(ep.json, 'utf8'));
  D.segments[1].faces = [];
  writeFileSync(ep.json, JSON.stringify(D));
  const pf = join(ep.prompts, 'S1-04.txt');
  writeFileSync(pf, readFileSync(pf, 'utf8') + '\n他笑了。 A blurred figure watches from the TV.');
  const errs = verifyEpisode(cfg, ep).join('\n');
  ok(/S1-02: <Picture 4> cited but only 3/.test(errs), errs);
  ok(/S1-04: prompt has Chinese/.test(errs), errs);
  ok(/S1-04: someone appears on a screen/.test(errs), errs);
});

t('anonymous-people check ignores negated sentences', () => {
  eq(anonymousPeople('The TV shows no one. <Subject 2> appears on the monitor.').length, 0);
  eq(anonymousPeople('In the distance a man waves.').length, 1);
});

t('import novel-storyboard export pack', () => {
  const pack = join(tmp, 'pack');
  mkdirSync(join(pack, 'E01-01'), { recursive: true });
  writeFileSync(join(pack, 'E01-01', 'prompt.md'), '# E01-01 · H3\n\n- Picture 1 = f1.png\n\n---\n\nThe prompt body.\n');
  png(join(pack, 'E01-01', 'f1.png'));
  writeFileSync(join(pack, 'manifest.json'), JSON.stringify([{ segment: 'E01-01', seconds: 9, cuts: 2, prompt: 'E01-01/prompt.md', pictures: ['E01-01/f1.png', 'E01-01/f2.png'], missing: [] }]));
  const ep2 = episode(cfg, 2);
  const r = importPack(cfg, ep2, join(pack, 'manifest.json'));
  eq(r.missing, ['E01-01/f2.png']);
  eq(readFileSync(join(ep2.prompts, 'E01-01.txt'), 'utf8'), 'The prompt body.\n');
  eq(ep2.segments()[0].images, ['frames/E01-01/f1.png', 'frames/E01-01/f2.png']);
  eq(promptBody('no header'), 'no header\n');
});

t('ComfyUI graph: prompt, seconds, first and extra pictures', () => {
  const api = { 18: { class_type: 'LoadImage', inputs: { image: '' } }, 55: { inputs: { value: 0 } }, 199: { inputs: { 'ref_audios.ref_audio_1': 1 } }, 253: { inputs: { prompt: '' } }, 32: { inputs: {} } };
  const nodes = cfg.render.nodes;
  const { graph, added } = buildGraph(api, { ...nodes, prefix: null, remove: ['32'], removeInputs: [['199', 'ref_audios.ref_audio_1']] }, { prompt: 'P', seconds: 6, images: ['a.png', 'b.png', 'c.png'] });
  eq(graph[253].inputs.prompt, 'P');
  eq(graph[55].inputs.value, 6);
  eq(graph[18].inputs.image, 'a.png');
  eq(graph[199].inputs, { 'ref_images.ref_image_1': ['od_img1', 0], 'ref_images.ref_image_2': ['od_img2', 0] });
  eq(graph[32], undefined);
  eq([...added], ['od_img1', 'od_img2']);
});

t('agent chain: out-of-quota agent hands over to the next', () => {
  const node = (code) => ({ cmd: process.execPath, args: ['-e', code], prompt: 'stdin', shell: false });
  const c = { ...cfg, agents: { a: node("console.log('Error: usage limit reached')"), b: node("let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log('终审：可以上传 '+s.length))") }, roles: { gate: ['a', 'b'] } };
  const r = runRole(c, 'gate', 'hello', {}, () => {}, (x) => !!parseVerdict(x.out));
  eq(r.agent, 'b');
  ok(/可以上传 5/.test(r.out), r.out);
});

t('edit prompt names the skill, notes and next title', () => {
  writeFileSync(ep.json, readFileSync(join(ROOT, 'examples', 'demo', 'episodes', 'ep001', 'episode.json'), 'utf8'));
  const p = editPrompt(cfg, ep);
  ok(p.includes('drama-edit') && p.includes('她的名字在彩票背面') && p.includes('notes.txt') && !/\{\w+\}/.test(p), p);
});

t('episode stage', () => eq(ep.stage(), 'prepared'));

rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
