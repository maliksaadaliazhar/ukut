import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Play, Loader2, Video as VideoIcon, ArrowLeft, Edit3 } from 'lucide-react';
import ReactPlayer from 'react-player';
import YouTube from 'react-youtube';
import EditModal from '../components/EditModal';
import Button from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import ProgressBadge from '../components/ui/ProgressBadge';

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

    const [durationSeconds, setDurationSeconds] = useState(0);
    const [isCompleted, setIsCompleted] = useState(false);

    // Progress Tracking State
    const playerRef = useRef(null);
    const [playedSeconds, setPlayedSeconds] = useState(0);
    const playedSecondsRef = useRef(0); // For reliable access in cleanup
    const [isReady, setIsReady] = useState(false);
    const progressIntervalRef = useRef(null);

    const userId = user?.id;

    useEffect(() => {
        if (userId) fetchData();
    }, [id, userId]);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        setIsReady(false); // Reset ready state for new video
        setPlayedSeconds(0); 
        try {
            // Fetch the current video and all user videos in parallel
            const [currentRes, allRes] = await Promise.all([
                supabase.from('videos').select('*').eq('id', id).eq('user_id', userId).single(),
                supabase.from('videos').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
            ]);

            if (currentRes.error) throw currentRes.error;
            setVideo(currentRes.data);
            setAllVideos(allRes.data || []);
            
            // Set initial progress from database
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
    
    // Save current progress to DB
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

        // Only save if we have watched more than 5 seconds, to avoid unnecessary writes
        if (!currentSeconds || currentSeconds < 5) {
            return;
        }
        
        try {
            const roundedSeconds = Math.floor(currentSeconds);
            const updates = { 
                progress_seconds: roundedSeconds,
                last_watched_at: new Date().toISOString()
            };

            // Check completion rule (>= 90%)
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
        } catch (err) {
            console.error('Failed to save video progress:', err);
        }
    };

    const handleDuration = async (duration) => {
        const rounded = Math.floor(duration);
        if (rounded !== durationSeconds) {
            setDurationSeconds(rounded);
        }
        // Save to DB if it was 0 previously
        if (video && !video.duration_seconds && rounded > 0) {
            await supabase
                .from('videos')
                .update({ duration_seconds: rounded })
                .eq('id', id)
                .eq('user_id', user.id);
        }
    };

    // Save on Unmount or when video changes
    useEffect(() => {
        return () => {
             const finalSeconds = playedSecondsRef.current;
             console.log('[DEBUG] Unmounting component or ID changed. finalSeconds is:', finalSeconds);
             if (finalSeconds > 5) {
                 saveProgress(finalSeconds);
             }
        };
    }, [id]);

    // Save strictly every 20 seconds while playing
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

    // Save on tab switch / visibility hide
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

    // Handle periodic local tracking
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
        playerRef.current = player; // Save native YouTube player instance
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
        saveProgress(playedSeconds); // Save to DB on explicit pause
    };
    
    // Clear interval on unmount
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
        // Auto-play next video in the list
        const currentIndex = allVideos.findIndex(v => v.id === id);
        if (currentIndex < allVideos.length - 1) {
            navigate(`/video/${allVideos[currentIndex + 1].id}`);
        } else {
            setIsPlaying(false);
        }
    };

    // Filter out the current video from the sidebar
    const otherVideos = allVideos.filter(v => v.id !== id);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0f1115] flex items-center justify-center">
                <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
            </div>
        );
    }

    if (error || !video) {
        return (
            <div className="min-h-screen bg-[#0f1115] flex flex-col items-center justify-center text-center p-4">
                <VideoIcon className="w-16 h-16 text-[#2a2d35] mb-4" />
                <h1 className="text-2xl font-bold text-white mb-2">Oops!</h1>
                <p className="text-[#8c96ac] mb-8">{error || 'Could not load this video.'}</p>
                <Link
                    to="/dashboard/videos"
                    className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-medium transition-all"
                >
                    Back to Videos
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
                        <Link to="/dashboard/videos" className="text-[#8c96ac] hover:text-white transition-colors">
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
                            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">{video.title}</h1>
                            <div className="flex items-center gap-3 text-[#8c96ac] mb-3">
                                <span className="uppercase text-sm font-medium">{video.source}</span>
                                <span className="text-[#2a2d35]">•</span>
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
                                    className="bg-[#2a2d35] hover:bg-[#3a3d45] border-none text-[#8c96ac] hover:text-white"
                                >
                                    Mark as Incomplete
                                </Button>
                            )}
                            <Button variant="secondary" size="icon" onClick={() => setEditEntity(video)} className="shrink-0 bg-[#2a2d35] hover:bg-[#3a3d45] border-none" title="Edit Video">
                                <Edit3 className="w-5 h-5 text-[#8c96ac] hover:text-white" />
                            </Button>
                        </div>
                    </div>

                    {video.description && (
                        <div className="mt-6 border-t border-[#2a2d35] pt-4">
                            <p className={`text-[#8c96ac] text-sm whitespace-pre-wrap leading-relaxed ${!showFullDesc ? 'line-clamp-3' : ''}`}>
                                {video.description}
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
            </div>

            {/* Sidebar — Other Videos */}
            <div className="w-full lg:w-96 bg-[#1a1d24] border-l border-[#2a2d35] flex flex-col h-screen shrink-0">
                {/* Sidebar Header */}
                <div className="p-6 border-b border-[#2a2d35] bg-[#1a1d24] shrink-0">
                    <h2 className="text-xl font-bold text-white mb-2">Your Videos</h2>
                    <p className="text-[#8c96ac] text-sm mb-3">Browse and play from your library</p>
                    <div className="text-sm font-medium text-blue-500 bg-blue-500/10 inline-block px-3 py-1 rounded-lg">
                        {allVideos.length} Videos
                    </div>
                </div>

                {/* Video Queue */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    {allVideos.map((v, index) => {
                        const isCurrent = v.id === id;

                        return (
                            <button
                                key={v.id}
                                onClick={() => handleVideoSelect(v)}
                                className={`w-full text-left flex gap-3 p-3 rounded-xl transition-all ${isCurrent
                                    ? 'bg-blue-600/10 border border-blue-500/30'
                                    : 'hover:bg-[#2a2d35] border border-transparent'
                                    }`}
                            >
                                <div className="w-32 aspect-video bg-[#0f1115] rounded-lg shrink-0 overflow-hidden relative border border-[#2a2d35]">
                                    {v.source === 'youtube' && extractYoutubeId(v.url) ? (
                                        <img
                                            src={`https://img.youtube.com/vi/${extractYoutubeId(v.url)}/mqdefault.jpg`}
                                            alt={v.title}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Play className="w-6 h-6 text-[#4a5568]" />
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
                                    <h4 className={`font-medium line-clamp-2 text-sm ${isCurrent ? 'text-blue-400' : 'text-white'}`}>
                                        {v.title}
                                    </h4>
                                    <p className="text-xs text-[#6c7693] mt-1">{index + 1} / {allVideos.length}</p>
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
                    setVideo({ ...video, ...updated });
                    setAllVideos(allVideos.map(v => v.id === updated.id ? { ...v, ...updated } : v));
                }}
            />
        </div>
    );
}
