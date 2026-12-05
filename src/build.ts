import { mkdirSync, rmSync, writeFileSync, copyFileSync, cpSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseHTML } from "linkedom";
import { pageToMarkdown, renderMarkdownSource } from "./markdown.js";
import { loadPosts, type Post } from "./posts.ts";
import {
  site,
  projectGroups,
  buildLog,
  featuredPostSlug,
  logKinds,
  hostedEvents,
  talks,
  talkImage,
  allthingsEvenings,
  neonLuma,
  type Project,
  type LogEntry,
  type EventItem,
  type Photo,
  type Talk,
} from "./content.ts";

const SRC = import.meta.dirname;
const ROOT = join(SRC, "..");
const DIST = join(ROOT, "dist");

const posts = await loadPosts();
const log = buildLog(posts);
const featuredPost = posts.find((p) => p.slug === featuredPostSlug);
if (!featuredPost) throw new Error(`Featured post ${featuredPostSlug} is not in contents/articles`);

const nav = [
  { label: "Blog", href: "/blog" },
  { label: "Projects", href: "/projects" },
  { label: "Talks", href: "/talks" },
  { label: "Events", href: "/events" },
  { label: "Log", href: "/log" },
  { label: "About", href: "/about" },
];

function esc(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inline(text: string) {
  return esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");
}

function compact(n: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function longDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}


function prodPath(path: string) {
  return path === "/" ? "/" : path.replace(/\/$/, "");
}

function mdPath(path: string) {
  return path === "/" ? "/index.md" : `${prodPath(path)}.md`;
}

function postHref(post: Post) {
  return `/blog/${post.slug}`;
}

const asOf = longDate(site.statsAsOf);

// Changes every build so browsers never pair new HTML with a stale stylesheet or script.
const BUILD = Date.now().toString(36);

// The loader's SDK version and options are set on the DSN key in Sentry's project settings.
const SENTRY_LOADER = "https://js.sentry-cdn.com/020aa2228a95a91776db532a05b75c55.min.js";
// Only Vercel builds report to Sentry, so local and factory builds stay out of the error feed.
const sentryEnvironment = process.env.VERCEL_ENV;
const sentry = sentryEnvironment
  ? `<script>window.sentryOnLoad = function () { Sentry.init({ environment: ${JSON.stringify(sentryEnvironment)} }); };</script>
  <script src="${SENTRY_LOADER}" crossorigin="anonymous"></script>`
  : "";

type Page = {
  path: string;
  title: string;
  description: string;
  current?: string;
  body: string;
  article?: { date: string; tags: string[] };
  image?: string;
  scripts?: string[];
  inLlmsPages?: boolean;
};

type Shell = {
  path: string;
  title: string;
  description: string;
  current?: string;
  head: string;
  main: string;
  scripts: string[];
  markdownLink?: string;
  isHome?: boolean;
};

function shell(s: Shell) {
  const navItems = nav
    .map((item) => {
      const current = s.current && prodPath(s.current) === item.href ? ' aria-current="page"' : "";
      return `<li><a href="${item.href}"${current}>${item.label}</a></li>`;
    })
    .join("");
  const links = [...site.links, ...(s.markdownLink ? [{ label: "Markdown", href: s.markdownLink }] : [])];
  const footerLinks = links.map((l) => `<li><a href="${l.href}">${l.label}</a></li>`).join("");
  const scripts = s.scripts.map((src) => `<script type="module" src="${src}?v=${BUILD}"></script>`).join("\n  ");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${sentry}
  <title>${esc(s.title)}</title>
  <meta name="description" content="${esc(s.description)}">
  <meta name="author" content="${site.name}">
  ${s.path === "/404" ? "" : `<link rel="canonical" href="${site.url}${prodPath(s.path)}">`}
  <link rel="alternate" type="application/rss+xml" title="${site.name}'s blog" href="/blog/rss.xml">
  ${s.head}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css?v=${BUILD}">
</head>
<body>
  <a class="skip" href="#content">Skip to content</a>
  <header class="site-header">
    <div class="inner">
      <a class="site-name" href="/"${s.isHome ? ' aria-current="page"' : ""}>${site.name}</a>
      <nav class="site-nav" aria-label="Main"><ul>${navItems}</ul></nav>
    </div>
  </header>

  <main id="content">
${s.main}
  </main>

  <footer class="site-footer">
    <ul>${footerLinks}</ul>
    <p>${site.location}</p>
  </footer>
  ${scripts}
</body>
</html>
`;
}

function layout(page: Page) {
  const canonical = `${site.url}${prodPath(page.path)}`;
  const md = mdPath(page.path);
  const head = [
    `<link rel="alternate" type="text/markdown" href="${md}">`,
    `<meta property="og:title" content="${esc(page.title)}">`,
    `<meta property="og:description" content="${esc(page.description)}">`,
    `<meta property="og:url" content="${canonical}">`,
    `<meta property="og:type" content="${page.article ? "article" : "website"}">`,
    `<meta property="og:image" content="${esc(page.image ?? `${site.url}${site.portrait}`)}">`,
    `<meta name="twitter:card" content="${page.image ? "summary_large_image" : "summary"}">`,
    ...(page.article
      ? [
          `<meta property="article:published_time" content="${page.article.date}">`,
          ...page.article.tags.map((t) => `<meta property="article:tag" content="${esc(t)}">`),
        ]
      : []),
  ].join("\n  ");
  return shell({
    path: page.path,
    title: page.title,
    description: page.description,
    current: page.current,
    head,
    main: `<div class="page">\n${page.body}\n</div>`,
    scripts: page.scripts ?? [],
    markdownLink: md,
    isHome: page.path === "/",
  });
}

// What a browser sees at a .md URL; agents get the raw file from the same URL.
function markdownView(page: Page, markdown: string) {
  const md = mdPath(page.path);
  const tokens = Math.round(markdown.length / 4).toLocaleString("en-US");
  return shell({
    path: page.path,
    title: `${md} · ${site.name}`,
    description: page.description,
    current: page.current,
    head: `<meta name="robots" content="noindex">`,
    main: `<section class="md-view" aria-labelledby="md-file">
  <div class="md-bar">
    <h1 id="md-file" class="file">${md}</h1>
    <span class="tokens">About ${tokens} tokens</span>
    <a class="back" href="${prodPath(page.path)}">View page</a>
    <button type="button" class="copy" data-src="${md}">Copy Markdown</button>
    <span class="sr-only copy-status" role="status"></span>
  </div>
  <pre class="md">${renderMarkdownSource(markdown, site.url)}</pre>
</section>`,
    scripts: ["/md-view.js"],
  });
}

function statHtml(p: Project) {
  if (!p.stat) return "";
  return `<span class="stat" title="As of ${asOf}" data-md-prefix=" (" data-md-suffix=", as of ${site.statsAsOf})"><span class="num">${p.stat.value}</span> <span class="label">${esc(p.stat.label)}</span></span>`;
}

function projectRow(p: Project) {
  const name = p.href ? `<a class="name" href="${p.href}">${esc(p.name)}</a>` : `<span class="name">${esc(p.name)}</span>`;
  const more = p.links?.length
    ? ` <span class="more">${p.links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join(" ")}</span>`
    : "";
  return `<li class="has-thumb">
  ${tile(p.image, "", p.name)}
  ${name}
  <span class="desc" data-md-prefix=": ">${inline(p.description)}${more}</span>
  ${statHtml(p)}
</li>`;
}

// Every image on the site goes through this slanted frame; items without an image get a typographic tile.
function tile(src: string | undefined, alt: string, fallback: string) {
  const body = src
    ? `<img src="${src}" alt="${esc(alt)}" loading="lazy" decoding="async">`
    : `<span class="cover-text">${esc(fallback)}</span>`;
  return `<span class="tile${src ? "" : " cover"}" data-md-skip>${body}</span>`;
}

function dotted(iso: string) {
  return iso.replaceAll("-", ".");
}

function mosaic(photos: Photo[], perRow: number, caption?: string) {
  const rows: Photo[][] = [];
  for (let i = 0; i < photos.length; i += perRow) rows.push(photos.slice(i, i + perRow));
  const body = rows
    .map(
      (row) =>
        `<div class="mosaic-row">${row
          .map(
            (ph) =>
              `<span class="mosaic-item">${tile(ph.src, `allthings evening on ${ph.date}`, "")}<time datetime="${ph.date}">${dotted(ph.date)}</time></span>`,
          )
          .join("")}</div>`,
    )
    .join("");
  return `<figure class="mosaic" data-md-skip>${body}${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
}

type WritingItem = { title: string; href: string; date: string; source: string; image?: string };

function writingCard(w: WritingItem) {
  return `<li class="card">
  ${tile(w.image, "", w.title)}
  <p class="card-meta"><time datetime="${w.date}">${w.date}</time> · ${esc(w.source)}</p>
  <a class="card-title" href="${esc(w.href)}" data-md-prefix=" · ">${inline(w.title)}</a>
</li>`;
}

function talkCard(t: Talk) {
  return `<li class="card">
  ${tile(talkImage(t), "", t.title)}
  <p class="card-meta"><time datetime="${t.date}">${t.date}</time> · ${t.format}${t.minutes ? ` · ${t.minutes} min` : ""}</p>
  <a class="card-title" href="/talks/${t.slug}" data-md-prefix=" · ">${esc(t.title)}</a>
  <p class="card-sub" data-md-prefix=" (" data-md-suffix=")">${esc(t.event)}</p>
</li>`;
}

function talkLinkLabel(url: string) {
  const host = new URL(url).host;
  if (host.includes("gitnation") || host.includes("epicweb")) return "Watch the recording";
  if (host === "github.com") return "Demo code on GitHub";
  if (host === "neon.com") return "Read the blog post";
  return "Event page";
}

type Evening = (typeof allthingsEvenings)[number];

function eveningRow(e: Evening) {
  return `<li>
  <time datetime="${e.date}">${e.date}</time>
  <a class="entry" href="${esc(e.url)}" data-md-prefix=" · ">at/${esc(e.name)}</a>
  <span class="kind" data-md-prefix=" (" data-md-suffix=")">${esc(e.hood)}${e.went ? ` · ${e.went.toLocaleString("en-US")} RSVPs` : ""}</span>
</li>`;
}

type NeonEvent = (typeof neonLuma.public)[number];

function neonEventRow(e: NeonEvent) {
  return `<li>
  <time datetime="${e.date}">${e.date}</time>
  <a class="entry" href="${esc(e.url)}" data-md-prefix=" · ">${esc(e.name)}</a>
  <span class="kind" data-md-prefix=" (" data-md-suffix=")">${esc(e.city ?? "")}</span>
</li>`;
}

function spokeRow(t: Talk) {
  return `<li>
  <a class="name" href="/talks/${t.slug}">${esc(t.event)}</a>
  <span class="desc" data-md-prefix=": ">${esc(t.title)}</span>
  <span class="stat" data-md-prefix=" (" data-md-suffix=")"><time datetime="${t.date}">${t.date}</time></span>
</li>`;
}

function workCard(p: Project) {
  const name = p.href ? `<a href="${p.href}">${esc(p.name)}</a>` : esc(p.name);
  const showFigure = p.stat && p.homeFigure !== false;
  const links = p.links?.length ? p.links : p.href ? [{ label: new URL(p.href).host, href: p.href }] : [];
  const figure = showFigure
    ? `<p class="figure" title="As of ${asOf}" data-md-prefix=" (" data-md-suffix=", as of ${site.statsAsOf})"><span class="num">${p.stat?.value}</span> <span class="label">${esc(p.stat?.label ?? "")}</span></p>`
    : `<p class="figure" data-md-skip><span class="label">${links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join(" ")}</span></p>`;
  return `<li class="work">
  ${tile(p.image, "", p.name)}
  <h3>${name}</h3>
  <p class="desc" data-md-prefix=": ">${inline(p.description)}</p>
  ${figure}
</li>`;
}

function logRow(e: LogEntry) {
  return `<li data-kind="${e.kind}">
  <time datetime="${e.date}">${e.date}</time>
  <a class="entry" href="${esc(e.href)}" data-md-prefix=" · ">${inline(e.title)}</a>
  <span class="kind" data-md-prefix=" (" data-md-suffix=")">${logKinds[e.kind]}${e.views ? ` · ${compact(e.views)} views` : ""}</span>
</li>`;
}

function postRow(p: Post, withExcerpt: boolean) {
  const era = p.date >= "2025-01-01" ? "recent" : "archive";
  const excerpt = withExcerpt && p.description ? `<span class="excerpt" data-md-prefix=": ">${esc(p.description)}</span>` : "";
  return `<li data-era="${era}">
  <time datetime="${p.date}">${p.date}</time>
  <a class="title" href="${postHref(p)}" data-md-prefix=" · ">${esc(p.title)}</a>
  ${excerpt}
</li>`;
}

function eventRow(e: EventItem, { photos = false } = {}) {
  const name = e.href ? `<a class="name" href="${e.href}">${esc(e.name)}</a>` : `<span class="name">${esc(e.name)}</span>`;
  const meta = e.stat
    ? `<span class="stat" data-md-prefix=" (" data-md-suffix=")">${e.stat.map((st) => `<span class="num">${st.value}</span> ${esc(st.label)}`).join(" · ")}</span>`
    : e.date
      ? `<span class="stat" data-md-prefix=" (" data-md-suffix=")"><time datetime="${e.date}">${e.date}</time></span>`
      : "";
  const classes = [e.placeholder && "placeholder", e.image && "has-thumb"].filter(Boolean).join(" ");
  return `<li${classes ? ` class="${classes}"` : ""}${e.placeholder ? " data-md-skip" : ""}>
  ${e.image ? tile(e.image, "", e.name) : ""}
  ${name}
  ${e.description ? `<span class="desc" data-md-prefix=": ">${esc(e.description)}</span>` : ""}
  ${meta}
  ${photos && e.photos ? mosaic(e.photos, 6) : ""}
</li>`;
}

function section(id: string, title: string, inner: string, more?: { label: string; href: string }) {
  const link = more ? `<a class="see-all" href="${more.href}" data-md-skip>${more.label}</a>` : "";
  return `<section class="block" id="${id}" aria-labelledby="${id}-h">
  <h2 id="${id}-h">${title}</h2>
  <div>
${inner}
${link}
  </div>
</section>`;
}

function pageHead(title: string, lede?: string) {
  return `<section class="page-head"><h1>${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ""}</section>`;
}

function groupBlock(id: string, title: string, inner: string, mdSkip = false) {
  return `<section class="group-block" aria-labelledby="${id}"${mdSkip ? " data-md-skip" : ""}><h2 id="${id}">${title}</h2><div>${inner}</div></section>`;
}

function filterBar(label: string, options: { value: string; label: string }[]) {
  const buttons = options
    .map((o, i) => `<button type="button" data-filter="${o.value}" aria-pressed="${i === 0}">${esc(o.label)}</button>`)
    .join("");
  return `<div class="filters" role="group" aria-label="${label}" data-md-skip>${buttons}</div>`;
}

const allProjects = projectGroups.flatMap((g) => g.projects);
const featured = ["add-mcp", "Neon MCP Server", "openimg", "fullstackrecipes"].map((n) => {
  const p = allProjects.find((x) => x.name === n);
  if (!p) throw new Error(`Featured project missing: ${n}`);
  return p;
});

const heroPhotos = [0, 2, 4, 8, 5, 10].map((i) => {
  const ph = hostedEvents[0].photos?.[i];
  if (!ph) throw new Error(`allthings photo ${i} missing`);
  return ph;
});

function logItem(title: string): WritingItem {
  const e = log.find((x) => x.title === title);
  if (!e) throw new Error(`Log entry missing: ${title}`);
  return { title: e.title, href: e.href, date: e.date, source: logKinds[e.kind], image: e.image };
}

const featuredWriting: WritingItem[] = [
  { title: featuredPost.title, href: postHref(featuredPost), date: featuredPost.date, source: "Blog post" },
  logItem("Is MCP good yet?"),
  logItem("The Neon Terraform provider is now official"),
];

const pages: Page[] = [];

pages.push({
  path: "/",
  title: site.name,
  description: site.positioning,
  inLlmsPages: true,
  body: `
<section class="hero">
  <div class="hero-text">
    <h1 class="position"><span class="sr-only">${site.name}: </span>${site.headline}</h1>
    <p class="intro">${inline(site.intro)}</p>
  </div>
  ${mosaic(heroPhotos, 3, `Evenings at <a href="https://allthings.dev">allthings</a>`)}
</section>
${section("work", "Projects", `<ul class="work-grid">${featured.map(workCard).join("")}</ul>`, { label: "All projects", href: "/projects" })}
${section("latest", "Recently", `<ul class="rows log">${log.slice(0, 5).map(logRow).join("")}</ul>`, { label: "Full log", href: "/log" })}
${section("writing", "Writing", `<ul class="card-grid">${featuredWriting.map(writingCard).join("")}</ul>`, { label: `All ${posts.length} posts`, href: "/blog" })}
${section("talks", "Talks", `<ul class="card-grid">${talks.slice(0, 3).map(talkCard).join("")}</ul>`, { label: `All ${talks.length} talks`, href: "/talks" })}
${section("events", "Events", `<ul class="rows">${hostedEvents.map((e) => eventRow(e)).join("")}</ul>`, { label: "All events", href: "/events" })}
`,
});

const postYears = [...new Set(posts.map((p) => p.date.slice(0, 4)))];
pages.push({
  path: "/blog/",
  title: `Blog · ${site.name}`,
  description: "I write about agents, MCP and the web platform.",
  current: "/blog/",
  scripts: ["/filters.js"],
  inLlmsPages: true,
  body: `
${pageHead("Blog", `I write about agents, MCP and the web platform. Older posts are mostly about Remix. My Neon blog posts are in the <a href="/log?filter=neon-post">log</a>.`)}
${filterBar("Filter posts", [
  { value: "all", label: "All" },
  { value: "recent", label: "2025 and later" },
  { value: "archive", label: "Archive" },
])}
<div class="filterable" data-attr="era">
${postYears
  .map((y) =>
    groupBlock(
      `y${y}`,
      y,
      `<ul class="rows posts">${posts
        .filter((p) => p.date.startsWith(y))
        .map((p) => postRow(p, true))
        .join("")}</ul>`,
    ),
  )
  .join("\n")}
</div>
`,
});

pages.push({
  path: "/projects/",
  title: `Projects · ${site.name}`,
  description: "What I work on at Databricks, my side projects and older open source.",
  current: "/projects/",
  inLlmsPages: true,
  body: `
${pageHead("Projects")}
<p class="pending">Download and star counts are from ${asOf}.</p>
${projectGroups
  .map((g, i) => groupBlock(`g${i}`, esc(g.title), `<ul class="rows">${g.projects.map(projectRow).join("")}</ul>`))
  .join("\n")}
`,
});

const logYears = [...new Set(log.map((e) => e.date.slice(0, 4)))];
const kindOrder = (Object.keys(logKinds) as (keyof typeof logKinds)[]).filter((k) => log.some((e) => e.kind === k));
const logDescription = "What I've published lately, including my posts on the Neon blog.";
pages.push({
  path: "/log/",
  title: `Log · ${site.name}`,
  description: logDescription,
  current: "/log/",
  scripts: ["/filters.js"],
  inLlmsPages: true,
  body: `
${pageHead("Log", logDescription)}
${filterBar("Filter log", [{ value: "all", label: "All" }, ...kindOrder.map((k) => ({ value: k, label: logKinds[k] }))])}
<div class="filterable" data-attr="kind">
${logYears
  .map((y) =>
    groupBlock(
      `y${y}`,
      y,
      `<ul class="rows log">${log
        .filter((e) => e.date.startsWith(y))
        .map(logRow)
        .join("")}</ul>`,
    ),
  )
  .join("\n")}
</div>
`,
});

const talkYears = [...new Set(talks.map((t) => t.date.slice(0, 4)))];
pages.push({
  path: "/talks/",
  title: `Talks · ${site.name}`,
  description: "Talks, demos and podcasts, with recordings where they exist.",
  current: "/talks/",
  inLlmsPages: true,
  body: `
${pageHead("Talks", "Talks, demos and podcasts, with recordings where they exist.")}
${talkYears
  .map((y) =>
    groupBlock(`t${y}`, y, `<ul class="card-grid cols-2">${talks.filter((t) => t.date.startsWith(y)).map(talkCard).join("")}</ul>`),
  )
  .join("\n")}
`,
});

talks.forEach((t, i) => {
  const newer = talks[i - 1];
  const older = talks[i + 1];
  const youtube = t.youtubeId ? `https://www.youtube.com/watch?v=${t.youtubeId}` : undefined;
  pages.push({
    path: `/talks/${t.slug}/`,
    title: `${t.title} · ${site.name}`,
    description: t.summary,
    current: "/talks/",
    scripts: ["/talk.js"],
    body: `
<article class="talk">
  <header class="talk-head">
    <h1>${esc(t.title)}</h1>
    <p class="meta"><time datetime="${t.date}">${longDate(t.date)}</time> · ${esc(t.event)} · ${t.format}${t.minutes ? ` · ${t.minutes} min` : ""}</p>
  </header>
  ${
    t.youtubeId
      ? `<div class="player" data-md-skip>
    <button type="button" class="play" data-youtube-id="${t.youtubeId}" aria-label="Play ${esc(t.title)}">
      <img src="${talkImage(t)}" alt="" decoding="async">
      <span class="play-icon" aria-hidden="true"></span>
    </button>
  </div>`
      : talkImage(t)
        ? `<div class="talk-image">${tile(talkImage(t), "", t.title)}</div>`
        : ""
  }
  <p class="lede">${esc(t.summary)}</p>
  ${youtube ? `<p><a href="${youtube}">Watch on YouTube</a></p>` : t.url ? `<p><a href="${t.url}">${talkLinkLabel(t.url)}</a></p>` : ""}
  <nav class="talk-nav" aria-label="More talks" data-md-skip>
    ${newer ? `<a href="/talks/${newer.slug}">Newer: ${esc(newer.title)}</a>` : "<span></span>"}
    ${older ? `<a href="/talks/${older.slug}">Older: ${esc(older.title)}</a>` : ""}
  </nav>
</article>
`,
  });
});

pages.push({
  path: "/events/",
  title: `Events · ${site.name}`,
  description: "Meetups and dinners I host and the events I've spoken at.",
  current: "/events/",
  inLlmsPages: true,
  body: `
${pageHead("Events", "Meetups and dinners I host and the events I've spoken at.")}
${groupBlock("hosted", "Hosted", `<ul class="rows">${hostedEvents.map((e) => eventRow(e, { photos: true })).join("")}</ul>`)}
${groupBlock("spoke", "Spoke at", `<ul class="rows">${talks.filter((t) => t.format !== "Podcast").map(spokeRow).join("")}</ul>`)}
${groupBlock("allthings-evenings", "allthings evenings", `<ul class="rows log">${allthingsEvenings.map(eveningRow).join("")}</ul>`)}
${groupBlock("neon-events", "Neon events", `<ul class="rows log">${neonLuma.public.map(neonEventRow).join("")}</ul>`)}
`,
});

pages.push({
  path: "/about/",
  title: `About · ${site.name}`,
  description: `${site.name}, ${site.title}. I build apps and developer tools.`,
  current: "/about/",
  inLlmsPages: true,
  body: `
<section class="page-head with-portrait">
  <h1>About</h1>
  <span class="portrait">${tile(site.portrait, site.name, site.name)}</span>
</section>
<div class="prose about">
  <p>I'm a Developer Relations Manager at Databricks and work on Neon. Most of my time goes into the Neon MCP server, the <code>neon</code> CLI, <code>neon.ts</code>, our SDKs and the agent skills that teach coding agents how to build on Neon. I want these tools to work just as well for an agent as for a developer at a terminal.</p>
  <p>On the side, I build developer tools in the open. add-mcp adds MCP servers to your coding agents and fullstackrecipes collects patterns for full-stack AI apps. I also host allthings with Erik, evenings for people who build software in San Francisco.</p>
  <p>Before I got into agents, I spent years with React and Remix. I wrote <a href="https://a.co/d/bw1rQU1">Full Stack Web Development with Remix</a> for Packt and built openimg for image optimization. Those posts are in the <a href="/blog?filter=archive">blog archive</a>.</p>
</div>
`,
});

posts.forEach((post, i) => {
  const newer = posts[i - 1];
  const older = posts[i + 1];
  const tags = post.categories.join(", ");
  pages.push({
    path: `/blog/${post.slug}/`,
    title: `${post.title} · ${site.name}`,
    description: post.description,
    current: "/blog/",
    article: { date: post.date, tags: post.categories },
    image: post.image,
    body: `
<article class="post">
  <header>
    <h1>${esc(post.title)}</h1>
    <p class="meta"><time datetime="${post.date}">${longDate(post.date)}</time>${tags ? ` · ${esc(tags)}` : ""}</p>
    <p class="lede">${esc(post.description)}</p>
  </header>
  <div class="prose">
${post.html}
  </div>
  <footer class="post-footer" data-md-skip>
    <p>${older ? `Previous post: <a href="${postHref(older)}">${esc(older.title)}</a>. ` : ""}${newer ? `Next post: <a href="${postHref(newer)}">${esc(newer.title)}</a>. ` : ""}If you want more, follow me on <a href="https://x.com/andrelandgraf">X</a> or subscribe via <a href="/blog/rss.xml">RSS</a>.</p>
  </footer>
</article>
`,
  });
});

function postUrl(p: Post) {
  return `${site.url}/blog/${p.slug}`;
}

function rss() {
  const items = posts
    .map(
      (p) =>
        `<item><title>${esc(p.title)}</title><link>${postUrl(p)}</link><guid>${postUrl(p)}</guid><pubDate>${new Date(`${p.date}T12:00:00Z`).toUTCString()}</pubDate>${p.description ? `<description>${esc(p.description)}</description>` : ""}</item>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${site.name}</title><link>${site.url}/blog</link><atom:link href="${site.url}/blog/rss.xml" rel="self" type="application/rss+xml"/><description>${esc(site.positioning)}</description>${items}</channel></rss>
`;
}

function llmsTxt() {
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.positioning}`,
    "",
    "Every page is available as Markdown: append `.md` to its URL or request it with `Accept: text/markdown`.",
    "",
    "## Pages",
    "",
    ...pages.filter((p) => p.inLlmsPages).map((p) => `- [${p.title}](${site.url}${mdPath(p.path)}): ${p.description}`),
    "",
    "## Talks",
    "",
    ...talks.map((t) => `- [${t.title}](${site.url}/talks/${t.slug}.md) (${t.event}, ${t.date})`),
    "",
    "## Posts",
    "",
    ...posts.map((p) => `- [${p.title}](${postUrl(p)}.md) (${p.date})`),
  ];
  return `${lines.join("\n")}\n`;
}

function write(path: string, contents: string) {
  const file = join(DIST, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

rmSync(DIST, { recursive: true, force: true });
for (const page of pages) {
  const html = layout(page);
  const markdown = pageToMarkdown(parseHTML(html).document, site.url);
  write(join(page.path, "index.html"), html);
  write(mdPath(page.path), markdown);
  write(join("_md", `${mdPath(page.path).slice(0, -3)}.html`), markdownView(page, markdown));
}
write(
  "404.html",
  shell({
    path: "/404",
    title: `Not found · ${site.name}`,
    description: "This page does not exist.",
    head: `<meta name="robots" content="noindex">`,
    main: `<section class="page-head"><h1>Not found</h1><p class="lede">This page doesn't exist. Try the <a href="/blog">blog</a>, the <a href="/talks">talks</a>, or the <a href="/">home page</a>.</p></section>`,
    scripts: [],
  }),
);
write("blog/rss.xml", rss());
write("llms.txt", llmsTxt());
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${site.url}${prodPath(p.path)}</loc></url>`).join("")}</urlset>
`,
);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /_md/\nSitemap: ${site.url}/sitemap.xml\n`);
for (const asset of ["styles.css", "md-view.js", "filters.js", "talk.js"]) copyFileSync(join(SRC, asset), join(DIST, asset));
cpSync(join(ROOT, "public"), DIST, { recursive: true });
console.log(`Built ${pages.length} pages into ${DIST}`);
