import React, { useState, useEffect } from 'react';
import { sendMessage, MSG } from '../lib/messaging.js';
import { extractYoutubeId, getVideoThumbnail } from '../lib/youtube.js';

export default function Dashboard({ user, onLogout }) {
  const [videoInfo, setVideoInfo] = useState(null);
  const [videoExists, setVideoExists] = useState(false);
  const [existingVideoId, setExistingVideoId] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [checkedPlaylistIds, setCheckedPlaylistIds] = useState(new Set());
  const [loadingAction, setLoadingAction] = useState(false);
  const [processingPlaylistId, setProcessingPlaylistId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [showNewPlaylistInput, setShowNewPlaylistInput] = useState(false);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');

  // Helper to extract description and duration directly from the active YouTube page
  async function fetchTabMetadata(tabId) {
    try {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          const expander = document.querySelector('#description-inline-expander')
            || document.querySelector('#description yt-formatted-string')
            || document.querySelector('#description');
          const domText = expander ? (expander.innerText || expander.textContent || '').trim() : '';

          const metaDesc = document.querySelector('meta[name="description"]')?.content
            || document.querySelector('meta[property="og:description"]')?.content
            || '';

          const desc = domText && domText.length > metaDesc.length ? domText : metaDesc;

          const vid = document.querySelector('video');
          const dur = vid && isFinite(vid.duration) ? Math.round(vid.duration) : 0;

          return { description: desc, duration: dur };
        },
      });
      return res?.result || { description: '', duration: 0 };
    } catch (err) {
      console.warn('Could not extract tab metadata:', err);
      return { description: '', duration: 0 };
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !tab.url) return;

        const videoId = extractYoutubeId(tab.url);
        if (videoId) {
          const cleanUrl = `https://www.youtube.com/watch?v=${videoId}`;
          const title = tab.title ? tab.title.replace(/\s*-\s*YouTube\s*$/, '').trim() : 'YouTube Video';
          const thumbnail = getVideoThumbnail(videoId);
          const meta = await fetchTabMetadata(tab.id);

          setVideoInfo({
            videoId,
            url: cleanUrl,
            title,
            thumbnail,
            description: meta.description || '',
            duration_seconds: meta.duration || 0,
          });

          // Check if video is in library & which playlists it belongs to
          await checkVideoStatus(cleanUrl);
        }
      } catch (err) {
        console.error('Failed to detect tab:', err);
      }
      loadPlaylists();
    }

    init();
  }, []);

  async function checkVideoStatus(url) {
    try {
      const res = await sendMessage(MSG.CHECK_VIDEO, { url });
      if (res?.exists) {
        setVideoExists(true);
        setExistingVideoId(res.videoId);

        // Fetch playlists containing this video
        const plRes = await sendMessage(MSG.GET_VIDEO_PLAYLISTS, { videoId: res.videoId });
        if (plRes?.playlistIds) {
          setCheckedPlaylistIds(new Set(plRes.playlistIds));
        }
      } else {
        setVideoExists(false);
        setExistingVideoId(null);
        setCheckedPlaylistIds(new Set());
      }
    } catch (err) {
      console.error('Error checking video status:', err);
    }
  }

  async function loadPlaylists() {
    try {
      const res = await sendMessage(MSG.GET_PLAYLISTS);
      if (res?.playlists) {
        setPlaylists(res.playlists);
      }
    } catch (err) {
      console.error('Error loading playlists:', err);
    }
  }

  // Ensure video is in UKut library, returning its videoId
  async function ensureVideoInLibrary() {
    if (existingVideoId) return existingVideoId;

    let desc = videoInfo.description || '';
    let dur = videoInfo.duration_seconds || 0;

    // If description is empty, attempt an immediate re-fetch from the active tab
    if (!desc) {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) {
          const meta = await fetchTabMetadata(tab.id);
          if (meta.description) desc = meta.description;
          if (meta.duration) dur = meta.duration;
        }
      } catch (err) {
        console.warn('Re-fetch tab metadata error:', err);
      }
    }

    const res = await sendMessage(MSG.ADD_VIDEO, {
      video: {
        videoId: videoInfo.videoId,
        title: videoInfo.title,
        url: videoInfo.url,
        description: desc,
        duration_seconds: dur,
      },
    });

    if (res.error) throw new Error(res.error);

    setVideoExists(true);
    setExistingVideoId(res.videoId);
    return res.videoId;
  }

  // Explicit Add Video to Library button
  async function handleAddVideoToUkut() {
    if (!videoInfo) return;
    setLoadingAction(true);
    setFeedback(null);

    try {
      await ensureVideoInLibrary();
      setFeedback({ type: 'success', message: 'Added to your UKut library!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to add video.' });
    } finally {
      setLoadingAction(false);
    }
  }

  // Toggle playlist checkbox
  async function handleTogglePlaylist(playlist) {
    if (!videoInfo) return;
    const isChecked = checkedPlaylistIds.has(playlist.id);
    setProcessingPlaylistId(playlist.id);
    setFeedback(null);

    // Optimistic UI update
    const updated = new Set(checkedPlaylistIds);
    if (isChecked) {
      updated.delete(playlist.id);
    } else {
      updated.add(playlist.id);
    }
    setCheckedPlaylistIds(updated);

    try {
      if (!isChecked) {
        // Adding to playlist (ensures video is saved in library first)
        const vId = await ensureVideoInLibrary();
        const res = await sendMessage(MSG.ADD_TO_PLAYLIST, {
          playlistId: playlist.id,
          videoId: vId,
        });
        if (res.error) throw new Error(res.error);
        setFeedback({ type: 'success', message: `Added to "${playlist.title}"!` });
      } else {
        // Removing from playlist
        if (existingVideoId) {
          const res = await sendMessage(MSG.REMOVE_FROM_PLAYLIST, {
            playlistId: playlist.id,
            videoId: existingVideoId,
          });
          if (res.error) throw new Error(res.error);
          setFeedback({ type: 'success', message: `Removed from "${playlist.title}".` });
        }
      }
      loadPlaylists();
    } catch (err) {
      // Revert optimistic update on failure
      const reverted = new Set(checkedPlaylistIds);
      setCheckedPlaylistIds(reverted);
      setFeedback({ type: 'error', message: err.message || 'Failed to update playlist.' });
    } finally {
      setProcessingPlaylistId(null);
    }
  }

  // Create new playlist & immediately check it
  async function handleCreateAndAdd() {
    if (!newPlaylistTitle.trim() || !videoInfo) return;
    setLoadingAction(true);
    setFeedback(null);

    try {
      const createRes = await sendMessage(MSG.CREATE_PLAYLIST, {
        title: newPlaylistTitle.trim(),
      });
      if (createRes.error) throw new Error(createRes.error);

      const newPl = createRes.playlist;
      const vId = await ensureVideoInLibrary();

      await sendMessage(MSG.ADD_TO_PLAYLIST, {
        playlistId: newPl.id,
        videoId: vId,
      });

      // Update checked set
      const updated = new Set(checkedPlaylistIds);
      updated.add(newPl.id);
      setCheckedPlaylistIds(updated);

      setFeedback({ type: 'success', message: `Created "${newPl.title}" & added!` });
      setNewPlaylistTitle('');
      setShowNewPlaylistInput(false);
      loadPlaylists();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to create playlist.' });
    } finally {
      setLoadingAction(false);
    }
  }

  return (
    <div className="w-full max-w-full p-3 flex flex-col gap-2.5 box-border overflow-hidden">
      {/* Feedback banner */}
      {feedback && (
        <div
          className={`w-full p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 animate-in fade-in ${feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
            }`}
        >
          <span className="shrink-0">{feedback.type === 'success' ? '✓' : '⚠️'}</span>
          <span className="flex-1 truncate">{feedback.message}</span>
        </div>
      )}

      {/* Video Detected Card */}
      {videoInfo ? (
        <div className="w-full bg-white border border-ui-200 rounded-xl p-3 shadow-xs space-y-2.5 box-border overflow-hidden">
          {/* Header indicator */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-ui-400">
              YouTube Video
            </span>
            {videoExists && (
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                ✓ In UKut
              </span>
            )}
          </div>

          {/* Video Preview Card */}
          <div className="flex gap-2.5 bg-ui-50 p-2 rounded-lg border border-ui-100 items-center overflow-hidden">
            <img
              src={videoInfo.thumbnail}
              alt="Thumbnail"
              className="w-20 h-13 object-cover rounded-md shrink-0 bg-ui-200 shadow-xs"
            />
            <div className="min-w-0 flex-1 overflow-hidden">
              <h4 className="text-ui-900 font-bold text-xs line-clamp-2 leading-tight">
                {videoInfo.title}
              </h4>
              <p className="text-ui-400 text-[10px] truncate mt-0.5">ID: {videoInfo.videoId}</p>
            </div>
          </div>

          {/* Step 1: Add Video to UKut Button (if not yet in library) */}
          {!videoExists && (
            <button
              onClick={handleAddVideoToUkut}
              disabled={loadingAction}
              className="w-full py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs shadow-xs hover:shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {loadingAction ? (
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              )}
              <span>Add Video to UKut</span>
            </button>
          )}

          {/* Step 2: Playlists Checklist (Scrollable - shows 3 at a time) */}
          <div className="pt-2 border-t border-ui-100 space-y-1.5 overflow-hidden">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ui-500">
                Playlists (Check to save)
              </label>
              {!showNewPlaylistInput && (
                <button
                  onClick={() => setShowNewPlaylistInput(true)}
                  className="text-brand-600 hover:text-brand-700 text-[11px] font-semibold cursor-pointer"
                >
                  + New
                </button>
              )}
            </div>

            {/* Inline New Playlist Input */}
            {showNewPlaylistInput && (
              <div className="flex gap-1.5 pt-0.5 w-full overflow-hidden animate-in fade-in">
                <input
                  type="text"
                  placeholder="New playlist name..."
                  value={newPlaylistTitle}
                  onChange={(e) => setNewPlaylistTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateAndAdd()}
                  className="flex-1 min-w-0 bg-white border border-ui-200 rounded-lg px-2 py-1 text-xs text-ui-800 placeholder:text-ui-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  autoFocus
                />
                <button
                  onClick={handleCreateAndAdd}
                  disabled={loadingAction || !newPlaylistTitle.trim()}
                  className="shrink-0 px-2.5 py-1 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNewPlaylistInput(false)}
                  className="shrink-0 px-1.5 py-1 text-ui-400 hover:text-ui-600 text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Scrollable Playlist List (Exactly 3 visible at a time: ~135px height) */}
            {playlists.length > 0 ? (
              <div
                className="w-full max-h-[135px] overflow-y-auto space-y-1 pr-1"
                style={{
                  scrollbarWidth: 'thin',
                  scrollbarColor: '#cbd5e1 transparent',
                }}
              >
                {playlists.map((pl) => {
                  const isChecked = checkedPlaylistIds.has(pl.id);
                  const isProcessing = processingPlaylistId === pl.id;

                  return (
                    <div
                      key={pl.id}
                      onClick={() => !isProcessing && handleTogglePlaylist(pl)}
                      className={`flex items-center gap-2.5 p-2 rounded-lg border transition-all cursor-pointer select-none ${isChecked
                          ? 'bg-brand-50/80 border-brand-200 text-brand-950'
                          : 'bg-white border-ui-200 hover:bg-ui-50 text-ui-800'
                        }`}
                    >
                      {/* Custom Checkbox */}
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${isChecked
                            ? 'bg-brand-600 border-brand-600 text-white'
                            : 'border-ui-300 bg-white'
                          }`}
                      >
                        {isProcessing ? (
                          <span className="w-2.5 h-2.5 border border-brand-600 border-t-transparent rounded-full animate-spin" />
                        ) : isChecked ? (
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        ) : null}
                      </div>

                      {/* Title & Count */}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate leading-tight">
                          {pl.title}
                        </p>
                      </div>

                      <span className="text-[10px] text-ui-400 shrink-0 font-medium">
                        {pl.videoCount || 0} vids
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-ui-400 text-[11px] italic py-1 text-center">
                No playlists yet. Click "+ New" above to create one.
              </p>
            )}
          </div>
        </div>
      ) : (
        /* No video detected */
        <div className="w-full bg-brand-50/70 border border-brand-100 rounded-xl p-4 text-center space-y-1.5">
          <div className="w-8 h-8 bg-brand-100 text-brand-600 rounded-full flex items-center justify-center mx-auto font-black text-sm">
            ▶
          </div>
          <h3 className="text-ui-900 font-bold text-xs">No Video Detected</h3>
          <p className="text-brand-700 text-[11px] leading-relaxed">
            Open any YouTube video to add it directly to UKut!
          </p>
        </div>
      )}
    </div>
  );
}
