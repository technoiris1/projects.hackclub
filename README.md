# projects.hackclub

The website for the [projects.hackclub](https://www.instagram.com/projects.hackclub/) Instagram account, which
posts short reels about projects built by teenagers in Hack Club. Every reel gets a page here with the longer story
behind the project, and the reel links to that page.

This repo holds only the platform. The pages themselves live in Postgres and are added and edited through an API
(see [CLAUDE.md](CLAUDE.md) for the API and the writing rules). Adding a project never needs a commit, a build or a
deploy.

Built with Next.js (App Router), Drizzle ORM and Postgres. It runs as one Next.js server.

## Environment variables

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. On Orchard, set from the managed database. |
| `SITE_URL` | The public address, e.g. `https://projects.hackclub.com`. Used for page links and canonical URLs. |
| `GITHUB_TOKEN` | A read-only GitHub token for the repo header on each page (stars, language and so on). A fine-grained token with no extra permissions is enough. Optional: without it the header shows just the repo link. |

## Local development

```sh
cp .env.example .env
docker compose up -d db      # Postgres on localhost:54329
npm install
npm run db:migrate
npm run key -- create local-admin admin write publish   # prints the key once
npm run seed                 # the four seed projects
npm run dev                  # http://localhost:3000
```

To run it the way production does: `npm run build && npm start` (migrates, then serves on port 3000).

The Postgres password in `docker-compose.yml` is a throwaway for your own machine. Never put real credentials in
this repo; it is public.

Commands:

| Command | What it does |
| --- | --- |
| `npm run check` | type-check, lint, tests, build. Needs the compose Postgres running. |
| `npm test` | tests only. They use their own `projects_test` database and never touch your data. |
| `npm run db:migrate` | apply migrations from `drizzle/` |
| `npm run db:generate` | create a migration after changing `lib/db/schema.ts` |
| `npm run db:studio` | browse the database with Drizzle Studio |
| `npm run seed` | insert the seed projects (skips ones that exist) |
| `npm run key -- create <name> <scopes...>` / `revoke <name>` / `list` | manage API keys |

The design is a print-zine look: paper and ink colours, hard offset shadows, Hack Club red as the spot colour.
Fonts are Anybody (headlines), Newsreader (reading text) and DM Mono (labels), downloaded once at build time by
`next/font` and served from the site itself. All styles are in `app/globals.css`; dark mode follows the device.

## Deploying on Orchard

Orchard builds and runs this as a normal Next.js app. No Dockerfile is needed.

1. Create an app and connect this repo. Build command `npm run build`, start command `npm start`, Node 22 or newer.
2. Add a managed Postgres database and attach it to the app as `DATABASE_URL`.
3. Set `SITE_URL` and `GITHUB_TOKEN`.
4. Port `3000` (the server listens on `PORT`). Health check path `/api/health` (it checks the database).
5. Run exactly **one replica**. The page cache lives on the server's own disk, so a second replica would keep
   showing old pages after an edit.

`npm start` applies database migrations before the server starts, on every start. This is safe to repeat. The
build needs no database and no secrets.

### First run

Open a shell on the running app and create the first admin key, then seed:

```sh
node scripts/key.js create owner admin write publish
node scripts/seed.js
```

The key is printed once. Keep it in a password manager. It is what you type into `/admin`.

## Keys

Keys look like `hcp_...`. Only a SHA-256 hash is stored, so a lost key can't be recovered: revoke it and make a new
one.

| Scope | Allows |
| --- | --- |
| `write` | create and edit projects. On its own, new projects are `pending` and only pending ones can be edited. |
| `publish` | writes go live at once |
| `admin` | publish pending projects, hide, restore, manage keys, export |

Scopes are separate: an `admin` key that should also create projects needs `write` too. Give the reel agent a key
with `write` (you review at `/admin`) or `write publish` (live at once).

Manage keys from the app's shell on Orchard (`node scripts/key.js create|revoke|list`), locally with `npm run key --`, or
at `/admin`. Each key can make 30 writes an hour.

## /admin

`/admin` asks for an admin key and keeps it only in that browser tab. It shows the pending queue (preview and
publish), every project (hide, and restore from any revision) and the API keys. It uses the same API as everyone
else.

## Backups and export

Day to day, rely on Orchard's managed Postgres backups. For an off-site copy, download everything as one JSON file
(every project, every revision, covers as base64):

```sh
curl -sS "$SITE_URL/api/export" -H "Authorization: Bearer $ADMIN_KEY" -o "projects-$(date +%F).json"
```

Keep the file somewhere private. It contains hidden and pending projects. It does not contain API keys.

If you ever restore the database from a backup, clear the page cache afterwards by restarting the app or
with `curl -X POST "$SITE_URL/api/revalidate" -H "Authorization: Bearer $ADMIN_KEY"`.
