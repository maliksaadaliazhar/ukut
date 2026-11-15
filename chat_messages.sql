-- ==============================================================================
-- UKut Chat Messages Migration (chat_messages.sql)
-- ==============================================================================
-- Run this script in Supabase SQL Editor to enable direct and group text messaging.
-- ==============================================================================

-- 1. Create chat_messages Table
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- NULL when sent to a group
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE,  -- NULL when sent to a direct friend
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT chat_target_check CHECK (
        (receiver_id IS NOT NULL AND group_id IS NULL) OR
        (group_id IS NOT NULL AND receiver_id IS NULL)
    )
);

-- 2. Indexes for fast retrieval
CREATE INDEX IF NOT EXISTS chat_messages_friend_idx 
ON public.chat_messages (sender_id, receiver_id, created_at);

CREATE INDEX IF NOT EXISTS chat_messages_group_idx 
ON public.chat_messages (group_id, created_at);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- 4. Policies
DROP POLICY IF EXISTS "chat_messages_select" ON public.chat_messages;
DROP POLICY IF EXISTS "chat_messages_insert" ON public.chat_messages;
DROP POLICY IF EXISTS "chat_messages_delete" ON public.chat_messages;

-- Authenticated users can view their direct friend messages or their study group messages
CREATE POLICY "chat_messages_select" 
ON public.chat_messages FOR SELECT 
TO authenticated 
USING (
    auth.uid() = sender_id OR
    auth.uid() = receiver_id OR
    (
        group_id IS NOT NULL AND
        EXISTS (
            SELECT 1 FROM public.study_group_members 
            WHERE study_group_members.group_id = chat_messages.group_id 
            AND study_group_members.user_id = auth.uid()
        )
    )
);

-- Authenticated users can send messages to friends or to groups they are members of
CREATE POLICY "chat_messages_insert" 
ON public.chat_messages FOR INSERT 
TO authenticated 
WITH CHECK (
    auth.uid() = sender_id AND (
        (receiver_id IS NOT NULL) OR
        (group_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.study_group_members 
            WHERE study_group_members.group_id = chat_messages.group_id 
            AND study_group_members.user_id = auth.uid()
        ))
    )
);

-- Senders can delete their own messages
CREATE POLICY "chat_messages_delete" 
ON public.chat_messages FOR DELETE 
TO authenticated 
USING (auth.uid() = sender_id);

-- 5. Realtime Publication Enablement
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

