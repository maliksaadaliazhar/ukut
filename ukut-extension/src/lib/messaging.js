// Message types for communication between extension components
export const MSG = {
  CHECK_AUTH: 'CHECK_AUTH',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  ADD_VIDEO: 'ADD_VIDEO',
  GET_PLAYLISTS: 'GET_PLAYLISTS',
  ADD_TO_PLAYLIST: 'ADD_TO_PLAYLIST',
  REMOVE_FROM_PLAYLIST: 'REMOVE_FROM_PLAYLIST',
  GET_VIDEO_PLAYLISTS: 'GET_VIDEO_PLAYLISTS',
  CHECK_VIDEO: 'CHECK_VIDEO',
  CREATE_PLAYLIST: 'CREATE_PLAYLIST',
};

/**
 * Send a message to the background service worker and await the response.
 * @param {string} type - Message type from MSG enum
 * @param {object} payload - Message payload
 * @returns {Promise<object>} - Response from background
 */
export async function sendMessage(type, payload = {}) {
  try {
    const response = await chrome.runtime.sendMessage({ type, ...payload });
    if (response?.error) {
      throw new Error(response.error);
    }
    return response;
  } catch (err) {
    console.error(`[UKut] Message error (${type}):`, err);
    throw err;
  }
}
