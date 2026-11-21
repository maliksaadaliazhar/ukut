export function getStyles() {
  return `
    /* ─── Container ──────────────────────────────────────── */
    .ukut-container {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 14px;
      line-height: 1.5;
      color: #0f172a;
      pointer-events: auto;
    }

    /* ─── FAB Button ─────────────────────────────────────── */
    .ukut-fab {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 11px 20px;
      background: #ea580c;
      color: #ffffff !important;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-radius: 50px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 24px rgba(234, 88, 12, 0.45), 0 2px 8px rgba(0, 0, 0, 0.2);
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      white-space: nowrap;
      user-select: none;
    }
    .ukut-fab:hover {
      background: #c2410c;
      transform: translateY(-1.5px);
      box-shadow: 0 8px 30px rgba(234, 88, 12, 0.55), 0 3px 10px rgba(0, 0, 0, 0.25);
    }
    .ukut-fab:active {
      transform: translateY(0);
    }
    .ukut-fab--added {
      background: #059669;
      box-shadow: 0 6px 24px rgba(5, 150, 105, 0.4), 0 2px 8px rgba(0, 0, 0, 0.15);
    }
    .ukut-fab--added:hover {
      background: #047857;
      box-shadow: 0 8px 30px rgba(5, 150, 105, 0.5), 0 3px 10px rgba(0, 0, 0, 0.2);
    }
    .ukut-fab--success {
      background: #059669;
      box-shadow: 0 6px 24px rgba(5, 150, 105, 0.4), 0 2px 8px rgba(0, 0, 0, 0.15);
      animation: ukut-pulse 0.4s ease;
    }
    .ukut-fab--loading {
      opacity: 0.85;
      pointer-events: none;
    }

    @keyframes ukut-pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.08); }
      100% { transform: scale(1); }
    }

    /* ─── Spinner ────────────────────────────────────────── */
    .ukut-spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-top-color: white;
      border-radius: 50%;
      animation: ukut-spin 0.7s linear infinite;
      display: inline-block;
    }

    @keyframes ukut-spin {
      to { transform: rotate(360deg); }
    }

    /* ─── Panel (Right-Docked) ────────────────────────────── */
    .ukut-panel {
      position: absolute;
      bottom: 56px;
      right: 0;
      width: 320px;
      max-height: 480px;
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25), 0 4px 16px rgba(0, 0, 0, 0.12);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: ukut-slide-up 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      border: 1px solid #e2e8f0;
    }

    @keyframes ukut-slide-up {
      from {
        opacity: 0;
        transform: translateY(12px) scale(0.98);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    /* Panel Header */
    .ukut-panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 16px;
      background: #ea580c;
      color: white;
    }
    .ukut-panel-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 14px;
      color: white;
    }
    .ukut-logo {
      width: 24px;
      height: 24px;
      background: rgba(255, 255, 255, 0.2);
      color: white;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 12px;
    }
    .ukut-panel-close {
      width: 26px;
      height: 26px;
      border: none;
      background: rgba(255, 255, 255, 0.15);
      color: white;
      font-size: 18px;
      cursor: pointer;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }
    .ukut-panel-close:hover {
      background: rgba(255, 255, 255, 0.3);
    }

    /* Quick Add */
    .ukut-quick-add {
      margin: 12px 14px 0;
      padding: 9px 16px;
      background: #ea580c;
      color: white;
      border: none;
      border-radius: 9px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(234, 88, 12, 0.3);
      transition: background 0.15s ease;
    }
    .ukut-quick-add:hover {
      background: #c2410c;
    }

    /* Notice */
    .ukut-notice {
      margin: 12px 14px 0;
      padding: 9px 12px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 9px;
      color: #15803d;
      font-size: 12px;
      font-weight: 600;
    }

    /* Divider */
    .ukut-divider {
      display: flex;
      align-items: center;
      margin: 12px 14px;
      color: #94a3b8;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .ukut-divider::before,
    .ukut-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: #e2e8f0;
    }
    .ukut-divider span {
      padding: 0 8px;
    }

    /* Playlist List (Showing ~3 at a time) */
    .ukut-playlist-list {
      overflow-y: auto;
      max-height: 135px;
      padding: 0 6px;
    }
    .ukut-playlists-loading,
    .ukut-playlists-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      color: #94a3b8;
      font-size: 12px;
    }
    .ukut-playlists-loading .ukut-spinner {
      border-color: rgba(234, 88, 12, 0.25);
      border-top-color: #ea580c;
    }

    /* Playlist Item */
    .ukut-playlist-item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 9px 10px;
      border: none;
      background: none;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
      text-align: left;
    }
    .ukut-playlist-item:hover {
      background: #fff7ed;
    }
    .ukut-playlist-icon {
      color: #ea580c;
      flex-shrink: 0;
    }
    .ukut-playlist-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .ukut-playlist-name {
      font-weight: 600;
      font-size: 12.5px;
      color: #0f172a;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ukut-playlist-count {
      font-size: 10.5px;
      color: #94a3b8;
    }
    .ukut-playlist-arrow {
      color: #cbd5e1;
      flex-shrink: 0;
      transition: transform 0.15s ease;
    }
    .ukut-playlist-item:hover .ukut-playlist-arrow {
      transform: translateX(2px);
      color: #ea580c;
    }

    /* Create Playlist */
    .ukut-create-playlist {
      padding: 8px 14px 12px;
      border-top: 1px solid #f1f5f9;
    }
    .ukut-create-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      width: 100%;
      padding: 7px 8px;
      border: 1px dashed #fdba74;
      background: #fff7ed;
      border-radius: 8px;
      color: #ea580c;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .ukut-create-btn:hover {
      border-color: #ea580c;
      background: #ffedd5;
    }
    .ukut-create-form {
      gap: 6px;
      flex-direction: column;
    }
    .ukut-create-input {
      width: 100%;
      padding: 7px 10px;
      border: 1px solid #fed7aa;
      border-radius: 7px;
      font-size: 12px;
      outline: none;
      transition: border-color 0.15s ease;
      box-sizing: border-box;
    }
    .ukut-create-input:focus {
      border-color: #ea580c;
      box-shadow: 0 0 0 2px rgba(234, 88, 12, 0.15);
    }
    .ukut-create-submit {
      padding: 7px 14px;
      background: #ea580c;
      color: white;
      border: none;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .ukut-create-submit:hover {
      background: #c2410c;
    }

    /* ─── Toast ──────────────────────────────────────────── */
    .ukut-toast {
      position: absolute;
      bottom: 56px;
      right: 0;
      background: #059669;
      color: white;
      padding: 9px 16px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
      animation: ukut-slide-up 0.25s ease;
    }
    .ukut-toast--error {
      background: #dc2626;
    }
  `;
}
