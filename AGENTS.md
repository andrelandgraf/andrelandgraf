# Agents

Read [CONTRIBUTING.md](./CONTRIBUTING.md) first; it has the commands, layout, and data flow.

- Copy on the site is written in Andre's voice. Follow the `devrel-writing` skill (`andre-voice.md`) for any text you add: first person, contractions, no Oxford comma, no em dashes, no staccato fragments.
- Never invent facts. A talk, project, number, or date comes from a source you can link (event page, YouTube, npm, GitHub, Luma). When a field is unknown, leave it out.
- Daily curation (`contents/data/candidates.json`): add an X post to `x-bangers.json` only when it announces something Andre shipped or launched, marks a milestone, or carries a real take on agents, MCP, developer experience, or infrastructure. Jokes, event photos, memes, hiring posts, and replies go to `x-reviewed.json`. A new talk video goes into `talks` in `src/content.ts` with the official talk title and event from the event page; when the video is not a talk by Andre, add its id to `talks-reviewed.json`.
- Run `bun run build` and `bun run typecheck` before you finish. Check a changed page in `dist/` and its `.md`.
- Keep `.env*` and `.vercel/` out of git. `bun.lock` must never contain `npm-proxy.cloud.databricks.com`.
