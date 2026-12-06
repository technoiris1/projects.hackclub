-- project_revisions is append-only: rows can be added, never changed or removed.
CREATE OR REPLACE FUNCTION project_revisions_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'project_revisions is append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER project_revisions_no_change
  BEFORE UPDATE OR DELETE ON project_revisions
  FOR EACH ROW EXECUTE FUNCTION project_revisions_append_only();
