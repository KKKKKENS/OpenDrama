// Run coding agents (Claude Code, Codex, Gemini CLI, …) unattended, and fall back across them.
//
// An agent is a command line in the config:
//   "claude": { "cmd": "claude", "args": ["-p", "--model", "opus", "--dangerously-skip-permissions"],
//               "prompt": "stdin", "addDir": "--add-dir", "seesVideo": false }
// prompt: "stdin" (default, safest), "arg" (args contain "{prompt}") or "file" (args contain "{promptFile}").
//
// A role ("prep", "edit", "gate") is an ordered list of agents. Running out of quota is not a failure:
// the next agent in the list takes over, and when every agent is out of quota the pipeline waits for the
// reset time the agent printed (or quota.waitMinutes) and tries again. Real failures are returned to the
// caller, which checks the files the agent was supposed to write.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sleepSync } from './util.mjs';

const winQuote = (a) => (/^[\w@%+=:,./\\-]+$/.test(a) ? a : `"${String(a).replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`);

/** How long to wait, from the agent's own message. Falls back to the configured minutes. */
export function quotaWaitMs(text, fallbackMinutes = 30, now = Date.now()) {
  const cap = 12 * 3600000, grace = 5 * 60000;
  const r = text.match(/Resets? in (?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/i);
  if (r && (r[1] || r[2])) return Math.min(((+r[1] || 0) * 60 + (+r[2] || 0)) * 60000 + grace, cap);
  const m = text.match(/try again at ([^.\n]+?\d{1,2}:\d{2}\s*[AP]M)/i);
  const at = m ? Date.parse(m[1].replace(/(\d+)(st|nd|rd|th)/, '$1')) : NaN;
  if (Number.isFinite(at) && at > now) return Math.min(at - now + grace, cap);
  return fallbackMinutes * 60000;
}

export function runAgent(cfg, name, prompt, { cwd, addDirs = [], timeoutMs = 4 * 3600000 } = {}) {
  const a = cfg.agents[name];
  if (!a) throw new Error(`agent "${name}" is not defined in config.agents`);
  const mode = a.prompt ?? 'stdin';
  let tmp = null;
  let args = [...(a.args ?? [])];
  if (mode === 'file') {
    tmp = mkdtempSync(join(tmpdir(), 'opendrama-'));
    const pf = join(tmp, 'prompt.md');
    writeFileSync(pf, prompt, 'utf8');
    args = args.map((x) => x.replaceAll('{promptFile}', pf));
  } else if (mode === 'arg') {
    args = args.map((x) => x.replaceAll('{prompt}', prompt));
  }
  if (a.addDir) for (const d of addDirs) args.push(a.addDir, d);
  const shell = a.shell ?? process.platform === 'win32';
  const r = spawnSync(shell ? [a.cmd, ...args].map(winQuote).join(' ') : a.cmd, shell ? [] : args, {
    cwd, shell, input: mode === 'stdin' ? prompt : undefined, encoding: 'utf8',
    windowsHide: true, maxBuffer: 1 << 28, timeout: timeoutMs, env: { ...process.env, ...(a.env ?? {}) },
  });
  if (tmp) rmSync(tmp, { recursive: true, force: true });
  const out = `${r.stdout ?? ''}\n${r.stderr ?? ''}${r.error ? `\n${r.error.message}` : ''}`;
  const quota = new RegExp(cfg.quota.pattern, 'i').test(out.slice(-4000));
  return { out, code: r.status, quota, agent: name, seesVideo: !!a.seesVideo };
}

/**
 * Run a role. `done()` tells whether the agent produced what was asked; when given, an agent that exited
 * without producing it and without a quota message counts as a failure and the next agent is tried.
 * `promptFor(agent)` lets the caller add notes for agents that cannot watch video.
 */
export function runRole(cfg, role, promptFor, opts = {}, log = () => {}, done = null) {
  const chain = cfg.roles[role] ?? [];
  if (!chain.length) throw new Error(`no agents configured for role "${role}" (config.roles.${role})`);
  const deadline = Date.now() + cfg.quota.maxWaitHours * 3600000;
  const failures = [];
  for (let round = 0; ; round++) {
    let minWait = Infinity;
    for (const name of chain) {
      const prompt = typeof promptFor === 'function' ? promptFor(cfg.agents[name] ?? {}, name) : promptFor;
      log(`${role}: ${name}${round ? ` (round ${round + 1})` : ''}`);
      const r = runAgent(cfg, name, prompt, opts);
      if (done ? done(r) : !r.quota) return r;
      if (r.quota) { minWait = Math.min(minWait, quotaWaitMs(r.out, cfg.quota.waitMinutes)); log(`${role}: ${name} is out of quota`); continue; }
      failures.push(`${name}: exit ${r.code}, ${r.out.replace(/\s+/g, ' ').trim().slice(-300)}`);
      log(`${role}: ${name} finished without a result`);
    }
    // give up when nobody is merely waiting for quota, when it would take too long, or when real failures repeat
    if (minWait === Infinity || Date.now() + minWait > deadline || (failures.length && round >= 1)) return { out: failures.join('\n'), code: 1, quota: minWait !== Infinity, failed: true };
    log(`${role}: every agent is out of quota, waiting ${Math.round(minWait / 60000)} min`);
    sleepSync(minWait);
  }
}
