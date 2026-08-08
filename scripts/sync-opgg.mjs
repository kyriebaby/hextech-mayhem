import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");
const CACHE = path.join(DATA, "cache");
const OPGG_API = "https://lol-api-champion.op.gg";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const headers = {
  "User-Agent": UA,
  Accept: "application/json",
  "Accept-Language": "zh-CN,zh;q=0.9",
};

const RARITY_LABEL = {
  1: "白银",
  2: "黄金",
  4: "黄金",
  8: "棱彩",
};

const CONCURRENCY = Math.max(1, Number(process.env.SYNC_CONCURRENCY || 4));
const TTL_HOURS = Math.max(0, Number(process.env.SYNC_TTL_HOURS || 24));
const REQUEST_DELAY = Math.max(0, Number(process.env.SYNC_DELAY_MS || 150));
const RETRIES = Math.max(0, Number(process.env.SYNC_RETRIES ?? 2));
const FORCE =
  process.env.SYNC_FORCE === "1" || process.argv.includes("--force");

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Global rate limiter: minimum gap between request starts.
// Atomic in the event loop because there is no await between read & write.
let lastRequestAt = 0;
async function rateLimit() {
  if (REQUEST_DELAY <= 0) return;
  const now = Date.now();
  const want = Math.max(now, lastRequestAt + REQUEST_DELAY);
  lastRequestAt = want;
  const wait = want - now;
  if (wait > 0) await sleep(wait);
}

async function withRetry(fn, label) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= RETRIES) throw e;
      console.log(`  retry ${label} (${attempt + 1}/${RETRIES}): ${e.message}`);
      await sleep(1000 * (attempt + 1));
    }
  }
}

