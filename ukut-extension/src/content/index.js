import { createOverlay } from './overlay.js';
import { observeNavigation } from './youtube-observer.js';

let overlayInstance = null;

function init() {
  // Only run on watch pages
  if (!window.location.pathname.startsWith('/watch')) return;

  // Don't double-initialize
  if (overlayInstance) {
    overlayInstance.update();
    return;
  }

  overlayInstance = createOverlay();
}

function cleanup() {
  if (overlayInstance) {
    overlayInstance.destroy();
    overlayInstance = null;
  }
}

function onNavigate() {
  if (window.location.pathname.startsWith('/watch')) {
    if (overlayInstance) {
      overlayInstance.update();
    } else {
      init();
    }
  } else {
    cleanup();
  }
}

// Start
init();
observeNavigation(onNavigate);

console.log('[UKut] Content script loaded');
