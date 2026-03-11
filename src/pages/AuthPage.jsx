import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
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
                const { error } = await signUp({ email, password });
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

    return (
        <div className="min-h-screen bg-[#0f1115] flex flex-col justify-center items-center p-4">
            <div className="w-full max-w-md bg-[#1a1d24] border border-[#2a2d35] rounded-2xl p-8 shadow-2xl relative overflow-hidden">
                {/* Decorative background glow */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-1/2 bg-blue-500/10 blur-[80px] pointer-events-none rounded-full"></div>

                <div className="relative z-10">
                    <div className="text-center mb-8">
                        <div className="flex justify-center mb-4">
                            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center transform rotate-3">
                                <span className="text-white font-bold text-xl -rotate-3">UK</span>
                            </div>
                        </div>
                        <h1 className="text-2xl font-bold text-white mb-2">Welcome to UKut</h1>
                        <p className="text-[#8c96ac]">{isLogin ? 'Sign in to access your dashboard' : 'Create an account to get started'}</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <Input
                            label="Email Address"
                            type="email"
                            icon={Mail}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            placeholder="you@example.com"
                        />

                        <Input
                            label="Password"
                            type="password"
                            icon={Lock}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                            placeholder="••••••••"
                        />

                        <Button
                            type="submit"
                            isLoading={loadingAuth}
                            className="w-full mt-4"
                        >
                            {isLogin ? 'Sign In' : 'Create Account'}
                        </Button>
                    </form>

                    <div className="mt-8 text-center pt-6 border-t border-[#2a2d35]">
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
