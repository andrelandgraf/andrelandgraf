# Contributing

The site is static HTML built by a Bun script and served by Vercel.

```bash
bun install
bun run dev        # build into dist/ and serve it on http://127.0.0.1:4710
bun run build      # build only
bun run typecheck
bun run sync       # refresh contents/data/*.json (needs X_API_BEARER_TOKEN and LUMA_API_KEY in .env.local)
```

## Layout

| Path | What |
|---|---|
| `contents/articles/*.md` | Blog posts in Markdoc. The file name is the URL slug. |
| `contents/data/*.json` | Data the pages list: stats, Neon blog posts, allthings evenings, Neon Luma events, X posts. `bun run sync` rewrites it. |
| `src/content.ts` | Hand-curated content: bio, projects, talks, hosted events, and which X posts make the log. |
| `src/build.ts` | Renders every page to `dist/`, plus its Markdown (`<page>.md`), the browser view of that Markdown (`dist/_md/`), RSS, `llms.txt`, and the sitemap. |
| `src/posts.ts` | Markdoc and Shiki rendering for the posts. |
| `src/markdown.js` | Converts a rendered page to the Markdown agents get. |
| `src/serve.ts` | Local server that mirrors the routing in `vercel.json`. |
| `public/` | Static files copied into `dist/` as is, including post images. |
| `vercel.json` | Routing: `.md` URLs show a page to browsers and raw Markdown to everyone else, `Accept: text/markdown` returns a page's Markdown, and post images go through Vercel's image optimizer. |

## Data and curation

`bun run sync` refreshes the data files and writes `contents/data/candidates.json`: X posts over 2,000 views that nobody has reviewed and videos in the talks playlist that are not on the site. Each candidate is either added (an X post to `x-bangers.json` with a title, a talk to `talks` in `src/content.ts`) or recorded as skipped (`x-reviewed.json`, `talks-reviewed.json`), so it is never offered twice. Aileen's `andrelandgraf` factory runs this daily.

## Deploys

Vercel deploys `main` to production through its Git integration and every PR to a preview.
