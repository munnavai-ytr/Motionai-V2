-- Phase 2: Store generated video specs, audit reports, and plan summaries on assistant messages
alter table public.messages
  add column if not exists metadata jsonb;
