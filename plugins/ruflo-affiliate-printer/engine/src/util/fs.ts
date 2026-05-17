import { mkdir, readFile, writeFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = (() => {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, "..", "..", "..");
})();

export const ENGINE_ROOT = join(ROOT, "engine");
export const DATA_DIR = join(ENGINE_ROOT, "data");
export const DRAFTS_DIR = join(ROOT, "drafts");
export const REPORTS_DIR = join(ROOT, "reports");

export async function ensureDir(path: string): Promise<void> {
  if (!existsSync(path)) await mkdir(path, { recursive: true });
}

export async function readJson<T>(path: string): Promise<T> {
  const raw = await readFile(path, "utf8");
  return JSON.parse(raw) as T;
}

export async function writeJson(path: string, data: unknown): Promise<void> {
  await ensureDir(dirname(path));
  await writeFile(path, JSON.stringify(data, null, 2) + "\n", "utf8");
}

export async function writeText(path: string, text: string): Promise<void> {
  await ensureDir(dirname(path));
  await writeFile(path, text, "utf8");
}

export async function readText(path: string): Promise<string> {
  return readFile(path, "utf8");
}

export async function listFiles(path: string): Promise<string[]> {
  if (!existsSync(path)) return [];
  return readdir(path);
}

export async function fileExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
