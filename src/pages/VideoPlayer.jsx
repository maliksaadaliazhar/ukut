import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Play, Loader2, Video as VideoIcon, ArrowLeft, Edit3, ListVideo, FileText, Bookmark, Brain, MessageSquare, Plus, Minus } from 'lucide-react';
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
            try { await supabase.from('videos').update({ notes: val }).eq('id', video.id); } catch(e) {}
            setSavingNotes(false);
        }, 1000);
    };

    const handleAddBookmark = async () => {
        const time = playedSecondsRef.current;
        const newBookmark = { id: Date.now(), time, label: newBookmarkLabel };
        const updatedBookmarks = [...bookmarks, newBookmark].sort((a,b) => a.time - b.time);
        setBookmarks(updatedBookmarks);
        setNewBookmarkLabel('');
        try { await supabase.from('videos').update({ bookmarks: updatedBookmarks }).eq('id', video.id); } catch(e) {}
    };

    const handleDeleteBookmark = async (e, idToDelete) => {
        e.stopPropagation();
        const updatedBookmarks = bookmarks.filter(b => b.id !== idToDelete);
        setBookmarks(updatedBookmarks);
        try { await supabase.from('videos').update({ bookmarks: updatedBookmarks }).eq('id', video.id); } catch(err) {}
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
    const [isReady, setIsReady] = useState(false);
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
                supabase.from('videos').select('*').eq('id', id).eq('user_id', userId).single(),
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
                // Log session to activity_logs
                supabase.from('activity_logs').insert({
                    user_id: user.id,
                    video_id: id,
                    playlist_id: null,
                    seconds_watched: deltaSeconds,
                    session_date: new Date().toISOString().slice(0, 10),
                }).then(({ error: logErr }) => {
                    if (logErr) console.error('[activity_log] insert error:', logErr.message);
                });

                // Increment total_watch_seconds on profile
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
                        console.log('[DEBUG] YouTube API updated seconds to:', currentProgress);
                    }
                } catch (e) {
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
            } catch (e) {}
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

    const otherVideos = allVideos.filter(v => v.id !== id);

    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F4845F]"></div>
                </div>
            </Layout>
        );
    }

    if (error || !video) {
        return (
            <Layout>
                <div className="flex flex-col items-center justify-center text-center p-4 h-64">
                    <VideoIcon className="w-16 h-16 text-[#1c1e2a] mb-4" />
                    <h1 className="text-2xl font-bold text-[#F0F0F0] mb-2">Oops!</h1>
                    <p className="text-[#8B8FA3] mb-8">{error || 'Could not load this video.'}</p>
                    <Link
                        to="/dashboard/videos"
                        className="bg-[#F4845F] hover:bg-[#e6734e] text-white px-6 py-3 rounded-xl font-medium transition-all"
                    >
                        Back to Videos
                    </Link>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="flex flex-col lg:flex-row gap-6">
            {/* Main Player Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Breadcrumb Navigation */}
                <div className="flex items-center gap-2 mb-4 text-[#8B8FA3] h-6 overflow-hidden whitespace-nowrap text-[15px]">
                    <Link to="/dashboard/videos" className="hover:text-[#F0F0F0] transition-colors shrink-0">
                        Videos
                    </Link>
                    <span className="text-[#4E5263] shrink-0 font-medium">&gt;</span>
                    <span className="text-[#F0F0F0] font-semibold truncate">
                        {video.title}
                    </span>
                </div>

                {/* Video Player */}
                <div 
                    className="w-full bg-black aspect-video shrink-[0.5] sm:shrink-0 shadow-2xl relative flex items-center justify-center overflow-hidden"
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

                {/* Video Info */}
                <div className="p-6 md:p-8 shrink-0">
                    <div className="flex justify-between items-start gap-4 flex-wrap">
                        <div>
                            <h1 className="text-2xl md:text-3xl font-bold text-[#F0F0F0] mb-2">{video.title}</h1>
                            <div className="flex items-center gap-3 text-[#8B8FA3] mb-3">
                                <span className="uppercase text-sm font-semibold tracking-wider">{video.source}</span>
                                <span className="text-[#1c1e2a]">•</span>
                                <span className="text-sm">{new Date(video.created_at).toLocaleDateString()}</span>
                            </div>
                            
                            <div className="flex items-center gap-4 flex-wrap mt-2">
                                <ProgressBadge 
                                    progress={durationSeconds > 0 ? (playedSeconds / durationSeconds) * 100 : 0} 
                                    progressSeconds={playedSeconds}
                                    isCompleted={isCompleted} 
                                />
                                {durationSeconds > 0 && (
                                    <div className="w-48">
                                        <ProgressBar 
                                            progress={(playedSeconds / durationSeconds) * 100} 
                                            variant="detailed" 
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {isCompleted && (
                                <Button 
                                    variant="secondary" 
                                    size="sm" 
                                    onClick={() => saveProgress(0, { reset: true })} 
                                    className="bg-[#1c1e2a] hover:bg-[#22253a] border-[rgba(255,255,255,0.06)] text-[#8B8FA3] hover:text-[#F0F0F0]"
                                >
                                    Mark as Incomplete
                                </Button>
                            )}
                            <Button variant="secondary" size="icon" onClick={() => setEditEntity(video)} className="shrink-0 bg-[#1c1e2a] hover:bg-[#22253a] border-[rgba(255,255,255,0.06)]" title="Edit Video">
                                <Edit3 className="w-5 h-5 text-[#8B8FA3]" />
                            </Button>
                        </div>
                    </div>

                    {video.description && (
                        <div className="mt-6 border-t border-[rgba(255,255,255,0.06)] pt-4">
                            <p className={`text-[#8B8FA3] text-sm whitespace-pre-wrap leading-relaxed ${!showFullDesc ? 'line-clamp-3' : ''}`}>
                                {video.description}
                            </p>
                            <button 
                                onClick={() => setShowFullDesc(!showFullDesc)}
                                className="text-[#F4845F] hover:text-[#e6734e] text-sm font-medium mt-2 cursor-pointer"
                            >
                                {showFullDesc ? 'Show Less' : 'Read More'}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Sidebar — Tools & Queue */}
            <div className="w-full lg:w-80 bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl flex flex-col lg:max-h-[calc(100vh-6rem)] shrink-0 overflow-hidden">
                {/* Tabs Header */}
                <div className="flex border-b border-[rgba(255,255,255,0.06)] bg-[#161821] shrink-0 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    <button onClick={() => setActiveSidebarTab('queue')} className={`px-4 py-3.5 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors relative ${activeSidebarTab === 'queue' ? 'text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0]'}`}>
                        <ListVideo className="w-4 h-4" /> Queue
                        {activeSidebarTab === 'queue' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4845F] rounded-t-full"></div>}
                    </button>
                    <button onClick={() => setActiveSidebarTab('notes')} className={`px-4 py-3.5 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors relative ${activeSidebarTab === 'notes' ? 'text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0]'}`}>
                        <FileText className="w-4 h-4" /> Notes
                        {activeSidebarTab === 'notes' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4845F] rounded-t-full"></div>}
                    </button>
                    <button onClick={() => setActiveSidebarTab('bookmarks')} className={`px-4 py-3.5 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors relative ${activeSidebarTab === 'bookmarks' ? 'text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0]'}`}>
                        <Bookmark className="w-4 h-4" /> Bookmarks
                        {activeSidebarTab === 'bookmarks' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4845F] rounded-t-full"></div>}
                    </button>
                    <button disabled className="px-4 py-3.5 text-sm font-medium flex items-center gap-2 whitespace-nowrap text-[#4E5263] cursor-not-allowed opacity-50" title="Coming Soon">
                        <Brain className="w-4 h-4" /> AI Tools
                    </button>
                    <button disabled className="px-4 py-3.5 text-sm font-medium flex items-center gap-2 whitespace-nowrap text-[#4E5263] cursor-not-allowed opacity-50" title="Coming Soon">
                        <MessageSquare className="w-4 h-4" /> Chat
                    </button>
                </div>

                {/* Tab Content */}
                {activeSidebarTab === 'queue' && (
                    <div className="flex-1 flex flex-col min-h-0 bg-[#161821]">
                        <div className="p-4 border-b border-[rgba(255,255,255,0.06)] shrink-0">
                            <h2 className="text-[#F0F0F0] font-semibold mb-1">Your Videos</h2>
                            <p className="text-[#8B8FA3] text-xs">Browse and play from your library ({allVideos.length})</p>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {allVideos.map((v, index) => {
                                const isCurrent = v.id === id;

                                return (
                                    <button
                                        key={v.id}
                                        onClick={() => handleVideoSelect(v)}
                                        className={`w-full text-left flex gap-3 p-3 rounded-xl transition-all cursor-pointer ${isCurrent
                                            ? 'bg-[rgba(244,132,95,0.12)] border border-[rgba(244,132,95,0.3)]'
                                            : 'hover:bg-[rgba(255,255,255,0.04)] border border-transparent'
                                            }`}
                                    >
                                        <div className="w-32 aspect-video bg-[#0c0d10] rounded-lg shrink-0 overflow-hidden relative border border-[rgba(255,255,255,0.06)]">
                                            {v.source === 'youtube' && extractYoutubeId(v.url) ? (
                                                <img
                                                    src={`https://img.youtube.com/vi/${extractYoutubeId(v.url)}/mqdefault.jpg`}
                                                    alt={v.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <Play className="w-6 h-6 text-[#4E5263]" />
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
                                                <div className="absolute inset-0 bg-[rgba(244,132,95,0.2)] backdrop-blur-sm flex items-center justify-center">
                                                    <div className="flex gap-1 items-center justify-center h-4">
                                                        <span className="w-1 h-3 bg-white rounded-full animate-[bounce_1s_infinite]"></span>
                                                        <span className="w-1 h-4 bg-white rounded-full animate-[bounce_1s_infinite_100ms]"></span>
                                                        <span className="w-1 h-2 bg-white rounded-full animate-[bounce_1s_infinite_200ms]"></span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0 py-1 flex flex-col justify-center">
                                            <h4 className={`font-medium line-clamp-2 text-sm ${isCurrent ? 'text-[#F4845F]' : 'text-[#F0F0F0]'}`}>
                                                {v.title}
                                            </h4>
                                            <p className="text-xs text-[#4E5263] mt-1">{index + 1} / {allVideos.length}</p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
                
                {activeSidebarTab === 'notes' && (
                    <div className="flex-1 flex flex-col p-4 bg-[#161821] overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-[#F0F0F0] font-semibold">Your Notes</h3>
                            {savingNotes ? <span className="text-xs text-[#8B8FA3] flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Saving...</span> : <span className="text-xs text-[#8B8FA3]">Saved</span>}
                        </div>
                        <textarea 
                            value={notes} 
                            onChange={handleNotesChange} 
                            placeholder="Take notes while watching..."
                            className="flex-1 w-full bg-[#0c0d10] border border-[rgba(255,255,255,0.06)] rounded-xl p-4 text-[#F0F0F0] placeholder-[#4E5263] focus:outline-none focus:border-[rgba(244,132,95,0.3)] resize-none"
                        />
                        <p className="text-[#4E5263] text-xs mt-3">Notes auto-save when you stop typing</p>
                    </div>
                )}

                {activeSidebarTab === 'bookmarks' && (
                    <div className="flex-1 overflow-y-auto p-4 bg-[#161821]">
                        <h3 className="text-[#F0F0F0] font-semibold mb-4">Bookmarks</h3>
                        <div className="flex gap-2 mb-6">
                            <Input 
                                value={newBookmarkLabel} 
                                onChange={e => setNewBookmarkLabel(e.target.value)} 
                                placeholder="Label (optional)" 
                                className="flex-1 text-sm bg-[#0c0d10]"
                                onKeyDown={e => e.key === 'Enter' && handleAddBookmark()}
                            />
                            <Button variant="secondary" onClick={handleAddBookmark} className="shrink-0 px-3 bg-[#0c0d10]">
                                <Plus className="w-5 h-5 text-[#F0F0F0]" />
                            </Button>
                        </div>
                        
                        {bookmarks.length === 0 ? (
                            <p className="text-center text-[#4E5263] text-sm mt-8">No bookmarks yet. Press + to add one.</p>
                        ) : (
                            <div className="space-y-2">
                                {bookmarks.map(bm => (
                                    <div 
                                        key={bm.id} 
                                        className="w-full flex items-center p-1.5 rounded-lg bg-[#0c0d10] hover:bg-[#1c1e2a] border border-[rgba(255,255,255,0.02)] transition-colors group text-left"
                                    >
                                        <button 
                                            onClick={() => {
                                               try {
                                                   if (video.source === 'youtube') playerRef.current.seekTo(bm.time, true);
                                                   else playerRef.current.seekTo(bm.time, 'seconds');
                                               } catch(e){}
                                            }}
                                            className="flex-1 flex items-center justify-between min-w-0 px-2 cursor-pointer outline-none"
                                        >
                                            <div className="flex-1 min-w-0 pr-3 text-left">
                                                <p className="text-[#F0F0F0] text-sm truncate inline-block w-full">{bm.label || 'Bookmark'}</p>
                                            </div>
                                            <span className="text-[#F4845F] text-xs font-mono bg-[rgba(244,132,95,0.1)] px-2 py-1 rounded shrink-0">
                                                {formatTime(bm.time)}
                                            </span>
                                        </button>

                                        <Button
                                            variant="ghostDanger"
                                            size="icon"
                                            onClick={(e) => handleDeleteBookmark(e, bm.id)}
                                            className="shrink-0 w-8 h-8 opacity-0 group-hover:opacity-100 transition-opacity ml-1"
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
