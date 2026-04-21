import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { ArrowRight, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Onboarding() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [loading, setLoading] = useState(false);

  // If they already have a profile, skip onboarding
  useEffect(() => {
    if (profile) {
      navigate('/dashboard', { replace: true });
    }
  }, [profile, navigate]);

  // Pre-fill name from Google Metadata if available
  useEffect(() => {
    if (user && user.user_metadata) {
      const fullName = user.user_metadata.full_name || '';
      if (fullName && !firstName && !lastName) {
        const parts = fullName.split(' ');
        setFirstName(parts[0] || '');
        setLastName(parts.slice(1).join(' ') || '');
      }
    }
  }, [user]);

  const handleSafeUsernameChange = (e) => {
    let raw = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setUsername(raw);
    setUsernameError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;

    if (username.length < 3) {
      setUsernameError('Username must be at least 3 characters');
      return;
    }

    setLoading(true);
    
    try {
      // 1. Check if username is taken
      const { data: existingUser, error: searchError } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .maybeSingle();

      if (searchError) throw searchError;
      
      if (existingUser && existingUser.id !== user.id) {
        setUsernameError('This username is already taken. Try another.');
        setLoading(false);
        return;
      }

      // 2. Create profile
      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          username: username,
          first_name: firstName,
          last_name: lastName
        }, { onConflict: 'id' });

      if (upsertError) throw upsertError;

      // 3. Update global state and proceed
      await refreshProfile();
      toast.success('Welcome to UKut!');
      navigate('/dashboard', { replace: true });
      
    } catch (err) {
      console.error('[Onboarding] Error:', err);
      toast.error('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClasses = "w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all duration-200";
  const labelClasses = "block text-sm font-semibold text-slate-700 mb-1.5";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center py-12 px-6 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* Decorative Background Elements similar to Landing Page */}
      <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-brand-600/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[100px] pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 w-full">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center text-white font-display font-bold text-2xl leading-none shadow-lg shadow-brand-500/30">
            U
          </div>
        </div>
        
        <div className="text-center mb-10">
          <h2 className="font-display text-4xl font-extrabold text-slate-900 tracking-tight flex items-center justify-center gap-2">
            Almost there <Sparkles className="w-8 h-8 text-brand-500" />
          </h2>
          <p className="mt-3 text-base text-slate-500 max-w-sm mx-auto">
            You're logged in with Google! We just need a few details to finish setting up your profile.
          </p>
        </div>

        <div className="bg-white py-10 px-6 sm:px-12 shadow-xl shadow-slate-200/50 sm:rounded-3xl border border-slate-100">
          <form className="space-y-6" onSubmit={handleSubmit}>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="fname" className={labelClasses}>First Name</label>
                <input
                  type="text"
                  id="fname"
                  placeholder="Jane"
                  className={inputClasses}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="lname" className={labelClasses}>Last Name</label>
                <input
                  type="text"
                  id="lname"
                  placeholder="Doe"
                  className={inputClasses}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="username" className={labelClasses}>Choose a Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-slate-400 text-sm font-medium">@</span>
                </div>
                <input
                  type="text"
                  id="username"
                  placeholder="janedoe"
                  className={`${inputClasses} pl-8`}
                  value={username}
                  onChange={handleSafeUsernameChange}
                  required
                />
              </div>
              {usernameError ? (
                <p className="text-red-500 text-xs mt-2 font-medium">{usernameError}</p>
              ) : (
                <p className="text-slate-500 text-xs mt-2">Visible to other students for collaboration.</p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || !firstName || !lastName || !username}
                className="w-full py-3.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl text-lg transition-all transform hover:-translate-y-0.5 hover:shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-white"></div>
                ) : (
                  <>
                    Complete Setup
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
            
          </form>
        </div>
      </div>
    </div>
  );
}
