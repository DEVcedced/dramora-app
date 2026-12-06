-- DRAMORA user library: private watchlist and playback progress.
-- Apply this migration only to the intended Supabase project.

create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  drama_id text not null check (char_length(drama_id) between 1 and 120),
  created_at timestamptz not null default now(),
  constraint watchlist_user_drama_unique unique (user_id, drama_id)
);

create table if not exists public.watch_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  drama_id text not null check (char_length(drama_id) between 1 and 120),
  episode_id text not null check (char_length(episode_id) between 1 and 120),
  position_seconds integer not null default 0 check (position_seconds >= 0),
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  updated_at timestamptz not null default now(),
  constraint watch_progress_user_episode_unique unique (user_id, episode_id)
);

create index if not exists watchlist_user_created_idx
  on public.watchlist (user_id, created_at desc);

create index if not exists watch_progress_user_updated_idx
  on public.watch_progress (user_id, updated_at desc);

alter table public.watchlist enable row level security;
alter table public.watch_progress enable row level security;

drop policy if exists "Users can read their watchlist" on public.watchlist;
create policy "Users can read their watchlist"
  on public.watchlist for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add to their watchlist" on public.watchlist;
create policy "Users can add to their watchlist"
  on public.watchlist for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove from their watchlist" on public.watchlist;
create policy "Users can remove from their watchlist"
  on public.watchlist for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their watch progress" on public.watch_progress;
create policy "Users can read their watch progress"
  on public.watch_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their watch progress" on public.watch_progress;
create policy "Users can create their watch progress"
  on public.watch_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their watch progress" on public.watch_progress;
create policy "Users can update their watch progress"
  on public.watch_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, delete on public.watchlist to authenticated;
grant select, insert, update on public.watch_progress to authenticated;
