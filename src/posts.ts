import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Markdoc, { Tag, type Config, type Node, type RenderableTreeNode } from "@markdoc/markdoc";
import yaml from "js-yaml";
import { createHighlighter } from "shiki";

export type Post = {
  slug: string;
  date: string;
  title: string;
  description: string;
  categories: string[];
  // Absolute URL for og:image, from the frontmatter imageUrl.
  image?: string;
  html: string;
};

const ROOT = join(import.meta.dirname, "..");
const ARTICLES = join(ROOT, "contents", "articles");
const SITE = "https://andrelandgraf.dev";

// The Markdoc tutorial posts show these tags as example text, so they stay unrendered there.
const LITERAL_TAGS = new Set(["callout"]);

const LANGS = ["ts", "tsx", "typescript", "js", "jsx", "javascript", "json", "bash", "sh", "shell", "html", "css", "sql", "yaml", "toml", "hcl", "diff", "markdown", "md", "xml", "text"];

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function textOf(node: Node): string {
  if (node.type === "text") return String(node.attributes.content ?? "");
  if (node.type === "code") return String(node.attributes.content ?? "");
  return node.children.map(textOf).join("");
}

// The old site served post images through its own /img?src=… endpoint, which resolved paths from the site root.
function localPath(src: string, file: string) {
  const path = src.startsWith("/img?src=") ? decodeURIComponent(src.slice("/img?src=".length)).split("?")[0] : src;
  if (/^https?:\/\//.test(path)) return undefined;
  const rooted = path.startsWith("/") ? path : `/${path}`;
  if (!existsSync(join(ROOT, "public", rooted))) throw new Error(`${file}: image ${src} has no file at public${rooted}`);
  return rooted;
}

// Vercel's optimizer replaces the old /img endpoint for every local image.
function imageUrl(src: string, file: string) {
  const path = localPath(src, file);
  return path ? `/_vercel/image?url=${encodeURIComponent(path)}&w=1200&q=75` : src;
}

function ogImage(imageUrlField: unknown, file: string) {
  if (typeof imageUrlField !== "string") return undefined;
  if (!imageUrlField.startsWith(SITE)) return imageUrlField;
  const path = localPath(imageUrlField.slice(SITE.length), file);
  return path ? `${SITE}${path}` : imageUrlField;
}

function frontmatter(ast: Node, file: string) {
  const raw = ast.attributes.frontmatter;
  if (typeof raw !== "string") throw new Error(`${file}: missing frontmatter`);
  const data = yaml.load(raw);
  if (!data || typeof data !== "object") throw new Error(`${file}: frontmatter is not a mapping`);
  const { title, description, date, categories, imageUrl: imageUrlField } = data as Record<string, unknown>;
  if (typeof title !== "string" || typeof description !== "string") throw new Error(`${file}: frontmatter needs title and description`);
  const iso = date instanceof Date ? date.toISOString().slice(0, 10) : String(date ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error(`${file}: frontmatter date "${iso}" is not YYYY-MM-DD`);
  return { title, description, date: iso, categories: Array.isArray(categories) ? categories.map(String) : [], image: ogImage(imageUrlField, file) };
}

export async function loadPosts(): Promise<Post[]> {
  const highlighter = await createHighlighter({ themes: ["github-light", "github-dark"], langs: LANGS });
  const files = readdirSync(ARTICLES).filter((f) => f.endsWith(".md"));
  const posts = files.map((file) => {
    const source = readFileSync(join(ARTICLES, file), "utf8");
    const ast = Markdoc.parse(source);
    const meta = frontmatter(ast, file);
    const fences: string[] = [];
    const config: Config = {
      nodes: {
        heading: {
          ...Markdoc.nodes.heading,
          transform(node, cfg) {
            const level = Number(node.attributes.level);
            return new Tag(`h${level}`, { id: slugify(textOf(node)) }, node.transformChildren(cfg));
          },
        },
        fence: {
          ...Markdoc.nodes.fence,
          transform(node) {
            const content = String(node.attributes.content ?? "");
            const language = String(node.attributes.language ?? "text");
            const lang = LANGS.includes(language) ? language : "text";
            const html = highlighter
              .codeToHtml(content.replace(/\n$/, ""), { lang, themes: { light: "github-light", dark: "github-dark" }, defaultColor: false })
              .replace("<pre ", `<pre data-lang="${language}" `);
            fences.push(html);
            return new Tag("div", { "data-fence": String(fences.length - 1) });
          },
        },
        image: {
          ...Markdoc.nodes.image,
          transform(node) {
            const src = String(node.attributes.src ?? "");
            return new Tag("img", { src: imageUrl(src, file), alt: String(node.attributes.alt ?? ""), loading: "lazy", decoding: "async" });
          },
        },
        td: {
          ...Markdoc.nodes.td,
          attributes: { ...Markdoc.nodes.td.attributes, color: { type: String } },
          transform(node, cfg) {
            const color = node.attributes.color;
            return new Tag("td", color ? { class: `cell-${color}` } : {}, node.transformChildren(cfg));
          },
        },
        item: {
          ...Markdoc.nodes.item,
          attributes: { ...Markdoc.nodes.item.attributes, color: { type: String } },
          transform(node, cfg) {
            const color = node.attributes.color;
            return new Tag("li", color ? { class: `cell-${color}` } : {}, node.transformChildren(cfg));
          },
        },
      },
      tags: {
        tweet: {
          attributes: { url: { type: String, required: true } },
          transform(node) {
            const url = String(node.attributes.url).replace("twitter.com", "x.com");
            return new Tag("p", { class: "embed" }, [new Tag("a", { href: url }, ["View the post on X"])]);
          },
        },
        statement: {
          transform(node, cfg) {
            return new Tag("div", { class: "statement" }, node.transformChildren(cfg));
          },
        },
        quote: {
          attributes: { author: { type: String, required: true } },
          transform(node, cfg) {
            const children: RenderableTreeNode[] = node.transformChildren(cfg);
            return new Tag("blockquote", {}, [...children, new Tag("p", { class: "cite" }, [`${String(node.attributes.author)}`])]);
          },
        },
      },
    };
    const errors = Markdoc.validate(ast, config).filter(
      (e) => (e.error.level === "critical" || e.error.level === "error") && !(e.error.id === "tag-undefined" && LITERAL_TAGS.has(e.error.message.replace(/^Undefined tag: '(.+)'$/, "$1"))),
    );
    if (errors.length) throw new Error(`${file}: ${errors.map((e) => e.error.message).join("; ")}`);
    const rendered = Markdoc.renderers.html(Markdoc.transform(ast, config));
    const html = rendered
      .replace(/^<article>|<\/article>$/g, "")
      .replace(/<div data-fence="(\d+)"><\/div>/g, (_, i: string) => {
        const fence = fences[Number(i)];
        if (fence === undefined) throw new Error(`${file}: code block ${i} was not rendered`);
        return fence;
      });
    return { slug: file.replace(/\.md$/, ""), ...meta, html };
  });
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}
