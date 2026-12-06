CREATE TABLE "reel_covers" (
	"project_id" uuid PRIMARY KEY NOT NULL,
	"reel_url" text NOT NULL,
	"image" "bytea",
	"etag" text,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reel_covers" ADD CONSTRAINT "reel_covers_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;