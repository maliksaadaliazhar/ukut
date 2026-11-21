import React, { useState } from 'react';
import { sendMessage, MSG } from '../lib/messaging.js';

export default function Login({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setError('');

    try {
      const res = await sendMessage(MSG.LOGIN, { email, password });
      if (res.success) {
        onSuccess(res.user);
      }
    } catch (err) {
      setError(err.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4">
      <div className="text-center mb-4">
        <h2 className="text-base font-bold text-ui-900">Sign in to UKut</h2>
        <p className="text-ui-500 text-xs mt-0.5">
          Save YouTube videos directly to your playlists
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-2.5 py-1.5">
            {error}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-semibold text-ui-700 mb-1">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-2.5 py-1.5 bg-white border border-ui-200 rounded-lg text-ui-900 text-xs placeholder:text-ui-400 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-shadow"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-ui-700 mb-1">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-2.5 py-1.5 bg-white border border-ui-200 rounded-lg text-ui-900 text-xs placeholder:text-ui-400 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-shadow"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading || !email || !password}
          className="w-full py-2 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white font-bold rounded-lg transition-colors text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
        >
          {loading ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Signing in...
            </>
          ) : (
            'Sign In'
          )}
        </button>
      </form>

      <p className="text-center text-ui-400 text-[11px] mt-4">
        Need an account?{' '}
        <a
          href="https://ukut.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand-600 hover:text-brand-700 font-semibold"
        >
          Sign up on UKut
        </a>
      </p>
    </div>
  );
}
