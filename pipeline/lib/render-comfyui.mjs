// Render segments on a ComfyUI server with your own workflow (API format export).
// OpenDrama does not ship a workflow: bring the one you use and tell OpenDrama which inputs to set.
//
// config.render.nodes (node ids are strings, as in the API export):
//   prompt:      ["253", "prompt"]               where the segment prompt goes
//   seconds:     ["55", "value"]                 clip length (optional)
//   output:      "181"                           the node whose output video is downloaded
//   prefix:      ["181", "filename_prefix"]      optional, so outputs are easy to find
//   firstImage:  ["18", "image"]                 LoadImage node for picture 1
//   extraImages: { "node": "199", "input": "ref_images.ref_image_{i}" }
//                pictures 2..N get new LoadImage nodes wired to that input, i = 1, 2, … (multi-reference models)
//   imageSlots:  [["18","image"], ["20","image"]] alternative to firstImage/extraImages: fixed LoadImage nodes
//   remove:      ["32"]                          nodes to delete (e.g. a voice sample you do not use)
//   removeInputs:[["199", "ref_audios.ref_audio_1"]]
//   set:         [["52", "megapixels", 1.0]]     any other fixed input
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pickRefs, loadCast } from './refs.mjs';
import { readJson, sleep, waitLock } from './util.mjs';
import { join } from 'node:path';

const clone = (o) => JSON.parse(JSON.stringify(o));

export async function comfyUp(url) {
  try { return (await fetch(`${url}/queue`, { signal: AbortSignal.timeout(8000) })).ok; } catch { return false; }
}

async function upload(url, file, tag) {
  const fd = new FormData();
  // name by full path: two different "front-full.v1.png" must never overwrite each other on the server
  const h = createHash('md5').update(resolve(file)).digest('hex').slice(0, 8);
  fd.append('image', new Blob([readFileSync(file)], { type: 'image/png' }), `od-${tag}-${h}-${basename(file)}`);
  fd.append('overwrite', 'true');
  const r = await (await fetch(`${url}/upload/image`, { method: 'POST', body: fd })).json();
  if (!r.name) throw new Error(`upload failed: ${JSON.stringify(r).slice(0, 300)}`);
  return r.name;
}

async function submit(url, graph, pollMs) {
  const r = await (await fetch(`${url}/prompt`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: graph }) })).json();
  if (!r.prompt_id) throw new Error('rejected: ' + JSON.stringify(r).slice(0, 1500));
  for (;;) {
    await sleep(pollMs);
    const h = (await (await fetch(`${url}/history/${r.prompt_id}`)).json())[r.prompt_id];
    if (h?.status?.status_str === 'error') throw new Error('error: ' + JSON.stringify(h.status.messages).slice(-1500));
    if (h?.status?.completed) return h.outputs;
  }
}

/** Workflows often name model files with the author's sub-folders; map each one to the local file with the same name. */
function remapModels(graph, objectInfo, skip) {
  for (const [id, n] of Object.entries(graph)) {
    if (skip.has(id)) continue;
    const spec = { ...objectInfo[n.class_type]?.input?.required, ...objectInfo[n.class_type]?.input?.optional };
    for (const [k, v] of Object.entries(n.inputs ?? {})) {
      const opts = Array.isArray(spec[k]?.[0]) ? spec[k][0] : spec[k]?.[0] === 'COMBO' ? spec[k][1]?.options : null;
      if (typeof v !== 'string' || !opts || opts.includes(v)) continue;
      const base = v.split(/[\\/]/).pop();
      const hit = opts.find((o) => String(o).split(/[\\/]/).pop() === base);
      if (hit == null) throw new Error(`no local file for node ${id} ${k}=${v}`);
      n.inputs[k] = hit;
    }
  }
}