async function getJson(url) {
  await rateLimit();
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function getHtml(url) {
  await rateLimit();
  const res = await fetch(url, {
    headers: {
      "User-Agent": UA,
      "Accept-Language": "zh-CN,zh;q=0.9",
    },
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

// --- TTL helpers -----------------------------------------------------------

function cacheFileFor(key) {
  return path.join(CACHE, `${key}.json`);
}

function isFreshByMtime(file) {
  if (TTL_HOURS <= 0) return false;
  try {
    return Date.now() - fs.statSync(file).mtimeMs < TTL_HOURS * 3600e3;
  } catch {
    return false;
  }
}

function isFreshChampion(file) {
  if (TTL_HOURS <= 0) return false;
  try {
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    return (
      data.updatedAt &&
      Date.now() - new Date(data.updatedAt).getTime() < TTL_HOURS * 3600e3
    );
  } catch {
    return false;
  }
}

// --- concurrency pool -------------------------------------------------------

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => run()),
  );
  return results;
}

function extractChampionsMeta(html) {
  const pushes = [
    ...html.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g),
  ];
  for (const p of pushes) {
    const text = p[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    const start = text.indexOf('"champions":[');
    if (start < 0) continue;
    const arrStart = text.indexOf("[", start);
    let depth = 0;
    let end = -1;
    for (let i = arrStart; i < text.length; i++) {
      if (text[i] === "[") depth++;
      else if (text[i] === "]") {
        depth--;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end < 0) continue;
    try {
      const arr = JSON.parse(text.slice(arrStart, end));
      if (Array.isArray(arr) && arr[0]?.key && arr[0]?.champion_id) return arr;
    } catch {
      // continue
    }
  }
  return null;
}

const SKIP_ITEM_IDS = new Set([
  2003, 2031, 2055, 2052, 2010, 2422, 2420, 2421, 3340, 3364,
]);

function scrapeItems(html, metaItems) {
  const $ = cheerio.load(html);
  const byId = new Map(metaItems.map((i) => [i.id, i]));
  const items = [];
  const seen = new Set();
  $("img[src*='/item/']").each((_, el) => {
    const src = $(el).attr("src") || "";
    const idMatch = src.match(/\/item\/(\d+)\.png/);
    if (!idMatch) return;
    const id = Number(idMatch[1]);
    if (seen.has(id) || SKIP_ITEM_IDS.has(id)) return;
    seen.add(id);
    const parentText = $(el)
      .closest("li, div, a, tr")
      .text()
      .replace(/\s+/g, " ")
      .trim();
    const meta = byId.get(id);
    const name = meta?.name || parentText || String(id);
    if (/药水|饰品|眼石/.test(name)) return;
    items.push({
      id,
      name,
      image_url:
        meta?.image_url ||
        `https://opgg-static.akamaized.net/meta/images/lol/latest/item/${id}.png`,
    });
  });
  return items.slice(0, 18);
}

async function syncChampion(c, augById, itemMeta) {
  const augJson = await withRetry(
    () =>
      getJson(
        `${OPGG_API}/api/global/champions/aram-mayhem/${c.champion_id}/augments?hl=zh_CN`,
      ),
    `${c.key} augments`,
  );
  const itemsHtml = await withRetry(
    () => getHtml(`https://op.gg/zh-cn/lol/modes/aram-mayhem/${c.key}/items`),
    `${c.key} items`,
  );
  const bundle = {
    champion: c,
    updatedAt: new Date().toISOString(),
    source: "op.gg",
    augmentGroups: augJson.data.map((g) => ({
      rarity: g.rarity,
      rarityLabel: RARITY_LABEL[g.rarity] || "未知",
      augments: g.augments.map((a) => {
        const m = augById.get(a.id);
        return {
          ...a,
          name: m?.name,
          key: m?.key,
          icon: m?.largeIcon || m?.smallIcon,
          rarity: m?.rarity ?? g.rarity,
          desc: m?.desc,
        };
      }),
    })),
    items: scrapeItems(itemsHtml, itemMeta),
  };
  fs.writeFileSync(cacheFileFor(c.key), JSON.stringify(bundle, null, 2));
}

async function main() {
  fs.mkdirSync(CACHE, { recursive: true });

  console.log("Fetching champions index...");
  let champions = null;
  try {
    const indexHtml = await getHtml(
      "https://op.gg/zh-cn/lol/modes/aram-mayhem",
    );
    champions = extractChampionsMeta(indexHtml);
  } catch (e) {
    console.warn("index fetch failed:", e.message);
  }
  if (!champions?.length) {
    const fallback = path.join(DATA, "champions-meta.json");
    if (fs.existsSync(fallback)) {
      champions = JSON.parse(fs.readFileSync(fallback, "utf8"));
      console.log("Using local champions-meta.json fallback");
    }
  }
  if (!champions?.length) {
    throw new Error("Failed to extract champions meta from OP.GG page");
  }
  champions = champions.sort((a, b) => a.rank - b.rank);
  fs.writeFileSync(
    path.join(DATA, "champions-meta.json"),
    JSON.stringify(champions, null, 2),
  );
  console.log(`Champions: ${champions.length}`);

  // Meta augments/items: reuse local cache when still fresh within TTL.
  const augFile = path.join(DATA, "meta-augments.json");
  const itemFile = path.join(DATA, "meta-items.json");
  let augMeta;
  let itemMeta;
  if (!FORCE && isFreshByMtime(augFile) && isFreshByMtime(itemFile)) {
    console.log(`Meta fresh within TTL (${TTL_HOURS}h), reusing local cache`);
    augMeta = JSON.parse(fs.readFileSync(augFile, "utf8"));
    itemMeta = JSON.parse(fs.readFileSync(itemFile, "utf8"));
  } else {
    console.log("Fetching meta augments/items...");
    const [a, i] = await Promise.all([
      withRetry(
        () => getJson(`${OPGG_API}/api/meta/augments?mode=aram-mayhem&hl=zh_CN`),
        "augments meta",
      ),
      withRetry(
        () => getJson(`${OPGG_API}/api/meta/items?mode=aram-mayhem&hl=zh_CN`),
        "items meta",
      ),
    ]);
    augMeta = a.data;
    itemMeta = i.data;
    fs.writeFileSync(augFile, JSON.stringify(augMeta, null, 2));
    fs.writeFileSync(itemFile, JSON.stringify(itemMeta, null, 2));
  }
  const augById = new Map(augMeta.map((a) => [a.id, a]));

  const limit = Number(process.env.SYNC_LIMIT || champions.length);
  const targets = champions.slice(0, limit);

  const ttlNote = TTL_HOURS > 0 ? `, skip fresh < ${TTL_HOURS}h` : "";
  console.log(
    `Syncing ${targets.length} champions (concurrency ${CONCURRENCY}${ttlNote})`,
  );

  const results = await mapLimit(targets, CONCURRENCY, async (c) => {
    try {
      const file = cacheFileFor(c.key);
      if (!FORCE && isFreshChampion(file)) {
        process.stdout.write(`[skip] ${c.name} (${c.key}) — fresh\n`);
        return { status: "skip" };
      }
      await syncChampion(c, augById, itemMeta);
      process.stdout.write(`[ok]   ${c.name} (${c.key})\n`);
      return { status: "ok" };
    } catch (e) {
      process.stdout.write(`[FAIL] ${c.name} (${c.key}) ${e.message}\n`);
      return { status: "fail" };
    }
  });

  const okCount = results.filter((r) => r.status === "ok").length;
  const skipCount = results.filter((r) => r.status === "skip").length;
  const failCount = results.filter((r) => r.status === "fail").length;

  // Index reflects every champion that has a local cache (incl. previous runs).
  const index = [];
  for (const c of champions) {
    if (fs.existsSync(cacheFileFor(c.key))) {
      index.push({
        key: c.key,
        name: c.name,
        champion_id: c.champion_id,
        tier: c.tier,
        rank: c.rank,
        image_url: c.image_url,
      });
    }
  }
  fs.writeFileSync(
    path.join(DATA, "index.json"),
    JSON.stringify(
      { updatedAt: new Date().toISOString(), champions: index },
      null,
      2,
    ),
  );
  console.log(
    `Done. ok=${okCount} skip=${skipCount} fail=${failCount} indexed=${index.length}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
