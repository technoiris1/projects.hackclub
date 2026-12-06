import { sql } from "drizzle-orm";
import {
  check,
  customType,
  date,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    maker: text("maker").notNull(),
    repo_url: text("repo_url").notNull(),
    link_url: text("link_url"),
    program: text("program"),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    reels: text("reels").array().notNull().default(sql`'{}'::text[]`),
    body_md: text("body_md").notNull(),
    posted_at: date("posted_at", { mode: "string" }).notNull(),
    cta: text("cta").notNull().default("hackclub"),
    status: text("status").notNull().default("pending"),
    created_at: ts("created_at").notNull().defaultNow(),
    updated_at: ts("updated_at").notNull().defaultNow(),
    created_by_key: text("created_by_key").notNull(),
    updated_by_key: text("updated_by_key").notNull(),
  },
  (t) => [check("projects_status_check", sql`${t.status} in ('published', 'pending', 'hidden')`)],
);

export const covers = pgTable("covers", {
  project_id: uuid("project_id")
    .primaryKey()
    .references(() => projects.id, { onDelete: "cascade" }),
  image: bytea("image").notNull(),
  etag: text("etag").notNull(),
  updated_at: ts("updated_at").notNull().defaultNow(),
});

// The first reel's thumbnail, downloaded from Instagram and kept here because Instagram's
// image links expire. Derived data: not in revisions or exports, refetched when the reel changes.
// A failed download is kept as a row with no image, so it is retried later rather than on every view.
export const reelCovers = pgTable("reel_covers", {
  project_id: uuid("project_id")
    .primaryKey()
    .references(() => projects.id, { onDelete: "cascade" }),
  reel_url: text("reel_url").notNull(),
  image: bytea("image"),
  etag: text("etag"),
  checked_at: ts("checked_at").notNull().defaultNow(),
});

export const projectRevisions = pgTable(
  "project_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    project_id: uuid("project_id")
      .notNull()
      .references(() => projects.id),
    revision: integer("revision").notNull(),
    snapshot: jsonb("snapshot").notNull(),
    action: text("action").notNull(),
    key_name: text("key_name").notNull(),
    created_at: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("project_revisions_project_revision").on(t.project_id, t.revision),
    check("project_revisions_action_check", sql`${t.action} in ('create', 'update', 'hide', 'restore')`),
  ],
);

export const apiKeys = pgTable("api_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  hash: text("hash").notNull().unique(),
  scopes: text("scopes").array().notNull(),
  created_at: ts("created_at").notNull().defaultNow(),
  last_used_at: ts("last_used_at"),
  revoked_at: ts("revoked_at"),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    key_id: uuid("key_id")
      .notNull()
      .references(() => apiKeys.id, { onDelete: "cascade" }),
    window_start: ts("window_start").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key_id, t.window_start] })],
);

export type ProjectRow = typeof projects.$inferSelect;
export type RevisionRow = typeof projectRevisions.$inferSelect;
export type ApiKeyRow = typeof apiKeys.$inferSelect;
