# projects.hackclub: guide for agents

This is the website for the projects.hackclub Instagram account. Every reel gets a page with the longer story
behind the project. Write "Hack Club" exactly like that, never "Hackclub", "hack club" or "HackClub".

## The one rule

**Adding or editing a project is an API call, never a code change.** Content lives in Postgres. Do not commit
project text, do not edit `scripts/seed-data.ts` to add a project, do not redeploy. A write is live on the next
page load.

The page for a project is `<SITE_URL>/<slug>`, for example `https://projects.hackclub.com/comu`. Every write
returns it as `url`.

## Add a page in under a minute

```sh
export SITE=https://projects.hackclub.com     # the SITE_URL of the deployment
export KEY=...                                # your API key (starts with hcp_). Never print, log or commit it.

curl -sS -X POST "$SITE/api/projects" \
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{
    "slug": "comu",
    "title": "Comu",
    "summary": "A $6 computer that fits inside your USB port.",
    "maker": "cheyao",
    "repo_url": "https://github.com/cheyao/comu",
    "program": "Hack Club Blueprint",
    "tags": ["hardware", "risc-v", "pcb"],
    "reels": ["https://www.instagram.com/reel/DgVgAjhoRh3/"],
    "posted_at": "2026-11-29",
    "body_md": "Comu is a computer smaller than a coin.\n\n## How it works\n\n..."
  }'
```

The response is `{ "project": {...}, "url": "<SITE_URL>/comu" }`. If your key has the `publish` scope the page is
live at once. Without it the project is `pending` until the owner publishes it at `/admin`.

## Fields

| Field | Rules |
| --- | --- |
| `slug` | required. 2-60 chars, lowercase letters, digits and dashes. It is the URL and can never change. |
| `title` | required, up to 80 chars |
| `summary` | required, up to 200 chars. One line a stranger understands. |
| `maker` | required. The maker's GitHub handle only, no `@`. Never a real name. |
| `repo_url` | required. `https://github.com/<owner>/<repo>` |
| `link_url` | optional. An https link to a demo, store page or download. |
| `program` | optional. The Hack Club program, e.g. "Hack Club Blueprint". |
| `tags` | optional. Up to 8, lowercase. Include one category (`hardware`, `software`, `games`, `web`, `ai`, `robotics`, `art`, `music`): it is the filter and the label on the card. The other tags are hidden search words, so add what people would type (`apple`, `esp32`). The category list is `CATEGORIES` in `lib/search.ts`. |
| `reels` | optional. Instagram URLs (`/reel/`, `/reels/` or `/p/`). The first is embedded on the page. |
| `body_md` | required. Markdown, up to 20,000 chars. Raw HTML and images are removed. |
| `posted_at` | required. `YYYY-MM-DD`, the day the reel went out. |
| `cta` | optional, default `hackclub`. Must be a key in `lib/ctas.ts`. |
| `cover` | optional. `{ "base64": "...", "type": "image/png" }` (see Covers). |

Unknown fields are rejected. A bad request is a 400 that names each field:
`{ "error": { "code": "validation", "message": "...", "fields": { "maker": ["..."] } } }`.

## Covers

Send a png, jpeg or webp of up to 2 MB as base64. Portrait 9:16 works best (for example 1080 x 1920), because cards
show the cover at 9:16, the shape of a reel. Without a cover, the card shows the first reel's thumbnail. The server resizes it to a 720 px wide JPEG of at most 300 KB and serves it at
`/covers/<slug>.jpg`.

```sh
jq -n --arg b64 "$(base64 < cover.png | tr -d '\n')" '{cover: {base64: $b64, type: "image/png"}}' |
  curl -sS -X PATCH "$SITE/api/projects/comu" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d @-
```

`"cover": null` in a PATCH removes the cover.

## Every endpoint

