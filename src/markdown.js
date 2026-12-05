const TEXT = 3;
const ELEMENT = 1;

export function pageToMarkdown(document, origin) {
  const root = document.querySelector(".page");
  if (!root) throw new Error("pageToMarkdown: .page not found");
  const out = [frontmatter(document, origin)];
  blocks(root, out, origin);
  return `${out.join("\n\n")}\n`;
}

// Site pages are canonical without a trailing slash, matching the URLs the blog has always used.
function absolute(href, origin) {
  const url = new URL(href, origin);
  if (url.origin === new URL(origin).origin && url.pathname !== "/" && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.slice(0, -1);
  }
  return url.href;
}

function inline(node, origin) {
  if (node.nodeType === TEXT) {
    const next = node.nextSibling;
    if (!node.textContent.trim() && next?.getAttribute?.("data-md-prefix")) return "";
    return node.textContent.replace(/\s+/g, " ");
  }
  if (node.nodeType !== ELEMENT || node.hasAttribute("data-md-skip")) return "";
  const tag = node.tagName.toLowerCase();
  const inner = () => Array.from(node.childNodes, (c) => inline(c, origin)).join("");
  let text;
  if (tag === "a") text = `[${inner().trim()}](${absolute(node.getAttribute("href"), origin)})`;
  else if (tag === "code") text = `\`${node.textContent}\``;
  else if (tag === "strong" || tag === "b") text = `**${inner().trim()}**`;
  else if (tag === "em" || tag === "i") text = `_${inner().trim()}_`;
  else if (tag === "time") text = node.getAttribute("datetime") || inner();
  else if (tag === "img") {
    const src = node.getAttribute("src") ?? "";
    const original = src.startsWith("/_vercel/image?") ? new URLSearchParams(src.split("?")[1]).get("url") ?? src : src;
    text = `![${node.getAttribute("alt") ?? ""}](${absolute(original, origin)})`;
  }
  else if (tag === "br") text = "\n";
  else text = inner();
  return (node.getAttribute("data-md-prefix") ?? "") + text + (node.getAttribute("data-md-suffix") ?? "");
}

function line(el, origin) {
  return inline(el, origin).replace(/[ \t]+/g, " ").trim();
}

function blocks(root, out, origin) {
  for (const el of root.children) {
    if (el.hasAttribute("data-md-skip")) continue;
    const tag = el.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) out.push(`${"#".repeat(Number(tag[1]))} ${line(el, origin)}`);
    else if (tag === "p") out.push(line(el, origin));
    else if (tag === "ul" || tag === "ol") {
      const items = Array.from(el.children).filter((li) => !li.hasAttribute("data-md-skip"));
      if (items.length) {
        out.push(items.map((li, i) => `${tag === "ol" ? `${i + 1}.` : "-"} ${line(li, origin)}`).join("\n"));
      }
    } else if (tag === "pre") {
      out.push(`\`\`\`${el.getAttribute("data-lang") ?? ""}\n${el.textContent.replace(/\n$/, "")}\n\`\`\``);
    } else if (tag === "table") {
      const rows = Array.from(el.querySelectorAll("tr")).map((tr) =>
        Array.from(tr.children, (cell) => line(cell, origin).replace(/\|/g, "\\|")),
      );
      if (rows.length) {
        const width = Math.max(...rows.map((r) => r.length));
        const fmt = (r) => `| ${[...r, ...Array(width - r.length).fill("")].join(" | ")} |`;
        out.push([fmt(rows[0]), `| ${Array(width).fill("---").join(" | ")} |`, ...rows.slice(1).map(fmt)].join("\n"));
      }
    } else if (tag === "img") out.push(line(el, origin));
    else if (tag === "blockquote") out.push(`> ${line(el, origin)}`);
    else blocks(el, out, origin);
  }
}

function frontmatter(document, origin) {
  const meta = (selector) => document.querySelector(selector)?.getAttribute("content");
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute("href");
  const fields = [
    ["title", document.querySelector("title")?.textContent],
    ["description", meta('meta[name="description"]')],
    ["url", canonical ? absolute(canonical, origin) : undefined],
    ["date", meta('meta[property="article:published_time"]')],
    ["author", meta('meta[name="author"]')],
  ];
  const tags = Array.from(document.querySelectorAll('meta[property="article:tag"]'), (m) => m.getAttribute("content"));
  const lines = fields.filter(([, v]) => v).map(([k, v]) => `${k}: ${/[:#'"]/.test(v) ? JSON.stringify(v) : v}`);
  if (tags.length) lines.push(`tags: [${tags.join(", ")}]`);
  return `---\n${lines.join("\n")}\n---`;
}

function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function sameOriginPath(url, origin) {
  return url.startsWith(origin) ? url.slice(origin.length) || "/" : url;
}

function renderInline(text, origin) {
  return text
    .replace(/`([^`]+)`/g, '<span class="c">`$1`</span>')
    .replace(/\*\*([^*]+)\*\*/g, '<span class="p">**</span>$1<span class="p">**</span>')
    .replace(
      /\[([^\]]+)\]\(([^)\s]+)\)/g,
      (_, label, url) =>
        /^(https?:\/\/|\/)/.test(url)
          ? `<span class="p">[</span>${label}<span class="p">](</span><a class="u" href="${sameOriginPath(url, origin)}">${url}</a><span class="p">)</span>`
          : `<span class="p">[</span>${label}<span class="p">](</span>${url}<span class="p">)</span>`,
    );
}

// Renders Markdown source as highlighted source text for people reading the .md URL in a browser.
export function renderMarkdownSource(md, origin) {
  let inFence = false;
  let inFrontmatter = false;
  return md
    .replace(/\n$/, "")
    .split("\n")
    .map((raw, i) => {
      const text = escapeHtml(raw);
      let html;
      let cls = "ln";
      if (i === 0 && raw === "---") {
        inFrontmatter = true;
        html = `<span class="fm">${text}</span>`;
      } else if (inFrontmatter) {
        if (raw === "---") inFrontmatter = false;
        html = `<span class="fm">${text}</span>`;
      } else if (raw.startsWith("```")) {
        inFence = !inFence;
        html = `<span class="p">${text}</span>`;
      } else if (inFence) {
        html = text;
      } else if (/^#{1,6} /.test(text)) {
        const [, hashes, rest] = text.match(/^(#{1,6}) (.*)$/);
        html = `<span class="h">${hashes} ${renderInline(rest, origin)}</span>`;
      } else if (/^(-|\d+\.) /.test(text)) {
        const [, marker, rest] = text.match(/^(-|\d+\.) (.*)$/);
        html = `<span class="p">${marker}</span> ${renderInline(rest, origin)}`;
        cls = "ln li";
      } else {
        html = renderInline(text, origin);
      }
      return `<span class="${cls}">${html || " "}</span>`;
    })
    .join("");
}
