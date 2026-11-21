import { supabase } from '../lib/supabase.js';
import { MSG } from '../lib/messaging.js';
import { extractYoutubeId } from '../lib/youtube.js';

// Cache playlists for 5 minutes
let playlistCache = { data: null, timestamp: 0 };
const CACHE_TTL = 5 * 60 * 1000;

// Handle messages from popup and content script
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message).then(sendResponse).catch((err) => {
    sendResponse({ error: err.message || 'Unknown error' });
  });
  return true; // keep the message channel open for async response
});

async function handleMessage(msg) {
  switch (msg.type) {
    case MSG.CHECK_AUTH:
      return handleCheckAuth();
    case MSG.LOGIN:
      return handleLogin(msg.email, msg.password);
    case MSG.LOGOUT:
      return handleLogout();
    case MSG.ADD_VIDEO:
      return handleAddVideo(msg.video);
    case MSG.GET_PLAYLISTS:
      return handleGetPlaylists(msg.forceRefresh);
    case MSG.ADD_TO_PLAYLIST:
      return handleAddToPlaylist(msg.playlistId, msg.videoId);
    case MSG.REMOVE_FROM_PLAYLIST:
      return handleRemoveFromPlaylist(msg.playlistId, msg.videoId);
    case MSG.GET_VIDEO_PLAYLISTS:
      return handleGetVideoPlaylists(msg.videoId);
    case MSG.CHECK_VIDEO:
      return handleCheckVideo(msg.url);
    case MSG.CREATE_PLAYLIST:
      return handleCreatePlaylist(msg.title);
    default:
      return { error: `Unknown message type: ${msg.type}` };
  }
}

// ── Auth ──────────────────────────────────────────────────────

async function handleCheckAuth() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session) {
    return { authenticated: false };
  }
  return {
    authenticated: true,
    user: {
      id: session.user.id,
      email: session.user.email,
    },
  };
}

async function handleLogin(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return {
    success: true,
    user: {
      id: data.user.id,
      email: data.user.email,
    },
  };
}

async function handleLogout() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  playlistCache = { data: null, timestamp: 0 };
  return { success: true };
}

// ── Videos ────────────────────────────────────────────────────

async function handleAddVideo(video) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  let title = video.title;
  let description = video.description || '';
  let durationSeconds = video.duration_seconds || 0;

  // Only attempt edge function fallback if description is missing
  const videoId = video.videoId || extractYoutubeId(video.url);
  if (!description && videoId) {
    try {
      const { data: details, error: detailsErr } = await supabase.functions.invoke('get_video_details', {
        body: { videoId },
      });
      if (!detailsErr && details) {
        if (details.description) description = details.description;
        if (details.duration_seconds) durationSeconds = details.duration_seconds;
        if (details.title && (!title || title === 'YouTube Video' || title === 'Untitled Video')) {
          title = details.title;
        }
      }
    } catch (e) {
      console.warn('[UKut] get_video_details edge function fallback skipped:', e);
    }
  }

  const { data, error } = await supabase.from('videos').insert({
    user_id: session.user.id,
    title: title || 'YouTube Video',
    description: description || '',
    url: video.url,
    source: 'youtube',
    duration_seconds: durationSeconds,
    progress_seconds: 0,
    is_completed: false,
  }).select('id').single();

  if (error) throw error;
  return { success: true, videoId: data.id };
}

async function handleCheckVideo(url) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { exists: false };

  const { data, error } = await supabase
    .from('videos')
    .select('id')
    .eq('user_id', session.user.id)
    .eq('url', url)
    .limit(1);

  if (error) throw error;
  return {
    exists: data && data.length > 0,
    videoId: data?.[0]?.id || null,
  };
}

// ── Playlists ─────────────────────────────────────────────────

async function handleGetPlaylists(forceRefresh = false) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const now = Date.now();
  if (!forceRefresh && playlistCache.data && (now - playlistCache.timestamp) < CACHE_TTL) {
    return { playlists: playlistCache.data };
  }

  const { data, error } = await supabase
    .from('playlists')
    .select('id, title, playlist_videos(count)')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const playlists = (data || []).map((p) => ({
    id: p.id,
    title: p.title,
    videoCount: p.playlist_videos?.[0]?.count || 0,
  }));

  playlistCache = { data: playlists, timestamp: now };
  return { playlists };
}

async function handleGetVideoPlaylists(videoId) {
  if (!videoId) return { playlistIds: [] };

  const { data, error } = await supabase
    .from('playlist_videos')
    .select('playlist_id')
    .eq('video_id', videoId);

  if (error) return { playlistIds: [] };
  return { playlistIds: (data || []).map((row) => row.playlist_id) };
}

async function handleAddToPlaylist(playlistId, videoId) {
  // Check if already in this playlist to prevent duplicate
  const { data: existingRow } = await supabase
    .from('playlist_videos')
    .select('id')
    .eq('playlist_id', playlistId)
    .eq('video_id', videoId)
    .limit(1);

  if (existingRow && existingRow.length > 0) {
    return { success: true, alreadyExists: true };
  }

  // Get the next position
  const { data: existing, error: countError } = await supabase
    .from('playlist_videos')
    .select('position')
    .eq('playlist_id', playlistId)
    .order('position', { ascending: false })
    .limit(1);

  if (countError) throw countError;
  const nextPosition = existing?.[0]?.position != null ? existing[0].position + 1 : 0;

  const { error } = await supabase.from('playlist_videos').insert({
    playlist_id: playlistId,
    video_id: videoId,
    position: nextPosition,
  });

  if (error) throw error;

  playlistCache = { data: null, timestamp: 0 };
  return { success: true };
}

async function handleRemoveFromPlaylist(playlistId, videoId) {
  const { error } = await supabase
    .from('playlist_videos')
    .delete()
    .eq('playlist_id', playlistId)
    .eq('video_id', videoId);

  if (error) throw error;

  playlistCache = { data: null, timestamp: 0 };
  return { success: true };
}

async function handleCreatePlaylist(title) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const { data, error } = await supabase.from('playlists').insert({
    user_id: session.user.id,
    title,
    is_public: false,
  }).select('id, title').single();

  if (error) throw error;

  playlistCache = { data: null, timestamp: 0 };
  return { success: true, playlist: { id: data.id, title: data.title, videoCount: 0 } };
}

console.log('[UKut] Background service worker initialized');
