import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Play, Loader2, Video as VideoIcon, Edit3, ListVideo, FileText, Bookmark, Brain, MessageSquare, Plus, Minus, PanelRightClose, PanelRightOpen } from 'lucide-react';
import Layout from '../components/Layout';
import ReactPlayer from 'react-player';
import YouTube from 'react-youtube';
import EditModal from '../components/EditModal';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import ProgressBadge from '../components/ui/ProgressBadge';
import Input from '../components/ui/Input';

export default function VideoPlayer() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [video, setVideo] = useState(null);
    const [allVideos, setAllVideos] = useState([]);
    const [isPlaying, setIsPlaying] = useState(true);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [editEntity, setEditEntity] = useState(null);
    const [showFullDesc, setShowFullDesc] = useState(false);

    // Collapsible Right Sidebar State
    const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(() => {
        try {
            return localStorage.getItem('ukut_player_sidebar_open') !== 'false';
        } catch {
            return true;
        }
    });

    const toggleRightSidebar = () => {
        setIsRightSidebarOpen(prev => {
            const next = !prev;
            try {
                localStorage.setItem('ukut_player_sidebar_open', String(next));
            } catch {
                // Ignore storage errors
            }
            return next;
        });
    };

    const [activeSidebarTab, setActiveSidebarTab] = useState('queue');
    const [notes, setNotes] = useState('');
    const [bookmarks, setBookmarks] = useState([]);
    const [newBookmarkLabel, setNewBookmarkLabel] = useState('');
    const [savingNotes, setSavingNotes] = useState(false);
    const notesTimeoutRef = useRef(null);

    useEffect(() => {
        if (video) {
            setNotes(video.notes || '');
            setBookmarks(video.bookmarks || []);
        }
    }, [video?.id]);

    const handleNotesChange = (e) => {
        const val = e.target.value;
        setNotes(val);
        setSavingNotes(true);
        if (notesTimeoutRef.current) clearTimeout(notesTimeoutRef.current);
        notesTimeoutRef.current = setTimeout(async () => {
            try { 
                await supabase.from('videos').update({ notes: val }).eq('id', video.id); 
            } catch {
                // Ignore background notes save error
            }
            setSavingNotes(false);
        }, 1000);
    };

    const handleAddBookmark = async () => {
        const time = playedSecondsRef.current;
        const newBookmark = { id: Date.now(), time, label: newBookmarkLabel };
        const updatedBookmarks = [...bookmarks, newBookmark].sort((a,b) => a.time - b.time);
        setBookmarks(updatedBookmarks);
        setNewBookmarkLabel('');
        try { 
            await supabase.from('videos').update({ bookmarks: updatedBookmarks }).eq('id', video.id); 
        } catch {
            // Ignore bookmarks update error
        }
    };

    const handleDeleteBookmark = async (e, idToDelete) => {
        e.stopPropagation();
        const updatedBookmarks = bookmarks.filter(b => b.id !== idToDelete);
        setBookmarks(updatedBookmarks);
        try { 
            await supabase.from('videos').update({ bookmarks: updatedBookmarks }).eq('id', video.id); 
        } catch {
            // Ignore bookmark deletion error
        }
    };

    const formatTime = (seconds) => {
        if (!seconds) return '0:00';
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        if (hrs > 0) return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const [durationSeconds, setDurationSeconds] = useState(0);
    const [isCompleted, setIsCompleted] = useState(false);

    // Progress Tracking State
    const playerRef = useRef(null);
    const [playedSeconds, setPlayedSeconds] = useState(0);
    const playedSecondsRef = useRef(0);
    const [, setIsReady] = useState(false);
    const progressIntervalRef = useRef(null);

    const userId = user?.id;

    useEffect(() => {
        if (userId) fetchData();
    }, [id, userId]);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        setIsReady(false);
        setPlayedSeconds(0); 
        try {
            const [currentRes, allRes] = await Promise.all([
                supabase.from('videos').select('*').eq('id', id).single(),
                supabase.from('videos').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
            ]);

            if (currentRes.error) throw currentRes.error;
            setVideo(currentRes.data);
            setAllVideos(allRes.data || []);
            
            if (currentRes.data.progress_seconds) {
                setPlayedSeconds(currentRes.data.progress_seconds);
                playedSecondsRef.current = currentRes.data.progress_seconds;
            }
            if (currentRes.data.duration_seconds) {
                setDurationSeconds(currentRes.data.duration_seconds);
            }
            setIsCompleted(currentRes.data.is_completed || false);
        } catch (err) {
            console.error('Error fetching video:', err.message);
            setError('Video not found.');
        } finally {
            setLoading(false);
        }
    };

    // --- Progress Tracking Logic ---
    
    const saveProgress = async (currentSeconds, options = { reset: false }) => {
        if (options.reset) {
            try {
                await supabase
                    .from('videos')
                    .update({ progress_seconds: 0, is_completed: false })
                    .eq('id', id)
                    .eq('user_id', user.id);
                setPlayedSeconds(0);
                playedSecondsRef.current = 0;
                setIsCompleted(false);
            } catch (err) {
                console.error('Failed to reset video progress:', err);
            }
            return;
        }

        if (!currentSeconds || currentSeconds < 5) {
            return;
        }
        
        try {
            const roundedSeconds = Math.floor(currentSeconds);
            const prevSeconds = video?.progress_seconds || 0;
            const deltaSeconds = Math.max(0, roundedSeconds - prevSeconds);

            const updates = { 
                progress_seconds: roundedSeconds,
                last_watched_at: new Date().toISOString()
            };

            if (durationSeconds > 0 && (currentSeconds / durationSeconds) >= 0.9) {
                updates.is_completed = true;
                if (!isCompleted) setIsCompleted(true);
            }

            const { error } = await supabase
                .from('videos')
                .update(updates)
                .eq('id', id)
                .eq('user_id', user.id);
                
            if (error) console.error('[DEBUG] Update error from Supabase:', error);

            // ── Activity log + watch time tracking ──
            if (deltaSeconds > 0) {
                supabase.from('activity_logs').insert({
                    user_id: user.id,
                    video_id: id,
                    playlist_id: null,
                    seconds_watched: deltaSeconds,
                    session_date: new Date().toISOString().slice(0, 10),
                }).then(({ error: logErr }) => {
                    if (logErr) console.error('[activity_log] insert error:', logErr.message);
                });

                supabase.rpc('increment_watch_seconds', {
                    p_user_id: user.id,
                    p_delta: deltaSeconds,
                }).then(({ error: rpcErr }) => {
                    if (rpcErr) console.error('[watch_seconds] rpc error:', rpcErr.message);
                });
            }
        } catch (err) {
            console.error('Failed to save video progress:', err);
        }
    };

    const handleDuration = async (duration) => {
        const rounded = Math.floor(duration);
        if (rounded !== durationSeconds) {
            setDurationSeconds(rounded);
        }
        if (video && !video.duration_seconds && rounded > 0) {
            await supabase
                .from('videos')
                .update({ duration_seconds: rounded })
                .eq('id', id)
                .eq('user_id', user.id);
        }
    };

    useEffect(() => {
        return () => {
             const finalSeconds = playedSecondsRef.current;
             console.log('[DEBUG] Unmounting component or ID changed. finalSeconds is:', finalSeconds);
             if (finalSeconds > 5) {
                 saveProgress(finalSeconds);
             }
        };
    }, [id]);

    useEffect(() => {
        let intervalId;
        if (isPlaying) {
            intervalId = setInterval(() => {
                const currentSeconds = playedSecondsRef.current;
                console.log('[DEBUG] 20s interval save trigger');
                if (currentSeconds > 5) {
                    saveProgress(currentSeconds);
                }
            }, 20000);
        }
        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [isPlaying, id, user?.id]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                console.log('[DEBUG] Tab hidden -> visibilitychange save trigger');
                const currentSeconds = playedSecondsRef.current;
                if (currentSeconds > 5) {
                    saveProgress(currentSeconds);
                }
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [id, user?.id]);

    const startProgressTracking = (player) => {
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        
        progressIntervalRef.current = setInterval(async () => {
            if (player && typeof player.getCurrentTime === 'function') {
                try {
                    const currentProgress = await player.getCurrentTime();
                    if (typeof currentProgress === 'number' && !isNaN(currentProgress)) {
                        setPlayedSeconds(currentProgress);
                        playedSecondsRef.current = currentProgress;
                    }
                } catch {
                    // Ignore errors if player unloads during interval
                }
            }
        }, 1000);
    };

    const stopProgressTracking = () => {
        if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
            progressIntervalRef.current = null;
        }
    };

    const handleReady = async (event) => {
        const player = event.target;
        playerRef.current = player;
        setIsReady(true);
        
        if (typeof player.getDuration === 'function') {
            try {
                const duration = await player.getDuration();
                if (duration > 0) handleDuration(duration);
            } catch {
                // Ignore duration read error
            }
        }
        
        if (video?.progress_seconds > 0 && !isCompleted) {
            player.seekTo(video.progress_seconds, true);
        }
    };

    const handlePlay = (event) => {
        setIsPlaying(true);
        startProgressTracking(event.target);
    };

    const handlePause = () => {
        setIsPlaying(false);
        stopProgressTracking();
        console.log('[DEBUG] handlePause triggered');
        saveProgress(playedSeconds);
    };
    
    useEffect(() => {
        return () => stopProgressTracking();
    }, []);
    // --------------------------------

    const extractYoutubeId = (url) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const handleVideoSelect = (selectedVideo) => {
        navigate(`/video/${selectedVideo.id}`);
    };

    const handleVideoEnded = () => {
        const currentIndex = allVideos.findIndex(v => v.id === id);
        if (currentIndex < allVideos.length - 1) {
            navigate(`/video/${allVideos[currentIndex + 1].id}`);
        } else {
            setIsPlaying(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
                </div>
            </Layout>
        );
    }

    if (error || !video) {
        return (
            <Layout>
                <div className="flex flex-col items-center justify-center text-center p-8 h-80 max-w-md mx-auto my-12 bg-white rounded-2xl border border-ui-200 shadow-sm">
                    <VideoIcon className="w-16 h-16 text-ui-300 mb-4" />
                    <h1 className="text-2xl font-bold text-ui-900 mb-2">Oops!</h1>
                    <p className="text-ui-500 mb-8">{error || 'Could not load this video.'}</p>
                    <Link
                        to="/dashboard/videos"
                        className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-sm shadow-brand-500/20"
                    >
                        Back to Videos
                    </Link>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="max-w-7xl mx-auto w-full p-3 sm:p-6 md:p-8 flex flex-col lg:flex-row gap-4 sm:gap-6 relative">
                {/* Main Player Area */}
                <div className="flex-1 flex flex-col min-w-0">
                    {/* Header: Breadcrumbs + Sidebar Toggle */}
                    <div className="flex items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
                        <div className="flex items-center gap-1.5 sm:gap-2 text-ui-500 h-6 overflow-hidden whitespace-nowrap text-xs sm:text-sm font-medium flex-1 min-w-0">
                            <Link to="/dashboard/videos" className="hover:text-ui-900 transition-colors shrink-0">
                                Videos
                            </Link>
                            <span className="text-ui-400 shrink-0 font-medium">&gt;</span>
                            <span className="text-ui-900 font-semibold truncate">
                                {video.title}
                            </span>
                        </div>

                        {/* Toggle Right Sidebar Button */}
                        <button
                            onClick={toggleRightSidebar}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shadow-sm cursor-pointer shrink-0 ${
                                isRightSidebarOpen
                                    ? 'bg-white border-ui-200 text-ui-600 hover:text-ui-900 hover:bg-ui-50'
                                    : 'bg-brand-50 border-brand-200 text-brand-600 hover:bg-brand-100 hover:border-brand-300'
                            }`}
                            title={isRightSidebarOpen ? "Collapse Queue & Tools" : "Open Queue, Notes & Bookmarks"}
                        >
                            {isRightSidebarOpen ? (
                                <>
                                    <PanelRightClose className="w-3.5 h-3.5 text-ui-400" />
                                    <span className="hidden sm:inline">Hide Sidebar</span>
                                </>
                            ) : (
                                <>
                                    <PanelRightOpen className="w-3.5 h-3.5 text-brand-600" />
                                    <span>Show Queue & Notes</span>
                                </>
                            )}
                        </button>
                    </div>

                    {/* Video Player */}
                    <div 
                        className="w-full bg-slate-950 aspect-video rounded-2xl overflow-hidden shadow-2xl shadow-slate-300/40 relative flex items-center justify-center border border-ui-200 shrink-0"
                        style={{ pointerEvents: 'auto' }}
                    >
                        {video.source === 'youtube' ? (
                            <YouTube
                                videoId={extractYoutubeId(video.url)}
                                opts={{
                                    width: '100%',
                                    height: '100%',
                                    playerVars: {
                                        autoplay: 1,
                                        rel: 0,
                                        origin: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173',
                                        modestbranding: 1
                                    }
                                }}
                                onReady={handleReady}
                                onPlay={handlePlay}
                                onPause={handlePause}
                                onEnd={handleVideoEnded}
                                onError={(e) => console.error('YouTube error:', e)}
                                className="absolute inset-0 w-full h-full"
                                iframeClassName="w-full h-full"
                            />
                        ) : (
                            <ReactPlayer
                                ref={playerRef}
                                key={video.id}
                                src={video.url}
                                width="100%"
                                height="100%"
                                playing={isPlaying}
                                controls={true}
                                onReady={() => setIsReady(true)}
                                onDuration={handleDuration}
                                onProgress={(state) => {
                                    setPlayedSeconds(state.playedSeconds);
                                    playedSecondsRef.current = state.playedSeconds;
                                }}
                                progressInterval={1000}
                                onPlay={() => setIsPlaying(true)}
                                onPause={handlePause}
                                onEnded={handleVideoEnded}
                                onError={(e) => console.error('ReactPlayer error:', e)}
                            />
                        )}
                    </div>

                    {/* Video Info Card */}
                    <div className="bg-white rounded-2xl border border-ui-200 shadow-sm p-4 sm:p-6 md:p-8 mt-4 sm:mt-6">
                        <div className="flex justify-between items-start gap-4 flex-wrap">
                            <div className="flex-1 min-w-0">
                                <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-ui-900 font-display tracking-tight leading-tight mb-2">
                                    {video.title}
                                </h1>
                                <div className="flex items-center gap-3 text-ui-500 text-sm mb-4 flex-wrap">
                                    <span className="px-2.5 py-0.5 rounded-full bg-ui-100 text-ui-600 text-xs font-semibold uppercase tracking-wider">
                                        {video.source}
                                    </span>
                                    <span className="text-ui-300">•</span>
                                    <span className="text-xs text-ui-500">{new Date(video.created_at).toLocaleDateString()}</span>
                                </div>
                                
                                <div className="flex items-center gap-4 flex-wrap mt-2">
                                    <ProgressBadge 
                                        progress={durationSeconds > 0 ? (playedSeconds / durationSeconds) * 100 : 0} 
                                        progressSeconds={playedSeconds}
                                        isCompleted={isCompleted} 
                                    />
                                    {durationSeconds > 0 && (
                                        <div className="w-full sm:w-48">
                                            <ProgressBar 
                                                progress={(playedSeconds / durationSeconds) * 100} 
                                                variant="detailed" 
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {isCompleted && (
                                    <Button 
                                        variant="secondary" 
                                        size="sm" 
                                        onClick={() => saveProgress(0, { reset: true })} 
                                    >
                                        Mark as Incomplete
                                    </Button>
                                )}
                                <Button 
                                    variant="secondary" 
                                    size="icon" 
                                    onClick={() => setEditEntity(video)} 
                                    className="shrink-0" 
                                    title="Edit Video"
                                >
                                    <Edit3 className="w-5 h-5 text-ui-600" />
                                </Button>
                            </div>
                        </div>

                        {video.description && (
                            <div className="mt-6 border-t border-ui-100 pt-4">
                                <h2 className="text-xs font-bold text-ui-400 uppercase tracking-wider mb-2">About this video</h2>
                                <p className={`text-ui-600 text-sm whitespace-pre-wrap leading-relaxed ${!showFullDesc ? 'line-clamp-3' : ''}`}>
                                    {video.description}
                                </p>
                                <button 
                                    onClick={() => setShowFullDesc(!showFullDesc)}
                                    className="text-brand-600 hover:text-brand-700 text-sm font-semibold mt-2 cursor-pointer transition-colors"
                                >
                                    {showFullDesc ? 'Show Less' : 'Read More'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar — Tools & Queue (Collapsible) */}
                {isRightSidebarOpen && (
                    <div className="w-full lg:w-80 xl:w-96 bg-white border border-ui-200 rounded-2xl flex flex-col max-h-[70vh] lg:max-h-[calc(100vh-7rem)] shrink-0 overflow-hidden shadow-sm lg:sticky lg:top-6 animate-in fade-in duration-200">
                        {/* Tabs Header */}
                        <div className="flex items-center border-b border-ui-200 bg-white shrink-0 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                            <button 
                                onClick={() => setActiveSidebarTab('queue')} 
                                className={`px-3.5 py-3.5 text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors relative cursor-pointer ${
                                    activeSidebarTab === 'queue' ? 'text-brand-600' : 'text-ui-500 hover:text-ui-900'
                                }`}
                            >
                                <ListVideo className="w-4 h-4" /> Queue
                                {activeSidebarTab === 'queue' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-500 rounded-t-full"></div>}
                            </button>
                            <button 
                                onClick={() => setActiveSidebarTab('notes')} 
                                className={`px-3.5 py-3.5 text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors relative cursor-pointer ${
                                    activeSidebarTab === 'notes' ? 'text-brand-600' : 'text-ui-500 hover:text-ui-900'
                                }`}
                            >
                                <FileText className="w-4 h-4" /> Notes
                                {activeSidebarTab === 'notes' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-500 rounded-t-full"></div>}
                            </button>
                            <button 
                                onClick={() => setActiveSidebarTab('bookmarks')} 
                                className={`px-3.5 py-3.5 text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors relative cursor-pointer ${
                                    activeSidebarTab === 'bookmarks' ? 'text-brand-600' : 'text-ui-500 hover:text-ui-900'
                                }`}
                            >
                                <Bookmark className="w-4 h-4" /> Bookmarks
                                {activeSidebarTab === 'bookmarks' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-500 rounded-t-full"></div>}
                            </button>
                            <button disabled className="px-3 py-3.5 text-sm font-medium flex items-center gap-1 whitespace-nowrap text-ui-400 cursor-not-allowed opacity-50" title="Coming Soon">
                                <Brain className="w-4 h-4" /> AI
                            </button>

                            {/* Collapse button on far right */}
                            <button
                                onClick={toggleRightSidebar}
                                className="p-2 ml-auto mr-1.5 text-ui-400 hover:text-ui-700 hover:bg-ui-100 rounded-lg transition-colors cursor-pointer shrink-0"
                                title="Collapse sidebar"
                            >
                                <PanelRightClose className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Tab Content */}
                        {activeSidebarTab === 'queue' && (
                            <div className="flex-1 flex flex-col min-h-0 bg-white">
                                <div className="p-4 border-b border-ui-100 shrink-0">
                                    <h2 className="text-ui-900 font-semibold mb-1">Your Videos</h2>
                                    <p className="text-ui-500 text-xs">Browse and play from your library ({allVideos.length})</p>
                                </div>
                                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                                    {allVideos.map((v, index) => {
                                        const isCurrent = v.id === id;

                                        return (
                                            <button
                                                key={v.id}
                                                onClick={() => handleVideoSelect(v)}
                                                className={`w-full text-left flex gap-3 p-3 rounded-xl transition-all cursor-pointer ${
                                                    isCurrent
                                                        ? 'bg-brand-50 border border-brand-200'
                                                        : 'hover:bg-ui-50 border border-transparent'
                                                }`}
                                            >
                                                <div className="w-32 aspect-video bg-ui-100 rounded-lg shrink-0 overflow-hidden relative border border-ui-200">
                                                    {v.source === 'youtube' && extractYoutubeId(v.url) ? (
                                                        <img
                                                            src={`https://img.youtube.com/vi/${extractYoutubeId(v.url)}/mqdefault.jpg`}
                                                            alt={v.title}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center">
                                                            <Play className="w-6 h-6 text-ui-400" />
                                                        </div>
                                                    )}
                                                    
                                                    {/* Thumbnail Progress Bar */}
                                                    {v.duration_seconds > 0 && (
                                                        <ProgressBar 
                                                            progress={(v.progress_seconds / v.duration_seconds) * 100} 
                                                            variant="thumbnail" 
                                                        />
                                                    )}

                                                    {isCurrent && (
                                                        <div className="absolute inset-0 bg-brand-500/20 backdrop-blur-sm flex items-center justify-center">
                                                            <div className="flex gap-1 items-center justify-center h-4">
                                                                <span className="w-1 h-3 bg-brand-600 rounded-full animate-[bounce_1s_infinite]"></span>
                                                                <span className="w-1 h-4 bg-brand-600 rounded-full animate-[bounce_1s_infinite_100ms]"></span>
                                                                <span className="w-1 h-2 bg-brand-600 rounded-full animate-[bounce_1s_infinite_200ms]"></span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex-1 min-w-0 py-1 flex flex-col justify-center">
                                                    <h4 className={`font-medium line-clamp-2 text-sm leading-snug ${isCurrent ? 'text-brand-600 font-semibold' : 'text-ui-900'}`}>
                                                        {v.title}
                                                    </h4>
                                                    <p className="text-xs text-ui-500 mt-1">{index + 1} / {allVideos.length}</p>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                        
                        {activeSidebarTab === 'notes' && (
                            <div className="flex-1 flex flex-col p-4 bg-white overflow-hidden">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-ui-900 font-semibold text-sm">Your Notes</h3>
                                    {savingNotes ? (
                                        <span className="text-xs text-ui-500 flex items-center gap-1">
                                            <Loader2 className="w-3 h-3 animate-spin"/> Saving...
                                        </span>
                                    ) : (
                                        <span className="text-xs text-emerald-600 font-medium">Saved</span>
                                    )}
                                </div>
                                <textarea 
                                    value={notes} 
                                    onChange={handleNotesChange} 
                                    placeholder="Take notes while watching..."
                                    className="flex-1 w-full bg-ui-50 border border-ui-200 rounded-xl p-4 text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand-100 resize-none text-sm leading-relaxed"
                                />
                                <p className="text-ui-400 text-xs mt-3">Notes auto-save when you stop typing</p>
                            </div>
                        )}

                        {activeSidebarTab === 'bookmarks' && (
                            <div className="flex-1 overflow-y-auto p-4 bg-white">
                                <h3 className="text-ui-900 font-semibold text-sm mb-4">Bookmarks</h3>
                                <div className="flex gap-2 mb-6">
                                    <Input 
                                        value={newBookmarkLabel} 
                                        onChange={e => setNewBookmarkLabel(e.target.value)} 
                                        placeholder="Label (optional)" 
                                        className="flex-1 text-sm"
                                        onKeyDown={e => e.key === 'Enter' && handleAddBookmark()}
                                    />
                                    <Button variant="secondary" onClick={handleAddBookmark} className="shrink-0 px-3">
                                        <Plus className="w-5 h-5 text-ui-600" />
                                    </Button>
                                </div>
                                
                                {bookmarks.length === 0 ? (
                                    <p className="text-center text-ui-400 text-sm mt-8">No bookmarks yet. Press + to add one at current timestamp.</p>
                                ) : (
                                    <div className="space-y-2">
                                        {bookmarks.map(bm => (
                                            <div 
                                                key={bm.id} 
                                                className="w-full flex items-center p-2 rounded-xl bg-ui-50 hover:bg-ui-100/80 border border-ui-200/60 transition-colors group text-left"
                                            >
                                                <button 
                                                    onClick={() => {
                                                        try {
                                                            if (video.source === 'youtube') playerRef.current.seekTo(bm.time, true);
                                                            else playerRef.current.seekTo(bm.time, 'seconds');
                                                        } catch {
                                                            // Ignore seek error
                                                        }
                                                    }}
                                                    className="flex-1 flex items-center justify-between min-w-0 px-2 cursor-pointer outline-none"
                                                >
                                                    <div className="flex-1 min-w-0 pr-3 text-left">
                                                        <p className="text-ui-900 text-sm font-medium truncate inline-block w-full">{bm.label || 'Bookmark'}</p>
                                                    </div>
                                                    <span className="text-brand-600 text-xs font-mono font-medium bg-brand-50 border border-brand-200/60 px-2 py-0.5 rounded-md shrink-0">
                                                        {formatTime(bm.time)}
                                                    </span>
                                                </button>

                                                <Button
                                                    variant="ghostDanger"
                                                    size="icon"
                                                    onClick={(e) => handleDeleteBookmark(e, bm.id)}
                                                    className="shrink-0 w-8 h-8 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity ml-1"
                                                    title="Delete Bookmark"
                                                >
                                                    <Minus className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <EditModal 
                isOpen={!!editEntity}
                onClose={() => setEditEntity(null)}
                entity={editEntity}
                type="video"
                onSave={(updated) => {
                    setVideo({ ...video, ...updated });
                    setAllVideos(allVideos.map(v => v.id === updated.id ? { ...v, ...updated } : v));
                }}
            />
        </Layout>
    );
}
