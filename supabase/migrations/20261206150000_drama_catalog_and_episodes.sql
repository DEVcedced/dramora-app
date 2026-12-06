create table public.dramas (
 id text primary key check (char_length(id) between 1 and 120),
 slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
 title text not null check (char_length(title) between 1 and 180),
 synopsis text not null default '',
 genre text not null check (char_length(genre) between 1 and 80),
 release_year integer not null check (release_year between 1900 and 2200),
 rating numeric(3,1) not null default 0 check (rating between 0 and 10),
 episode_count integer not null default 0 check (episode_count between 0 and 1000),
 poster_url text not null,
 backdrop_url text,
 badge text,
 is_featured boolean not null default false,
 is_published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.episodes (
 id text primary key check (char_length(id) between 1 and 120),
 drama_id text not null references public.dramas(id) on delete cascade,
 season_number integer not null default 1 check (season_number between 1 and 100),
 episode_number integer not null check (episode_number between 1 and 10000),
 title text not null check (char_length(title) between 1 and 180),
 synopsis text not null default '',
 duration_seconds integer check (duration_seconds is null or duration_seconds between 1 and 86400),
 is_published boolean not null default false,
 created_at timestamptz not null default now(),
 unique (drama_id, season_number, episode_number)
);
create index dramas_published_featured_idx on public.dramas (is_featured desc, created_at desc) where is_published = true;
create index dramas_published_genre_idx on public.dramas (genre, release_year desc) where is_published = true;
create index episodes_drama_order_idx on public.episodes (drama_id, season_number, episode_number) where is_published = true;
alter table public.dramas enable row level security;
alter table public.episodes enable row level security;
create policy "Published dramas are publicly readable" on public.dramas for select to anon, authenticated using (is_published = true);
create policy "Published episodes of published dramas are publicly readable" on public.episodes for select to anon, authenticated using (is_published = true and exists (select 1 from public.dramas where dramas.id = episodes.drama_id and dramas.is_published = true));
revoke all privileges on table public.dramas, public.episodes from anon, authenticated, public;
grant select on table public.dramas, public.episodes to anon, authenticated;
alter table public.watchlist add constraint watchlist_drama_id_fkey foreign key (drama_id) references public.dramas(id) on delete cascade;
alter table public.watch_progress add constraint watch_progress_drama_id_fkey foreign key (drama_id) references public.dramas(id) on delete cascade;
alter table public.watch_progress add constraint watch_progress_episode_id_fkey foreign key (episode_id) references public.episodes(id) on delete cascade;
create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end; $$;
revoke all on function public.set_updated_at() from public, anon, authenticated;
create trigger watch_progress_set_updated_at before update on public.watch_progress for each row execute function public.set_updated_at();
create trigger dramas_set_updated_at before update on public.dramas for each row execute function public.set_updated_at();
insert into public.dramas (id,slug,title,synopsis,genre,release_year,rating,episode_count,poster_url,backdrop_url,badge,is_featured,is_published) values
('1','the-last-promise','The Last Promise','Two strangers make a promise that changes the course of both their lives. Some vows are impossible to forget.','Romance',2026,9.2,16,'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1000&q=85','https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2000&q=90','TRENDING',true,true),
('2','shadows-between-us','Shadows Between Us','A quiet town hides a secret, and every answer opens another dangerous question.','Mystery',2026,9.0,12,'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=800&q=85',null,'NEW EPISODES',false,true),
('3','velvet-lies','Velvet Lies','Behind a perfect family portrait is a story no one wants told.','Thriller',2025,8.8,20,'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=85',null,null,false,true),
('4','after-the-rain','After the Rain','A second chance at love arrives when neither of them is looking for it.','Romance',2026,8.9,10,'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=85',null,'DRAMORA ORIGINAL',false,true),
('5','kingdom-of-ash','Kingdom of Ash','An exiled heir returns to a kingdom where magic has a price.','Fantasy',2025,9.4,24,'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=800&q=85',null,null,false,true),
('6','one-more-summer','One More Summer','Old friends, unfinished conversations, and one summer to make things right.','Slice of Life',2026,8.7,8,'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=85',null,null,false,true),
('7','the-silent-witness','The Silent Witness','A journalist follows a story that powerful people tried to bury.','Mystery',2025,9.1,14,'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=800&q=85',null,null,false,true),
('8','parallel-hearts','Parallel Hearts','Across two timelines, two people keep finding each other.','Sci-Fi',2026,8.6,12,'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=800&q=85',null,null,false,true)
on conflict (id) do update set slug=excluded.slug,title=excluded.title,synopsis=excluded.synopsis,genre=excluded.genre,release_year=excluded.release_year,rating=excluded.rating,episode_count=excluded.episode_count,poster_url=excluded.poster_url,backdrop_url=excluded.backdrop_url,badge=excluded.badge,is_featured=excluded.is_featured,is_published=excluded.is_published,updated_at=now();
insert into public.episodes (id,drama_id,season_number,episode_number,title,synopsis,is_published)
select d.id || '-' || n::text,d.id,1,n,'Episode ' || n::text,'',true from public.dramas d cross join lateral generate_series(1,d.episode_count) as n where d.is_published on conflict (id) do nothing;
