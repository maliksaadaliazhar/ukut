import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import AOS from 'aos';
import 'aos/dist/aos.css';
import {
  ArrowRight, PlayCircle, EyeOff, BarChart, Layers, Users,
  Youtube, GraduationCap, BookOpen, Code, FileText, Clock, Lock, Plus,
  Play, Pause, Settings, Maximize, ChevronDown, Edit3, Folder,
  Star, Share, ArrowLeft, Twitter, Github, Linkedin, Sun, Moon
} from 'lucide-react';
import DemoSection from '../components/DemoSection';

export default function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    AOS.init({
      duration: 800,
      easing: 'ease-out-cubic',
      once: true,
      offset: 50,
    });
  }, []);

  const handleGetStarted = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/signup');
    }
  };

  const handleSignIn = () => {
    navigate('/signup', { state: { tab: 'signin' } });
  };

  return (
    <div className="landing-scope bg-slate-50 text-slate-800 font-sans antialiased selection:bg-brand-500 selection:text-white overflow-x-hidden">

      {/* Ambient Background Glow */}
      <div className="fixed top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-brand-500/10 blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none"></div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4 transition-all duration-300" id="landing-navbar">
        <div className="max-w-6xl mx-auto glass-panel rounded-full px-6 py-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-display font-bold text-lg leading-none shadow-md shadow-brand-500/20">
              U
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-slate-900">UKut</span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#features" className="text-slate-600 hover:text-brand-600 transition-colors">Features</a>
            <a href="#how-it-works" className="text-slate-600 hover:text-brand-600 transition-colors">How it Works</a>
            <a href="#testimonials" className="text-slate-600 hover:text-brand-600 transition-colors">Stories</a>
            <a href="#demo" className="text-slate-600 hover:text-brand-600 transition-colors">Demo</a>
            <a href="#faq" className="text-slate-600 hover:text-brand-600 transition-colors">FAQ</a>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleTheme}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button onClick={handleSignIn} className="hidden md:block text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Sign In</button>
            <button onClick={handleGetStarted} className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-5 py-2.5 rounded-full transition-all transform hover:scale-105 hover:shadow-lg shadow-slate-900/20">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative pt-24 pb-12 sm:pt-32 sm:pb-20 lg:pt-48 lg:pb-32 overflow-hidden bg-grid-pattern">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">

          {/* Badge */}
          <div data-aos="fade-down" className="inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-white border border-slate-200 shadow-sm text-xs sm:text-sm font-medium text-slate-600 mb-6 sm:mb-8">
            <span className="flex h-2 w-2 rounded-full bg-brand-500 animate-pulse"></span>
            The Syllabus for YouTube
          </div>

          {/* Headlines */}
          <h1 data-aos="fade-up" data-aos-delay="100" className="relative font-display text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.12] sm:leading-[1.1] max-w-4xl mx-auto mb-4 sm:mb-6 z-10">
            Turn scattered videos into <br className="hidden md:block" />
            <span className="relative inline-block mt-1 sm:mt-2">
              <span className="absolute inset-0 bg-brand-500/25 blur-[60px] rounded-full scale-150 pointer-events-none -z-10"></span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-brand-400">structured learning.</span>
            </span>
          </h1>

          <p data-aos="fade-up" data-aos-delay="200" className="text-base sm:text-lg md:text-xl text-slate-600 max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed">
            UKut transforms the world's largest video library into your personal university. Build structured playlists, embed reading materials, and track your progress in one distraction-free space.
          </p>

          {/* CTAs */}
          <div data-aos="fade-up" data-aos-delay="300" className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-12 sm:mb-20">
            <button onClick={handleGetStarted} className="w-full sm:w-auto px-6 py-3.5 sm:px-8 sm:py-4 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-xl transition-all transform hover:-translate-y-1 flex items-center justify-center gap-2">
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </button>
            <a href="#demo" className="w-full sm:w-auto px-6 py-3.5 sm:px-8 sm:py-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium rounded-xl transition-all flex items-center justify-center gap-2 group">
              <PlayCircle className="w-5 h-5 text-slate-400 group-hover:text-brand-500 transition-colors" />
              See Demo
            </a>
          </div>

          {/* Dashboard Mockup */}
          <div data-aos="fade-up" data-aos-delay="400" className="relative mx-auto max-w-5xl rounded-2xl border border-slate-200/60 bg-white/50 p-2 shadow-2xl shadow-slate-200/50 backdrop-blur-xl">
            {/* Browser Chrome */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-white/80 rounded-t-xl">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                <div className="w-3 h-3 rounded-full bg-slate-200"></div>
                <div className="w-3 h-3 rounded-full bg-slate-200"></div>
              </div>
              <div className="mx-auto bg-slate-100 rounded-md px-32 py-1.5 text-xs text-slate-400 hidden sm:block">
                ukut.app/learn/computer-science-101
              </div>
            </div>

            {/* App Layout */}
            <div className="flex h-[340px] sm:h-[500px] bg-slate-50 rounded-b-xl overflow-hidden text-left relative">
              {/* Sidebar */}
              <div className="w-64 border-r border-slate-200 bg-white hidden md:flex flex-col p-5">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">My Syllabus</div>
                <div className="space-y-1 mb-8">
                  <div className="bg-brand-50 text-brand-700 px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between">
                    CS 101: Data Structures
                    <ChevronDown className="w-4 h-4" />
                  </div>
                  <div className="text-slate-600 hover:bg-slate-50 px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-between transition-colors">
                    Behavioral Economics
                  </div>
                </div>

                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Module Progress</div>
                <div className="mb-2 flex justify-between text-xs font-medium text-slate-600">
                  <span>Unit 2: Trees &amp; Graphs</span>
                  <span className="text-brand-600">65%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden mb-auto">
                  <div className="h-full bg-brand-500 rounded-full animate-fill-bar"></div>
                </div>

                {/* Collaborators */}
                <div className="pt-4 border-t border-slate-100 mt-auto">
                  <div className="text-xs text-slate-400 mb-3">Learning with</div>
                  <div className="flex -space-x-2">
                    <img src="https://i.pravatar.cc/150?img=32" alt="Student avatar" className="w-8 h-8 rounded-full border-2 border-white" />
                    <img src="https://i.pravatar.cc/150?img=12" alt="Student avatar" className="w-8 h-8 rounded-full border-2 border-white" />
                    <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 font-medium">+2</div>
                  </div>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex-1 p-6 md:p-8 overflow-y-auto relative">
                {/* Video Module */}
                <div className="bg-slate-900 rounded-xl aspect-video relative mb-6 shadow-lg shadow-slate-200/50 group overflow-hidden cursor-pointer">
                  <img src="https://images.unsplash.com/photo-1516116216624-53e697fedbea?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80" alt="Code on screen" className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-luminosity" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative flex items-center justify-center">
                      <div className="absolute inset-0 bg-brand-500 rounded-full animate-pulse-glow"></div>
                      <div className="relative w-16 h-16 bg-brand-500/90 backdrop-blur-sm rounded-full flex items-center justify-center text-white transform group-hover:scale-110 transition-transform">
                        <Play className="w-6 h-6 ml-1" />
                      </div>
                    </div>
                  </div>
                  {/* Video Controls */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                    <div className="h-1 w-full bg-white/30 rounded-full mb-3 overflow-hidden">
                      <div className="h-full bg-brand-500 w-1/3"></div>
                    </div>
                    <div className="flex items-center justify-between text-white/90">
                      <div className="flex items-center gap-4">
                        <Pause className="w-4 h-4" />
                        <span className="text-xs">12:04 / 45:20</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <Settings className="w-4 h-4" />
                        <Maximize className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Reading Material Cell */}
                <div className="flex gap-4 p-4 bg-white rounded-xl border border-slate-200 shadow-sm mb-4 items-start transform transition-transform hover:-translate-y-1 hover:shadow-md hover:border-brand-200 cursor-pointer">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-slate-900 mb-1">Required Reading: Big O Notation</h4>
                    <p className="text-xs text-slate-500 line-clamp-1">Read pages 45-52 before proceeding to the next video on Binary Trees.</p>
                  </div>
                  <div className="hidden sm:flex items-center text-xs font-medium text-slate-400 gap-1 bg-slate-50 px-2 py-1 rounded">
                    <Clock className="w-3 h-3" /> 15m
                  </div>
                </div>

                {/* Next Video Cell (Locked) */}
                <div className="flex gap-4 p-4 bg-slate-50/50 rounded-xl border border-slate-100 items-center opacity-70">
                  <div className="w-10 h-10 rounded-lg bg-slate-200 text-slate-400 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-slate-600">Video: Binary Search Trees</h4>
                  </div>
                </div>
              </div>

              {/* Floating action button */}
              <div className="absolute bottom-6 right-6 w-12 h-12 bg-slate-900 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer hidden md:flex">
                <Plus className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LOGO CLOUD */}
      <section className="py-10 border-y border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <p className="text-sm font-medium text-slate-400 mb-8 uppercase tracking-wider">Trusted by students learning from</p>
          <div className="flex flex-wrap justify-center items-center gap-10 md:gap-20 opacity-60 grayscale hover:grayscale-0 transition-all duration-700">
            
            {/* YouTube Logo exact mimic */}
            <div className="flex items-center gap-1.5 text-[#FF0000] transform transition-transform hover:scale-105 duration-300">
              <svg viewBox="0 0 24 24" className="w-8 h-8" fill="currentColor">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
              </svg>
              <span className="font-['Oswald',_sans-serif] font-bold text-[22px] tracking-tighter text-slate-900 mt-0.5">YouTube</span>
            </div>

            {/* MIT OpenCourseWare Logo exact mimic */}
            <div className="flex items-center gap-2 transform transition-transform hover:scale-105 duration-300">
              <div className="flex items-end gap-0.5 h-6 text-slate-900">
                <div className="w-[5px] h-full bg-current"></div>
                <div className="w-[5px] h-[75%] bg-current"></div>
                <div className="w-[5px] h-full bg-current"></div>
                <div className="w-1"></div>
                <div className="flex flex-col justify-between h-full w-[5px]">
                  <div className="w-full h-[5px] bg-red-600"></div>
                  <div className="w-full h-3/4 bg-current"></div>
                </div>
                <div className="w-1"></div>
                <div className="flex flex-col h-full gap-0.5">
                  <div className="w-[18px] h-[5px] bg-current -mb-0.5"></div>
                  <div className="w-[5px] h-[80%] mx-auto bg-current"></div>
                </div>
              </div>
              <div className="h-6 flex flex-col justify-end">
                <span className="font-sans font-bold text-sm leading-none tracking-tight text-slate-600">OpenCourseWare</span>
              </div>
            </div>

            {/* CrashCourse exact mimic */}
            <div className="flex items-center gap-2 transform transition-transform hover:scale-105 duration-300">
              <div className="font-sans font-black text-2xl tracking-tighter text-slate-900 italic flex items-center">
                <span className="text-green-500">Crash</span>
                <span className="text-yellow-500 -ml-0.5">Course</span>
              </div>
            </div>

            {/* freeCodeCamp exact mimic */}
            <div className="flex items-center font-mono font-bold text-xl text-[#0a0a23] dark:text-slate-900 transform transition-transform hover:scale-105 duration-300">
              <span className="text-slate-400 font-light mr-1">(</span>
              <svg viewBox="0 0 24 24" className="w-5 h-5 mx-1" fill="currentColor">
                <path d="M12.062 0c-1.343.125-2.223.73-3.66 2.015-1.127 1.01-1.047 1.638-1.503 3.033-.497 1.52.28 1.488.083 2.502-.132.684-.666 1.777-1.144 2.12-.393.284-.683.475-1.42.067a9.387 9.387 0 0 0-2.31-1.037c-1.196-.4-1.92.515-2.14 1.455-.384 1.64.062 2.89.5 4.09 1.143 3.125 3.732 5.674 6.942 6.643 3.257.985 6.786.6 9.68-1.084 3.73-2.17 5.92-6.526 5.37-10.777-.306-2.372-1.464-4.52-2.91-6.27-.47-.57-1.405-1.13-1.614-.86-.543.7-.01 2.378-.718 3.18-.55.624-.95 1.053-1.58.625-.567-.384-1.11-1.1-1.11-1.782 0-1.045-.294-2.17.65-3.08-1.077 1.545-2.43 2.105-3.02 3.14-.3.53-.485 1.157-.59 1.77-.14 1.015.01 1.765.23 2.766-.632-.888-.95-2.023-.95-3.11 0-1.832.607-3.69 1.258-5.385l.13-.33z"/>
              </svg>
              <span>freeCodeCamp</span>
              <span className="text-slate-400 font-light ml-1">)</span>
            </div>

          </div>
        </div>
      </section>

      {/* FEATURES BENTO GRID */}
      <section id="features" className="py-24 bg-slate-50 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="mb-16 md:w-2/3">
            <h2 data-aos="fade-right" className="font-display text-3xl md:text-4xl font-bold text-slate-900 mb-4">Design your curriculum. <br/>Control your focus.</h2>
            <p data-aos="fade-right" data-aos-delay="100" className="text-slate-600 text-lg">We took the best educational content in the world and gave it the structure of a premium university course.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Feature 1: Distraction Free */}
            <div data-aos="fade-up" className="md:col-span-8 bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-brand-50 rounded-full blur-3xl -mr-20 -mt-20 transition-transform group-hover:scale-110"></div>
              <div className="relative z-10 flex flex-col h-full">
                <div className="w-12 h-12 bg-slate-50 text-slate-700 rounded-xl flex items-center justify-center mb-6 border border-slate-100 group-hover:bg-brand-50 group-hover:text-brand-600 group-hover:border-brand-100 transition-colors">
                  <EyeOff className="w-6 h-6" />
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900 mb-3">Distraction-Free Learning</h3>
                <p className="text-slate-600 mb-8 max-w-md">Focus mode enabled. We strip away the algorithm, recommendations, and comments, leaving only the knowledge.</p>
                <div className="mt-auto bg-slate-50 rounded-xl border border-slate-100 p-4 flex gap-4 items-center">
                  <div className="w-full bg-white h-24 rounded-lg border border-slate-100 shadow-sm p-3 flex gap-3 relative overflow-hidden">
                    <div className="absolute right-8 top-1/2 -translate-y-1/2 w-32 h-0.5 bg-red-400 rotate-12 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-200"></div>
                    <div className="absolute right-8 top-1/2 -translate-y-1/2 w-32 h-0.5 bg-red-400 -rotate-12 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-200"></div>
                    <div className="w-24 h-full bg-slate-100 rounded"></div>
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-2 w-3/4 bg-slate-200 rounded"></div>
                      <div className="h-2 w-1/2 bg-slate-200 rounded"></div>
                    </div>
                    <div className="w-32 hidden sm:flex flex-col gap-2 border-l border-slate-100 pl-3 opacity-30 group-hover:opacity-10 transition-opacity duration-500">
                      <div className="text-[8px] text-slate-400 font-bold">UP NEXT</div>
                      <div className="h-8 w-full bg-slate-200 rounded"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature 2: Progress */}
            <div data-aos="fade-up" data-aos-delay="100" className="md:col-span-4 bg-slate-900 rounded-2xl p-8 border border-slate-800 shadow-sm hover:border-slate-700 transition-colors group relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-brand-600/20 via-transparent to-transparent opacity-50"></div>
              <div className="relative z-10 flex flex-col h-full text-white">
                <div className="w-12 h-12 bg-slate-800 text-white rounded-xl flex items-center justify-center mb-6 border border-slate-700 group-hover:bg-brand-500 group-hover:border-brand-400 transition-colors">
                  <BarChart className="w-6 h-6" />
                </div>
                <h3 className="font-display text-2xl font-bold mb-3">Progress Tracking</h3>
                <p className="text-slate-400 mb-8">Stop losing your place. Visual progress bars keep you accountable.</p>
                <div className="mt-auto space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5 text-slate-300">
                      <span>JavaScript Mastery</span>
                      <span className="text-brand-400 font-bold">82%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-brand-500 w-[82%] rounded-full group-hover:shadow-[0_0_10px_rgba(249,115,22,0.8)] transition-shadow"></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1.5 text-slate-300">
                      <span>System Design</span>
                      <span className="text-brand-400 font-bold">14%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-brand-500 w-[14%] rounded-full"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature 3: Playlists */}
            <div data-aos="fade-up" className="md:col-span-4 bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-shadow group">
              <div className="flex flex-col h-full">
                <div className="w-12 h-12 bg-slate-50 text-slate-700 rounded-xl flex items-center justify-center mb-6 border border-slate-100 group-hover:bg-brand-50 group-hover:text-brand-600 group-hover:border-brand-100 transition-colors">
                  <Layers className="w-6 h-6" />
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900 mb-3">Structured Playlists</h3>
                <p className="text-slate-600 mb-8">Interleave videos with PDFs, articles, and notes to build a complete curriculum.</p>
                <div className="mt-auto flex flex-col gap-2">
                  <div className="bg-slate-50 border border-slate-100 rounded p-2 flex items-center gap-2 transform transition-transform group-hover:translate-x-2">
                    <Youtube className="w-4 h-4 text-slate-400" />
                    <div className="h-1.5 w-24 bg-slate-200 rounded"></div>
                  </div>
                  <div className="bg-brand-50 border border-brand-100 rounded p-2 flex items-center gap-2 transform transition-transform group-hover:translate-x-4 delay-75">
                    <FileText className="w-4 h-4 text-brand-500" />
                    <div className="h-1.5 w-32 bg-brand-200 rounded"></div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2 flex items-center gap-2 transform transition-transform group-hover:translate-x-2 delay-150">
                    <Youtube className="w-4 h-4 text-slate-400" />
                    <div className="h-1.5 w-20 bg-slate-200 rounded"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature 4: Collaboration */}
            <div data-aos="fade-up" data-aos-delay="100" className="md:col-span-8 bg-white rounded-2xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-shadow group overflow-hidden relative">
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -ml-20 -mb-20 transition-transform group-hover:scale-110"></div>
              <div className="relative z-10 flex flex-col md:flex-row gap-8 h-full">
                <div className="flex-1">
                  <div className="w-12 h-12 bg-slate-50 text-slate-700 rounded-xl flex items-center justify-center mb-6 border border-slate-100 group-hover:bg-blue-50 group-hover:text-blue-600 group-hover:border-blue-100 transition-colors">
                    <Users className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-slate-900 mb-3">Learn Together</h3>
                  <p className="text-slate-600 mb-4">Share your curated syllabi with friends, study groups, or the world. Collaboration is built in.</p>
                  <span className="text-brand-600 font-medium text-sm flex items-center gap-1 hover:gap-2 transition-all cursor-pointer">
                    See how sharing works <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
                <div className="flex-1 flex items-center justify-center">
                  <div className="relative w-full max-w-xs aspect-square">
                    {/* Central Node */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 bg-white rounded-xl shadow-lg border border-slate-100 flex items-center justify-center z-20 group-hover:scale-110 transition-transform duration-500">
                      <div className="w-8 h-8 rounded bg-brand-100 text-brand-600 flex items-center justify-center">
                        <Folder className="w-4 h-4" />
                      </div>
                    </div>
                    {/* Connecting Lines */}
                    <svg className="absolute inset-0 w-full h-full text-slate-200 pointer-events-none" viewBox="0 0 200 200">
                      <line x1="100" y1="100" x2="40" y2="40" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" className="group-hover:stroke-brand-300 transition-colors duration-500" />
                      <line x1="100" y1="100" x2="160" y2="50" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" className="group-hover:stroke-brand-300 transition-colors duration-500" />
                      <line x1="100" y1="100" x2="150" y2="160" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" className="group-hover:stroke-brand-300 transition-colors duration-500" />
                    </svg>
                    {/* User Nodes */}
                    <img src="https://i.pravatar.cc/150?img=47" alt="User" className="absolute top-[20%] left-[20%] -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-2 border-white shadow-md z-10 animate-float" />
                    <img src="https://i.pravatar.cc/150?img=11" alt="User" className="absolute top-[25%] left-[80%] -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-2 border-white shadow-md z-10 animate-float-delayed" />
                    <img src="https://i.pravatar.cc/150?img=68" alt="User" className="absolute top-[80%] left-[75%] -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-2 border-white shadow-md z-10 animate-float" style={{ animationDelay: '1.5s' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-24 bg-white border-t border-slate-200 overflow-hidden">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-20">
            <span className="text-brand-600 font-semibold tracking-wide text-sm uppercase mb-2 block">Workflow</span>
            <h2 data-aos="fade-up" className="font-display text-3xl md:text-4xl font-bold text-slate-900">Three steps to mastery.</h2>
          </div>

          <div className="relative">
            <div className="absolute left-6 md:left-1/2 top-0 bottom-0 w-px bg-slate-200 -translate-x-1/2"></div>

            {/* Step 1 */}
            <div data-aos="fade-up" className="relative flex flex-col md:flex-row items-start md:items-center mb-16 md:mb-24 group">
              <div className="md:w-1/2 md:pr-12 md:text-right mb-6 md:mb-0 pl-16 md:pl-0">
                <h3 className="font-display text-2xl font-bold text-slate-900 mb-2">1. Create a syllabus</h3>
                <p className="text-slate-600">Give your learning journey a name, set your goals, and outline the topics you want to conquer.</p>
              </div>
              <div className="absolute left-6 md:left-1/2 w-12 h-12 bg-white border-4 border-slate-100 rounded-full flex items-center justify-center -translate-x-1/2 shadow-sm group-hover:border-brand-200 transition-colors z-10">
                <div className="w-4 h-4 bg-brand-500 rounded-full group-hover:scale-125 transition-transform"></div>
              </div>
              <div className="md:w-1/2 md:pl-12 pl-16 w-full">
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl shadow-sm">
                  <div className="flex items-center gap-3 border-b border-slate-200 pb-3 mb-3">
                    <div className="w-8 h-8 bg-brand-100 text-brand-600 rounded flex items-center justify-center">
                      <Edit3 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs text-slate-400 font-medium">New Syllabus</div>
                      <div className="text-sm font-semibold text-slate-800">Advanced React Patterns</div>
                    </div>
                  </div>
                  <div className="h-2 w-3/4 bg-slate-200 rounded mb-2"></div>
                  <div className="h-2 w-1/2 bg-slate-200 rounded"></div>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div data-aos="fade-up" className="relative flex flex-col md:flex-row-reverse items-start md:items-center mb-16 md:mb-24 group">
              <div className="md:w-1/2 md:pl-12 mb-6 md:mb-0 pl-16 md:pl-0">
                <h3 className="font-display text-2xl font-bold text-slate-900 mb-2">2. Add materials</h3>
                <p className="text-slate-600">Paste YouTube links. Drop in PDFs. Add Notion pages. Interleave them in the exact order you want to learn.</p>
              </div>
              <div className="absolute left-6 md:left-1/2 w-12 h-12 bg-white border-4 border-slate-100 rounded-full flex items-center justify-center -translate-x-1/2 shadow-sm group-hover:border-blue-200 transition-colors z-10">
                <div className="w-4 h-4 bg-blue-500 rounded-full group-hover:scale-125 transition-transform"></div>
              </div>
              <div className="md:w-1/2 md:pr-12 pl-16 w-full">
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl shadow-sm space-y-2">
                  <div className="bg-white border border-slate-200 p-2 rounded flex items-center gap-3">
                    <Youtube className="w-4 h-4 text-red-500" />
                    <span className="text-xs font-medium text-slate-700">Hooks Deep Dive</span>
                  </div>
                  <div className="h-0.5 w-full bg-blue-500 relative">
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-blue-500"></div>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 p-2 rounded flex items-center gap-3 opacity-80">
                    <FileText className="w-4 h-4 text-blue-500" />
                    <span className="text-xs font-medium text-blue-700">React Docs: Custom Hooks</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div data-aos="fade-up" className="relative flex flex-col md:flex-row items-start md:items-center group">
              <div className="md:w-1/2 md:pr-12 md:text-right mb-6 md:mb-0 pl-16 md:pl-0">
                <h3 className="font-display text-2xl font-bold text-slate-900 mb-2">3. Track &amp; Collaborate</h3>
                <p className="text-slate-600">Watch your progress bar fill up. Share your syllabus link so others can follow your path.</p>
              </div>
              <div className="absolute left-6 md:left-1/2 w-12 h-12 bg-white border-4 border-slate-100 rounded-full flex items-center justify-center -translate-x-1/2 shadow-sm group-hover:border-green-200 transition-colors z-10">
                <div className="w-4 h-4 bg-green-500 rounded-full group-hover:scale-125 transition-transform"></div>
              </div>
              <div className="md:w-1/2 md:pl-12 pl-16 w-full">
                <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl shadow-sm flex items-center justify-center gap-4">
                  {/* Circular Progress SVG */}
                  <div className="relative w-16 h-16">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path className="text-slate-200" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                      <path className="text-green-500" strokeDasharray="100, 100" strokeDashoffset="25" strokeWidth="3" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-700">75%</div>
                  </div>
                  <div className="flex -space-x-3">
                    <img src="https://i.pravatar.cc/150?img=1" alt="Collaborator" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" />
                    <img src="https://i.pravatar.cc/150?img=5" alt="Collaborator" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" />
                    <div className="w-10 h-10 rounded-full border-2 border-white bg-slate-100 shadow-sm flex items-center justify-center">
                      <Share className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="py-24 bg-slate-50 border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 data-aos="fade-up" className="font-display text-3xl md:text-4xl font-bold text-slate-900">Learners love the structure.</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Testimonial 1 */}
            <div data-aos="fade-up" data-aos-delay="0" className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex gap-1 text-brand-500 mb-6">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-slate-700 mb-8 leading-relaxed">"I was trying to learn Python using YouTube, but I kept getting distracted by gaming videos. UKut put blinders on me. Now I treat my playlist like a real university course."</p>
              <div className="flex items-center gap-3 mt-auto">
                <img src="https://i.pravatar.cc/150?img=33" alt="Marcus" className="w-10 h-10 rounded-full bg-slate-100" />
                <div>
                  <div className="text-sm font-bold text-slate-900">Marcus T.</div>
                  <div className="text-xs text-slate-500">Self-taught Developer</div>
                </div>
              </div>
            </div>

            {/* Testimonial 2 (Featured) */}
            <div data-aos="fade-up" data-aos-delay="100" className="bg-brand-600 p-8 rounded-2xl border border-brand-500 shadow-md transform md:-translate-y-4">
              <div className="flex gap-1 text-slate-900 mb-6">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-white mb-8 leading-relaxed text-lg font-medium">"Being able to place a PDF reading assignment right between two lecture videos is a game changer. It feels like Notion and YouTube had a baby."</p>
              <div className="flex items-center gap-3 mt-auto">
                <img src="https://i.pravatar.cc/150?img=44" alt="Sarah" className="w-10 h-10 rounded-full border border-brand-400" />
                <div>
                  <div className="text-sm font-bold text-white">Sarah Jenkins</div>
                  <div className="text-xs text-brand-200">CompSci Student</div>
                </div>
              </div>
            </div>

            {/* Testimonial 3 */}
            <div data-aos="fade-up" data-aos-delay="200" className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex gap-1 text-brand-500 mb-6">
                {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
              </div>
              <p className="text-slate-700 mb-8 leading-relaxed">"I curated a syllabus for 3D modeling using free videos, added my own practice files, and shared it with my study group. The progress tracking keeps us all accountable."</p>
              <div className="flex items-center gap-3 mt-auto">
                <img src="https://i.pravatar.cc/150?img=60" alt="David" className="w-10 h-10 rounded-full bg-slate-100" />
                <div>
                  <div className="text-sm font-bold text-slate-900">David Chen</div>
                  <div className="text-xs text-slate-500">Design Lead</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DEMO SECTION */}
      <DemoSection />

      {/* FAQ SECTION */}
      <section id="faq" className="py-24 bg-slate-950 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-brand-600/10 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[100px] pointer-events-none"></div>

        <div className="max-w-4xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <h2 data-aos="fade-up" className="font-display text-4xl md:text-5xl font-bold mb-4">Got questions?</h2>
            <p data-aos="fade-up" data-aos-delay="100" className="text-slate-400 text-lg">We've got answers. Start learning for free today.</p>
          </div>

          <div className="max-w-2xl mx-auto">
            <div className="space-y-4">
              {[
                { q: 'Is UKut completely free?', a: 'Yes, the core platform is free. We believe everyone should have access to structured learning tools. We may introduce premium features for power users and educators in the future, but the free plan will always remain fully functional.' },
                { q: 'Does UKut host the videos?', a: 'No. We embed standard YouTube videos directly into our distraction-free player. You simply paste the URL of any public YouTube video, and we handle the formatting and progress tracking.' },
                { q: 'Can I track my progress?', a: "Absolutely. That's one of our core features. As you complete videos and check off reading assignments, your visual progress bar updates. You'll always know exactly where you left off." },
                { q: 'Can I share my syllabus?', a: 'Yes! Every syllabus generates a unique sharing link. You can send this to friends, post it on Reddit, or share it with a study group. They can clone your syllabus and start tracking their own progress.' },
              ].map((faq, i) => (
                <details key={i} className="group bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <summary className="flex items-center justify-between p-5 cursor-pointer font-medium text-slate-200">
                    {faq.q}
                    <span className="transition group-open:rotate-180">
                      <ChevronDown className="w-5 h-5 text-slate-500" />
                    </span>
                  </summary>
                  <div className="p-5 pt-0 text-slate-400 text-sm leading-relaxed border-t border-slate-800/50 mt-1">
                    {faq.a}
                  </div>
                </details>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-16">
            <button onClick={handleGetStarted} className="px-8 py-4 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl transition-all transform hover:-translate-y-1">
              Get Started Free
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 py-12 border-t border-slate-900">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center text-white font-display font-bold text-xs leading-none">
                U
              </div>
              <span className="font-display font-bold text-lg tracking-tight text-white">UKut</span>
            </div>

            <div className="flex items-center gap-6 text-sm text-slate-400">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
              <span className="hover:text-white transition-colors cursor-pointer">Terms</span>
              <span className="hover:text-white transition-colors cursor-pointer">Privacy</span>
            </div>

            <div className="flex items-center gap-4 text-slate-500">
              <span className="hover:text-white transition-colors cursor-pointer"><Twitter className="w-5 h-5" /></span>
              <span className="hover:text-white transition-colors cursor-pointer"><Github className="w-5 h-5" /></span>
              <span className="hover:text-white transition-colors cursor-pointer"><Linkedin className="w-5 h-5" /></span>
            </div>
          </div>
          <div className="mt-8 text-center md:text-left text-xs text-slate-600">
            &copy; 2024 UKut Learning Platform. Not affiliated with YouTube or Google LLC.
          </div>
        </div>
      </footer>
    </div>
  );
}
