import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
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

export default function Player() {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const initialVideoId = searchParams.get('v');

    const { user } = useAuth();
    const [playlist, setPlaylist] = useState(null);
    const [videos, setVideos] = useState([]);
    const [playlistVideos, setPlaylistVideos] = useState([]);
    const [currentVideo, setCurrentVideo] = useState(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isOwner, setIsOwner] = useState(false);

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
            } catch {}
            return next;
        });
    };

    // Notes & Bookmarks State
    const [activeSidebarTab, setActiveSidebarTab] = useState('queue');
    const [notes, setNotes] = useState('');
    const [bookmarks, setBookmarks] = useState([]);
    const [newBookmarkLabel, setNewBookmarkLabel] = useState('');
    const [savingNotes, setSavingNotes] = useState(false);
    const notesTimeoutRef = useRef(null);

    useEffect(() => {
        if (currentVideo) {
            setNotes(currentVideo.notes || '');
            setBookmarks(currentVideo.bookmarks || []);
        }
    }, [currentVideo?.id]);

    const handleNotesChange = (e) => {
        const val = e.target.value;
        setNotes(val);
        setSavingNotes(true);
        if (notesTimeoutRef.current) clearTimeout(notesTimeoutRef.current);
        notesTimeoutRef.current = setTimeout(async () => {
            try { 
                await supabase.from('videos').update({ notes: val }).eq('id', currentVideo.id);
                
                // Update local playlistVideos state
                setPlaylistVideos(prev => prev.map(pv => 
                    pv.video.id === currentVideo.id ? { ...pv, video: { ...pv.video, notes: val } } : pv
                ));
            } catch(e) {
                console.error('Failed to save notes:', e);
            }
            setSavingNotes(false);
        }, 1000);
    };

    const handleAddBookmark = async () => {
        if (!currentVideo) return;
        const time = playedSecondsRef.current;
        const newBookmark = { id: Date.now(), time, label: newBookmarkLabel };
        const updatedBookmarks = [...bookmarks, newBookmark].sort((a,b) => a.time - b.time);
        setBookmarks(updatedBookmarks);
        setNewBookmarkLabel('');
        try { 
            await supabase.from('videos').update({ bookmarks: updatedBookmarks }).eq('id', currentVideo.id); 
            // Update local playlistVideos state
            setPlaylistVideos(prev => prev.map(pv => 
                pv.video.id === currentVideo.id ? { ...pv, video: { ...pv.video, bookmarks: updatedBookmarks } } : pv
            ));
        } catch(e) {
            console.error('Failed to add bookmark:', e);
        }
    };

    const handleDeleteBookmark = async (e, idToDelete) => {
        e.stopPropagation();
        if (!currentVideo) return;
        const updatedBookmarks = bookmarks.filter(b => b.id !== idToDelete);
        setBookmarks(updatedBookmarks);
        try { 
            await supabase.from('videos').update({ bookmarks: updatedBookmarks }).eq('id', currentVideo.id); 
            setPlaylistVideos(prev => prev.map(pv => 
                pv.video.id === currentVideo.id ? { ...pv, video: { ...pv.video, bookmarks: updatedBookmarks } } : pv
            ));
        } catch(err) {
            console.error('Failed to delete bookmark:', err);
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

    // Progress Tracking State
    const playerRef = useRef(null);
    const [playedSeconds, setPlayedSeconds] = useState(0);
    const playedSecondsRef = useRef(0);
    const [isReady, setIsReady] = useState(false);
    const progressIntervalRef = useRef(null);

    useEffect(() => {
        fetchPlaylistAndVideos();
    }, [id, initialVideoId, user?.id]);

    const fetchPlaylistAndVideos = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data: playlistData, error: playlistError } = await supabase
                .from('playlists')
                .select('title, description, user_id, user:profiles(username)')
                .eq('id', id)
                .single();

            if (playlistError) throw playlistError;
            setPlaylist(playlistData);
            setIsOwner(playlistData.user_id === user?.id);

            const { data: pvData, error: pvError } = await supabase
                .from('playlist_videos')
                .select(`
          position,
          video:videos (
            id,
            title,
            description,
            url,
            source,
            progress_seconds,
            duration_seconds,
            is_completed,
            notes,
            bookmarks
          )
        `)
                .eq('playlist_id', id)
                .order('position', { ascending: true });

            if (pvError) throw pvError;

            const mappedVideos = pvData.map(pv => pv.video);
            setVideos(mappedVideos);
            setPlaylistVideos(pvData);

            const { data: progressData } = await supabase
                .from('user_playlist_progress')
                .select('last_played_video_id')
                .eq('playlist_id', id)
                .eq('user_id', user.id)
                .single();

            if (mappedVideos.length > 0) {
                let targetVideo = mappedVideos[0];
                let targetIndex = 0;

                if (initialVideoId) {
                    const foundIndex = mappedVideos.findIndex(v => v.id === initialVideoId);
                    if (foundIndex !== -1) {
                        targetVideo = mappedVideos[foundIndex];
                        targetIndex = foundIndex;
                    }
                } else if (progressData?.last_played_video_id) {
                    const foundIndex = mappedVideos.findIndex(v => v.id === progressData.last_played_video_id);
                    if (foundIndex !== -1) {
                        targetVideo = mappedVideos[foundIndex];
                        targetIndex = foundIndex;
                        console.log('[DEBUG] Playlist Progress: Resuming from video:', targetVideo.title);
                    }
                }
                setCurrentVideo(targetVideo);
                setCurrentIndex(targetIndex);
                if (targetVideo.progress_seconds) {
                    setPlayedSeconds(targetVideo.progress_seconds);
                    playedSecondsRef.current = targetVideo.progress_seconds;
                }
                updatePlaylistProgress(targetVideo.id);
            }

        } catch (err) {
            console.error('Error fetching player data:', err.message);
            setError('Playlist not found or is private.');
        } finally {
            setLoading(false);
        }
    };

    const updatePlaylistProgress = async (videoId) => {
        if (!user || !id || !videoId) return;
        try {
            await supabase
                .from('user_playlist_progress')
                .upsert({
                    user_id: user.id,
                    playlist_id: id,
                    last_played_video_id: videoId,
                    updated_at: new Date().toISOString()
                }, { onConflict: ['user_id', 'playlist_id'] });
        } catch (err) {
            console.error('Failed to save playlist progress:', err);
        }
    };

    // --- Progress Tracking Logic ---
    const saveProgress = async (currentSeconds, options = { reset: false }) => {
        if (!currentVideo || !user) return;

        if (options.reset) {
            try {
                await supabase
                    .from('videos')
                    .update({ progress_seconds: 0, is_completed: false })
                    .eq('id', currentVideo.id)
                    .eq('user_id', user.id);
                setPlayedSeconds(0);
                playedSecondsRef.current = 0;
                setCurrentVideo({ ...currentVideo, is_completed: false, progress_seconds: 0 });
                setVideos(videos.map(v => v.id === currentVideo.id ? { ...v, is_completed: false, progress_seconds: 0 } : v));
                setPlaylistVideos(prev => prev.map(pv => 
                    pv.video.id === currentVideo.id ? { ...pv, video: { ...pv.video, is_completed: false, progress_seconds: 0 } } : pv
                ));
            } catch (err) {
                console.error('Failed to reset video progress:', err);
            }
            return;
        }

        if (!currentSeconds || currentSeconds < 5) return;

        try {
            const roundedSeconds = Math.floor(currentSeconds);
            const prevSeconds = currentVideo.progress_seconds || 0;
            const deltaSeconds = Math.max(0, roundedSeconds - prevSeconds);

            const updates = { 
                progress_seconds: roundedSeconds,
                last_watched_at: new Date().toISOString()
            };

            let isComp = currentVideo.is_completed;
            if (currentVideo.duration_seconds > 0 && (currentSeconds / currentVideo.duration_seconds) >= 0.9) {
                updates.is_completed = true;
                isComp = true;
            }

            await supabase
                .from('videos')
                .update(updates)
                .eq('id', currentVideo.id)
                .eq('user_id', user.id);
                
            if (isComp !== currentVideo.is_completed || roundedSeconds !== currentVideo.progress_seconds) {
                const updatedVideo = { ...currentVideo, is_completed: isComp, progress_seconds: roundedSeconds };
                setCurrentVideo(updatedVideo);
                setVideos(videos.map(v => v.id === currentVideo.id ? updatedVideo : v));
                setPlaylistVideos(prev => prev.map(pv => 
                    pv.video.id === currentVideo.id ? { ...pv, video: updatedVideo } : pv
                ));
            }

            // ── Activity log + watch time tracking ──
            if (deltaSeconds > 0) {
                supabase.from('activity_logs').insert({
                    user_id: user.id,
                    video_id: currentVideo.id,
                    playlist_id: id,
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
            console.error('Failed to save video progress in playlist context:', err);
        }
    };

    const handleDuration = async (duration) => {
        if (!currentVideo) return;
        const rounded = Math.floor(duration);
        if (!currentVideo.duration_seconds && rounded > 0) {
            await supabase
                .from('videos')
                .update({ duration_seconds: rounded })
                .eq('id', currentVideo.id)
                .eq('user_id', user.id);
            const updatedVideo = { ...currentVideo, duration_seconds: rounded };
            setCurrentVideo(updatedVideo);
            setVideos(videos.map(v => v.id === currentVideo.id ? updatedVideo : v));
            setPlaylistVideos(prev => prev.map(pv => 
                pv.video.id === currentVideo.id ? { ...pv, video: updatedVideo } : pv
            ));
        }
    };

    useEffect(() => {
        return () => {
            const finalSeconds = playedSecondsRef.current;
            if (finalSeconds > 5) {
                saveProgress(finalSeconds);
            }
        };
    }, [currentVideo?.id]);

    useEffect(() => {
        let intervalId;
        if (isPlaying && currentVideo) {
            intervalId = setInterval(() => {
                const currentSeconds = playedSecondsRef.current;
                console.log('[DEBUG] Playlist 20s interval save trigger');
                if (currentSeconds > 5) {
                    saveProgress(currentSeconds);
                }
            }, 20000);
        }
        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [isPlaying, currentVideo?.id, user?.id]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                console.log('[DEBUG] Playlist Tab hidden -> visibilitychange save trigger');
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
    }, [currentVideo?.id, user?.id]);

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
                } catch (e) {
                    // Ignore unload error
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
        console.log('[DEBUG] Playlist Player ready. DB progress was:', currentVideo?.progress_seconds);
        
        if (typeof player.getDuration === 'function') {
            try {
                const duration = await player.getDuration();
                if (duration > 0) handleDuration(duration);
            } catch (e) {}
        }

        if (currentVideo?.progress_seconds > 0 && !currentVideo?.is_completed) {
            console.log('[DEBUG] Playlist Seeking to:', currentVideo.progress_seconds);
            player.seekTo(currentVideo.progress_seconds, true);
        }
    };
    
    const handlePlay = (event) => {
        setIsPlaying(true);
        startProgressTracking(event.target);
    };

    const handlePause = () => {
        setIsPlaying(false);
        stopProgressTracking();
        saveProgress(playedSeconds);
    };

    useEffect(() => {
        return () => stopProgressTracking();
    }, []);

    const handleVideoSelect = (index) => {
        const video = playlistVideos[index].video;
        const currentSeconds = playedSecondsRef.current;
        if (currentSeconds > 5) saveProgress(currentSeconds);
        setIsReady(false);
        setPlayedSeconds(video.progress_seconds || 0);
        playedSecondsRef.current = video.progress_seconds || 0;
        setCurrentVideo(video);
        setCurrentIndex(index);
        setIsPlaying(true);
        setShowFullDesc(false);
        updatePlaylistProgress(video.id);
    };

    const extractYoutubeId = (url) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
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

    if (error || !playlist) {
        return (
            <Layout>
                <div className="flex flex-col items-center justify-center text-center p-8 h-80 max-w-md mx-auto my-12 bg-white rounded-2xl border border-ui-200 shadow-sm">
                    <VideoIcon className="w-16 h-16 text-ui-300 mb-4" />
                    <h1 className="text-2xl font-bold text-ui-900 mb-2">Oops!</h1>
                    <p className="text-ui-500 mb-8">{error || 'Could not load this playlist.'}</p>
                    <Link
                        to="/dashboard/playlists"
                        className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-sm shadow-brand-500/20"
                    >
                        Back to Playlists
                    </Link>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="max-w-7xl mx-auto w-full p-6 md:p-8 flex flex-col lg:flex-row gap-6 relative">
                {/* Main Player Area */}
                <div className="flex-1 flex flex-col min-w-0">
                    {/* Header: Breadcrumbs + Sidebar Toggle */}
                    <div className="flex items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2 text-ui-500 h-6 overflow-hidden whitespace-nowrap text-sm font-medium flex-1 min-w-0">
                            <Link to="/dashboard/playlists" className="hover:text-ui-900 transition-colors shrink-0">
                                Playlists
                            </Link>
                            <span className="text-ui-400 shrink-0 font-medium">&gt;</span>
                            <Link to={`/playlist/${id}`} className="hover:text-ui-900 transition-colors shrink-0 max-w-[180px] truncate">
                                {playlist.title}
                            </Link>
                            <span className="text-ui-400 shrink-0 font-medium">&gt;</span>
                            <span className="text-ui-900 font-semibold truncate min-w-[50px]">
                                {currentVideo ? currentVideo.title : 'Loading...'}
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
                    <div className="w-full bg-slate-950 aspect-video rounded-2xl overflow-hidden shadow-2xl shadow-slate-300/40 relative flex items-center justify-center border border-ui-200 shrink-0">
                        {currentVideo ? (
                            currentVideo.source === 'youtube' ? (
                                <YouTube
                                    videoId={extractYoutubeId(currentVideo.url)}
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
                                    onEnd={() => {
                                        saveProgress(playedSeconds);
                                        if (currentIndex < playlistVideos.length - 1) {
                                            handleVideoSelect(currentIndex + 1);
                                        } else {
                                            setIsPlaying(false);
                                        }
                                    }}
                                    onError={(e) => console.error('YouTube error:', e)}
                                    className="absolute inset-0 w-full h-full"
                                    iframeClassName="w-full h-full"
                                />
                            ) : (
                                <ReactPlayer
                                    ref={playerRef}
                                    key={currentVideo.id}
                                    src={currentVideo.url}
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
                                    onEnded={() => {
                                        saveProgress(playedSeconds);
                                        if (currentIndex < playlistVideos.length - 1) {
                                            handleVideoSelect(currentIndex + 1);
                                        } else {
                                            setIsPlaying(false);
                                        }
                                    }}
                                    onError={(e) => console.error('ReactPlayer error:', e)}
                                />
                            )
                        ) : (
                            <div className="text-center text-slate-400">
                                <VideoIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p className="text-sm font-medium">No videos in this playlist</p>
                            </div>
                        )}
                    </div>

                    {/* Video Info Card */}
                    {currentVideo && (
                        <div className="bg-white rounded-2xl border border-ui-200 shadow-sm p-6 md:p-8 mt-6">
                            <div className="flex justify-between items-start gap-4 flex-wrap">
                                <div className="flex-1 min-w-0">
                                    <h1 className="text-2xl md:text-3xl font-extrabold text-ui-900 font-display tracking-tight leading-tight mb-2">
                                        {currentVideo.title}
                                    </h1>
                                    <div className="flex items-center gap-3 text-ui-500 text-sm mb-4 flex-wrap">
                                        <span className="px-2.5 py-0.5 rounded-full bg-ui-100 text-ui-600 text-xs font-semibold uppercase tracking-wider">
                                            {currentVideo.source}
                                        </span>
                                        <span className="text-ui-300">•</span>
                                        <span>Playing from <Link to={`/playlist/${id}`} className="text-brand-600 hover:underline font-medium">{playlist.title}</Link></span>
                                    </div>
                                    
                                    <div className="flex items-center gap-4 flex-wrap mt-2">
                                        <ProgressBadge 
                                            progress={currentVideo.duration_seconds > 0 ? (playedSeconds / currentVideo.duration_seconds) * 100 : 0} 
                                            progressSeconds={playedSeconds}
                                            isCompleted={currentVideo.is_completed} 
                                        />
                                        {currentVideo.duration_seconds > 0 && (
                                            <div className="w-48">
                                                <ProgressBar 
                                                    progress={(playedSeconds / currentVideo.duration_seconds) * 100} 
                                                    variant="detailed" 
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    {currentVideo.is_completed && (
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
                                        onClick={() => setEditEntity(currentVideo)} 
                                        className="shrink-0" 
                                        title="Edit Video"
                                    >
                                        <Edit3 className="w-5 h-5 text-ui-600" />
                                    </Button>
                                </div>
                            </div>
                            
                            {currentVideo.description && (
                                <div className="mt-6 border-t border-ui-100 pt-4">
                                    <h2 className="text-xs font-bold text-ui-400 uppercase tracking-wider mb-2">About this video</h2>
                                    <p className={`text-ui-600 text-sm whitespace-pre-wrap leading-relaxed ${!showFullDesc ? 'line-clamp-3' : ''}`}>
                                        {currentVideo.description}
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
                    )}
                </div>

                {/* Sidebar — Tools & Queue (Collapsible) */}
                {isRightSidebarOpen && (
                    <div className="w-full lg:w-80 xl:w-96 flex flex-col bg-white border border-ui-200 rounded-2xl overflow-hidden shrink-0 lg:max-h-[calc(100vh-7rem)] shadow-sm sticky top-6 animate-in fade-in duration-200">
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
                                <div className="p-4 border-b border-ui-100 bg-white shrink-0">
                                    <h2 className="text-ui-900 font-bold text-base mb-1 truncate">{playlist?.title}</h2>
                                    <p className="text-ui-500 text-xs flex items-center gap-2">
                                        <span className="font-semibold text-brand-600">{currentIndex + 1} / {playlistVideos.length}</span>
                                        <span className="text-ui-300">•</span>
                                        <span>{playlist?.user?.username || 'user'}</span>
                                    </p>
                                </div>
                                
                                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                                    {playlistVideos.map((pv, index) => {
                                        const video = pv.video;
                                        const isPlayingNow = currentVideo?.id === video.id;

                                        return (
                                            <button
                                                key={video.id}
                                                onClick={() => handleVideoSelect(index)}
                                                className={`w-full text-left flex gap-3 p-3 rounded-xl transition-all cursor-pointer ${
                                                    isPlayingNow
                                                        ? 'bg-brand-50 border border-brand-200'
                                                        : 'hover:bg-ui-50 border border-transparent'
                                                }`}
                                            >
                                                <div className="w-32 aspect-video bg-ui-100 rounded-lg shrink-0 overflow-hidden relative border border-ui-200">
                                                    {video.source === 'youtube' && extractYoutubeId(video.url) ? (
                                                        <img
                                                            src={`https://img.youtube.com/vi/${extractYoutubeId(video.url)}/mqdefault.jpg`}
                                                            alt={video.title}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center">
                                                            <Play className="w-6 h-6 text-ui-400" />
                                                        </div>
                                                    )}
                                                    
                                                    {/* Thumbnail Progress Bar */}
                                                    {video.duration_seconds > 0 && (
                                                        <ProgressBar 
                                                            progress={(video.progress_seconds / video.duration_seconds) * 100} 
                                                            variant="thumbnail" 
                                                        />
                                                    )}

                                                    {isPlayingNow && (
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
                                                    <h4 className={`font-medium line-clamp-2 text-sm leading-snug ${isPlayingNow ? 'text-brand-600 font-semibold' : 'text-ui-900'}`}>
                                                        {video.title}
                                                    </h4>
                                                    <p className="text-xs text-ui-500 mt-1">{index + 1} / {playlistVideos.length}</p>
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
                                                           if (currentVideo.source === 'youtube') playerRef.current.seekTo(bm.time, true);
                                                           else playerRef.current.seekTo(bm.time, 'seconds');
                                                       } catch(e){}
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
                )}
            </div>

            <EditModal 
                isOpen={!!editEntity}
                onClose={() => setEditEntity(null)}
                entity={editEntity}
                type="video"
                onSave={(updated) => {
                    setCurrentVideo({ ...currentVideo, ...updated });
                    setVideos(videos.map(v => v.id === updated.id ? { ...v, ...updated } : v));
                }}
            />
        </Layout>
    );
}
