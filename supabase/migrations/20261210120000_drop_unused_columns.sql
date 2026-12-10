-- Drop two columns that have never been used.
-- audits.analysis: legacy free-text field from before ai_report; no code reads
--   or writes it and every row is NULL (checked 2026-12-10, 572 audits).
-- projects.additional_context: no code reads or writes it and every row is
--   NULL (checked 2026-12-10, 200 projects). Per-audit additional context is
--   sent with the analyze request, not stored on the project.
ALTER TABLE public.audits DROP COLUMN IF EXISTS analysis;
ALTER TABLE public.projects DROP COLUMN IF EXISTS additional_context;
