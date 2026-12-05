import neonPosts from "../contents/data/neon-posts.json" with { type: "json" };
import xBangers from "../contents/data/x-bangers.json" with { type: "json" };
import allthingsEvenings from "../contents/data/allthings.json" with { type: "json" };
import neonLuma from "../contents/data/neon-luma.json" with { type: "json" };
import stats from "../contents/data/stats.json" with { type: "json" };

export { allthingsEvenings, neonLuma };

function npmStat(pkg: keyof typeof stats.npm) {
  return { value: stats.npm[pkg].toLocaleString("en-US"), label: "downloads a week" };
}

function githubStat(repo: keyof typeof stats.github) {
  return { value: stats.github[repo].toLocaleString("en-US"), label: "GitHub stars" };
}

export const site = {
  name: "Andre Landgraf",
  url: "https://andrelandgraf.dev",
  title: "Developer Relations Manager at Databricks",
  headline: "I build apps and developer tools.",
  positioning: "I build apps and developer tools and work on Neon at Databricks.",
  intro:
    "I'm a Developer Relations Manager at Databricks and work on Neon's MCP server, CLI and SDKs. On the side I build add-mcp and fullstackrecipes and host allthings, a meetup in San Francisco, with Erik.",
  portrait: "/img/andre.jpg",
  statsAsOf: stats.asOf,
  location: "Mountain View, California",
  links: [
    { label: "GitHub", href: "https://github.com/andrelandgraf" },
    { label: "X", href: "https://x.com/andrelandgraf" },
    { label: "LinkedIn", href: "https://linkedin.com/in/andre-landgraf" },
    { label: "Bluesky", href: "https://bsky.app/profile/andrelandgraf.com" },
    { label: "RSS", href: "/blog/rss.xml" },
  ],
} as const;

export type Project = {
  name: string;
  description: string;
  href?: string;
  links?: { label: string; href: string }[];
  stat?: { value: string; label: string };
  image?: string;
  featured?: boolean;
  homeFigure?: boolean;
  placeholder?: boolean;
};

export type ProjectGroup = { title: string; projects: Project[] };

export const projectGroups: ProjectGroup[] = [
  {
    title: "At Databricks",
    projects: [
      {
        name: "Neon MCP Server",
        description: "Lets agents manage your Neon projects.",
        href: "https://github.com/neondatabase/mcp-server-neon",
        links: [{ label: "mcp.neon.tech", href: "https://mcp.neon.tech" }],
        image: "/img/neon-mcp.jpg",
        featured: true,
      },
      {
        name: "Neon CLI",
        description: "The `neon` command for projects, branches and deploys.",
        href: "https://neon.com/docs/reference/neon-cli",
        image: "/img/neon-cli.jpg",
      },
      { name: "neon.ts", description: "Your Neon setup as code, in one TypeScript file." },
      {
        name: "Neon agent skills",
        description: "Teach coding agents how to build on Neon.",
        href: "https://github.com/neondatabase/agent-skills",
      },
      { name: "Neon SDKs", description: "Our TypeScript SDKs.", href: "https://github.com/neondatabase/neon-pkgs" },
    ],
  },
  {
    title: "Side projects",
    projects: [
      {
        name: "add-mcp",
        description: "Add an MCP server to all your coding agents with one command.",
        href: "https://add-mcp.com",
        links: [{ label: "npm", href: "https://www.npmjs.com/package/add-mcp" }],
        stat: npmStat("add-mcp"),
        image: "/img/add-mcp.jpg",
        featured: true,
      },
      {
        name: "fullstackrecipes",
        description: "Recipes and a shadcn registry for full-stack AI apps.",
        href: "https://fullstackrecipes.com",
        stat: githubStat("andrelandgraf/fullstackrecipes"),
        image: "/img/fullstackrecipes.jpg",
        featured: true,
        homeFigure: false,
      },
      {
        name: "rate-my-pricing",
        description: "Like Lighthouse, but it scores how confusing your pricing page is.",
        href: "https://github.com/andrelandgraf/rate-my-pricing",
        image: "/img/rate-my-pricing.jpg",
      },
      {
        name: "homebrewtales",
        description: "A real-time D&D app for campaigns and game sessions.",
        href: "https://homebrewtales.com",
        image: "/img/homebrewtales.jpg",
      },
    ],
  },
  {
    title: "Older",
    projects: [
      {
        name: "Full Stack Web Development with Remix",
        description: "My book on building React apps with Remix (Packt).",
        href: "https://a.co/d/bw1rQU1",
      },
      {
        name: "openimg",
        description: "Image optimization for the web.",
        href: "https://github.com/andrelandgraf/openimg",
        stat: npmStat("openimg"),
        image: "/img/openimg.jpg",
        featured: true,
      },
      {
        name: "react-datalist-input",
        description: "A React input with a suggestions dropdown.",
        href: "https://github.com/andrelandgraf/react-datalist-input",
        image: "/img/react-datalist-input.jpg",
        stat: githubStat("andrelandgraf/react-datalist-input"),
      },
      {
        name: "react-ssml-dom",
        description: "A React renderer that outputs SSML for voice apps.",
        href: "https://github.com/andrelandgraf/react-ssml-dom",
        image: "/img/react-ssml-dom.jpg",
        stat: githubStat("andrelandgraf/react-ssml-dom"),
      },
    ],
  },
];

