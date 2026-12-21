// Render path against a fake ComfyUI on localhost: upload, submit, poll, download, render lock, skip existing.
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../pipeline/lib/config.mjs';
import { episode } from '../pipeline/lib/episode.mjs';
import { renderEpisode } from '../pipeline/lib/render-comfyui.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'opendrama-render-'));
const proj = join(tmp, 'demo');
cpSync(join(ROOT, 'examples', 'demo'), proj, { recursive: true });
for (const f of ['linxia/default/front-full.v1.png', 'linxia/default/face-front.v1.png', 'zhouxu/default/front-full.v1.png', 'zhouxu/default/face-front.v1.png', 'place-store/default/front-full.v1.png']) {
  mkdirSync(dirname(join(proj, 'refs', f)), { recursive: true }); writeFileSync(join(proj, 'refs', f), f);
}
const api = { 18: { class_type: 'LoadImage', inputs: { image: '' } }, 55: { class_type: 'Int', inputs: { value: 0 } },
  199: { class_type: 'H3', inputs: { model: 'author/sub/h3.safetensors' } }, 253: { class_type: 'Text', inputs: { prompt: '' } },
  181: { class_type: 'Save', inputs: { filename_prefix: '' } } };
writeFileSync(join(proj, 'workflow-api.json'), JSON.stringify(api));
const cfgJson = JSON.parse(readFileSync(join(ROOT, 'config.example.json'), 'utf8'));
cfgJson.render.pollSeconds = 0.05;

const seen = { uploads: [], prompts: [] };
const server = createServer(async (req, res) => {
  let body = Buffer.alloc(0);
  for await (const c of req) body = Buffer.concat([body, c]);
  const u = new URL(req.url, 'http://x');
  const json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
  if (u.pathname === '/queue') return json({ queue_running: [] });
  if (u.pathname === '/object_info') return json({ H3: { input: { required: { model: [['h3.safetensors']] } } } });
  if (u.pathname === '/upload/image') { const name = body.toString('latin1').match(/filename="([^"]+)"/)[1]; seen.uploads.push(name); return json({ name }); }
  if (u.pathname === '/prompt') { const g = JSON.parse(body).prompt; seen.prompts.push(g); return json({ prompt_id: String(seen.prompts.length) }); }
  if (u.pathname.startsWith('/history/')) { const id = u.pathname.split('/').pop(); return json({ [id]: { status: { completed: true, status_str: 'success' }, outputs: { 181: { gifs: [{ filename: `clip${id}.mp4`, subfolder: 'od', type: 'output' }] } } } }); }
  if (u.pathname === '/view') return res.end(`video ${u.searchParams.get('filename')}`);
  res.statusCode = 404; res.end();
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
cfgJson.render.url = `http://127.0.0.1:${server.address().port}`;
writeFileSync(join(proj, 'opendrama.config.json'), JSON.stringify(cfgJson));
const cfg = loadConfig(join(proj, 'opendrama.config.json'));
const ep = episode(cfg, 1);

const errs = [];
const check = (v, m) => { if (!v) errs.push(m); };
try {
  mkdirSync(ep.clips, { recursive: true });
  writeFileSync(ep.clip('S1-03'), 'already rendered');
  await renderEpisode(cfg, ep, () => {});
  check(ep.missing().length === 0, 'every segment rendered');
  check(readFileSync(ep.clip('S1-03'), 'utf8') === 'already rendered', 'existing clip is not re-rendered');
  check(seen.prompts.length === 5, `5 submissions, got ${seen.prompts.length}`);
  const g2 = seen.prompts[1]; // S1-02: Z face, Z full, L full, place
  check(g2[18].inputs.image.includes('face-front'), 'picture 1 is the face');
  check(Object.keys(g2[199].inputs).filter((k) => k.startsWith('ref_images')).length === 3, 'three extra pictures wired');
  check(g2[199].inputs.model === 'h3.safetensors', 'model path remapped to the local file name');
  check(g2[253].inputs.prompt.includes('帮我查一下'), 'prompt injected');
  check(g2[55].inputs.value === 7, 'seconds injected');
  check(!existsSync(join(proj, '.render.lock')), 'render lock released');
} catch (e) { errs.push(e.stack); }
server.close();
rmSync(tmp, { recursive: true, force: true });
console.log(errs.length ? `✗ render test\n  ${errs.join('\n  ')}` : '✓ render test passed');
process.exitCode = errs.length ? 1 : 0;
