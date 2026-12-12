// Small shared helpers. Node standard library only.
import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname } from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
export const stamp = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
export const pad = (n, w = 3) => String(n).padStart(w, '0');

export function readJson(p, fallback) {
  try { return JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { if (fallback !== undefined) return fallback; throw new Error(`cannot read JSON ${p}: ${e.message}`); }
}
export function writeText(p, text) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text, 'utf8'); }
export const readText = (p, fallback = '') => (existsSync(p) ? readFileSync(p, 'utf8') : fallback);
export const mtime = (p) => (existsSync(p) ? statSync(p).mtimeMs : 0);
/** A file's identity before a step; `changed(before)` tells whether the step wrote it (copies keep old mtimes, so size counts too). */
export const snapshot = (p) => (existsSync(p) ? `${statSync(p).mtimeMs}:${statSync(p).size}` : 'none');
export const changed = (p, before) => existsSync(p) && snapshot(p) !== before;

export function makeLogger(file, prefix = '') {
  return (msg) => {
    const line = `${stamp()} ${prefix}${msg}`;
    console.log(line);
    if (file) { mkdirSync(dirname(file), { recursive: true }); appendFileSync(file, line + '\n', 'utf8'); }
  };
}

/** Fill {name} placeholders. Unknown placeholders are left as they are. */
export const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

export function alive(pid) {
  if (!pid) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

/**
 * A lock file that holds the owner's pid. A lock whose owner is gone is stale and gets taken over.
 * Returns a release function, or null when someone alive holds it.
 */
export function tryLock(file) {
  for (let i = 0; i < 2; i++) {
    try {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, String(process.pid), { flag: 'wx' });
      const release = () => { try { if (readFileSync(file, 'utf8') === String(process.pid)) rmSync(file); } catch {} };
      process.once('exit', release);
      return release;
    } catch {
      const pid = Number(readText(file, '0').trim()) || 0;
      if (pid && alive(pid)) return null;
      rmSync(file, { force: true }); // stale (owner exited or file empty)
    }
  }
  return null;
}

export async function waitLock(file, pollMs = 30000, onWait) {
  let waited = false;
  for (;;) {
    const release = tryLock(file);
    if (release) return { release, waited };
    if (!waited && onWait) onWait();
    waited = true;
    await sleep(pollMs);
  }
}

for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) {
  try { process.on(sig, () => process.exit(130)); } catch {}
}
