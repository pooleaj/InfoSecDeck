-- Cipher (AI career advisor) conversations. One row per conversation; the edge function `career-advisor`
-- is the only writer (service role). Users can read and delete their own rows.
-- Monthly limits (free 1, Pro 3) are counted in feature_usage with feature = 'advisor'.
create table if not exists public.advisor_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  status       text not null default 'active' check (status in ('active', 'completed', 'abandoned')),
  part         int  not null default 1,
  messages     jsonb not null default '[]'::jsonb,   -- [{role:'assistant'|'user', content:'...'}]
  user_turns   int  not null default 0,
  result       jsonb,                                 -- the recommendation, once the conversation is finished
  tokens_in    int  not null default 0,
  tokens_out   int  not null default 0,
  started_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists advisor_sessions_user_started on public.advisor_sessions (user_id, started_at desc);

alter table public.advisor_sessions enable row level security;

drop policy if exists "Users read own advisor sessions" on public.advisor_sessions;
create policy "Users read own advisor sessions" on public.advisor_sessions
  for select using (auth.uid() = user_id);

drop policy if exists "Users delete own advisor sessions" on public.advisor_sessions;
create policy "Users delete own advisor sessions" on public.advisor_sessions
  for delete using (auth.uid() = user_id);
