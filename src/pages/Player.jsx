import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Play, Loader2, Video as VideoIcon, ArrowLeft, Edit3, GripVertical, Settings, ListVideo, FileText, Bookmark, Brain, MessageSquare, Plus, Minus } from 'lucide-react';
import Layout from '../components/Layout';
import ReactPlayer from 'react-player';
import YouTube from 'react-youtube';
import EditModal from '../components/EditModal';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import ProgressBadge from '../components/ui/ProgressBadge';
import Input from '../components/ui/Input'; // Assuming this is a new component
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis, restrictToFirstScrollableAncestor } from '@dnd-kit/modifiers';
import SortableVideoItem from '../components/SortableVideoItem'; // Assuming this is a new component

export default function Player() {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const initialVideoId = searchParams.get('v');

    const { user } = useAuth();
    const [playlist, setPlaylist] = useState(null);
    const [videos, setVideos] = useState([]);
    const [playlistVideos, setPlaylistVideos] = useState([]); // New state for playlist_videos with position
    const [currentVideo, setCurrentVideo] = useState(null);
    const [currentIndex, setCurrentIndex] = useState(0); // New state for current video index
    const [isPlaying, setIsPlaying] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isOwner, setIsOwner] = useState(false); // New state for playlist ownership

    const [editEntity, setEditEntity] = useState(null);
    const [showFullDesc, setShowFullDesc] = useState(false);
    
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

    // DND Sensors
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    useEffect(() => {
        fetchPlaylistAndVideos();
    }, [id, initialVideoId, user?.id]); // Added user.id to dependencies

    const fetchPlaylistAndVideos = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data: playlistData, error: playlistError } = await supabase
                .from('playlists')
                .select('title, description, user_id, user:profiles(username)') // Added user_id and user profile
                .eq('id', id)
                .single();

            if (playlistError) throw playlistError;
            setPlaylist(playlistData);
            setIsOwner(playlistData.user_id === user?.id); // Set ownership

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
            setPlaylistVideos(pvData); // Store playlist_videos with position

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
                    playlist_id: id, // playlist route param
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
                        // console.log('[DEBUG] Playlist YouTube API updated seconds to:', currentProgress);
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
    // --------------------------------

    const extractYoutubeId = (url) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const getEmbedUrl = (video) => {
        if (!video) return '';

        if (video.source === 'youtube') {
            const videoId = extractYoutubeId(video.url);
            return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
        }

        return video.url;
    };

    const handleDragEnd = async (event) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            const oldIndex = playlistVideos.findIndex(pv => pv.video.id === active.id);
            const newIndex = playlistVideos.findIndex(pv => pv.video.id === over.id);

            const newPlaylistVideos = [...playlistVideos];
            const [movedItem] = newPlaylistVideos.splice(oldIndex, 1);
            newPlaylistVideos.splice(newIndex, 0, movedItem);

            setPlaylistVideos(newPlaylistVideos);

            // Update positions in DB
            const updates = newPlaylistVideos.map((pv, idx) => ({
                id: pv.id, // This `id` is for the playlist_videos table entry
                position: idx,
            }));

            try {
                await supabase.from('playlist_videos').upsert(updates, { onConflict: 'id' });
            } catch (error) {
                console.error('Error updating video positions:', error);
                // Optionally revert state if DB update fails
            }
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F4845F]"></div>
                </div>
            </Layout>
        );
    }

    if (error || !playlist) {
        return (
            <Layout>
                <div className="flex flex-col items-center justify-center text-center p-4 h-64">
                    <VideoIcon className="w-16 h-16 text-[#1c1e2a] mb-4" />
                    <h1 className="text-2xl font-bold text-[#F0F0F0] mb-2">Oops!</h1>
                    <p className="text-[#8B8FA3] mb-8">{error || 'Could not load this playlist.'}</p>
                    <Link
                        to="/"
                        className="bg-[#F4845F] hover:bg-[#e6734e] text-white px-6 py-3 rounded-xl font-medium transition-all"
                    >
                        Go Home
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
                    <Link to="/dashboard/playlists" className="hover:text-[#F0F0F0] transition-colors shrink-0">
                        Playlist
                    </Link>
                    <span className="text-[#4E5263] shrink-0 font-medium">&gt;</span>
                    <Link to={`/playlist/${id}`} className="hover:text-[#F0F0F0] transition-colors shrink-0 max-w-[150px] truncate">
                        {playlist.title}
                    </Link>
                    <span className="text-[#4E5263] shrink-0 font-medium">&gt;</span>
                    <span className="text-[#F0F0F0] font-semibold truncate min-w-[50px]">
                        {currentVideo ? currentVideo.title : 'Loading...'}
                    </span>
                </div>

                {/* Video Player */}
                <div className="w-full bg-black aspect-video shrink-[0.5] sm:shrink-0 shadow-2xl relative flex items-center justify-center">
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
                        <div className="text-center text-[#4E5263]">
                            <VideoIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>No videos in this playlist</p>
                        </div>
                    )}
                </div>

                {/* Video Info */}
                {currentVideo && (
                    <div className="p-6 md:p-8 shrink-0">
                        <div className="flex justify-between items-start gap-4">
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold text-[#F0F0F0] mb-2">{currentVideo.title}</h1>
                                <p className="text-[#8B8FA3] mb-3">{currentVideo.source.toUpperCase()} • Playing from {playlist.title}</p>
                                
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
                            <div className="flex items-center gap-2">
                                {currentVideo.is_completed && (
                                    <Button 
                                        variant="secondary" 
                                        size="sm" 
                                        onClick={() => saveProgress(0, { reset: true })} 
                                        className="bg-[#1c1e2a] hover:bg-[#22253a] border-[rgba(255,255,255,0.06)] text-[#8B8FA3] hover:text-[#F0F0F0]"
                                    >
                                        Mark as Incomplete
                                    </Button>
                                )}
                                <Button variant="secondary" size="icon" onClick={() => setEditEntity(currentVideo)} className="shrink-0 bg-[#1c1e2a] hover:bg-[#22253a] border-[rgba(255,255,255,0.06)]" title="Edit Video">
                                    <Edit3 className="w-5 h-5 text-[#8B8FA3]" />
                                </Button>
                            </div>
                        </div>
                        
                        {currentVideo.description && (
                            <div className="mt-6 border-t border-[rgba(255,255,255,0.06)] pt-4">
                                <p className={`text-[#8B8FA3] text-sm whitespace-pre-wrap leading-relaxed ${!showFullDesc ? 'line-clamp-3' : ''}`}>
                                    {currentVideo.description}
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
                )}
            </div>
            {/* Sidebar — Tools & Queue */}
            <div className="w-full lg:w-96 flex flex-col bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl overflow-hidden shrink-0 lg:max-h-[calc(100vh-6rem)]">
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
                        <div className="p-4 border-b border-[rgba(255,255,255,0.06)] bg-[#161821] shrink-0">
                            <h2 className="text-[#F0F0F0] font-bold text-lg mb-1 truncate">{playlist?.title}</h2>
                            <p className="text-[#8B8FA3] text-xs flex gap-2">
                                <span>{currentIndex + 1} / {playlistVideos.length}</span>
                                <span>•</span>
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
                                        className={`w-full text-left flex gap-3 p-3 rounded-xl transition-all cursor-pointer ${isPlayingNow
                                            ? 'bg-[rgba(244,132,95,0.12)] border border-[rgba(244,132,95,0.3)]'
                                            : 'hover:bg-[rgba(255,255,255,0.04)] border border-transparent'
                                            }`}
                                    >
                                        <div className="w-32 aspect-video bg-[#0c0d10] rounded-lg shrink-0 overflow-hidden relative border border-[rgba(255,255,255,0.06)]">
                                            {video.source === 'youtube' && extractYoutubeId(video.url) ? (
                                                <img
                                                    src={`https://img.youtube.com/vi/${extractYoutubeId(video.url)}/mqdefault.jpg`}
                                                    alt={video.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <Play className="w-6 h-6 text-[#4E5263]" />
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
                                            <h4 className={`font-medium line-clamp-2 text-sm ${isPlayingNow ? 'text-[#F4845F]' : 'text-[#F0F0F0]'}`}>
                                                {video.title}
                                            </h4>
                                            <p className="text-xs text-[#4E5263] mt-1">{index + 1} / {playlistVideos.length}</p>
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
                                                   if (currentVideo.source === 'youtube') playerRef.current.seekTo(bm.time, true);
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
                    setCurrentVideo({ ...currentVideo, ...updated });
                    setVideos(videos.map(v => v.id === updated.id ? { ...v, ...updated } : v));
                }}
            />
        </Layout>
    );
}
