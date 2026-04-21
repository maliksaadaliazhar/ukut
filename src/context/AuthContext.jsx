import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    // Tracks whether we've actually finished checking the profile.
    // This prevents ProtectedRoute from redirecting to onboarding
    // before the profile has had a chance to load.
    const [profileChecked, setProfileChecked] = useState(false);

    const fetchProfile = useCallback(async (userId, userObj = null) => {
        if (!userId) {
            setProfile(null);
            setProfileChecked(true);
            return;
        }
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .maybeSingle();
            
            if (!error && data) {
                setProfile(data);
            } else if (userObj && userObj.user_metadata && userObj.user_metadata.username) {
                // Profile missing but metadata exists from signup, auto-create it
                const { data: newProfile, error: autoCreateError } = await supabase
                    .from('profiles')
                    .upsert({
                        id: userId,
                        username: userObj.user_metadata.username,
                        first_name: userObj.user_metadata.first_name,
                        last_name: userObj.user_metadata.last_name
                    }, { onConflict: 'id' })
                    .select()
                    .single();
                
                if (!autoCreateError && newProfile) {
                    setProfile(newProfile);
                } else {
                    setProfile(null);
                }
            } else {
                setProfile(null);
            }
        } catch (err) {
            console.error('[AuthContext] Error fetching profile:', err);
            setProfile(null);
        } finally {
            setProfileChecked(true);
        }
    }, []);

    useEffect(() => {
        let mounted = true;
        let initialLoadDone = false;

        // Listen for ALL auth events including INITIAL_SESSION.
        // INITIAL_SESSION fires once on registration and gives us the
        // current session (or null) without needing a separate getSession() call.
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                if (!mounted) return;

                const currentUser = session?.user ?? null;
                setUser(currentUser);

                if (currentUser) {
                    // Defer the profile fetch slightly to allow Supabase internals
                    // (like token refresh) to settle before making DB calls.
                    // This avoids using an expired token for the profile query.
                    setTimeout(async () => {
                        if (!mounted) return;
                        await fetchProfile(currentUser.id, currentUser);
                        if (mounted) {
                            initialLoadDone = true;
                            setLoading(false);
                        }
                    }, 0);
                } else {
                    setProfile(null);
                    setProfileChecked(true);
                    initialLoadDone = true;
                    setLoading(false);
                }
            }
        );

        // Safety timeout: if auth hasn't resolved in 8 seconds,
        // try getSession() as a fallback, and if that also fails,
        // force loading to false so the app is never stuck.
        const timeoutId = setTimeout(async () => {
            if (!mounted || initialLoadDone) return;
            console.warn('[AuthContext] Auth listener slow, trying getSession fallback...');
            
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!mounted || initialLoadDone) return;
                
                const currentUser = session?.user ?? null;
                setUser(currentUser);
                
                if (currentUser) {
                    await fetchProfile(currentUser.id, currentUser);
                } else {
                    setProfile(null);
                    setProfileChecked(true);
                }
            } catch (err) {
                console.error('[AuthContext] Fallback getSession failed:', err);
                if (mounted) {
                    setUser(null);
                    setProfile(null);
                    setProfileChecked(true);
                }
            } finally {
                if (mounted) {
                    initialLoadDone = true;
                    setLoading(false);
                }
            }
        }, 8000);

        return () => {
            mounted = false;
            clearTimeout(timeoutId);
            subscription.unsubscribe();
        };
    }, [fetchProfile]);

    const value = {
        signUp: (data) => supabase.auth.signUp(data),
        signIn: (data) => supabase.auth.signInWithPassword(data),
        signInWithGoogle: () => supabase.auth.signInWithOAuth({ 
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/dashboard`
            }
        }),
        signOut: () => supabase.auth.signOut(),
        refreshProfile: async () => {
            if (user) await fetchProfile(user.id);
        },
        user,
        profile,
        loading,
        profileChecked,
    };

    return (
        <AuthContext.Provider value={value}>
            {loading ? (
                <div className="min-h-screen bg-[#0c0d10] flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F4845F]"></div>
                </div>
            ) : (
                children
            )}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
};
