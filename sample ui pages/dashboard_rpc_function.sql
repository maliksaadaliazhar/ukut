-- ============================================================
-- UKut: increment_watch_seconds RPC function
-- Run this in Supabase SQL Editor
-- ============================================================

-- This function is called from the app every time video progress
-- is saved. It atomically increments total_watch_seconds on the
-- profiles table to avoid race conditions.

create or replace function public.increment_watch_seconds(
  p_user_id uuid,
  p_delta   integer
)
returns void
language sql
security definer
as $$
  update public.profiles
  set total_watch_seconds = total_watch_seconds + p_delta
  where id = p_user_id;
$$;
