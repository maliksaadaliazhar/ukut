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
    Edit3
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
            // 1. Fetch playlist details
            const { data: playlistData, error: playlistError } = await supabase
                .from('playlists')
                .select('*')
                .eq('id', id)
                .single();

            if (playlistError) throw playlistError;
            setPlaylist(playlistData);

            // 2. Fetch videos in this playlist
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

            // 3. Fetch all user videos to add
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
            // Calculate next position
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
            // 1. Create video in library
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

            // 2. Add to playlist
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

            // 3. Update local state
            setPlaylistVideos([...playlistVideos, pvData]);
            setAvailableVideos([videoData, ...availableVideos]);

            // 4. Reset form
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

                // Immediately update positions in the new local array to reflect new order
                const updatedItems = newItems.map((item, index) => ({
                    ...item,
                    position: index
                }));

                // Prepare updates for supabase
                const updates = updatedItems.map(item => ({
                    id: item.id,
                    playlist_id: id,
                    video_id: item.video.id,
                    position: item.position
                }));

                // Fire and forget update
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
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                </div>
            </Layout>
        );
    }

    if (!playlist) {
        return (
            <Layout>
                <div className="text-center py-20">
                    <h2 className="text-2xl font-bold text-white mb-4">Playlist not found</h2>
                    <Link to="/dashboard/playlists" className="text-blue-500 hover:underline">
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
                <Link to="/dashboard/playlists" className="flex items-center gap-2 text-[#8c96ac] hover:text-white transition-colors w-fit">
                    <ArrowLeft className="w-4 h-4" />
                    Back to Playlists
                </Link>

                {/* Playlist Hero */}
                <div className="bg-[#1a1d24] border border-[#2a2d35] rounded-3xl p-8 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 blur-[100px] rounded-full pointer-events-none group-hover:bg-blue-600/20 transition-colors duration-500"></div>

                    <div className="relative z-10 flex flex-col md:flex-row gap-6 md:gap-8 justify-between items-start md:items-end flex-wrap">
                        <div className="max-w-2xl flex-1 min-w-0 w-full">
                            <div className="flex justify-between items-start gap-4">
                                <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">{playlist.title}</h1>
                                <Button variant="secondary" size="icon" onClick={() => setEditEntity(playlist)} className="shrink-0 bg-[#2a2d35] hover:bg-[#3a3d45] border-none" title="Edit Playlist">
                                    <Edit3 className="w-5 h-5 text-[#8c96ac] hover:text-white" />
                                </Button>
                            </div>
                            <p className="text-[#8c96ac] text-lg mb-6 leading-relaxed whitespace-pre-wrap">
                                {playlist.description || 'No description provided for this playlist.'}
                            </p>

                            <div className="flex items-center gap-4 text-sm font-medium flex-wrap">
                                <div className="bg-[#2a2d35] text-white px-3 py-1 rounded-lg">
                                    {totalVideos} {totalVideos === 1 ? 'Video' : 'Videos'}
                                </div>
                                {totalVideos > 0 && (
                                    <div className="flex items-center gap-2 bg-[#2a2d35] text-white px-3 py-1 rounded-lg">
                                        <span className={isPlaylistCompleted ? "text-emerald-400 font-bold" : "text-blue-400"}>
                                            {completedCount} Completed
                                        </span>
                                        <span className="text-[#6c7693]">({Math.round(playlistProgress)}%)</span>
                                    </div>
                                )}
                                <div className="text-[#6c7693]">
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
                                className="flex-1 md:flex-none py-3 px-5 border-none bg-[#2a2d35] hover:bg-[#3a3d45]"
                                leftIcon={<Share2 className="w-5 h-5" />}
                            >
                                {copied ? 'Copied!' : 'Share Link'}
                            </Button>

                            {playlistVideos.length > 0 && (
                                <Link
                                    to={`/player/${id}`}
                                    className="flex-1 md:flex-none bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_20px_rgba(37,99,235,0.5)] active:scale-95"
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
                    <h2 className="text-2xl font-bold text-white">Videos in Playlist</h2>
                    <Button
                        onClick={() => setShowAddModal(true)}
                        variant="secondary"
                        className="bg-white/5 hover:bg-white/10 border-white/10 px-4 py-2"
                        leftIcon={<Plus className="w-4 h-4" />}
                    >
                        Add Videos
                    </Button>
                </div>

                {/* Video List */}
                {playlistVideos.length === 0 ? (
                    <div className="border border-dashed border-[#2a2d35] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#1a1d24]/30">
                        <div className="w-16 h-16 bg-[#2a2d35] rounded-full flex items-center justify-center mb-4">
                            <Video className="w-8 h-8 text-[#6c7693]" />
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">This playlist is empty</h3>
                        <p className="text-[#8c96ac] max-w-sm mb-6">Add some videos from your library to start building this playlist.</p>
                        <Button
                            onClick={() => setShowAddModal(true)}
                            variant="primary"
                            className="bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 shadow-none hover:shadow-none font-medium px-6"
                        >
                            Add Videos
                        </Button>
                    </div>
                ) : (
                    <div className="bg-[#1a1d24] border border-[#2a2d35] rounded-2xl overflow-hidden shadow-xl">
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
                    <div className="bg-[#1a1d24] border border-[#2a2d35] rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl scale-in-95 duration-200">
                        <div className="p-6 border-b border-[#2a2d35] flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-semibold text-white">Add Videos</h3>
                                <p className="text-[#8c96ac] text-sm mt-1">Select videos from your library to add to this playlist.</p>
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
                                        className="w-full border-2 border-dashed border-[#2a2d35] hover:border-blue-500/50 text-[#8c96ac] hover:text-blue-400 p-3"
                                        leftIcon={<Plus className="w-5 h-5" />}
                                    >
                                        Add New Video
                                    </Button>
                                ) : (
                                    <div className="p-4 rounded-xl border border-blue-500/30 bg-blue-600/5">
                                        <h4 className="text-white font-medium mb-3">New Video</h4>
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
                                    <div className="flex-1 h-px bg-[#2a2d35]"></div>
                                    <span className="text-[#6c7693] text-xs uppercase tracking-wider">From Library</span>
                                    <div className="flex-1 h-px bg-[#2a2d35]"></div>
                                </div>
                            )}

                            {/* Library Videos */}
                            {unaddedVideos.length === 0 && !showNewVideoForm ? (
                                <div className="text-center py-8">
                                    <p className="text-[#8c96ac] mb-4">No more videos in your library to add.</p>
                                </div>
                            ) : unaddedVideos.length > 0 ? (
                                <div className="grid grid-cols-1 gap-3">
                                    {unaddedVideos.map(video => (
                                        <div key={video.id} className="flex items-center justify-between p-3 rounded-xl border border-[#2a2d35] hover:border-[#3a3d45] bg-[#0f1115] transition-colors">
                                            <div className="flex-1 min-w-0 mr-4">
                                                <p className="text-white font-medium truncate">{video.title}</p>
                                                <p className="text-[#6c7693] text-xs truncate" title={video.description || 'No description'}>
                                                    {video.description || 'No description provided.'}
                                                </p>
                                            </div>
                                            <Button
                                                onClick={() => handleAddVideoToPlaylist(video.id)}
                                                isLoading={addingVideoId === video.id}
                                                variant="primary"
                                                size="sm"
                                                className="shrink-0 bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 shadow-none hover:shadow-none"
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
