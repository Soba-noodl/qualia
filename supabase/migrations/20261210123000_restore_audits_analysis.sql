-- Restore audits.analysis (dropped in 20261210120000) because the deployed web
-- app still lists it in an explicit select in listAudits(). The column stays
-- empty; it will be dropped again once a frontend without that select is live.
ALTER TABLE public.audits ADD COLUMN IF NOT EXISTS analysis TEXT;