export const logKinds = {
  announcement: "Announcement",
  post: "Blog post",
  "neon-post": "Neon blog",
  talk: "Talk",
  video: "Video",
  podcast: "Podcast",
  tweet: "Tweet",
} as const;

export type LogEntry = {
  date: string;
  kind: keyof typeof logKinds;
  title: string;
  href: string;
  image?: string;
  views?: number;
};


// Post bodies come from contents/articles; these get a cover card on the home page.
export const featuredPostSlugs = ["2026-05-20_two-types-of-agents", "2025-07-09_sensible-use-of-mcp-today"];

export type Photo = { src: string; date: string };

export type EventItem = {
  name: string;
  description?: string;
  href?: string;
  date?: string;
  image?: string;
  photos?: Photo[];
  stat?: { value: string; label: string }[];
  placeholder?: boolean;
};

const allthingsDates = [
  "2026-09-30", "2026-04-29", "2026-03-31", "2026-02-24", "2026-01-20", "2025-11-04",
  "2025-10-21", "2025-09-30", "2025-09-23", "2025-07-23", "2025-06-02", "2025-05-28",
];

export const allthingsPhotos: Photo[] = allthingsDates.map((date, i) => ({ src: `/img/atw-${i + 1}.jpg`, date }));

export const hostedEvents: EventItem[] = [
  {
    name: "allthings",
    description: "Evenings for people who build software, in the neighborhoods of San Francisco. I host them with Erik.",
    href: "https://allthings.dev",
    photos: allthingsPhotos,
    stat: [
      { value: "35", label: "evenings" },
      { value: "6,929", label: "RSVPs" },
    ],
  },
  {
    name: "AI Infra & Agent Founder Dinners",
    description: "Small dinners for founders building AI infra and agents.",
    stat: [{ value: String(neonLuma.privateDinnerCount), label: "dinners since 2025" }],
  },
  { name: "Build Personal Agents Hack", description: "250 hackers and $280k in prizes.", href: "https://luma.com/build-agents", date: "2026-10-04", image: "/img/build-agents.jpg" },
];


export const talkFormats = ["Talk", "Lightning talk", "Livestream", "Conversation", "Video", "Demo", "Podcast"] as const;

export type Talk = {
  slug: string;
  title: string;
  event: string;
  date: string;
  format: (typeof talkFormats)[number];
  summary: string;
  youtubeId?: string;
  url?: string;
  image?: string;
  minutes?: number;
};

