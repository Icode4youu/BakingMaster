-- ============================================================
-- BakeMaster — Supabase schema
-- Paste this whole file into: Supabase dashboard → SQL Editor →
-- "New query" → then click Run.
-- ============================================================

-- Per-user game progress (points, stars, level results).
-- One row per signed-in user; the whole progress blob lives in `data`.
create table if not exists public.progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Keep updated_at fresh on every save.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists progress_touch on public.progress;
create trigger progress_touch
  before update on public.progress
  for each row execute function public.touch_updated_at();

-- Row Level Security: users can only read/write their OWN progress row.
alter table public.progress enable row level security;

drop policy if exists "Users read own progress" on public.progress;
create policy "Users read own progress"
  on public.progress for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own progress" on public.progress;
create policy "Users insert own progress"
  on public.progress for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own progress" on public.progress;
create policy "Users update own progress"
  on public.progress for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own progress" on public.progress;
create policy "Users delete own progress"
  on public.progress for delete
  to authenticated
  using (auth.uid() = user_id);

-- Table-level privileges for signed-in users (RLS still restricts rows).
grant select, insert, update, delete on public.progress to authenticated;

-- Optional: leaderboard view (top scorers by total points).
-- Points live inside the JSON blob, so we compute the leaderboard in the
-- app instead — this view just lists registered users' activity.
create or replace view public.progress_summary
with (security_invoker = true) as
select
  user_id,
  data ->> 'studyDone'  as study_done,
  data -> 'levelResults' as level_results,
  updated_at
from public.progress;

-- Leaderboard: exposes only name + points to every signed-in user.
-- Runs as the view owner so it bypasses the per-user RLS on progress.
create or replace view public.leaderboard as
select
  user_id,
  data ->> '_name'   as name,
  coalesce((data ->> '_points')::int, 0) as points,
  updated_at
from public.progress
order by coalesce((data ->> '_points')::int, 0) desc;

grant select on public.leaderboard to authenticated;
