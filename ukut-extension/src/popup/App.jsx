import React, { useState, useEffect } from 'react';
import { sendMessage, MSG } from '../lib/messaging.js';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const res = await sendMessage(MSG.CHECK_AUTH);
      if (res.authenticated) {
        setUser(res.user);
      }
    } catch (err) {
      console.error('Auth check failed:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleLoginSuccess(user) {
    setUser(user);
  }

  async function handleLogout() {
    try {
      await sendMessage(MSG.LOGOUT);
      setUser(null);
      setShowProfileMenu(false);
    } catch (err) {
      console.error('Logout failed:', err);
    }
  }

  function openUKut() {
    chrome.tabs.create({ url: 'https://ukut.vercel.app' });
  }

  if (loading) {
    return (
      <div className="w-[320px] h-[300px] flex items-center justify-center bg-ui-50">
        <div className="w-7 h-7 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col bg-ui-50 text-ui-900 font-sans relative overflow-x-hidden">
      {/* Header spanning full 100% width */}
      <div className="w-full bg-brand-600 text-white px-3.5 py-2.5 flex items-center justify-between shadow-xs">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-white/15 rounded-md flex items-center justify-center">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="4" width="20" height="16" rx="4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M10 9L15 12L10 15V9Z" fill="currentColor"/>
            </svg>
          </div>
          <span className="font-bold text-sm tracking-tight">UKut</span>
        </div>

        {/* Profile Avatar Icon */}
        {user ? (
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="w-7 h-7 rounded-full bg-white text-brand-700 font-black text-xs flex items-center justify-center shadow-xs hover:scale-105 transition-transform cursor-pointer relative"
              title="Account Menu"
            >
              {user.email?.[0]?.toUpperCase() || 'U'}
              <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-500 border-2 border-brand-600 rounded-full" />
            </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowProfileMenu(false)}
                />
                <div className="absolute right-0 top-8 z-50 w-48 bg-white rounded-xl shadow-xl border border-ui-200 py-1.5 text-xs text-ui-800 animate-in fade-in zoom-in-95">
                  <div className="px-3 py-2 border-b border-ui-100">
                    <p className="text-[10px] text-ui-400 font-medium uppercase tracking-wider">Signed in as</p>
                    <p className="font-semibold text-ui-900 truncate mt-0.5">{user.email}</p>
                  </div>
                  <button
                    onClick={() => { setShowProfileMenu(false); openUKut(); }}
                    className="w-full text-left px-3 py-2 hover:bg-ui-50 flex items-center gap-2 text-ui-700 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    <span>Open UKut Dashboard</span>
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 hover:bg-red-50 text-red-600 flex items-center gap-2 cursor-pointer border-t border-ui-100"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    <span>Sign Out</span>
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>

      {/* Main Content */}
      <div className="w-full">
        {user ? (
          <Dashboard user={user} onLogout={handleLogout} />
        ) : (
          <Login onSuccess={handleLoginSuccess} />
        )}
      </div>
    </div>
  );
}
