-- Drop audits.analysis for good. It was restored in 20261210123000 because the
-- deployed web app still selected it; the frontend that no longer does is live
-- (commit 929b15a). Every row is NULL.
ALTER TABLE public.audits DROP COLUMN IF EXISTS analysis;
