import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Star } from 'lucide-react';
import toast from 'react-hot-toast';

const reviews = [
  {
    text: '"Finally a way to organize my YouTube learning. The progress tracking keeps me accountable, and this completely changed how I study."',
    name: 'Ahmed K.',
    role: 'Self Learner',
    avatar: 'https://i.pravatar.cc/150?img=11',
    roleColor: 'text-brand-400',
    accentColor: 'from-brand-500/20',
  },
  {
    text: '"I can track my progress across 5 different playlists. The structure is incredible—this feels exactly like Coursera, but for YouTube."',
    name: 'Sarah Jenkins',
    role: 'CS Student',
    avatar: 'https://i.pravatar.cc/150?img=44',
    roleColor: 'text-blue-400',
    accentColor: 'from-blue-500/20',
  },
  {
    text: '"Being able to place reading material right inside video playlists is insanely useful. It connects all my resources in one timeline."',
    name: 'Ali M.',
    role: 'Full-Stack Developer',
    avatar: 'https://i.pravatar.cc/150?img=53',
    roleColor: 'text-green-400',
    accentColor: 'from-green-500/20',
  },
  {
    text: '"Distraction-free YouTube learning is exactly what I needed. No algorithms, no recommended videos—just the syllabus."',
    name: 'Hassan R.',
    role: 'Student',
    avatar: 'https://i.pravatar.cc/150?img=12',
    roleColor: 'text-purple-400',
    accentColor: 'from-purple-500/20',
  },
];

