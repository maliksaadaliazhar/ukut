-- ==============================================================================
-- UKut Supabase Realtime Activation Script (enable_realtime.sql)
-- ==============================================================================
-- Run this script in the Supabase SQL Editor to enable real-time messaging
-- for Direct Friends Chat and Study Groups Discussions.
-- ==============================================================================

-- 1. Ensure REPLICA IDENTITY FULL so all columns are included in realtime WAL
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;

-- 2. Add chat_messages table to the supabase_realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
