// Project configuration: one JSON file (opendrama.config.json) in the project folder.
// Everything machine-specific (paths, models, agent commands) lives here, never in code.
import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { readJson } from './util.mjs';

export const DEFAULTS = {
  title: 'Untitled drama',
  lang: 'zh',
  episodes: {
    minSegments: 1,
    maxSegments: 40,
    minSeconds: 2,
    maxSeconds: 15,
    maxRefs: 5,
    maxFacesPerSegment: 2,
    englishPrompt: true, // prompt text outside <d>…</d> must be free of CJK characters
  },
  agents: {},
  roles: { prep: [], edit: [], gate: [] },
  quota: {
    pattern: 'RESOURCE_EXHAUSTED|quota reached|usage limit|rate limit|limit reached|out of (extra )?usage|try again later',
    waitMinutes: 30,
    maxWaitHours: 48,
  },
  render: {
    backend: 'comfyui',
    url: 'http://127.0.0.1:8188',
    workflow: null,
    nodes: {},
    maxRounds: 4,
    pollSeconds: 10,
    startCmd: null,
  },
  edit: {
    backend: 'ffmpeg', // ffmpeg | openfilm
    openfilm: 'openfilm',
    fps: 60,
    loudness: -14,
    timeoutHours: 4,
  },
  gate: {
    python: 'python',
    asr: true,
    asrModel: 'large-v3-turbo',
    asrLanguage: 'zh',
    nextTitle: '敬请期待',
    timeoutMinutes: 30,
    sampleCopyOnFail: false,
  },
  fix: { enabled: true, maxRerender: 5 },
};

const merge = (a, b) => {
  if (Array.isArray(b) || typeof b !== 'object' || b === null) return b === undefined ? a : b;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = typeof v === 'object' && v && !Array.isArray(v) && typeof a?.[k] === 'object' ? merge(a[k], v) : v;
  return out;
};

export function findConfig(start = process.cwd()) {
  let dir = resolve(start);
  for (;;) {
    const f = join(dir, 'opendrama.config.json');
    if (existsSync(f)) return f;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

export function loadConfig(file) {
  const path = file ? resolve(file) : findConfig();
  if (!path) throw new Error('opendrama.config.json not found. Run `opendrama init <folder>` first, or pass --config <file>.');
  const raw = readJson(path);
  const cfg = merge(DEFAULTS, raw);
  cfg.configFile = path;
  cfg.root = resolve(dirname(path), raw.root ?? '.');
  const abs = (p) => (p && !isAbsolute(p) ? resolve(dirname(path), p) : p);
  cfg.render.workflow = abs(cfg.render.workflow);
  return cfg;
}