export default function AuthPage() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(location.state?.tab || 'signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Review carousel state
  const [currentReview, setCurrentReview] = useState(0);
  const intervalRef = useRef(null);

  const { signIn, signUp, signInWithGoogle, user } = useAuth();
  const navigate = useNavigate();

  // If already logged in, go to dashboard
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Review auto-rotation
  const startRotation = useCallback(() => {
    intervalRef.current = setInterval(() => {
      setCurrentReview((prev) => (prev + 1) % reviews.length);
    }, 4000);
  }, []);

  const stopRotation = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    startRotation();
    return () => stopRotation();
  }, [startRotation, stopRotation]);

  const goToReview = (index) => {
    stopRotation();
    setCurrentReview(index);
    startRotation();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoadingAuth(true);

    try {
      if (activeTab === 'signin') {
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

        const { data: existingUser } = await supabase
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
              username: username.trim(),
            },
          },
        });
        if (error) throw error;
        toast.success('Registration successful! You can now log in.');
        setActiveTab('signin');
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

  const switchTab = (tab) => {
    setActiveTab(tab);
  };

  const inputClasses = "w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all duration-200";
  const labelClasses = "block text-sm font-semibold text-slate-700 mb-1.5";

  return (
    <div className="auth-scope min-h-screen flex flex-col lg:flex-row w-full bg-white">

      {/* LEFT PANE: AUTHENTICATION */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between min-h-screen relative overflow-y-auto">

        {/* Top Nav / Logo */}
        <div className="p-6 md:p-10 flex items-center justify-between w-full z-10">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-display font-bold text-lg leading-none shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              U
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-slate-900">UKut</span>
          </button>
          <button onClick={() => navigate('/')} className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </button>
        </div>

        {/* Form Container */}
        <div className="w-full max-w-md mx-auto px-6 py-8 flex-1 flex flex-col justify-center">

          <div className="mb-8 text-center">
            <h1 className="font-display text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Welcome to UKut</h1>
            <p className="text-slate-500 text-sm">Turn scattered videos into structured learning.</p>
          </div>

          {/* Tab Switcher */}
          <div className="bg-slate-100 p-1 rounded-xl flex relative mb-8">
            <div
              className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-white rounded-lg shadow-sm transition-transform duration-300 ease-out"
              style={{ transform: activeTab === 'signup' ? 'translateX(100%)' : 'translateX(0)' }}
            ></div>
            <button
              onClick={() => switchTab('signin')}
              className={`relative z-10 w-1/2 py-2.5 text-sm font-semibold transition-colors ${activeTab === 'signin' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => switchTab('signup')}
              className={`relative z-10 w-1/2 py-2.5 text-sm font-semibold transition-colors ${activeTab === 'signup' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Sign Up
            </button>
          </div>

          {/* SIGN IN FORM */}
          <div className={`w-full transition-all duration-300 ${activeTab === 'signin' ? 'block animate-in fade-in' : 'hidden'}`}>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email-in" className={labelClasses}>Email address</label>
                <input
                  type="email"
                  id="email-in"
                  placeholder="you@example.com"
                  className={inputClasses}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password-in" className="block text-sm font-semibold text-slate-700">Password</label>
                  <span className="text-xs font-medium text-brand-600 hover:text-brand-700 cursor-pointer">Forgot password?</span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password-in"
                    placeholder="••••••••"
                    className={`${inputClasses} pr-10`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingAuth}
                className="w-full py-3.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl transition-all transform hover:-translate-y-0.5 hover:shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loadingAuth ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-600">
              Don't have an account?{' '}
              <button type="button" onClick={() => switchTab('signup')} className="font-semibold text-brand-600 hover:text-brand-700 transition-colors">
                Sign up free
              </button>
            </p>
          </div>

          {/* SIGN UP FORM */}
          <div className={`w-full transition-all duration-300 ${activeTab === 'signup' ? 'block animate-in fade-in' : 'hidden'}`}>
            <form onSubmit={handleSubmit} className="space-y-4">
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
                <label htmlFor="username" className={labelClasses}>Username</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-slate-400 text-sm">@</span>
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
                {usernameError && (
                  <p className="text-red-500 text-xs mt-1.5">{usernameError}</p>
                )}
              </div>

              <div>
                <label htmlFor="email-up" className={labelClasses}>Email address</label>
                <input
                  type="email"
                  id="email-up"
                  placeholder="you@example.com"
                  className={inputClasses}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="password-up" className={labelClasses}>Password</label>
                <input
                  type="password"
                  id="password-up"
                  placeholder="Create a strong password"
                  className={inputClasses}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
                <p className="mt-1.5 text-xs text-slate-500">Must be at least 6 characters long.</p>
              </div>

              <button
                type="submit"
                disabled={loadingAuth}
                className="w-full py-3.5 mt-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl transition-all transform hover:-translate-y-0.5 hover:shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loadingAuth ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                ) : (
                  'Get Started Free'
                )}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <button type="button" onClick={() => switchTab('signin')} className="font-semibold text-brand-600 hover:text-brand-700 transition-colors">
                Sign in
              </button>
            </p>
          </div>

          {/* OAuth Section */}
          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-3 bg-white text-slate-400 font-medium">OR</span>
              </div>
            </div>

            <div className="mt-6">
              <button 
                type="button" 
                onClick={signInWithGoogle} 
                className="w-full py-3.5 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-3 shadow-sm"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>
            </div>
          </div>
        </div>

        {/* Footer Links */}
        <div className="p-6 md:p-10 text-center z-10">
          <p className="text-xs text-slate-500">
            By proceeding, you agree to our{' '}
            <span className="font-medium text-slate-700 hover:text-brand-600 transition-colors cursor-pointer">Terms of Service</span> and{' '}
            <span className="font-medium text-slate-700 hover:text-brand-600 transition-colors cursor-pointer">Privacy Policy</span>.
          </p>
        </div>
      </div>

      {/* RIGHT PANE: ROTATING REVIEWS */}
      <div className="w-full lg:w-1/2 bg-slate-950 relative overflow-hidden flex flex-col justify-center items-center p-8 lg:p-20 min-h-[600px] lg:min-h-screen border-t lg:border-t-0 lg:border-l border-slate-800">

        {/* Ambient Background */}
        <div className="absolute inset-0 bg-grid-pattern-dark pointer-events-none opacity-50"></div>
        <div className="absolute top-[-20%] right-[-10%] w-[70%] h-[70%] rounded-full bg-brand-600/20 blur-[120px] pointer-events-none animate-float"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-blue-600/10 blur-[100px] pointer-events-none animate-float-delayed"></div>

        {/* Decorative SVG */}
        <svg className="absolute inset-0 w-full h-full text-slate-800/30 pointer-events-none" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
          <circle cx="500" cy="500" r="400" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 12" />
          <circle cx="500" cy="500" r="300" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M100,500 L900,500 M500,100 L500,900" stroke="currentColor" strokeWidth="0.5" />
        </svg>

        {/* Reviews Container */}
        <div
          className="relative w-full max-w-lg z-10 h-[400px] flex items-center justify-center"
          onMouseEnter={stopRotation}
          onMouseLeave={startRotation}
        >
          {reviews.map((review, i) => (
            <div
              key={i}
              className={`absolute inset-0 flex flex-col justify-center transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                i === currentReview
                  ? 'opacity-100 translate-y-0 scale-100'
                  : 'opacity-0 translate-y-8 scale-95 pointer-events-none'
              }`}
            >
              <div className="dark-glass rounded-3xl p-8 md:p-10 shadow-2xl shadow-black/60 relative group transform transition-transform hover:scale-[1.02]">
                <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl ${review.accentColor} to-transparent rounded-tr-3xl`}></div>

                <div className="flex gap-1 text-brand-500 mb-6">
                  {[...Array(5)].map((_, j) => <Star key={j} className="w-4 h-4 fill-current" />)}
                </div>

                <h3 className="text-xl md:text-2xl font-display font-medium text-white leading-relaxed mb-8">
                  {review.text}
                </h3>

                <div className="flex items-center gap-4 mt-auto">
                  <img src={review.avatar} alt={review.name} className="w-12 h-12 rounded-full border-2 border-slate-700 object-cover" />
                  <div>
                    <div className="text-base font-bold text-white">{review.name}</div>
                    <div className={`text-sm ${review.roleColor}`}>{review.role}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Dots */}
        <div className="flex items-center justify-center gap-2 mt-8 z-10">
          {reviews.map((_, i) => (
            <button
              key={i}
              onClick={() => goToReview(i)}
              className={`rounded-full transition-all duration-300 ${
                i === currentReview
                  ? 'w-8 h-2 bg-brand-500'
                  : 'w-2 h-2 bg-slate-700 hover:bg-slate-500'
              }`}
              aria-label={`Go to review ${i + 1}`}
            ></button>
          ))}
        </div>

        <div className="mt-12 text-center z-10">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-widest mb-4">Trusted by learners from</div>
          <div className="flex items-center justify-center gap-6 opacity-40 text-white text-sm font-display font-bold">
            <span>MIT</span>
            <span>freeCodeCamp</span>
            <span>Coursera</span>
          </div>
        </div>
      </div>
    </div>
  );
}