export function buildGraph(api, nodes, { prompt, seconds, images, prefix }) {
  const g = clone(api);
  const set = ([id, key], v) => { if (!g[id]) throw new Error(`workflow has no node ${id}`); g[id].inputs[key] = v; };
  for (const id of nodes.remove ?? []) delete g[id];
  for (const [id, key] of nodes.removeInputs ?? []) if (g[id]) delete g[id].inputs[key];
  for (const [id, key, v] of nodes.set ?? []) set([id, key], v);
  if (!nodes.prompt) throw new Error('config.render.nodes.prompt is required');
  set(nodes.prompt, prompt);
  if (nodes.seconds && seconds) set(nodes.seconds, seconds);
  if (nodes.prefix && prefix) set(nodes.prefix, prefix);
  const added = new Set();
  if (nodes.imageSlots) {
    if (images.length > nodes.imageSlots.length) throw new Error(`${images.length} pictures but only ${nodes.imageSlots.length} image slots`);
    images.forEach((name, i) => set(nodes.imageSlots[i], name));
  } else if (images.length) {
    if (!nodes.firstImage) throw new Error('config.render.nodes needs firstImage (or imageSlots)');
    set(nodes.firstImage, images[0]);
    images.slice(1).forEach((name, i) => {
      if (!nodes.extraImages) throw new Error('more than one picture but config.render.nodes.extraImages is not set');
      const id = `od_img${i + 1}`;
      g[id] = { class_type: 'LoadImage', inputs: { image: name } };
      g[nodes.extraImages.node].inputs[nodes.extraImages.input.replace('{i}', i + 1)] = [id, 0];
      added.add(id);
    });
  }
  return { graph: g, added };
}

async function download(url, file, dest) {
  const q = new URLSearchParams({ filename: file.filename, subfolder: file.subfolder ?? '', type: file.type ?? 'output' });
  const r = await fetch(`${url}/view?${q}`);
  if (!r.ok) throw new Error(`download failed ${r.status}`);
  mkdirSync(resolve(dest, '..'), { recursive: true });
  writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
}

/** Render every missing segment of an episode. One episode at a time per machine (render lock). */
export async function renderEpisode(cfg, ep, log, only = null) {
  const R = cfg.render;
  if (!R.workflow || !existsSync(R.workflow)) throw new Error('config.render.workflow must point to your ComfyUI workflow (API format JSON)');
  const api = readJson(R.workflow);
  const todo = () => ep.missing().filter((s) => !only || only.includes(s.id));
  if (!todo().length || existsSync(ep.claimed)) return;
  const { release } = await waitLock(join(cfg.root, '.render.lock'), 30000, () => log('another episode is rendering, waiting for the render lock'));
  try {
    const cast = loadCast(cfg);
    for (let round = 1; round <= R.maxRounds && todo().length && !existsSync(ep.claimed); round++) {
      while (!(await comfyUp(R.url))) { log(`ComfyUI at ${R.url} is not reachable, waiting`); await sleep(30000); }
      const info = await (await fetch(`${R.url}/object_info`)).json();
      for (const s of todo()) {
        if (existsSync(ep.claimed)) break;
        const t0 = Date.now();
        try {
          const refs = pickRefs(cfg, ep, s, cast);
          const names = [];
          for (const r of refs) names.push(await upload(R.url, r.file, `${ep.id}-${s.id}`));
          const { graph, added } = buildGraph(api, R.nodes, { prompt: readFileSync(ep.prompt(s), 'utf8'), seconds: s.seconds, images: names, prefix: `opendrama/${ep.id}-${s.id}` });
          remapModels(graph, info, added);
          log(`${s.id} render start (${s.seconds}s, ${refs.length} pictures)`);
          const out = await submit(R.url, graph, R.pollSeconds * 1000);
          const files = [out[R.nodes.output]?.gifs, out[R.nodes.output]?.videos, out[R.nodes.output]?.images].flat().filter(Boolean);
          const f = files.find((x) => /-audio\.mp4$/.test(x.filename)) ?? files.find((x) => x.filename.endsWith('.mp4'));
          if (!f) throw new Error(`node ${R.nodes.output} produced no mp4`);
          await download(R.url, f, ep.clip(s.id));
          log(`${s.id} render ok in ${Math.round((Date.now() - t0) / 60000)} min`);
        } catch (e) {
          log(`${s.id} render failed (round ${round}): ${e.message.slice(0, 500)}`);
        }
      }
    }
  } finally { release(); }
  const left = todo().map((s) => s.id);
  log(`render finished, ${left.length ? `missing ${left.join(', ')}` : 'all segments present'}`);
}
