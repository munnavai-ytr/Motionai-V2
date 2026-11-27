-- Phase 0 / Phase 1 Initial Schema for Kinoframe
-- Tables: threads, messages

create extension if not exists pgcrypto;

create table if not exists public.threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  title text not null default 'Untitled Motion',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  attachments jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_threads_updated_at
  on public.threads (updated_at desc);

create index if not exists idx_threads_user_id
  on public.threads (user_id);

create index if not exists idx_messages_thread_created
  on public.messages (thread_id, created_at asc);

-- Automatically bump threads.updated_at when a thread is updated or a message is inserted
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_threads_updated_at on public.threads;
create trigger trg_threads_updated_at
  before update on public.threads
  for each row
  execute function public.set_updated_at();

create or replace function public.touch_thread_on_message()
returns trigger
language plpgsql
as $$
begin
  update public.threads
  set updated_at = now()
  where id = new.thread_id;
  return new;
end;
$$;

drop trigger if exists trg_messages_touch_thread on public.messages;
create trigger trg_messages_touch_thread
  after insert on public.messages
  for each row
  execute function public.touch_thread_on_message();

-- Row Level Security
alter table public.threads enable row level security;
alter table public.messages enable row level security;

-- Phase 1 note: Auth routes are placeholders in this phase, so user_id may be null.
-- Tighten these policies to `auth.uid() = user_id` once Supabase Auth is wired in.
create policy "Allow read threads for owner or anonymous workspace"
  on public.threads
  for select
  using (user_id is null or auth.uid() = user_id);

create policy "Allow insert threads for owner or anonymous workspace"
  on public.threads
  for insert
  with check (user_id is null or auth.uid() = user_id);

create policy "Allow update threads for owner or anonymous workspace"
  on public.threads
  for update
  using (user_id is null or auth.uid() = user_id);

create policy "Allow delete threads for owner or anonymous workspace"
  on public.threads
  for delete
  using (user_id is null or auth.uid() = user_id);

create policy "Allow read messages in accessible threads"
  on public.messages
  for select
  using (
    exists (
      select 1 from public.threads t
      where t.id = messages.thread_id
        and (t.user_id is null or auth.uid() = t.user_id)
    )
  );

create policy "Allow insert messages in accessible threads"
  on public.messages
  for insert
  with check (
    exists (
      select 1 from public.threads t
      where t.id = messages.thread_id
        and (t.user_id is null or auth.uid() = t.user_id)
    )
  );
