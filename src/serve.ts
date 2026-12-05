import { join, normalize, extname } from "node:path";

const DIST = join(import.meta.dirname, "..", "dist");
const PORT = Number(process.env.PORT ?? 4710);

// Same rule as vercel.json: any request that names text/markdown gets Markdown.
function wantsMarkdown(accept: string | null) {
  return Boolean(accept?.includes("text/markdown"));
}

const BROWSER = /\b(Chrome|CriOS|Firefox|FxiOS|Safari|Edg)\//;
const AUTOMATED = /bot|crawl|spider|slurp|headless|curl|wget|python|node-fetch|undici|axios|go-http|java\/|okhttp|gpt|openai|oai-|claude|anthropic|perplexity|cohere|bytespider|facebookexternalhit/i;

// A person in Chrome, Safari, Firefox or Edge loading the URL as a page. Everyone else gets raw Markdown.
function isBrowserNavigation(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  const accept = req.headers.get("accept") ?? "";
  return BROWSER.test(ua) && !AUTOMATED.test(ua) && accept.includes("text/html");
}

function mdPathFor(pagePath: string) {
  return pagePath === "/" ? "/index.md" : `${pagePath}.md`;
}

async function notFound() {
  return new Response(Bun.file(join(DIST, "404.html")), { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function file(path: string, headers: Record<string, string> = {}) {
  const f = Bun.file(join(DIST, path));
  if (!(await f.exists())) return null;
  const type = extname(path) === ".md" ? "text/markdown; charset=utf-8" : f.type;
  return new Response(f, { headers: { "Content-Type": type, "Cache-Control": "no-cache", ...headers } });
}

Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",
  async fetch(req) {
    const url = new URL(req.url);
    const path = normalize(decodeURIComponent(url.pathname));
    if (path.includes("..")) return new Response("Bad request", { status: 400 });

    if (path !== "/" && path.endsWith("/")) {
      return Response.redirect(`${url.origin}${path.slice(0, -1)}${url.search}`, 308);
    }

    // Production serves post images through Vercel's optimizer; locally, hand back the original file.
    if (path === "/_vercel/image") {
      const original = url.searchParams.get("url");
      return original?.startsWith("/") && !original.startsWith("//")
        ? Response.redirect(`${url.origin}${original}`, 302)
        : new Response("Bad request", { status: 400 });
    }

    if (extname(path) === ".md") {
      const vary = { Vary: "Accept, User-Agent" };
      if (isBrowserNavigation(req)) {
        const view = await file(`/_md${path.slice(0, -3)}.html`, vary);
        if (view) return view;
      }
      return (await file(path, vary)) ?? notFound();
    }

    if (extname(path)) {
      return (await file(path)) ?? notFound();
    }

    const md = mdPathFor(path);
    const vary = { Vary: "Accept" };
    if (wantsMarkdown(req.headers.get("accept"))) {
      const res = await file(md, vary);
      if (res) return res;
    }
    const html = await file(path === "/" ? "/index.html" : `${path}/index.html`, {
      ...vary,
      Link: `<${md}>; rel="alternate"; type="text/markdown"`,
    });
    return html ?? notFound();
  },
});

console.log(`Serving ${DIST} on http://127.0.0.1:${PORT}`);
