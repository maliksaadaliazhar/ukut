import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import {
    ArrowLeft,
    Share2,
    Play,
    Trash2,
    Plus,
    GripVertical,
    Loader2,
    Video,
    Edit3,
    MoreVertical
} from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import ProgressBar from '../components/ui/ProgressBar';
import EditModal from '../components/EditModal';
import toast from 'react-hot-toast';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import SortableVideoItem from '../components/SortableVideoItem';

export default function PlaylistView() {
    const { id } = useParams();
    const { user } = useAuth();

    const [playlist, setPlaylist] = useState(null);
    const [playlistVideos, setPlaylistVideos] = useState([]);
    const [availableVideos, setAvailableVideos] = useState([]);

    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [addingVideoId, setAddingVideoId] = useState(null);
    const [copied, setCopied] = useState(false);
    const [editEntity, setEditEntity] = useState(null);
    const [showOptionsMenu, setShowOptionsMenu] = useState(false);

    // New video inline form state
    const [showNewVideoForm, setShowNewVideoForm] = useState(false);
    const [newVideoTitle, setNewVideoTitle] = useState('');
    const [newVideoUrl, setNewVideoUrl] = useState('');
    const [addingNewVideo, setAddingNewVideo] = useState(false);
    const [newVideoError, setNewVideoError] = useState('');

    useEffect(() => {
        fetchPlaylistData();
    }, [id, user]);

    const fetchPlaylistData = async () => {
        setLoading(true);
        try {
            const { data: playlistData, error: playlistError } = await supabase
                .from('playlists')
                .select('*')
                .eq('id', id)
                .single();

            if (playlistError) throw playlistError;
            setPlaylist(playlistData);

            const { data: pvData, error: pvError } = await supabase
                .from('playlist_videos')
                .select(`
          id,
          position,
          video:videos (
            id,
            title,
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
            setPlaylistVideos(pvData || []);

            const { data: vData, error: vError } = await supabase
                .from('videos')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (vError) throw vError;
            setAvailableVideos(vData || []);

        } catch (error) {
            console.error('Error fetching playlist data:', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddVideoToPlaylist = async (videoId) => {
        setAddingVideoId(videoId);
        try {
            const nextPosition = playlistVideos.length > 0
                ? Math.max(...playlistVideos.map(v => v.position)) + 1
                : 0;

            const { data, error } = await supabase
                .from('playlist_videos')
                .insert([
                    {
                        playlist_id: id,
                        video_id: videoId,
                        position: nextPosition
                    }
                ])
                .select(`
          id,
          position,
          video:videos (
            id,
            title,
            url,
            source
          )
        `);

            if (error) throw error;

            setPlaylistVideos([...playlistVideos, data[0]]);
            setShowAddModal(false);
            toast.success('Video added to playlist!');
        } catch (error) {
            console.error('Error adding video to playlist:', error.message);
            toast.error('Failed to add video to playlist.');
        } finally {
            setAddingVideoId(null);
        }
    };

    const handleAddNewVideo = async () => {
        if (!newVideoTitle.trim() || !newVideoUrl.trim()) {
            setNewVideoError('Please fill in both title and URL.');
            return;
        }
        setAddingNewVideo(true);
        setNewVideoError('');
        try {
            const { data: videoData, error: videoError } = await supabase
                .from('videos')
                .insert([{
                    title: newVideoTitle.trim(),
                    url: newVideoUrl.trim(),
                    source: 'youtube',
                    user_id: user.id
                }])
                .select()
                .single();

            if (videoError) throw videoError;

            const nextPosition = playlistVideos.length > 0
                ? Math.max(...playlistVideos.map(v => v.position)) + 1
                : 0;

            const { data: pvData, error: pvError } = await supabase
                .from('playlist_videos')
                .insert([{
                    playlist_id: id,
                    video_id: videoData.id,
                    position: nextPosition
                }])
                .select(`
                    id,
                    position,
                    video:videos (
                        id,
                        title,
                        url,
                        source
                    )
                `)
                .single();

            if (pvError) throw pvError;

            setPlaylistVideos([...playlistVideos, pvData]);
            setAvailableVideos([videoData, ...availableVideos]);

            setNewVideoTitle('');
            setNewVideoUrl('');
            setShowNewVideoForm(false);
            setShowAddModal(false);
            toast.success('New video created and added to playlist!');
        } catch (error) {
            console.error('Error adding new video:', error.message);
            toast.error('Failed to add video. Please try again.');
        } finally {
            setAddingNewVideo(false);
        }
    };

    const handleRemoveVideo = async (playlistVideoId) => {
        try {
            const { error } = await supabase
                .from('playlist_videos')
                .delete()
                .eq('id', playlistVideoId);

            if (error) throw error;

            setPlaylistVideos(playlistVideos.filter(pv => pv.id !== playlistVideoId));
            toast.success('Video removed from playlist.');
        } catch (error) {
            console.error('Error removing video:', error.message);
            toast.error('Failed to remove video from playlist.');
        }
    };

    const extractYoutubeId = (url) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const handleCopyLink = () => {
        const url = `${window.location.origin}/player/${id}`;
        navigator.clipboard.writeText(url);
        setCopied(true);
        toast.success('Link copied to clipboard!');
        setTimeout(() => setCopied(false), 2000);
    };

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = async (event) => {
        const { active, over } = event;

        if (active && over && active.id !== over.id) {
            setPlaylistVideos((items) => {
                const oldIndex = items.findIndex((item) => item.id === active.id);
                const newIndex = items.findIndex((item) => item.id === over.id);

                const newItems = arrayMove(items, oldIndex, newIndex);

                const updatedItems = newItems.map((item, index) => ({
                    ...item,
                    position: index
                }));

                const updates = updatedItems.map(item => ({
                    id: item.id,
                    playlist_id: id,
                    video_id: item.video.id,
                    position: item.position
                }));

                supabase.from('playlist_videos').upsert(updates).then(({ error }) => {
                    if (error) console.error('Error saving new video order:', error);
                });

                return updatedItems;
            });
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F4845F]"></div>
                </div>
            </Layout>
        );
    }

    if (!playlist) {
        return (
            <Layout>
                <div className="text-center py-20">
                    <h2 className="text-2xl font-bold text-[#F0F0F0] mb-4">Playlist not found</h2>
                    <Link to="/dashboard/playlists" className="text-[#F4845F] hover:underline">
                        Go back to playlists
                    </Link>
                </div>
            </Layout>
        );
    }

    const videosInPlaylistIds = playlistVideos.map(pv => pv.video.id);
    const unaddedVideos = availableVideos.filter(v => !videosInPlaylistIds.includes(v.id));

    // Calculate playlist stats
    const totalVideos = playlistVideos.length;
    let completedCount = 0;
    let sumProgress = 0;

    playlistVideos.forEach(pv => {
        if (pv.video.is_completed) completedCount++;
        if (pv.video.duration_seconds > 0 && pv.video.progress_seconds > 0) {
            sumProgress += (pv.video.progress_seconds / pv.video.duration_seconds) * 100;
        }
    });

    const playlistProgress = totalVideos > 0 ? sumProgress / totalVideos : 0;
    const isPlaylistCompleted = totalVideos > 0 && completedCount === totalVideos;

    return (
        <Layout>
            <div className="flex flex-col gap-8">
                {/* Header Navigation */}
                <Link to="/dashboard/playlists" className="flex items-center gap-2 text-[#8B8FA3] hover:text-[#F0F0F0] transition-colors w-fit">
                    <ArrowLeft className="w-4 h-4" />
                    Back to Playlists
                </Link>

                {/* Playlist Hero */}
                <div className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl p-6 sm:p-8 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-[#F4845F]/5 blur-[100px] rounded-full pointer-events-none group-hover:bg-[#F4845F]/10 transition-colors duration-500"></div>

                    {/* Options Menu - Absolute Top Right */}
                    <div className="absolute top-6 right-6 sm:top-8 sm:right-8 z-20">
                        <div className="relative">
                            <Button
                                variant="secondary"
                                size="icon"
                                className="bg-[#1c1e2a]/80 hover:bg-[#22253a] border-[rgba(255,255,255,0.06)] shrink-0 backdrop-blur-md"
                                onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                                onBlur={() => setTimeout(() => setShowOptionsMenu(false), 150)}
                            >
                                <MoreVertical className="w-5 h-5 text-[#8B8FA3]" />
                            </Button>

                            {showOptionsMenu && (
                                <div className="absolute right-0 top-full mt-2 w-44 bg-[#1c1e2a] border border-[rgba(255,255,255,0.06)] rounded-xl overflow-hidden shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                                    <button
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            setEditEntity(playlist);
                                            setShowOptionsMenu(false);
                                        }}
                                        className="w-full text-left px-4 py-3 text-sm text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.04)] flex items-center gap-3 transition-colors cursor-pointer"
                                    >
                                        <Edit3 className="w-4 h-4 text-[#8B8FA3]" />
                                        Edit Playlist
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="relative z-10 flex flex-col md:flex-row gap-6 md:gap-8 justify-between items-start md:items-end flex-wrap pr-12 md:pr-0">
                        <div className="max-w-2xl flex-1 min-w-0 w-full">
                            <h1 className="text-4xl font-bold text-[#F0F0F0] mb-3 tracking-tight">{playlist.title}</h1>
                                
                            <p className="text-[#8B8FA3] text-lg mb-6 leading-relaxed whitespace-pre-wrap">
                                {playlist.description || 'No description provided for this playlist.'}
                            </p>

                            <div className="flex items-center gap-4 text-sm font-medium flex-wrap">
                                <div className="bg-[#1c1e2a] text-[#F0F0F0] px-3 py-1.5 rounded-lg border border-[rgba(255,255,255,0.06)]">
                                    {totalVideos} {totalVideos === 1 ? 'Video' : 'Videos'}
                                </div>
                                {totalVideos > 0 && (
                                    <div className="flex items-center gap-2 bg-[#1c1e2a] text-[#F0F0F0] px-3 py-1.5 rounded-lg border border-[rgba(255,255,255,0.06)]">
                                        <span className={isPlaylistCompleted ? "text-[#4ADE80] font-bold" : "text-[#F4845F]"}>
                                            {completedCount} Completed
                                        </span>
                                        <span className="text-[#4E5263]">({Math.round(playlistProgress)}%)</span>
                                    </div>
                                )}
                                <div className="text-[#4E5263]">
                                    Created {new Date(playlist.created_at).toLocaleDateString()}
                                </div>
                            </div>

                            {/* Playlist Hero Progress Bar */}
                            {totalVideos > 0 && (
                                <div className="mt-6 w-full max-w-md">
                                    <ProgressBar progress={playlistProgress} variant="detailed" />
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-3 w-full md:w-auto">
                            <Button
                                onClick={handleCopyLink}
                                variant="secondary"
                                className="flex-1 md:flex-none py-3 px-5 border-[rgba(255,255,255,0.06)] bg-[#1c1e2a] hover:bg-[#22253a]"
                                leftIcon={<Share2 className="w-5 h-5" />}
                            >
                                {copied ? 'Copied!' : 'Share Link'}
                            </Button>

                            {playlistVideos.length > 0 && (
                                <Link
                                    to={`/player/${id}`}
                                    className="flex-1 md:flex-none bg-[#F4845F] hover:bg-[#e6734e] text-white px-6 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all shadow-[0_2px_8px_rgba(244,132,95,0.15)] hover:shadow-[0_4px_16px_rgba(244,132,95,0.25)] active:scale-95"
                                >
                                    <Play className="w-5 h-5 fill-current" />
                                    {playlistProgress > 0 && !isPlaylistCompleted ? 'Resume' : 'Play All'}
                                </Link>
                            )}

                        </div>
                    </div>
                </div>

                {/* Content Section */}
                <div className="flex justify-between items-center mt-4">
                    <h2 className="text-2xl font-bold text-[#F0F0F0]">Videos in Playlist</h2>
                    <Button
                        onClick={() => setShowAddModal(true)}
                        variant="secondary"
                        className="bg-white/5 hover:bg-white/10 border-[rgba(255,255,255,0.06)] px-4 py-2"
                        leftIcon={<Plus className="w-4 h-4" />}
                    >
                        Add Videos
                    </Button>
                </div>

                {/* Video List */}
                {playlistVideos.length === 0 ? (
                    <div className="border border-dashed border-[rgba(255,255,255,0.06)] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#161821]/30">
                        <div className="w-16 h-16 bg-[#1c1e2a] rounded-full flex items-center justify-center mb-4">
                            <Video className="w-8 h-8 text-[#4E5263]" />
                        </div>
                        <h3 className="text-xl font-semibold text-[#F0F0F0] mb-2">This playlist is empty</h3>
                        <p className="text-[#8B8FA3] max-w-sm mb-6">Add some videos from your library to start building this playlist.</p>
                        <Button
                            onClick={() => setShowAddModal(true)}
                            variant="ghost"
                            className="text-[#F4845F] hover:bg-[rgba(244,132,95,0.1)] font-medium px-6"
                        >
                            Add Videos
                        </Button>
                    </div>
                ) : (
                    <div className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl overflow-hidden shadow-xl">
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={playlistVideos.map(pv => pv.id)}
                                strategy={verticalListSortingStrategy}
                            >
                                {playlistVideos.map((pv, index) => (
                                    <SortableVideoItem
                                        key={pv.id}
                                        pv={pv}
                                        index={index}
                                        playlistId={id}
                                        extractYoutubeId={extractYoutubeId}
                                        handleRemoveVideo={handleRemoveVideo}
                                        isLast={index === playlistVideos.length - 1}
                                    />
                                ))}
                            </SortableContext>
                        </DndContext>
                    </div>
                )}
            </div>

            {/* Add Video Modal Overlay */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-[0_16px_64px_rgba(0,0,0,0.5)] scale-in-95 duration-200">
                        <div className="p-6 border-b border-[rgba(255,255,255,0.06)] flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-semibold text-[#F0F0F0]">Add Videos</h3>
                                <p className="text-[#8B8FA3] text-sm mt-1">Select videos from your library to add to this playlist.</p>
                            </div>
                            <Button
                                onClick={() => setShowAddModal(false)}
                                variant="ghost"
                                size="icon"
                            >
                                ✕
                            </Button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1">
                            {/* Add New Video Section */}
                            <div className="mb-5">
                                {!showNewVideoForm ? (
                                    <Button
                                        onClick={() => setShowNewVideoForm(true)}
                                        variant="ghost"
                                        className="w-full border-2 border-dashed border-[rgba(255,255,255,0.06)] hover:border-[rgba(244,132,95,0.3)] text-[#8B8FA3] hover:text-[#F4845F] p-3"
                                        leftIcon={<Plus className="w-5 h-5" />}
                                    >
                                        Add New Video
                                    </Button>
                                ) : (
                                    <div className="p-4 rounded-xl border border-[rgba(244,132,95,0.3)] bg-[rgba(244,132,95,0.04)]">
                                        <h4 className="text-[#F0F0F0] font-medium mb-3">New Video</h4>
                                        <div className="space-y-3">
                                            <Input
                                                type="text"
                                                placeholder="Video title"
                                                value={newVideoTitle}
                                                onChange={(e) => setNewVideoTitle(e.target.value)}
                                            />
                                            <Input
                                                type="text"
                                                placeholder="YouTube URL (e.g. https://youtu.be/...)"
                                                value={newVideoUrl}
                                                onChange={(e) => setNewVideoUrl(e.target.value)}
                                            />
                                            {newVideoError && (
                                                <p className="text-red-400 text-sm">{newVideoError}</p>
                                            )}
                                            <div className="flex gap-2 justify-end">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => {
                                                        setShowNewVideoForm(false);
                                                        setNewVideoTitle('');
                                                        setNewVideoUrl('');
                                                        setNewVideoError('');
                                                    }}
                                                >
                                                    Cancel
                                                </Button>
                                                <Button
                                                    onClick={handleAddNewVideo}
                                                    isLoading={addingNewVideo}
                                                    size="sm"
                                                    leftIcon={!addingNewVideo && <Plus className="w-4 h-4" />}
                                                >
                                                    Add to Playlist
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Divider */}
                            {unaddedVideos.length > 0 && (
                                <div className="flex items-center gap-3 mb-5">
                                    <div className="flex-1 h-px bg-[rgba(255,255,255,0.06)]"></div>
                                    <span className="text-[#4E5263] text-xs uppercase tracking-wider font-semibold">From Library</span>
                                    <div className="flex-1 h-px bg-[rgba(255,255,255,0.06)]"></div>
                                </div>
                            )}

                            {/* Library Videos */}
                            {unaddedVideos.length === 0 && !showNewVideoForm ? (
                                <div className="text-center py-8">
                                    <p className="text-[#8B8FA3] mb-4">No more videos in your library to add.</p>
                                </div>
                            ) : unaddedVideos.length > 0 ? (
                                <div className="grid grid-cols-1 gap-3">
                                    {unaddedVideos.map(video => (
                                        <div key={video.id} className="flex items-center justify-between p-3 rounded-xl border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.12)] bg-[#0c0d10] transition-colors">
                                            <div className="flex-1 min-w-0 mr-4">
                                                <p className="text-[#F0F0F0] font-medium truncate">{video.title}</p>
                                                <p className="text-[#4E5263] text-xs truncate" title={video.description || 'No description'}>
                                                    {video.description || 'No description provided.'}
                                                </p>
                                            </div>
                                            <Button
                                                onClick={() => handleAddVideoToPlaylist(video.id)}
                                                isLoading={addingVideoId === video.id}
                                                variant="ghost"
                                                size="sm"
                                                className="shrink-0 text-[#F4845F] hover:bg-[rgba(244,132,95,0.1)]"
                                                leftIcon={addingVideoId !== video.id && <Plus className="w-4 h-4" />}
                                            >
                                                Add
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    </div>
                </div>
            )}

            <EditModal 
                isOpen={!!editEntity}
                onClose={() => setEditEntity(null)}
                entity={editEntity}
                type="playlist"
                onSave={(updated) => {
                    setPlaylist({ ...playlist, ...updated });
                }}
            />
        </Layout>
    );
}