// Sources: the "My talks" YouTube playlist, allthings.dev/people/andre-landgraf, and event pages.
export const talks: Talk[] = ([
  {
    slug: "2026-11-19-gathering-agent-feedback-with-mcp",
    title: "Gathering agent feedback with MCP",
    event: "MCP's 2nd birthday party, San Francisco",
    date: "2026-11-19",
    format: "Lightning talk",
    summary: "How we collect feedback from agents through the Neon MCP server.",
    url: "https://luma.com/1ux794v1",
  },
  {
    slug: "2026-10-28-make-your-postgres-agent-ready",
    title: "Make your Postgres agent-ready",
    event: "GitHub Universe 2026",
    date: "2026-10-28",
    format: "Talk",
    summary: "What it takes for coding agents to work well with your Postgres database.",
    url: "https://github.com/andrelandgraf/agent-ready-postgres",
  },
  {
    slug: "2026-09-11-claimable-neon-databases",
    title: "Neon is agent ready with new claimable databases",
    event: "WorkOS",
    date: "2026-09-11",
    format: "Demo",
    summary: "A demo of Claimable Neon with Michael Chan: agents find neon.com/auth.md, provision a database without an account and hand it to a human to claim.",
    youtubeId: "ONo2dh7Ifs0",
  },
  {
    slug: "2026-06-26-operational-systems-on-databricks",
    title: "Building operational systems on Databricks",
    event: "Havens Consulting",
    date: "2026-06-26",
    format: "Livestream",
    summary: "Databricks Apps, Lakebase and sync tables for building operational systems and agents on top of the lakehouse, plus vibe coding an app from scratch.",
    youtubeId: "gqHAGtjE1l8",
    minutes: 91,
  },
  {
    slug: "2026-06-make-your-agents-love-databricks",
    title: "How to vibe code successfully: make your agents love Databricks",
    event: "Data + AI Summit 2026",
    date: "2026-06-15",
    format: "Talk",
    summary: "Agent experience for building Databricks Apps and agents: agent skills, MCP, reference codebases and AppKit, and how they compose.",
    youtubeId: "ekeq1yuV5Lo",
    minutes: 20,
  },
  {
    slug: "2026-06-15-lakebase-operational-foundation-for-ai-agents",
    title: "Lakebase: building the operational foundation for AI agents",
    event: "Data + AI Summit 2026",
    date: "2026-06-15",
    format: "Talk",
    summary: "With Jason Pohl: how separating storage and compute gives Lakebase instant branching, sub-second creation and autoscaling for agents.",
  },
  {
    slug: "2026-04-30-neon-database-workflows-for-ai-agents",
    title: "How Neon powers database workflows for AI agents",
    event: "Stripe Developers",
    date: "2026-04-30",
    format: "Conversation",
    summary: "With Rodney Sherwin Shibu and Anna Spysz on why branching, autoscaling and instant provisioning fit agent workflows, shown with the Stripe Projects CLI.",
    youtubeId: "24cuaxwWwvo",
    minutes: 12,
  },
  {
    slug: "2026-03-26-composing-agent-experiences",
    title: "Composing agent experiences",
    event: "Resend DevTools meetup at YC",
    date: "2026-03-26",
    format: "Talk",
    summary: "What it takes to build a good agent experience for a developer tool: AGENTS.md files, agent skills, MCP servers, llms.txt and plugins.",
    youtubeId: "JWuxNEsDt9M",
    minutes: 19,
  },
  {
    slug: "2025-10-21-build-your-own-codegen-platform",
    title: "Build your own codegen platform",
    event: "allthings/ship ai",
    date: "2025-10-21",
    format: "Talk",
    summary: "The night before Next.js Conf: how a codegen platform like app.build provisions apps and databases for agents.",
    url: "https://allthings.dev/ship-ai",
    image: "/img/talks/at-ship-ai.jpg",
  },
  {
    slug: "2025-08-12-sensible-use-of-mcp-in-production",
    title: "Sensible use of MCP in production",
    event: "Descope Global MCP Hackathon launch party",
    date: "2025-08-12",
    format: "Talk",
    summary: "Instruction drift, context poisoning and prompt injection, demoed live against the Neon MCP server, and how to run MCP safely in production.",
    youtubeId: "6NaMgzDk2mQ",
    minutes: 28,
  },
  {
    slug: "2025-07-29-generate-laravel-apps-from-a-prompt",
    title: "Generate Laravel apps from a prompt",
    event: "Laracon US 2025",
    date: "2025-07-29",
    format: "Demo",
    summary: "An on-stage demo of app.build's new Laravel template, which generates a tested Laravel app from a prompt.",
    url: "https://neon.com/blog/generate-laravel-apps-from-a-prompt",
  },
  {
    slug: "2025-06-17-your-frontends-best-friend",
    title: "Your frontend's best friend: how to ship fast in 2025",
    event: "React Summit 2025",
    date: "2025-06-17",
    format: "Talk",
    summary: "Iteration velocity, backend for frontend and serving both your web app and LLM apps over MCP from one full stack architecture.",
    url: "https://gitnation.com/contents/your-frontends-best-friend-how-to-ship-fast-in-2025",
    image: "/img/talks/react-summit-2025.jpg",
  },
  {
    slug: "2025-05-14-let-agents-handle-your-databases",
    title: "Stop managing databases manually, let agents handle it",
    event: "MCP Night by WorkOS",
    date: "2025-05-14",
    format: "Talk",
    summary: "Letting agents manage Neon databases through MCP.",
    youtubeId: "BbZODK1sLp4",
  },
  {
    slug: "2025-05-05-handling-stripe-events-the-right-way",
    title: "Handling Stripe events the right way",
    event: "Stripe Sessions pre-meetup at Mux",
    date: "2025-05-05",
    format: "Talk",
    summary: "Lessons from a pilates studio course site to a modern SaaS starter kit on Neon, Next.js, Stripe and Stack Auth.",
    url: "https://luma.com/atkul21b",
  },
  {
    slug: "2025-03-26-epic-image-optimization",
    title: "Epic image optimization",
    event: "Epic Web Conf 2025",
    date: "2025-03-26",
    format: "Talk",
    summary: "My image optimization journey and what I learned building openimg.",
    url: "https://www.epicweb.dev/talks/epic-image-optimization",
    image: "/img/talks/epic-web-2025.jpg",
  },
  {
    slug: "2025-03-19-build-your-own-image-optimizer",
    title: "Build your own image optimizer",
    event: "allthings/web at Convex",
    date: "2025-03-19",
    format: "Talk",
    summary: "Live coding an image optimization pipeline.",
    url: "https://allthings.dev/web-2025-03",
    image: "/img/talks/at-image-optimizer.jpg",
  },
  {
    slug: "2024-01-25-simpler-mental-models-with-remix",
    title: "Simpler mental models with Remix",
    event: "TorontoJS",
    date: "2024-01-25",
    format: "Talk",
    summary: "An online tech talk for TorontoJS about the mental models Remix gives you.",
    youtubeId: "cgDV8aMJrQc",
  },
  {
    slug: "2024-01-20-no-wifi-no-problem",
    title: "No WiFi, no problem with service workers",
    event: "Remix Bay Area at Hacker Dojo",
    date: "2024-01-20",
    format: "Talk",
    summary: "With Tony Dang at the Remix Bay Area takeover of the Front End Guild at Hacker Dojo in Mountain View.",
    youtubeId: "oOTaOap1OYE",
  },
  {
    slug: "2023-11-28-remixing-toast-notifications",
    title: "Remixing toast notifications",
    event: "Remix",
    date: "2023-11-28",
    format: "Video",
    summary: "Building toast notifications in Remix on the Remix YouTube channel.",
    youtubeId: "N2yMZR6B31U",
  },
  {
    slug: "2023-05-11-convince-your-boss-to-use-remix",
    title: "Convince your boss to use Remix",
    event: "Remix Conf 2023",
    date: "2023-05-11",
    format: "Lightning talk",
    summary: "Five points for the business case to adopt Remix.",
    youtubeId: "E93O9GEAahk",
    minutes: 5,
  },
  {
    slug: "2023-05-03-the-time-to-go-full-stack-is-now",
    title: "The time to go full stack is now",
    event: "Reactathon 2023",
    date: "2023-05-03",
    format: "Talk",
    summary: "Feeling stuck on a React SPA? My case for convincing your company to go full stack.",
    youtubeId: "PhAWtMQWgSs",
    minutes: 16,
  },
  {
    slug: "2022-11-18-remix-architecture-patterns",
    title: "Remix architecture patterns",
    event: "Remix Conf Europe 2022",
    date: "2022-11-18",
    format: "Talk",
    summary: "How Remix fits into an organization's larger stack: what belongs in Remix and what's better off elsewhere.",
    url: "https://gitnation.com/contents/remix-architecture-patterns",
    image: "/img/talks/remix-conf-eu-2022.jpg",
  },
  {
    slug: "2022-10-26-my-remix",
    title: "My Remix: making Remix your own",
    event: "Remix Bay Area",
    date: "2022-10-26",
    format: "Talk",
    summary: "The hooks and utilities I built around Remix after moving a site from Gatsby.",
    youtubeId: "7HnXzn9d190",
  },
  {
    slug: "2022-05-24-how-to-speak-with-remix",
    title: "How to speak with Remix",
    event: "Remix Conf 2022",
    date: "2022-05-24",
    format: "Talk",
    summary: "Voice user interfaces with Remix and react-ssml-dom.",
    youtubeId: "oE-DwyPFm7s",
    minutes: 10,
  },
  {
    slug: "2022-01-25-full-stack-web-development-with-remix",
    title: "Full stack web development with Remix",
    event: "ReactJAX",
    date: "2022-01-25",
    format: "Talk",
    summary: "An introduction to full stack web development with Remix.",
    youtubeId: "az9QZRSeuPM",
    minutes: 34,
  },
  {
    slug: "2025-10-27-ai-agents-hour",
    title: "Mega guest episode: Databricks, CodeRabbit, MongoDB & Osmosis",
    event: "AI Agents Hour by Mastra",
    date: "2025-10-27",
    format: "Podcast",
    summary: "A guest spot on Mastra's AI Agents Hour.",
    youtubeId: "c9pMaDzEOJQ",
  },
  {
    slug: "2025-04-24-nextdev-11",
    title: "NextDev #11: Andre Landgraf at Neon and All Things Web",
    event: "NextDev.fm",
    date: "2025-04-24",
    format: "Podcast",
    summary: "On Neon, developer relations and running All Things Web.",
    youtubeId: "fQIG10GA5Ak",
  },
  {
    slug: "2025-03-08-chats-with-kent",
    title: "Epic image optimization with Andre Landgraf",
    event: "Chats with Kent",
    date: "2025-03-08",
    format: "Podcast",
    summary: "Talking with Kent C. Dodds about image optimization ahead of Epic Web Conf.",
    youtubeId: "xCkhIm7FgJ0",
  },
] satisfies Talk[]).sort((a, b) => b.date.localeCompare(a.date));

