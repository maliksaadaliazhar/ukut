import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Mail, Lock } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [username, setUsername] = useState('');
    const [usernameError, setUsernameError] = useState('');
    const [loadingAuth, setLoadingAuth] = useState(false);
    const [error, setError] = useState('');

    const { signIn, signUp, user } = useAuth();
    const navigate = useNavigate();

    // If already logged in, go to dashboard
    useEffect(() => {
        if (user) {
            navigate('/dashboard');
        }
    }, [user, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoadingAuth(true);

        try {
            if (isLogin) {
                const { error } = await signIn({ email, password });
                if (error) throw error;
                toast.success('Successfully logged in!');
                navigate('/dashboard');
            } else {
                if (usernameError) {
                    throw new Error('Please fix the errors before submitting');
                }
                if (!firstName.trim() || !lastName.trim() || !username.trim()) {
                    throw new Error('All fields are required');
                }

                const { data: existingUser, error: checkError } = await supabase
                    .from('profiles')
                    .select('username')
                    .eq('username', username)
                    .maybeSingle();
                    
                if (existingUser) {
                    throw new Error('Username is already taken');
                }

                const { error } = await signUp({ 
                    email, 
                    password,
                    options: {
                        data: {
                            first_name: firstName.trim(),
                            last_name: lastName.trim(),
                            username: username.trim()
                        }
                    }
                });
                if (error) throw error;
                toast.success('Registration successful! You can now log in.');
                setIsLogin(true);
            }
        } catch (err) {
            toast.error(err.message || 'Authentication failed');
        } finally {
            setLoadingAuth(false);
        }
    };

    const handleSafeUsernameChange = (e) => {
        let val = e.target.value.toLowerCase();
        
        if (/[^a-z0-9_]/.test(val)) {
            setUsernameError('Username can only contain lowercase letters, numbers, and underscores.');
            return;
        } else {
            setUsernameError('');
        }
        
        setUsername(val);
    };

    return (
        <div className="min-h-screen bg-[#0c0d10] flex flex-col justify-center items-center p-4">
            {/* Decorative Background Glow */}
            <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-[#F4845F]/5 blur-[120px] pointer-events-none rounded-full"></div>

            <div className="w-full max-w-md relative z-10">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-4">
                        <div className="w-14 h-14 bg-[#F4845F] rounded-2xl flex items-center justify-center shadow-[0_8px_32px_rgba(244,132,95,0.3)]">
                            <span className="text-white font-bold text-2xl">UK</span>
                        </div>
                    </div>
                    <h1 className="text-2xl font-bold text-[#F0F0F0] mb-2">Welcome to UKut</h1>
                    <p className="text-[#8B8FA3]">{isLogin ? 'Sign in to access your dashboard' : 'Create an account to get started'}</p>
                </div>

                {/* Auth Card */}
                <div className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl p-8 shadow-[0_16px_64px_rgba(0,0,0,0.4)]">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {!isLogin && (
                            <>
                                <Input
                                    label="First Name"
                                    type="text"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    required
                                    placeholder="John"
                                />
                                <Input
                                    label="Last Name"
                                    type="text"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    required
                                    placeholder="Doe"
                                />
                                <div>
                                    <Input
                                        label="Username"
                                        type="text"
                                        value={username}
                                        onChange={handleSafeUsernameChange}
                                        required
                                        placeholder="johndoe_99"
                                    />
                                    {usernameError && (
                                        <p className="text-[#EF4444] text-sm mt-1 ml-1">{usernameError}</p>
                                    )}
                                </div>
                            </>
                        )}
                        <Input
                            label="Email"
                            type="email"
                            icon={Mail}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            placeholder="hello@example.com"
                        />

                        <Input
                            label="Password"
                            type="password"
                            icon={Lock}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                            placeholder="Enter password"
                        />

                        <Button
                            type="submit"
                            isLoading={loadingAuth}
                            className="w-full mt-4 py-3.5 text-base font-semibold uppercase tracking-wider"
                        >
                            {isLogin ? 'Sign In' : 'Create Account'}
                        </Button>
                    </form>

                    <div className="mt-8 text-center pt-6 border-t border-[rgba(255,255,255,0.06)]">
                        <Button
                            variant="ghost"
                            size="sm"
                            type="button"
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setError('');
                            }}
                        >
                            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
