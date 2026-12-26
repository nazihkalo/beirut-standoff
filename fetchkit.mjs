// Small helpers for unreliable sources: hedged requests and a cache that survives crashes.
import { readFile, writeFile, mkdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';

/** Cached JSON text, or null if missing. A damaged file is removed, so it gets fetched again. */
export async function readCache(file) {
  let text; try { text = await readFile(file, 'utf8'); } catch { return null; }
  try { JSON.parse(text); return text; } catch { await rm(file, { force: true }); return null; }
}

/** Written to a temporary name first, so a crash never leaves half a file. */
export async function writeCache(file, text) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, text); await rename(tmp, file);
}

// A municipality's centre can lie in the mountains: when the village of the same name is also listed close by, put it first.
export { firstToWork, villageFirst } from './sources.mjs';