Auth is `Authorization: Bearer <key>`. Scopes: `write` (create and edit), `publish` (writes go live at once),
`admin` (publish, hide, restore, keys, export). Errors: 401 missing, unknown or revoked key; 403 missing scope;
400 bad field; 404 not found; 409 conflict; 429 more than 30 writes in an hour for one key.

```sh
# Public: published projects, without bodies
curl -sS "$SITE/api/projects"

# Public: one published project, with body_md and body_html
curl -sS "$SITE/api/projects/comu"

# write: create (409 if the slug exists)
curl -sS -X POST "$SITE/api/projects" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d @project.json

# write: change some fields. The slug can't change. Without `publish`, only pending projects can be edited.
curl -sS -X PATCH "$SITE/api/projects/comu" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"summary": "A $6 computer that fits inside your USB port."}'

# admin: list projects of any status (all, pending, hidden), or read one that isn't published
curl -sS "$SITE/api/projects?status=pending" -H "Authorization: Bearer $KEY"
curl -sS "$SITE/api/projects/comu" -H "Authorization: Bearer $KEY"

# admin: publish a pending project
curl -sS -X POST "$SITE/api/projects/comu/publish" -H "Authorization: Bearer $KEY"

# admin: hide a project (soft delete; nothing is ever removed)
curl -sS -X DELETE "$SITE/api/projects/comu" -H "Authorization: Bearer $KEY"

# admin: list revisions, then put the project back to the state saved in one of them
curl -sS "$SITE/api/projects/comu/revisions" -H "Authorization: Bearer $KEY"
curl -sS -X POST "$SITE/api/projects/comu/restore/2" -H "Authorization: Bearer $KEY"

# admin: keys. Creating returns the key once.
curl -sS "$SITE/api/keys" -H "Authorization: Bearer $KEY"
curl -sS -X POST "$SITE/api/keys" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"name": "reel-agent", "scopes": ["write"]}'
curl -sS -X DELETE "$SITE/api/keys/reel-agent" -H "Authorization: Bearer $KEY"

# admin: everything as one JSON file (projects, revisions, covers as base64)
curl -sS "$SITE/api/export" -H "Authorization: Bearer $KEY" -o export.json

# admin: clear the page cache (only needed if the database was changed outside the API)
curl -sS -X POST "$SITE/api/revalidate" -H "Authorization: Bearer $KEY"

# Public: health
curl -sS "$SITE/api/health"
```

How revisions work: every change first saves the row as it was before the change. Revision 1 is the project as
created. Restoring revision N puts the content and status back to what revision N saved, and is itself recorded,
so it can be undone. To un-hide a project, restore its `hide` revision. Covers are not part of revisions.

## Writing rules

Every page is read by a curious 14-year-old who just watched the reel and doesn't code.

- Plain spoken English. Define any technical word in one plain sentence before using it, or leave it out.
- Only facts from the reel's caption, the project's README or the maker's own posts. No guesses, no padding.
- GitHub handles only; never a real name. Ages and regions only if the maker shared them.
- No hype words, no exclamation marks, no em dashes, no "isn't X, it's Y", no lists of three for rhythm. End on a
  plain fact.
- Suggested sections: a short opening (what it is), "How it works", "What it took", "Try it". Use only those that
  have real content. Use `##` headings; the page already shows the title.
- "Not affiliated with <company>" at the end when a famous product is involved.

## Working on the code

- `npm run check` must pass: type-check, lint, tests, build. Tests need Postgres: `docker compose up -d db`.
- Field rules live in one place, `lib/schema.ts`. All writes go through `lib/projects.ts`; reads through
  `lib/data.ts`. Route handlers only do auth, rate limit and cache revalidation.
- A schema change means editing `lib/db/schema.ts`, then `npm run db:generate`, and committing the new file in
  `drizzle/`. Migrations run on every start (`npm start`), so they must be safe to apply to live data.
- To add a call-to-action block, add an entry to `lib/ctas.ts`. Nothing else.
- This is a public repo. Never commit keys, tokens, `.env`, exports or database dumps. Never log API keys or
  Authorization headers.
