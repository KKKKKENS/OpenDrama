// Studio provider settings: what the page generates must reach the agents the pipeline starts.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAgent } from '../pipeline/lib/agents.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { formatSettings, providerSettings } = await import('../studio/src/utils/providerEnv.mjs');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; } catch (e) { fail++; console.log(`✗ ${name}\n    ${e.message}`); } };
const eq = (a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`expected ${y}\n    got      ${x}`); };

const KEY = 'placeholder-key';
const make = (id, baseUrl, model = '') => providerSettings(id, { baseUrl, apiKey: KEY, model, comfyUrl: 'http://127.0.0.1:8188' });
/** Merge the generated JSON into the example config and print the variables a started agent sees. */
const seenBy = (agent, settings, names) => {
  const cfg = JSON.parse(readFileSync(join(ROOT, 'config.example.json'), 'utf8'));
  const generated = JSON.parse(formatSettings(settings, 'config'));
  const env = generated.agents[agent].env;
  cfg.agents[agent] = { cmd: process.execPath, args: ['-e', `process.stdout.write(JSON.stringify(${JSON.stringify(names)}.map(n=>process.env[n]??null)))`], shell: false, env };
  return JSON.parse(runAgent(cfg, agent, '').out.trim());
};

t('Xingqiao: Claude Code gets the address without /v1', () => {
  const s = make('xingqiao', 'https://api.thexingqiaoai.com/v1', 'claude-opus-5-5');
  eq(seenBy('claude', s, ['ANTHROPIC_BASE_URL', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_DEFAULT_OPUS_MODEL']), ['https://api.thexingqiaoai.com', KEY, 'claude-opus-5-5']);
  eq(seenBy('gemini', s, ['GOOGLE_GEMINI_BASE_URL', 'GEMINI_API_KEY']), ['https://api.thexingqiaoai.com', KEY]);
});

t('Anthropic: official address is left to Claude Code, a proxy loses its /v1', () => {
  eq(make('anthropic', 'https://api.anthropic.com/v1').agents.claude, { ANTHROPIC_API_KEY: KEY });
  eq(make('anthropic', 'https://proxy.example.test/v1/').agents.claude.ANTHROPIC_BASE_URL, 'https://proxy.example.test');
});

t('OpenAI: codex exec reads CODEX_API_KEY', () => eq(seenBy('codex', make('openai', 'https://api.openai.com/v1'), ['CODEX_API_KEY']), [KEY]));

t('no OPENDRAMA_* variables: nothing reads them', () => {
  for (const id of ['openai', 'anthropic', 'gemini', 'xingqiao', 'custom', 'local']) {
    for (const f of ['config', 'bash', 'powershell']) {
      if (/OPENDRAMA_/.test(formatSettings(make(id, 'https://x.example.test/v1'), f))) throw new Error(`${id}/${f}`);
    }
  }
  for (const f of ['README.md', 'README.en.md', 'studio/src/components/ApiProviderPanel.tsx']) {
    if (/OPENDRAMA_API_|OPENDRAMA_COMFYUI_URL/.test(readFileSync(join(ROOT, f), 'utf8'))) throw new Error(f);
  }
});

t('shell snippets keep special characters literal', () => {
  const s = { agents: { a: { X: `a'b$HOME\`c` } }, renderUrl: '' };
  eq(formatSettings(s, 'powershell'), `$env:X = 'a''b$HOME\`c'`);
  const r = spawnSync('bash', ['-c', `${formatSettings(s, 'bash')}\nprintf %s "$X"`], { encoding: 'utf8' });
  if (!r.error && r.status === 0) eq(r.stdout, `a'b$HOME\`c`);
});

console.log(`studio env: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
