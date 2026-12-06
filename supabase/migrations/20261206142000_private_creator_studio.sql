create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.episode_media (
  episode_id text primary key references public.episodes(id) on delete cascade,
  cloudflare_video_uid text not null unique,
  status text not null default 'upload_created'
    check (status in ('upload_created','uploaded','ready','error')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
alter table public.episode_media enable row level security;

drop policy if exists "Admins can read their own admin membership" on public.admin_users;
create policy "Admins can read their own admin membership"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Admins can read all drama records" on public.dramas;
drop policy if exists "Published dramas are publicly readable" on public.dramas;
drop policy if exists "Authenticated users can read published and admins all dramas" on public.dramas;
create policy "Published dramas are publicly readable"
  on public.dramas for select to anon
  using (is_published = true);
create policy "Authenticated users can read published and admins all dramas"
  on public.dramas for select to authenticated
  using (
    is_published = true or exists (
      select 1 from public.admin_users a where a.user_id = (select auth.uid())
    )
  );
drop policy if exists "Admins can create dramas" on public.dramas;
create policy "Admins can create dramas"
  on public.dramas for insert to authenticated
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists "Admins can update dramas" on public.dramas;
create policy "Admins can update dramas"
  on public.dramas for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists "Admins can delete dramas" on public.dramas;
create policy "Admins can delete dramas"
  on public.dramas for delete to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists "Admins can read all episodes" on public.episodes;
drop policy if exists "Published episodes of published dramas are publicly readable" on public.episodes;
drop policy if exists "Published episodes are publicly readable" on public.episodes;
drop policy if exists "Authenticated users can read published and admins all episodes" on public.episodes;
create policy "Published episodes are publicly readable"
  on public.episodes for select to anon
  using (
    is_published = true and exists (
      select 1 from public.dramas d where d.id = episodes.drama_id and d.is_published = true
    )
  );
create policy "Authenticated users can read published and admins all episodes"
  on public.episodes for select to authenticated
  using (
    (is_published = true and exists (
      select 1 from public.dramas d where d.id = episodes.drama_id and d.is_published = true
    ))
    or exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
  );
drop policy if exists "Admins can create episodes" on public.episodes;
create policy "Admins can create episodes"
  on public.episodes for insert to authenticated
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists "Admins can update episodes" on public.episodes;
create policy "Admins can update episodes"
  on public.episodes for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists "Admins can delete episodes" on public.episodes;
create policy "Admins can delete episodes"
  on public.episodes for delete to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists "Admins can read episode media" on public.episode_media;
create policy "Admins can read episode media"
  on public.episode_media for select to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists "Admins can create episode media" on public.episode_media;
create policy "Admins can create episode media"
  on public.episode_media for insert to authenticated
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
drop policy if exists "Admins can update episode media" on public.episode_media;
create policy "Admins can update episode media"
  on public.episode_media for update to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

revoke all on public.admin_users, public.episode_media from anon, authenticated, public;
grant select on public.admin_users to authenticated;
grant select, insert, update on public.episode_media to authenticated;
grant select on public.dramas, public.episodes to anon, authenticated;
grant insert, update, delete on public.dramas, public.episodes to authenticated;
revoke insert, update, delete on public.dramas, public.episodes from anon, public;

drop trigger if exists episode_media_set_updated_at on public.episode_media;
create trigger episode_media_set_updated_at before update on public.episode_media
  for each row execute function public.set_updated_at();