export function talkImage(t: Talk) {
  return t.image ?? (t.youtubeId ? `/img/talks/${t.youtubeId}.jpg` : undefined);
}


const neonPostImages: Record<string, string> = {
  "https://neon.com/blog/official-neon-terraform-provider": "/img/neon-terraform.jpg",
  "https://neon.com/blog/is-mcp-good-yet": "/img/neon-is-mcp-good-yet.jpg",
  "https://neon.com/blog/neon-docs-search-lakebase-search": "/img/neon-docs-search.jpg",
};

const announcements: LogEntry[] = [
  { date: "2025-06-11", kind: "announcement", title: "Joined Databricks with the Neon team", href: "https://bsky.app/profile/andrelandgraf.com/post/3lrdjkm6vqc2b" },
  { date: "2025-05-27", kind: "announcement", title: "Released openimg v1", href: "https://bsky.app/profile/andrelandgraf.com/post/3lq4qgbk5qk2d" },
  { date: "2025-01-27", kind: "announcement", title: "Joined Neon as a Developer Advocate", href: "https://bsky.app/profile/andrelandgraf.com/post/3lgqkcpkcn22v" },
];

function talkKind(t: Talk): LogEntry["kind"] {
  if (t.format === "Podcast") return "podcast";
  if (t.format === "Livestream" || t.format === "Video" || t.format === "Demo") return "video";
  return "talk";
}

export function buildLog(posts: readonly { slug: string; date: string; title: string }[]): LogEntry[] {
  return [
  ...announcements,
  ...neonPosts.map((p): LogEntry => ({ date: p.date, kind: "neon-post", title: p.title, href: p.href, image: neonPostImages[p.href] })),
  ...xBangers.map((t): LogEntry => ({ date: t.date, kind: t.kind === "announcement" ? "announcement" : "tweet", title: t.title, href: t.url, views: t.views })),
  ...posts.map((p): LogEntry => ({ date: p.date, kind: "post", title: p.title, href: `/blog/${p.slug}` })),
  ...talks.map((t): LogEntry => ({ date: t.date, kind: talkKind(t), title: `${t.title} at ${t.event}`, href: `/talks/${t.slug}`, image: talkImage(t) })),
].sort((a, b) => b.date.localeCompare(a.date));
}
