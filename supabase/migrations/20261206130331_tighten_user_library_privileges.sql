-- Restrict user-library table privileges to the minimum required by the app.
revoke all privileges on table public.watchlist, public.watch_progress from anon, authenticated, public;
grant select, insert, delete on table public.watchlist to authenticated;
grant select, insert, update on table public.watch_progress to authenticated;
