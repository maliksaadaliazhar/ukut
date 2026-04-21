import { useState, useRef } from 'react';
import {
  Youtube, ArrowRight, Play, Pause, Volume2, VolumeX, Settings, Maximize,
  EyeOff, Layers, BookOpen, BarChart2, FileText, AlignLeft, Lock, Plus, FlaskConical,
  ChevronRight, ChevronLeft, Check, Subtitles
} from 'lucide-react';
import YouTube from 'react-youtube';

// Extract YouTube video ID from a URL
function extractVideoId(url) {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export default function DemoSection() {
  const [inputUrl, setInputUrl] = useState('');
  const [activeVideoId, setActiveVideoId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoTitle, setVideoTitle] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [activeSettingsMenu, setActiveSettingsMenu] = useState('main'); // 'main', 'speed', 'quality'
  const [quality, setQuality] = useState('Auto');
  const [captionsOn, setCaptionsOn] = useState(false);
  const playerRef = useRef(null);
  const videoContainerRef = useRef(null);

  const handleLoadDemo = () => {
    const videoId = extractVideoId(inputUrl);
    if (videoId) {
      setActiveVideoId(videoId);
      setIsPlaying(true);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleLoadDemo();
    }
  };

  const onPlayerReady = (event) => {
    playerRef.current = event.target;
    const data = event.target.getVideoData();
    if (data && data.title) {
      setVideoTitle(data.title);
    }
  };

  const onPlayerStateChange = (event) => {
    // YT.PlayerState: 1 = playing, 2 = paused
    setIsPlaying(event.data === 1);
    if (event.data === 1) {
      const data = event.target.getVideoData();
      if (data && data.title) {
        setVideoTitle(data.title);
      }
    }
  };

  const togglePlayPause = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const toggleMute = () => {
    if (!playerRef.current) return;
    if (isMuted) {
      playerRef.current.unMute();
      playerRef.current.setVolume(volume === 0 ? 50 : volume);
      if (volume === 0) setVolume(50);
      setIsMuted(false);
    } else {
      playerRef.current.mute();
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (e) => {
    const val = parseInt(e.target.value);
    setVolume(val);
    if (playerRef.current) {
      playerRef.current.setVolume(val);
      if (val === 0) {
        playerRef.current.mute();
        setIsMuted(true);
      } else if (isMuted) {
        playerRef.current.unMute();
        setIsMuted(false);
      }
    }
  };

  const toggleFullscreen = () => {
    if (!videoContainerRef.current) return;
    if (!document.fullscreenElement) {
      videoContainerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <section id="demo" className="py-24 bg-white border-t border-slate-200 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6">

        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-xs font-semibold text-blue-600 mb-6 uppercase tracking-wider">
            <FlaskConical className="w-3.5 h-3.5" /> Interactive Preview
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4">
            Try UKut instantly.
          </h2>
          <p className="text-lg text-slate-600 leading-relaxed">
            Paste a YouTube link below and experience how we transform chaotic videos into a structured, academic learning environment.
          </p>
        </div>

        {/* Demo Input */}
        <div className="max-w-3xl mx-auto mb-16">
          <div className="bg-white p-2 md:p-3 rounded-2xl md:rounded-full border border-slate-200 shadow-lg shadow-slate-200/50 flex flex-col md:flex-row items-center gap-3 relative z-20 focus-within:ring-4 focus-within:ring-brand-500/20 focus-within:border-brand-300 transition-all">
            <div className="flex-1 w-full flex items-center gap-3 px-4 py-2">
              <Youtube className="w-6 h-6 text-slate-400 shrink-0" />
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Paste a YouTube link here..."
                className="w-full bg-transparent border-none focus:ring-0 text-slate-700 font-medium placeholder-slate-400 text-base md:text-lg outline-none"
              />
            </div>
            <button
              onClick={handleLoadDemo}
              className="w-full md:w-auto px-8 py-3.5 md:py-3 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl md:rounded-full transition-colors flex items-center justify-center gap-2 shrink-0 group"
            >
              Load Demo
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* The Application Mockup */}
        <div className="max-w-5xl mx-auto bg-white rounded-2xl md:rounded-3xl border border-slate-200/80 shadow-2xl shadow-slate-300/40 overflow-hidden relative">

          {/* Window Chrome */}
          <div className="h-12 bg-slate-50 border-b border-slate-100 flex items-center px-4 justify-between">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-slate-300"></div>
              <div className="w-3 h-3 rounded-full bg-slate-300"></div>
              <div className="w-3 h-3 rounded-full bg-slate-300"></div>
            </div>
            <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5 bg-white px-3 py-1 rounded-md border border-slate-200 shadow-sm">
              <Lock className="w-3 h-3" /> ukut.app/learn/demo
            </div>
            <div className="w-12"></div>
          </div>

          <div className="flex flex-col lg:flex-row">

            {/* Left Column: Video & Features */}
            <div className="lg:w-2/3 flex flex-col">

              {/* Video Player Area */}
              <div className="p-4 md:p-6 lg:p-8 bg-white">
                <div ref={videoContainerRef} className="aspect-video bg-slate-900 rounded-xl md:rounded-2xl relative overflow-hidden group shadow-lg shadow-slate-200">
                  {activeVideoId ? (
                    <>
                      <YouTube
                        videoId={activeVideoId}
                        opts={{
                          width: '100%',
                          height: '100%',
                          playerVars: {
                            autoplay: 1,
                            modestbranding: 1,
                            rel: 0,
                            controls: 0,
                            showinfo: 0,
                          },
                        }}
                        onReady={onPlayerReady}
                        onStateChange={onPlayerStateChange}
                        className="absolute inset-0 w-full h-full"
                        iframeClassName="absolute inset-0 w-full h-full"
                      />
                      {/* Overlay Controls */}
                      <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 bg-gradient-to-t from-black/80 to-transparent z-10 pointer-events-auto">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="text-xs font-bold px-2 py-1 bg-brand-500 text-white rounded uppercase tracking-wider">Focus Mode</div>
                          <div className="text-sm font-medium text-white/90 truncate">{videoTitle || 'Loading...'}</div>
                        </div>
                        <div className="flex items-center justify-between text-white/90">
                          <div className="flex items-center gap-4 md:gap-6">
                            <button onClick={togglePlayPause} className="hover:text-brand-400 transition-colors">
                              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                            </button>
                            <button onClick={toggleMute} className="hover:text-brand-400 transition-colors">
                              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                            </button>
                          </div>
                          <div className="flex items-center gap-4 md:gap-6">
                            <div className="relative">
                              <button 
                                onClick={() => {
                                  if (showSettings) {
                                    setShowSettings(false);
                                    setActiveSettingsMenu('main');
                                  } else {
                                    setShowSettings(true);
                                  }
                                }} 
                                className={`hover:text-brand-400 transition-colors flex items-center gap-1 ${showSettings ? 'text-brand-400' : ''}`}
                                title="Settings"
                              >
                                <Settings className={`w-5 h-5 ${showSettings ? 'rotate-90' : ''} transition-transform duration-300`} />
                              </button>
                              
                              {/* Settings Popover Menu */}
                              {showSettings && (
                                <div className="absolute bottom-full right-0 mb-4 w-56 bg-slate-900/95 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden text-sm shadow-2xl origin-bottom-right animate-in fade-in zoom-in-95 duration-200">
                                  {activeSettingsMenu === 'main' && (
                                    <div className="py-2">
                                      <button onClick={() => setActiveSettingsMenu('speed')} className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/10 transition-colors">
                                        <span className="flex items-center gap-3"><Play className="w-4 h-4" /> Playback speed</span>
                                        <span className="text-white/60 text-xs flex items-center gap-1">{playbackRate === 1 ? 'Normal' : `${playbackRate}x`} <ChevronRight className="w-3 h-3" /></span>
                                      </button>
                                      <button onClick={() => setActiveSettingsMenu('quality')} className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/10 transition-colors border-t border-white/5">
                                        <span className="flex items-center gap-3"><Settings className="w-4 h-4" /> Quality</span>
                                        <span className="text-white/60 text-xs flex items-center gap-1">{quality} <ChevronRight className="w-3 h-3" /></span>
                                      </button>
                                      <button onClick={() => setCaptionsOn(!captionsOn)} className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/10 transition-colors border-t border-white/5">
                                        <span className="flex items-center gap-3"><Subtitles className="w-4 h-4" /> Captions</span>
                                        <span className="text-white/60 text-xs">{captionsOn ? 'English' : 'Off'}</span>
                                      </button>
                                    </div>
                                  )}
                                  
                                  {activeSettingsMenu === 'speed' && (
                                    <div className="py-2">
                                      <button onClick={() => setActiveSettingsMenu('main')} className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-white/10 text-white/70 font-medium border-b border-white/10 mb-1 transition-colors">
                                        <ChevronLeft className="w-4 h-4" /> Playback speed
                                      </button>
                                      {[0.5, 1, 1.25, 1.5, 2].map(rate => (
                                        <button 
                                          key={rate} 
                                          onClick={() => { 
                                            setPlaybackRate(rate); 
                                            playerRef.current?.setPlaybackRate(rate); 
                                            setShowSettings(false); 
                                            setTimeout(() => setActiveSettingsMenu('main'), 300);
                                          }} 
                                          className="w-full text-left px-10 py-2 hover:bg-white/10 relative transition-colors"
                                        >
                                          {playbackRate === rate && <Check className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white" />}
                                          {rate === 1 ? 'Normal' : `${rate}x`}
                                        </button>
                                      ))}
                                    </div>
                                  )}

                                  {activeSettingsMenu === 'quality' && (
                                    <div className="py-2">
                                      <button onClick={() => setActiveSettingsMenu('main')} className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-white/10 text-white/70 font-medium border-b border-white/10 mb-1 transition-colors">
                                        <ChevronLeft className="w-4 h-4" /> Quality
                                      </button>
                                      {['1080p Premium', '1080p HD', '720p', '480p', 'Auto'].map(q => (
                                        <button 
                                          key={q} 
                                          onClick={() => { 
                                            setQuality(q); 
                                            setShowSettings(false); 
                                            setTimeout(() => setActiveSettingsMenu('main'), 300);
                                          }} 
                                          className="w-full text-left px-10 py-2 hover:bg-white/10 relative transition-colors"
                                        >
                                          {quality === q && <Check className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white" />}
                                          {q}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            <button onClick={toggleFullscreen} className="hover:text-brand-400 transition-colors">
                              <Maximize className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Placeholder */}
                      <img
                        src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80"
                        alt="Academic lecture placeholder"
                        className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-luminosity group-hover:opacity-70 transition-opacity duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                      {/* Play Button */}
                      <div className="absolute inset-0 flex items-center justify-center cursor-pointer" onClick={() => { if (inputUrl) handleLoadDemo(); }}>
                        <div className="relative flex items-center justify-center">
                          <div className="absolute inset-0 bg-brand-500 rounded-full animate-pulse-glow"></div>
                          <div className="relative w-16 h-16 md:w-20 md:h-20 bg-brand-500/90 backdrop-blur-sm rounded-full flex items-center justify-center text-white transform group-hover:scale-110 transition-transform duration-300 shadow-xl">
                            <Play className="w-8 h-8 ml-1" />
                          </div>
                        </div>
                      </div>
                      {/* Controls Chrome */}
                      <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="text-xs font-bold px-2 py-1 bg-brand-500 text-white rounded uppercase tracking-wider">Focus Mode</div>
                          <div className="text-sm font-medium text-white/90">Paste a link & hit Load Demo</div>
                        </div>
                        <div className="h-1.5 w-full bg-white/20 rounded-full mb-3 overflow-hidden">
                          <div className="h-full bg-brand-500 w-[15%] relative">
                            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow"></div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-white/90">
                          <div className="flex items-center gap-4 md:gap-6">
                            <Pause className="w-5 h-5" />
                            <Volume2 className="w-5 h-5" />
                            <span className="text-xs md:text-sm font-medium">08:24 / 56:12</span>
                          </div>
                          <div className="flex items-center gap-4 md:gap-6">
                            <Settings className="w-5 h-5" />
                            <Maximize className="w-5 h-5" />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Feature Highlights */}
              <div className="px-4 md:px-6 lg:px-8 pb-8 lg:pb-10 border-t lg:border-t-0 border-slate-100 lg:mt-auto">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Why learn this way?</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                      <EyeOff className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Distraction-free</h4>
                      <p className="text-xs text-slate-500 leading-relaxed mt-1">No comments, no sidebar algorithms, no auto-playing clickbait.</p>
                    </div>
                  </div>
                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Structured Playlists</h4>
                      <p className="text-xs text-slate-500 leading-relaxed mt-1">Organize disjointed videos into a logical, step-by-step curriculum.</p>
                    </div>
                  </div>
                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Add Reading Notes</h4>
                      <p className="text-xs text-slate-500 leading-relaxed mt-1">Embed PDFs or text notes directly between video modules.</p>
                    </div>
                  </div>
                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                      <BarChart2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Track Progress</h4>
                      <p className="text-xs text-slate-500 leading-relaxed mt-1">Visual indicators keep you accountable and show how far you've come.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Syllabus Sidebar */}
            <div className="lg:w-1/3 bg-slate-50 border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col">
              {/* Sidebar Header */}
              <div className="p-6 border-b border-slate-200 bg-white">
                <h2 className="font-display font-bold text-lg text-slate-900 mb-1">Demo Syllabus</h2>
                <p className="text-xs text-slate-500 mb-4">Curated by you</p>
                {/* Progress */}
                <div className="flex justify-between items-end mb-2">
                  <span className="text-xs font-semibold text-slate-700">Course Progress</span>
                  <span className="text-xs font-bold text-brand-600">33%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full w-1/3 relative">
                    <div className="absolute inset-0 bg-white/20 animate-shimmer"></div>
                  </div>
                </div>
              </div>

              {/* Syllabus Items */}
              <div className="p-4 space-y-3 flex-grow overflow-y-auto">
                {/* Active Video Lesson */}
                <div className="bg-white rounded-xl border border-brand-200 shadow-sm shadow-brand-100/50 p-4 relative overflow-hidden group cursor-pointer">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-500"></div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center shrink-0 text-brand-600">
                      <Play className="w-4 h-4 fill-current" />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-brand-500 uppercase tracking-wider mb-1">Now Playing</div>
                      <h4 className="text-sm font-bold text-slate-900 mb-1 leading-tight">
                        {videoTitle || 'Lesson 1: Introduction to Algorithms'}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Youtube className="w-3.5 h-3.5" /> Video • 56m
                      </div>
                    </div>
                  </div>
                </div>

                {/* Reading Material */}
                <div className="bg-white rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all p-4 cursor-pointer group">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center shrink-0 text-blue-500 group-hover:bg-blue-100 transition-colors">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-700 group-hover:text-slate-900 mb-1 leading-tight transition-colors">Lesson 2: Big O Notation Cheat Sheet</h4>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <AlignLeft className="w-3.5 h-3.5" /> Reading • 10m
                      </div>
                    </div>
                  </div>
                </div>

                {/* Locked */}
                <div className="bg-slate-50/50 rounded-xl border border-slate-100 p-4 opacity-75">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0 text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-slate-500 mb-1 leading-tight">Lesson 3: Advanced Data Structures</h4>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Youtube className="w-3.5 h-3.5" /> Video • 42m
                      </div>
                    </div>
                  </div>
                </div>

                {/* Add Module */}
                <button className="w-full py-3 mt-2 border-2 border-dashed border-slate-200 rounded-xl text-sm font-semibold text-slate-400 hover:text-brand-600 hover:border-brand-200 hover:bg-brand-50 transition-all flex items-center justify-center gap-2">
                  <Plus className="w-4 h-4" /> Add Module
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
