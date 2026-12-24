import "server-only";
import { promises as fs } from "fs";
import path from "path";

/**
 * Tiny JSON key-value store.
 * - With UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN set, it uses Upstash Redis.
 * - Otherwise, in local dev, it keeps everything in .data/db.json.
 */
interface KV {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
}

// Vercel's Upstash integration names these KV_REST_API_*
const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

const upstash: KV = {
  async get<T>(key: string) {
    const res = await fetch(url!, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(["GET", key]),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`db get failed (${res.status})`);
    const { result } = (await res.json()) as { result: string | null };
    return result === null ? null : (JSON.parse(result) as T);
  },
  async set(key, value) {
    const res = await fetch(url!, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(["SET", key, JSON.stringify(value)]),
    });
    if (!res.ok) throw new Error(`db set failed (${res.status})`);
  },
};

const FILE = path.join(process.cwd(), ".data", "db.json");
const g = globalThis as unknown as { __strideDb?: Record<string, unknown>; __strideWrite?: Promise<void> };

async function loadFile(): Promise<Record<string, unknown>> {
  if (!g.__strideDb) {
    try {
      g.__strideDb = JSON.parse(await fs.readFile(FILE, "utf8"));
    } catch {
      g.__strideDb = {};
    }
  }
  return g.__strideDb!;
}

const file: KV = {
  async get<T>(key: string) {
    const db = await loadFile();
    return (db[key] as T) ?? null;
  },
  async set(key, value) {
    const db = await loadFile();
    db[key] = value;
    g.__strideWrite = (g.__strideWrite ?? Promise.resolve()).then(async () => {
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(db));
    });
    await g.__strideWrite;
  },
};

function pick(): KV {
  if (url && token) return upstash;
  if (process.env.NODE_ENV === "production") throw new Error("Database isn't set up: add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.");
  return file;
}

export const db: KV = {
  get: (k) => pick().get(k),
  set: (k, v) => pick().set(k, v),
};
