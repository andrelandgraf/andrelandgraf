/**
 * Refreshes contents/data/*.json from the sources the site lists, and writes contents/data/candidates.json with new
 * tweets and talk videos that need a human-quality title before they go on the site.
 *
 * Needs X_API_BEARER_TOKEN and LUMA_API_KEY (Bun loads .env.local). Prints "sync: no changes" as its last line when
 * neither the data nor the candidates changed, which is what the Aileen factory's precheck looks for.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { talks } from "../src/content.ts";

const DATA = join(import.meta.dirname, "..", "contents", "data");
const UA = "andrelandgraf.dev-sync/1.0 (+https://andrelandgraf.dev)";
const X_HANDLE = "andrelandgraf";
const X_MIN_VIEWS = 2000;
const PLAYLIST = "PLdOXo8FX5YBRDh5uSYOsDIIXJaBtvVm51";

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set; add it to .env.local (the factory gets it from env.particular.tech)`);
  return value;
}

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(join(DATA, file), "utf8")) as T;
}

let changed = false;
function writeJson(file: string, value: unknown) {
  const next = `${JSON.stringify(value, null, 1)}\n`;
  if (readFileSync(join(DATA, file), "utf8").trimEnd() === next.trimEnd()) return;
  writeFileSync(join(DATA, file), next);
  changed = true;
  console.log(`sync: updated ${file}`);
}

async function get(url: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, { headers: { "User-Agent": UA, ...headers } });
  if (!res.ok) throw new Error(`GET ${url} returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}

function decode(text: string) {
  return text
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .trim();
}

function httpsUrl(value: string, source: string) {
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error(`${source}: ${value} is not an https URL`);
  return url.href;
}

function metric(metrics: Record<string, number | undefined>, name: string, id: string) {
  const value = metrics[name];
  if (typeof value !== "number") throw new Error(`X post ${id} has no ${name}; the API response changed`);
  return value;
}

function pacificDate(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date(iso));
}

async function syncStats() {
  const stats = readJson<{ asOf: string; npm: Record<string, number>; github: Record<string, number> }>("stats.json");
  const npm: Record<string, number> = {};
  for (const pkg of Object.keys(stats.npm)) {
    const body = (await (await get(`https://api.npmjs.org/downloads/point/last-week/${pkg}`)).json()) as { downloads: number };
    npm[pkg] = body.downloads;
  }
  const github: Record<string, number> = {};
  const auth: Record<string, string> = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  for (const repo of Object.keys(stats.github)) {
    const body = (await (await get(`https://api.github.com/repos/${repo}`, auth)).json()) as { stargazers_count: number };
    github[repo] = body.stargazers_count;
  }
  const same = JSON.stringify(npm) === JSON.stringify(stats.npm) && JSON.stringify(github) === JSON.stringify(stats.github);
  if (!same) writeJson("stats.json", { asOf: pacificDate(new Date().toISOString()), npm, github });
}

async function syncNeonPosts() {
  const xml = await (await get("https://neon.com/blog/rss.xml")).text();
  const tag = (item: string, name: string) => decode(item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? "");
  const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map((m) => m[1])
    .filter((item) => `${tag(item, "dc:creator")} ${tag(item, "author")}`.includes("Landgraf"))
    .map((item) => ({
      date: pacificDate(new Date(tag(item, "pubDate")).toISOString()),
      title: tag(item, "title"),
      href: httpsUrl(tag(item, "link"), "neon.com/blog/rss.xml"),
      authors: `${tag(item, "dc:creator")} ${tag(item, "author")}`.trim(),
    }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  if (!posts.length) throw new Error("neon.com/blog/rss.xml has no posts by Andre Landgraf; the feed format changed");
  writeJson("neon-posts.json", posts);
}

async function syncAllthings() {
  const html = await (await get("https://allthings.dev/events")).text();
  const rows = [...html.matchAll(/<a[^>]+href="(\/[a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .map(([, slug, inner]) => ({ slug, text: decode(inner.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ") }))
    .filter((r) => /^20\d\d\.\d\d\.\d\d /.test(r.text));
  if (!rows.length) throw new Error("allthings.dev/events lists no evenings; the page format changed");
  const evenings = [];
  for (const { slug, text } of rows) {
    const m = text.match(/^(20\d\d)\.(\d\d)\.(\d\d) (?:at \/ )?(.+?)(?: , neighborhood: (.+))?$/);
    if (!m) throw new Error(`allthings.dev/events: cannot parse "${text}"`);
    const [, y, mo, d, name, hood] = m;
    const url = `https://allthings.dev${slug}`;
    const page = await (await get(url)).text();
    const went = page.match(/(\d[\d,]*) went/)?.[1];
    evenings.push({
      date: `${y}-${mo}-${d}`,
      name: name.trim(),
      hood: (hood ?? "").trim(),
      url,
      og: page.match(/property="og:image" content="([^"]+)"/)?.[1]?.replace(/&amp;/g, "&") ?? null,
      photo: page.match(/src="(\/img\/\d+\/jpeg\/[^"]+)"/)?.[1] ?? null,
      went: went ? Number(went.replace(/,/g, "")) : null,
    });
  }
  writeJson("allthings.json", evenings);
}

async function syncLuma() {
  const key = requireEnv("LUMA_API_KEY");
  const events: { name: string; start_at: string; url: string; visibility: string; geo_address_json?: { city?: string; city_state?: string } }[] = [];
  let cursor: string | undefined;
  do {
    const url = `https://public-api.luma.com/v1/calendar/list-events?pagination_limit=100${cursor ? `&pagination_cursor=${cursor}` : ""}`;
    const body = (await (await get(url, { "x-luma-api-key": key })).json()) as { entries: { event: (typeof events)[number] }[]; has_more: boolean; next_cursor?: string };
    events.push(...body.entries.map((e) => e.event));
    cursor = body.has_more ? body.next_cursor : undefined;
  } while (cursor);
  const visible = events.filter((e) => e.visibility === "public");
  const dinners = events.filter((e) => e.visibility !== "public" && /dinner/i.test(e.name));
  writeJson("neon-luma.json", {
    public: visible
      .map((e) => {
        const name = e.name.replace(/ \| \$[\d.]+k Prize Pool$/, "");
        const city = e.geo_address_json?.city ?? e.geo_address_json?.city_state ?? (/london/i.test(name) ? "London" : null);
        return { date: pacificDate(e.start_at), name, city, url: httpsUrl(e.url, "Luma") };
      })
      .sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name)),
    privateCount: events.length - visible.length,
    privateDinnerCount: dinners.length,
    firstDinner: dinners.map((e) => e.start_at.slice(0, 10)).sort()[0] ?? null,
  });
}

type XPost = { id: string; date: string; text: string; views: number; likes: number; reposts: number; quotes: number; replies: number; bookmarks: number; urls: (string | undefined)[] };

async function syncX() {
  const token = requireEnv("X_API_BEARER_TOKEN");
  const auth = { Authorization: `Bearer ${token}` };
  const user = ((await (await get(`https://api.x.com/2/users/by/username/${X_HANDLE}`, auth)).json()) as { data: { id: string } }).data;
  const fetched: XPost[] = [];
  let next: string | undefined;
  do {
    const params = new URLSearchParams({ max_results: "100", exclude: "replies,retweets", "tweet.fields": "created_at,public_metrics,entities,note_tweet" });
    if (next) params.set("pagination_token", next);
    const page = (await (await get(`https://api.x.com/2/users/${user.id}/tweets?${params}`, auth)).json()) as {
      data?: { id: string; created_at: string; text: string; note_tweet?: { text: string }; public_metrics: Record<string, number | undefined>; entities?: { urls?: { expanded_url?: string }[] } }[];
      meta?: { next_token?: string };
    };
    for (const t of page.data ?? []) {
      const m = t.public_metrics;
      fetched.push({
        id: t.id,
        date: pacificDate(t.created_at),
        text: t.note_tweet?.text ?? t.text,
        views: metric(m, "impression_count", t.id),
        likes: metric(m, "like_count", t.id),
        reposts: metric(m, "retweet_count", t.id),
        quotes: metric(m, "quote_count", t.id),
        replies: metric(m, "reply_count", t.id),
        bookmarks: metric(m, "bookmark_count", t.id),
        urls: (t.entities?.urls ?? []).map((u) => u.expanded_url),
      });
    }
    next = page.meta?.next_token;
  } while (next);
  // The timeline only reaches back so far, so posts that aged out keep their last known metrics.
  const known = new Map(readJson<XPost[]>("x-posts.json").map((p) => [p.id, p]));
  for (const p of fetched) known.set(p.id, p);
  const all = [...known.values()].sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));
  writeJson("x-posts.json", all);

  const bangers = readJson<{ id: string; views: number }[]>("x-bangers.json");
  const updated = bangers.map((b) => ({ ...b, views: known.get(b.id)?.views ?? b.views }));
  writeJson("x-bangers.json", updated);

  const reviewed = new Set([...bangers.map((b) => b.id), ...readJson<string[]>("x-reviewed.json")]);
  return all.filter((p) => p.views > X_MIN_VIEWS && !reviewed.has(p.id)).map(({ id, date, text, views }) => ({ id, date, views, url: `https://x.com/${X_HANDLE}/status/${id}`, text }));
}

async function playlistCandidates() {
  const html = await (await get(`https://www.youtube.com/playlist?list=${PLAYLIST}`, { "Accept-Language": "en-US", Cookie: "CONSENT=YES+1" })).text();
  const ids = [...new Set([...html.matchAll(/"videoId":"([\w-]{11})"/g)].map((m) => m[1]))];
  if (!ids.length) throw new Error("The talks playlist page lists no videos; the page format changed");
  const listed = new Set(talks.map((t) => t.youtubeId).filter(Boolean));
  const reviewed = new Set(readJson<string[]>("talks-reviewed.json"));
  return ids.filter((id) => !listed.has(id) && !reviewed.has(id)).map((id) => ({ id, url: `https://www.youtube.com/watch?v=${id}` }));
}

const failures: string[] = [];
async function step<T>(name: string, run: () => Promise<T>): Promise<T | undefined> {
  try {
    return await run();
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    return undefined;
  }
}

await step("stats", syncStats);
await step("neon-posts", syncNeonPosts);
await step("allthings", syncAllthings);
await step("luma", syncLuma);
const tweets = await step("x", syncX);
const videos = await step("playlist", playlistCandidates);
// A failed source keeps its previous candidates rather than dropping them.
const previous = readJson<{ tweets: unknown[]; videos: unknown[] }>("candidates.json");
writeJson("candidates.json", { tweets: tweets ?? previous.tweets, videos: videos ?? previous.videos });
console.log(`sync: ${(tweets ?? previous.tweets).length} tweet candidates, ${(videos ?? previous.videos).length} talk video candidates`);
if (failures.length) {
  for (const f of failures) console.error(`sync failed: ${f}`);
  process.exit(1);
}
if (!changed) console.log("sync: no changes");
