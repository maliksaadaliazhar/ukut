/**
 * Observe YouTube SPA navigation and invoke callback on page changes.
 */
export function observeNavigation(callback) {
  // YouTube fires this custom event on SPA navigation
  document.addEventListener('yt-navigate-finish', () => {
    callback();
  });

  // Fallback: listen for popstate (browser back/forward)
  window.addEventListener('popstate', () => {
    setTimeout(callback, 300);
  });

  // Fallback: monkey-patch pushState and replaceState
  const origPushState = history.pushState.bind(history);
  const origReplaceState = history.replaceState.bind(history);

  history.pushState = function (...args) {
    origPushState(...args);
    setTimeout(callback, 300);
  };

  history.replaceState = function (...args) {
    origReplaceState(...args);
    setTimeout(callback, 300);
  };
}
