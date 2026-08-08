import fs from "node:fs";
import path from "node:path";
import type { ChampionBundle, ChampionMeta } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const CACHE_DIR = path.join(DATA_DIR, "cache");

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return null;
  }
}

export function listChampions(): ChampionMeta[] {
  const index = readJson<{ champions: ChampionMeta[] }>(
    path.join(DATA_DIR, "index.json"),
  );
  if (index?.champions?.length) return index.champions;
  const meta = readJson<ChampionMeta[]>(
    path.join(DATA_DIR, "champions-meta.json"),
  );
  return (meta ?? []).sort((a, b) => a.rank - b.rank);
}

export function getCachedChampion(key: string): ChampionBundle | null {
  return readJson<ChampionBundle>(path.join(CACHE_DIR, `${key}.json`));
}

/** Serve from local cache only. OP.GG is fetched exclusively by `npm run sync`; no runtime requests. */
export function getChampionBundle(
  key: string,
): ChampionBundle | null {
  return getCachedChampion(key);
}

export function tierLabel(tier: number): string {
  return `T${Math.min(Math.max(tier + 1, 1), 5)}`;
}
