import { MSG } from '../lib/messaging.js';
import {
  extractYoutubeId,
  extractVideoTitle,
  extractVideoDescription,
  extractVideoDuration,
  getCleanVideoUrl,
} from '../lib/youtube.js';
import { getStyles } from './styles.js';

/**
 * Create and manage the UKut overlay on YouTube.
 */
export function createOverlay() {
  // Create a shadow DOM host for style isolation
  const host = document.createElement('div');
  host.id = 'ukut-extension-root';
  const shadow = host.attachShadow({ mode: 'closed' });

  // Inject styles
  const styleEl = document.createElement('style');
  styleEl.textContent = getStyles();
  shadow.appendChild(styleEl);

  // Container
  const container = document.createElement('div');
  container.className = 'ukut-container';
  shadow.appendChild(container);

  document.body.appendChild(host);

  // State
  let state = {
    authenticated: false,
    videoExists: false,
    existingVideoId: null,
    loading: false,
    panelOpen: false,
    playlists: [],
    playlistsLoading: false,
    addSuccess: false,
    error: null,
  };

  // ── Render ──────────────────────────────────────────────

  function render() {
    container.innerHTML = '';

    // Floating button
    const btn = document.createElement('button');
    btn.className = `ukut-fab ${state.videoExists ? 'ukut-fab--added' : ''} ${state.loading ? 'ukut-fab--loading' : ''} ${state.addSuccess ? 'ukut-fab--success' : ''}`;

    if (state.loading) {
      btn.innerHTML = `<span class="ukut-spinner"></span>`;
    } else if (state.addSuccess) {
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg><span>Added!</span>`;
    } else if (state.videoExists) {
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg><span>In UKut</span>`;
    } else {
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>Add to UKut</span>`;
    }

    btn.addEventListener('click', handleFabClick);
    container.appendChild(btn);

    // Panel
    if (state.panelOpen) {
      const panel = createPanel();
      container.appendChild(panel);

      // Close on outside click
      setTimeout(() => {
        document.addEventListener('click', handleOutsideClick, { once: true });
      }, 0);
    }

    // Toast
    if (state.addSuccess) {
      const toast = document.createElement('div');
      toast.className = 'ukut-toast';
      toast.textContent = state.videoExists ? 'Added to playlist!' : 'Video added to UKut!';
      container.appendChild(toast);
      setTimeout(() => {
        state.addSuccess = false;
        render();
      }, 3000);
    }

    if (state.error) {
      const toast = document.createElement('div');
      toast.className = 'ukut-toast ukut-toast--error';
      toast.textContent = state.error;
      container.appendChild(toast);
      setTimeout(() => {
        state.error = null;
        render();
      }, 4000);
    }
  }

  function createPanel() {
    const panel = document.createElement('div');
    panel.className = 'ukut-panel';
    panel.addEventListener('click', (e) => e.stopPropagation());

    // Header
    const header = document.createElement('div');
    header.className = 'ukut-panel-header';
    header.innerHTML = `
      <div class="ukut-panel-title">
        <div class="ukut-logo">U</div>
        <span>Add to UKut</span>
      </div>
      <button class="ukut-panel-close" id="ukut-close">&times;</button>
    `;
    panel.appendChild(header);
    header.querySelector('#ukut-close').addEventListener('click', () => {
      state.panelOpen = false;
      render();
    });

    // Quick Add button
    if (!state.videoExists) {
      const quickAdd = document.createElement('button');
      quickAdd.className = 'ukut-quick-add';
      quickAdd.textContent = '⚡ Quick Add to Library';
      quickAdd.addEventListener('click', handleQuickAdd);
      panel.appendChild(quickAdd);

      // Divider
      const divider = document.createElement('div');
      divider.className = 'ukut-divider';
      divider.innerHTML = '<span>or add to playlist</span>';
      panel.appendChild(divider);
    } else {
      const notice = document.createElement('div');
      notice.className = 'ukut-notice';
      notice.textContent = '✓ Already in your library. Add to a playlist:';
      panel.appendChild(notice);
    }

    // Playlists
    const playlistList = document.createElement('div');
    playlistList.className = 'ukut-playlist-list';

    if (state.playlistsLoading) {
      playlistList.innerHTML = '<div class="ukut-playlists-loading"><span class="ukut-spinner"></span></div>';
    } else if (state.playlists.length === 0) {
      playlistList.innerHTML = '<div class="ukut-playlists-empty">No playlists yet</div>';
    } else {
      state.playlists.forEach((pl) => {
        const item = document.createElement('button');
        item.className = 'ukut-playlist-item';
        item.innerHTML = `
          <svg class="ukut-playlist-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
          <div class="ukut-playlist-info">
            <span class="ukut-playlist-name">${escapeHtml(pl.title)}</span>
            <span class="ukut-playlist-count">${pl.videoCount} video${pl.videoCount !== 1 ? 's' : ''}</span>
          </div>
          <svg class="ukut-playlist-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        `;
        item.addEventListener('click', () => handleAddToPlaylist(pl.id));
        playlistList.appendChild(item);
      });
    }
    panel.appendChild(playlistList);

    // Create new playlist
    const createNew = document.createElement('div');
    createNew.className = 'ukut-create-playlist';

    const createBtn = document.createElement('button');
    createBtn.className = 'ukut-create-btn';
    createBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>Create New Playlist</span>`;

    const createForm = document.createElement('div');
    createForm.className = 'ukut-create-form';
    createForm.style.display = 'none';
    createForm.innerHTML = `
      <input type="text" class="ukut-create-input" placeholder="Playlist name..." id="ukut-new-playlist" />
      <button class="ukut-create-submit" id="ukut-create-submit">Create & Add</button>
    `;

    createBtn.addEventListener('click', () => {
      createBtn.style.display = 'none';
      createForm.style.display = 'flex';
      createForm.querySelector('input').focus();
    });

    createNew.appendChild(createBtn);
    createNew.appendChild(createForm);
    panel.appendChild(createNew);

    // Wire up create form after appending
    setTimeout(() => {
      const submitBtn = createForm.querySelector('#ukut-create-submit');
      const input = createForm.querySelector('#ukut-new-playlist');
      if (submitBtn && input) {
        submitBtn.addEventListener('click', () => handleCreatePlaylist(input.value));
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') handleCreatePlaylist(input.value);
        });
      }
    }, 0);

    return panel;
  }

  // ── Event Handlers ──────────────────────────────────────

  async function handleFabClick(e) {
    e.stopPropagation();

    if (!state.authenticated) {
      state.error = 'Please sign in via the UKut extension popup first';
      render();
      return;
    }

    if (state.panelOpen) {
      state.panelOpen = false;
      render();
      return;
    }

    state.panelOpen = true;
    state.playlistsLoading = true;
    render();

    try {
      const res = await chrome.runtime.sendMessage({ type: MSG.GET_PLAYLISTS });
      if (res.error) throw new Error(res.error);
      state.playlists = res.playlists || [];
    } catch (err) {
      state.playlists = [];
      console.error('[UKut] Failed to load playlists:', err);
    } finally {
      state.playlistsLoading = false;
      render();
    }
  }

  async function handleQuickAdd() {
    state.loading = true;
    state.panelOpen = false;
    render();

    try {
      const video = getVideoData();
      const res = await chrome.runtime.sendMessage({ type: MSG.ADD_VIDEO, video });
      if (res.error) throw new Error(res.error);

      state.videoExists = true;
      state.existingVideoId = res.videoId;
      state.addSuccess = true;
      state.loading = false;
    } catch (err) {
      state.loading = false;
      state.error = err.message || 'Failed to add video';
    }
    render();
  }

  async function handleAddToPlaylist(playlistId) {
    state.loading = true;
    state.panelOpen = false;
    render();

    try {
      let videoId = state.existingVideoId;

      // If the video isn't in the library yet, add it first
      if (!videoId) {
        const video = getVideoData();
        const addRes = await chrome.runtime.sendMessage({ type: MSG.ADD_VIDEO, video });
        if (addRes.error) throw new Error(addRes.error);
        videoId = addRes.videoId;
        state.existingVideoId = videoId;
        state.videoExists = true;
      }

      const res = await chrome.runtime.sendMessage({
        type: MSG.ADD_TO_PLAYLIST,
        playlistId,
        videoId,
      });
      if (res.error) throw new Error(res.error);

      state.addSuccess = true;
      state.loading = false;
    } catch (err) {
      state.loading = false;
      state.error = err.message || 'Failed to add to playlist';
    }
    render();
  }

  async function handleCreatePlaylist(title) {
    if (!title?.trim()) return;

    try {
      const res = await chrome.runtime.sendMessage({ type: MSG.CREATE_PLAYLIST, title: title.trim() });
      if (res.error) throw new Error(res.error);

      // Add to the new playlist immediately
      await handleAddToPlaylist(res.playlist.id);
    } catch (err) {
      state.error = err.message || 'Failed to create playlist';
      render();
    }
  }

  function handleOutsideClick(e) {
    if (state.panelOpen && !host.contains(e.target)) {
      state.panelOpen = false;
      render();
    }
  }

  // ── Helpers ─────────────────────────────────────────────

  function getVideoData() {
    return {
      videoId: extractYoutubeId(window.location.href),
      title: extractVideoTitle(),
      description: extractVideoDescription(),
      url: getCleanVideoUrl(),
      duration_seconds: extractVideoDuration(),
    };
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Lifecycle ───────────────────────────────────────────

  async function checkAuth() {
    try {
      const res = await chrome.runtime.sendMessage({ type: MSG.CHECK_AUTH });
      state.authenticated = res.authenticated;
    } catch {
      state.authenticated = false;
    }
  }

  async function checkVideo() {
    if (!state.authenticated) return;
    try {
      const url = getCleanVideoUrl();
      const res = await chrome.runtime.sendMessage({ type: MSG.CHECK_VIDEO, url });
      state.videoExists = res.exists;
      state.existingVideoId = res.videoId;
    } catch {
      // ignore
    }
  }

  async function update() {
    state.panelOpen = false;
    state.addSuccess = false;
    state.error = null;
    render(); // Immediate initial paint
    await checkAuth();
    await checkVideo();
    render(); // Updated paint with auth/video status
  }

  function destroy() {
    host.remove();
  }

  // Initialize
  update();

  return { update, destroy };
}
