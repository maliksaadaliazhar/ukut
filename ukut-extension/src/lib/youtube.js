/**
 * Extract YouTube video ID from a URL.
 */
export function extractYoutubeId(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

/**
 * Extract video title from the YouTube page DOM.
 */
export function extractVideoTitle() {
  // Primary: structured data
  const ytTitle = document.querySelector(
    'h1.ytd-watch-metadata yt-formatted-string'
  );
  if (ytTitle?.textContent) return ytTitle.textContent.trim();

  // Fallback: document title (removes " - YouTube" suffix)
  const docTitle = document.title.replace(/\s*-\s*YouTube\s*$/, '');
  if (docTitle) return docTitle;

  return 'Untitled Video';
}

/**
 * Extract video description from YouTube DOM.
 */
export function extractVideoDescription() {
  try {
    // 1. YouTube meta description tag in <head>
    const metaDesc = document.querySelector('meta[name="description"]')?.content;
    if (metaDesc) return metaDesc.trim();

    // 2. YouTube description expander element in DOM
    const descEl = document.querySelector('#description-inline-expander yt-attributed-string')
      || document.querySelector('#description yt-formatted-string');
    if (descEl?.textContent) return descEl.textContent.trim();
  } catch {
    // ignore
  }
  return '';
}

/**
 * Extract video duration in seconds from YouTube's player.
 */
export function extractVideoDuration() {
  try {
    const player = document.querySelector('.html5-video-player video');
    if (player && player.duration && isFinite(player.duration)) {
      return Math.round(player.duration);
    }
  } catch {
    // ignore
  }

  // Fallback: parse the time display
  try {
    const durationEl = document.querySelector('.ytp-time-duration');
    if (durationEl) {
      const parts = durationEl.textContent.split(':').map(Number);
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
    }
  } catch {
    // ignore
  }

  return 0;
}

/**
 * Get the current YouTube video URL (clean, without extra params).
 */
export function getCleanVideoUrl() {
  const videoId = extractYoutubeId(window.location.href);
  return videoId ? `https://www.youtube.com/watch?v=${videoId}` : window.location.href;
}

/**
 * Get the video thumbnail URL.
 */
export function getVideoThumbnail(videoId) {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}
