import { supabase } from './supabase';

// Debounce Utility
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

export const extractYoutubeId = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

export const extractYoutubePlaylistId = (url) => {
  if (!url) return null;
  const regExp = /[?&]list=([^#&?]+)/;
  const match = url.match(regExp);
  return match && match[1] ? match[1] : null;
};

export const searchYoutube = async (query, type = 'video') => {
  const { data: session } = await supabase.auth.getSession();
  if (!session?.session) {
    throw new Error("Guest users can only paste direct links, search is disabled for guests.");
  }

  const { data, error } = await supabase.functions.invoke('search_youtube', {
    body: { query, type }
  });

  if (error) throw new Error(error.message || 'Failed to search YouTube UI');
  if (data?.error) throw new Error(data.error);
  return data;
};

export const getVideoDetails = async (videoId) => {
  const { data, error } = await supabase.functions.invoke('get_video_details', {
    body: { videoId }
  });

  if (error) throw new Error(error.message || 'Failed to fetch video details');
  if (data?.error) throw new Error(data.error);
  return data;
};

export const getPlaylistItems = async (playlistId) => {
  const { data, error } = await supabase.functions.invoke('get_playlist_items', {
    body: { playlistId }
  });

  if (error) throw new Error(error.message || 'Failed to fetch playlist items');
  if (data?.error) throw new Error(data.error);
  return data;
};
