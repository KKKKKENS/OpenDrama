import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULTS } from '../pipeline/lib/config.mjs';
import { episode } from '../pipeline/lib/episode.mjs';
import { loadCast, pickRefs } from '../pipeline/lib/refs.mjs';
import { anonymousPeople, checkPictures, verifyEpisode } from '../pipeline/lib/verify.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');
const DEMO_ROOT = join(REPO_ROOT, 'examples', 'demo');

const CJK = /[㐀-鿿]/;
const stripDialogue = (t) => t.replace(/<d>[\s\S]*?<\/d>/g, '');

function deepMerge(a, b) {
  if (Array.isArray(b) || typeof b !== 'object' || b === null) return b === undefined ? a : b;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    out[k] = typeof v === 'object' && v && !Array.isArray(v) && typeof a?.[k] === 'object' ? deepMerge(a[k], v) : v;
  }
  return out;
}

function parseFrontmatter(rawMd) {
  const md = rawMd.replace(/\r\n/g, '\n');
  const m = md.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { name: '', description: '', body: md };
  const header = m[1];
  const body = m[2].trim();
  const name = (header.match(/^name:\s*(.+)$/m) || [])[1]?.trim() ?? '';
  let description = '';
  const descBlock = header.match(/^description:\s*>-?\n((?:[ \t]+.+\n?)+)/m);
  if (descBlock) {
    description = descBlock[1].replace(/^[ \t]+/gm, '').replace(/\n/g, ' ').trim();
  } else {
    const descInline = header.match(/^description:\s*(.+)$/m);
    if (descInline) description = descInline[1].trim();
  }
  return { name, description, body };
}

function loadSkills() {
  const skillsDir = join(REPO_ROOT, 'skills');
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(skillsDir, d.name, 'SKILL.md')))
    .map((d) => {
      const skillFile = join(skillsDir, d.name, 'SKILL.md');
      const raw = readFileSync(skillFile, 'utf8');
      const fm = parseFrontmatter(raw);
      const refsDir = join(skillsDir, d.name, 'references');
      const references = existsSync(refsDir)
        ? readdirSync(refsDir)
            .filter((f) => f.endsWith('.md'))
            .sort()
        : [];
      const headings = [...fm.body.matchAll(/^##\s+(.+)$/gm)].map((x) => x[1].trim());
      return {
        id: d.name,
        name: fm.name || d.name,
        description: fm.description,
        path: `skills/${d.name}/SKILL.md`,
        references,
        headings,
        excerpt: fm.body.split(/\r?\n\r?\n/).slice(0, 3).join('\n\n'),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

function loadTemplates() {
  const tplDir = join(REPO_ROOT, 'templates');
  if (!existsSync(tplDir)) return [];
  return readdirSync(tplDir)
    .filter((f) => f.endsWith('.zh.md'))
    .sort()
    .map((f) => {
      const id = f.replace(/\.zh\.md$/, '');
      const content = readFileSync(join(tplDir, f), 'utf8').trim();
      const firstLine = content.split(/\r?\n/)[0].replace(/^#\s*/, '').trim();
      const vars = [...new Set([...content.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))];
      return {
        id,
        file: `templates/${f}`,
        title: firstLine.slice(0, 68),
        vars,
        content,
      };
    });
}

export function collectWorkspaceSeed() {
  const cfgPath = join(REPO_ROOT, 'config.example.json');
  const rawCfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const cfg = deepMerge(DEFAULTS, rawCfg);
  cfg.root = DEMO_ROOT;

  const cast = loadCast(cfg);
  const ep1 = episode(cfg, 1);
  const ep1Json = ep1.load();
  const ep1Script = readFileSync(ep1.script, 'utf8');
  const ep1Errors = verifyEpisode(cfg, ep1);

  const ep1Segments = ep1Json.segments.map((seg) => {
    const promptPath = ep1.prompt(seg);
    const promptText = existsSync(promptPath) ? readFileSync(promptPath, 'utf8') : '';
    const refs = pickRefs(cfg, ep1, seg, cast).map((r) => ({
      n: r.n,
      key: r.key ?? '',
      name: r.name ?? r.key ?? 'image',
      kind: r.kind,
      exists: !!(r.file && existsSync(r.file)),
      relPath: r.file
        ? relative(DEMO_ROOT, r.file).replace(/\\/g, '/')
        : r.expect
          ? relative(DEMO_ROOT, r.expect).replace(/\\/g, '/')
          : '',
    }));
    const picErrs = checkPictures(promptText, refs);
    const anonErrs = anonymousPeople(promptText);
    const hasCjkOutsideDialogue = cfg.episodes.englishPrompt && CJK.test(stripDialogue(promptText));
    return {
      ...seg,
      promptText,
      refs,
      checks: {
        pictureErrors: picErrs,
        anonymousPeople: anonErrs,
        cjkOutsideDialogue: hasCjkOutsideDialogue,
        missingRefs: refs.filter((r) => !r.exists).map((r) => r.relPath),
      },
    };
  });

  return {
    loadedAt: new Date().toISOString(),
    sourceLabel: 'examples/demo + config.example.json',
    config: rawCfg,
    defaults: DEFAULTS,
    cast,
    demoEpisode: {
      id: ep1.id,
      ep: ep1Json.ep,
      stage: ep1.stage(),
      next: ep1Json.next,
      script: ep1Script,
      verifyErrors: ep1Errors,
      segments: ep1Segments,
    },
    skills: loadSkills(),
    templates: loadTemplates(),
  };
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 512) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolveBody(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export function openDramaPlugin() {
  const virtualId = 'virtual:opendrama-seed';
  const resolvedVirtualId = '\0' + virtualId;

  return {
    name: 'opendrama-workspace-bridge',
    resolveId(id) {
      if (id === virtualId) return resolvedVirtualId;
      return null;
    },
    load(id) {
      if (id === resolvedVirtualId) {
        const seed = collectWorkspaceSeed();
        return `export const WORKSPACE_SEED = ${JSON.stringify(seed)};`;
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url === '/api/workspace' && req.method === 'GET') {
          try {
            const data = collectWorkspaceSeed();
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(data));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: String(err?.message || err) }));
          }
          return;
        }

        if (req.url === '/api/check-prompt' && req.method === 'POST') {
          try {
            const body = await readBody(req);
            const text = String(body.promptText ?? '');
            const refs = Array.isArray(body.refs) ? body.refs : [];
            const englishPrompt = body.englishPrompt !== false;
            const errors = [];

            if (!text.trim()) errors.push('提示词为空 (prompt is empty)');
            if (englishPrompt && CJK.test(stripDialogue(text))) {
              errors.push('台词 <d>…</d> 之外出现中文字符 (prompt has Chinese text outside <d>…</d>)');
            }
            if (/<d>\s*<\/d>|:\s*<\/d>/.test(text)) {
              errors.push('存在空台词块 (empty dialogue block)');
            }
            for (const e of checkPictures(text, refs)) errors.push(e);
            for (const x of anonymousPeople(text)) {
              errors.push(
                `屏幕/倒影/远处出现未绑定 <Subject N> 的无名人影 (model will invent a stranger): "${x.trim().slice(0, 120)}"`,
              );
            }
            for (const r of refs) {
              if (!r.exists) {
                errors.push(`缺失参考图 <Picture ${r.n}> ${r.name} (${r.kind}): ${r.relPath}`);
              }
            }

            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: errors.length === 0, errors }));
          } catch (err) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, errors: [String(err?.message || err)] }));
          }
          return;
        }

        next();
      });
    },
  };
}
