import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Play, Loader2, Video as VideoIcon, ArrowLeft, Edit3 } from 'lucide-react';
import ReactPlayer from 'react-player';
import YouTube from 'react-youtube';
import EditModal from '../components/EditModal';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import ProgressBadge from '../components/ui/ProgressBadge';

export default function Player() {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const initialVideoId = searchParams.get('v');

    const { user } = useAuth();
    const [playlist, setPlaylist] = useState(null);
    const [videos, setVideos] = useState([]);
    const [currentVideo, setCurrentVideo] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [editEntity, setEditEntity] = useState(null);
    const [showFullDesc, setShowFullDesc] = useState(false);

    // Progress Tracking State
    const playerRef = useRef(null);
    const [playedSeconds, setPlayedSeconds] = useState(0);
    const playedSecondsRef = useRef(0);
    const [isReady, setIsReady] = useState(false);
    const progressIntervalRef = useRef(null);

    useEffect(() => {
        fetchPlaylistAndVideos();
    }, [id, initialVideoId]);

    const fetchPlaylistAndVideos = async () => {
        setLoading(true);
        setError(null);
        try {
            // Fetch playlist
            const { data: playlistData, error: playlistError } = await supabase
                .from('playlists')
                .select('title, description')
                .eq('id', id)
                .single();

            if (playlistError) throw playlistError;
            setPlaylist(playlistData);

            // Fetch videos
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
            is_completed
          )
        `)
                .eq('playlist_id', id)
                .order('position', { ascending: true });

            if (pvError) throw pvError;

            const mappedVideos = pvData.map(pv => pv.video);
            setVideos(mappedVideos);

            // Fetch playlist progress
            const { data: progressData } = await supabase
                .from('user_playlist_progress')
                .select('last_played_video_id')
                .eq('playlist_id', id)
                .eq('user_id', user.id)
                .single();

            if (mappedVideos.length > 0) {
                let targetVideo = mappedVideos[0];
                if (initialVideoId) {
                    const found = mappedVideos.find(v => v.id === initialVideoId);
                    if (found) targetVideo = found;
                } else if (progressData?.last_played_video_id) {
                    const found = mappedVideos.find(v => v.id === progressData.last_played_video_id);
                    if (found) {
                        targetVideo = found;
                        console.log('[DEBUG] Playlist Progress: Resuming from video:', targetVideo.title);
                    }
                }
                setCurrentVideo(targetVideo);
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
                });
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
            } catch (err) {
                console.error('Failed to reset video progress:', err);
            }
            return;
        }

        if (!currentSeconds || currentSeconds < 5) return;

        try {
            const roundedSeconds = Math.floor(currentSeconds);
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
                
            // Update local state if completed status changed
            if (isComp !== currentVideo.is_completed) {
                const updatedVideo = { ...currentVideo, is_completed: isComp, progress_seconds: roundedSeconds };
                setCurrentVideo(updatedVideo);
                setVideos(videos.map(v => v.id === currentVideo.id ? updatedVideo : v));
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
        }
    };

    // Save on unmount or when playing video changes
    useEffect(() => {
        return () => {
            const finalSeconds = playedSecondsRef.current;
            if (finalSeconds > 5) {
                saveProgress(finalSeconds);
            }
        };
    }, [currentVideo?.id]);

    // Save strictly every 20 seconds while playing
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

    // Save on tab switch / visibility hide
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
                        console.log('[DEBUG] Playlist YouTube API updated seconds to:', currentProgress);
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

    // Used instead of direct string setter so we hook into progress reset
    const handleVideoSelect = (video) => {
        const currentSeconds = playedSecondsRef.current;
        if (currentSeconds > 5) saveProgress(currentSeconds);
        setIsReady(false);
        setPlayedSeconds(video.progress_seconds || 0);
        playedSecondsRef.current = video.progress_seconds || 0;
        setCurrentVideo(video);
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

        // For direct URLs or unhandled sources, just return the raw URL
        // A robust player would need libraries like react-player for full support
        return video.url;
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0f1115] flex items-center justify-center">
                <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
            </div>
        );
    }

    if (error || !playlist) {
        return (
            <div className="min-h-screen bg-[#0f1115] flex flex-col items-center justify-center text-center p-4">
                <VideoIcon className="w-16 h-16 text-[#2a2d35] mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Oops!</h1>
                <p className="text-[#8c96ac] mb-8">{error || 'Could not load this playlist.'}</p>
                <Link
                    to="/"
                    className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-medium transition-all"
                >
                    Go Home
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0f1115] flex flex-col lg:flex-row">
            {/* Main Player Area */}
            <div className="flex-1 flex flex-col h-screen overflow-y-auto">
                {/* Top Navbar */}
                <div className="h-16 border-b border-[#2a2d35] flex items-center px-6 justify-between bg-[#0f1115] shrink-0 sticky top-0 z-10">
                    <div className="flex items-center gap-4">
                        <Link to={`/playlist/${id}`} className="text-[#8c96ac] hover:text-white transition-colors">
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center transform rotate-3">
                                <span className="text-white font-bold text-xs -rotate-3">UK</span>
                            </div>
                            <span className="text-white font-semibold">UKut Player</span>
                        </div>
                    </div>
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
                                    const currentIndex = videos.findIndex(v => v.id === currentVideo.id);
                                    if (currentIndex < videos.length - 1) {
                                        handleVideoSelect(videos[currentIndex + 1]);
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
                                    const currentIndex = videos.findIndex(v => v.id === currentVideo.id);
                                    if (currentIndex < videos.length - 1) {
                                        handleVideoSelect(videos[currentIndex + 1]);
                                    } else {
                                        setIsPlaying(false);
                                    }
                                }}
                                onError={(e) => console.error('ReactPlayer error:', e)}
                            />
                        )
                    ) : (
                        <div className="text-center text-[#6c7693]">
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
                                <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">{currentVideo.title}</h1>
                                <p className="text-[#8c96ac] mb-3">{currentVideo.source.toUpperCase()} • Playing from {playlist.title}</p>
                                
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
                                        className="bg-[#2a2d35] hover:bg-[#3a3d45] border-none text-[#8c96ac] hover:text-white"
                                    >
                                        Mark as Incomplete
                                    </Button>
                                )}
                                <Button variant="secondary" size="icon" onClick={() => setEditEntity(currentVideo)} className="shrink-0 bg-[#2a2d35] hover:bg-[#3a3d45] border-none" title="Edit Video">
                                    <Edit3 className="w-5 h-5 text-[#8c96ac] hover:text-white" />
                                </Button>
                            </div>
                        </div>
                        
                        {currentVideo.description && (
                            <div className="mt-6 border-t border-[#2a2d35] pt-4">
                                <p className={`text-[#8c96ac] text-sm whitespace-pre-wrap leading-relaxed ${!showFullDesc ? 'line-clamp-3' : ''}`}>
                                    {currentVideo.description}
                                </p>
                                <button 
                                    onClick={() => setShowFullDesc(!showFullDesc)}
                                    className="text-blue-400 hover:text-blue-300 text-sm font-medium mt-2"
                                >
                                    {showFullDesc ? 'Show Less' : 'Read More'}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Playlist Sidebar */}
            <div className="w-full lg:w-96 bg-[#1a1d24] border-l border-[#2a2d35] flex flex-col h-screen shrink-0">
                {/* Sidebar Header */}
                <div className="p-6 border-b border-[#2a2d35] bg-[#1a1d24] shrink-0">
                    <h2 className="text-xl font-bold text-white mb-2">{playlist.title}</h2>
                    <p className="text-[#8c96ac] text-sm line-clamp-2 mb-4">
                        {playlist.description || 'A curated video playlist.'}
                    </p>
                    <div className="text-sm font-medium text-blue-500 bg-blue-500/10 inline-block px-3 py-1 rounded-lg">
                        {videos.length} Videos
                    </div>
                </div>

                {/* Next Up / Playlist Queue */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    {videos.map((video, index) => {
                        const isPlaying = currentVideo === video;

                        return (
                            <button
                                key={index}
                                onClick={() => handleVideoSelect(video)}
                                className={`w-full text-left flex gap-3 p-3 rounded-xl transition-all ${isPlaying
                                    ? 'bg-blue-600/10 border border-blue-500/30'
                                    : 'hover:bg-[#2a2d35] border border-transparent'
                                    }`}
                            >
                                <div className="w-32 aspect-video bg-[#0f1115] rounded-lg shrink-0 overflow-hidden relative border border-[#2a2d35]">
                                    {video.source === 'youtube' && extractYoutubeId(video.url) ? (
                                        <img
                                            src={`https://img.youtube.com/vi/${extractYoutubeId(video.url)}/mqdefault.jpg`}
                                            alt={video.title}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Play className="w-6 h-6 text-[#4a5568]" />
                                        </div>
                                    )}
                                    
                                    {/* Thumbnail Progress Bar */}
                                    {video.duration_seconds > 0 && (
                                        <ProgressBar 
                                            progress={(video.progress_seconds / video.duration_seconds) * 100} 
                                            variant="thumbnail" 
                                        />
                                    )}

                                    {isPlaying && (
                                        <div className="absolute inset-0 bg-blue-600/20 backdrop-blur-sm flex items-center justify-center">
                                            <div className="flex gap-1 items-center justify-center h-4">
                                                <span className="w-1 h-3 bg-white rounded-full animate-[bounce_1s_infinite]"></span>
                                                <span className="w-1 h-4 bg-white rounded-full animate-[bounce_1s_infinite_100ms]"></span>
                                                <span className="w-1 h-2 bg-white rounded-full animate-[bounce_1s_infinite_200ms]"></span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 min-w-0 py-1 flex flex-col justify-center">
                                    <h4 className={`font-medium line-clamp-2 text-sm ${isPlaying ? 'text-blue-400' : 'text-white'}`}>
                                        {video.title}
                                    </h4>
                                    <p className="text-xs text-[#6c7693] mt-1">{index + 1} / {videos.length}</p>
                                </div>
                            </button>
                        );
                    })}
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
        </div>
    );
}
