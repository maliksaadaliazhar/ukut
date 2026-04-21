-- ============================================================
-- UKut Dashboard Analytics Migration
-- Run this in Supabase SQL Editor
-- ============================================================


-- ── 1. Add updated_at to videos table ──────────────────────
-- We need this to reliably sort "most recently watched" videos.
-- Supabase does NOT auto-set updated_at unless you add a trigger.

alter table public.videos
  add column if not exists updated_at timestamp with time zone
    not null default timezone('utc'::text, now());

-- Trigger: auto-update updated_at on every row update
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists videos_updated_at on public.videos;
create trigger videos_updated_at
  before update on public.videos
  for each row execute procedure public.handle_updated_at();


-- ── 2. activity_logs table ─────────────────────────────────
-- Stores one row per learning session (each time the player
-- saves progress). Used for: Weekly Activity chart,
-- Time Spent chart, and Recent Activity timeline.

create table if not exists public.activity_logs (
  id          uuid not null primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users on delete cascade,
  video_id    uuid references public.videos on delete set null,
  playlist_id uuid references public.playlists on delete set null,
  -- seconds actually watched in this session (delta, not total)
  seconds_watched integer not null default 0,
  -- date of the session (UTC date, for grouping by day/week)
  session_date date not null default (current_date at time zone 'utc'),
  logged_at   timestamp with time zone not null default timezone('utc'::text, now())
);

alter table public.activity_logs enable row level security;

create policy "Users can manage own activity logs" on public.activity_logs
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Index for fast per-user date-range queries (charts)
create index if not exists activity_logs_user_date_idx
  on public.activity_logs (user_id, session_date desc);


-- ── 3. Add total_watch_seconds to profiles ─────────────────
-- Running total of all seconds ever watched. Used for the
-- "Hours Learned" stat card. Incremented by the app each
-- time progress is saved; never decremented.

alter table public.profiles
  add column if not exists total_watch_seconds integer not null default 0;


-- ── 4. Backfill total_watch_seconds from existing progress ──
-- Estimates existing learning time from progress_seconds already
-- saved on videos. Run once; future updates come from the app.

update public.profiles p
set total_watch_seconds = (
  select coalesce(sum(v.progress_seconds), 0)
  from public.videos v
  where v.user_id = p.id
    and v.progress_seconds > 0
)
where exists (
  select 1 from public.videos v where v.user_id = p.id
);


-- ── 5. Backfill updated_at on videos from last_watched_at ──
-- Populate updated_at for existing rows using last_watched_at
-- if available, otherwise fall back to created_at.

update public.videos
set updated_at = coalesce(last_watched_at, created_at)
where updated_at = created_at; -- only rows not yet set


-- ── Done ───────────────────────────────────────────────────
-- After running, update the app code to:
--   • INSERT into activity_logs whenever progress is saved
--   • UPDATE profiles.total_watch_seconds += delta
