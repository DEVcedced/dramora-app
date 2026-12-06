create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.episode_media (
  episode_id text primary key references public.episodes(id) on delete cascade,
  cloudflare_video_uid text not null unique,
  status text not null default 'upload_created'
    check (status in ('upload_created','uploaded','ready','error')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
alter table public.episode_media enable row level security;
create policy "Admins can read their own admin membership"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Admins can read all drama records"
  on public.dramas for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can create dramas"
  on public.dramas for insert to authenticated
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can update dramas"
  on public.dramas for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can delete dramas"
  on public.dramas for delete to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can read all episodes"
  on public.episodes for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can create episodes"
  on public.episodes for insert to authenticated
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can update episodes"
  on public.episodes for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can delete episodes"
  on public.episodes for delete to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can read episode media"
  on public.episode_media for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can create episode media"
  on public.episode_media for insert to authenticated
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "Admins can update episode media"
  on public.episode_media for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
grant select on public.admin_users to authenticated;
grant select, insert, update, delete on public.dramas, public.episodes to authenticated;
grant select, insert, update, delete on public.episode_media to authenticated;
revoke all on public.admin_users, public.episode_media from anon, public;
revoke insert, update, delete on public.dramas, public.episodes from anon, public;
create trigger episode_media_set_updated_at before update on public.episode_media
  for each row execute function public.set_updated_at();
