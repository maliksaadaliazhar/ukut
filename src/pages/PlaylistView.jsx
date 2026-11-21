import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import {
    ChevronRight,
    Share2,
    Play,
    Settings,
    Clock,
    Layers,
    Users,
    Video,
    Edit3,
    PlusCircle
} from 'lucide-react';
import Button from '../components/ui/Button';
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
import SortablePlaylistItem from '../components/SortablePlaylistItem';
import AddCellButton from '../components/AddCellButton';
import AddVideoModal from '../components/AddVideoModal';

export default function PlaylistView() {
    const { id } = useParams();
    const { user } = useAuth();

    const [playlist, setPlaylist] = useState(null);
    const [playlistItems, setPlaylistItems] = useState([]);
    const [availableVideos, setAvailableVideos] = useState([]);

    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [insertPosition, setInsertPosition] = useState(null);
    const [addingVideoId, setAddingVideoId] = useState(null);
    const [copied, setCopied] = useState(false);
    const [editEntity, setEditEntity] = useState(null);

    // YouTube Add Modal state
    const [showAddVideoModal, setShowAddVideoModal] = useState(false);

    useEffect(() => {
        if (user?.id) fetchPlaylistData();
    }, [id, user?.id]);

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
            description,
            thumbnail,
            url,
            source,
            progress_seconds,
            duration_seconds,
            is_completed
          )
        `)
                .eq('playlist_id', id);

            if (pvError) throw pvError;

            const { data: pcData, error: pcError } = await supabase
                .from('playlist_cells')
                .select('*')
                .eq('playlist_id', id);
            
            if (pcError) throw pcError;
            
            // Filter out any playlist_videos where the linked video was deleted (video is null or undefined)
            const validPvData = (pvData || []).filter(pv => pv.video);
            const combined = [...validPvData, ...(pcData || [])].sort((a, b) => a.position - b.position);
            setPlaylistItems(combined);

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
            // Find insertion index. If insertPosition is set, push everything after it down.
            let positionToInsert;
            if (insertPosition !== null) {
                positionToInsert = insertPosition;
            } else {
                positionToInsert = playlistItems.length > 0 ? Math.max(...playlistItems.map(v => v.position)) + 1 : 0;
            }

            const { data, error } = await supabase
                .from('playlist_videos')
                .insert([
                    {
                        playlist_id: id,
                        video_id: videoId,
                        position: positionToInsert
                    }
                ])
                .select(`
          id,
          position,
          video:videos (
            id,
            title,
            description,
            thumbnail,
            url,
            source,
            progress_seconds,
            duration_seconds,
            is_completed
          )
        `);

            if (error) throw error;

            let newItems = [...playlistItems];
            if (insertPosition !== null) {
                // If we inserted in the middle, we need to shift the positions of subsequent items
                const itemToInsert = data[0];
                newItems.splice(positionToInsert, 0, itemToInsert);
                newItems = newItems.map((item, index) => ({ ...item, position: index }));
                
                // update positions in DB
                const videoUpdates = newItems.filter(i => !i.type).map(item => ({ id: item.id, playlist_id: id, video_id: item.video.id, position: item.position }));
                const cellUpdates = newItems.filter(i => i.type).map(item => ({ id: item.id, playlist_id: id, type: item.type, content: item.content, position: item.position }));
                
                if (videoUpdates.length > 0) await supabase.from('playlist_videos').upsert(videoUpdates);
                if (cellUpdates.length > 0) await supabase.from('playlist_cells').upsert(cellUpdates);
            } else {
                newItems.push(data[0]);
            }

            setPlaylistItems(newItems);
            setShowAddModal(false);
            setInsertPosition(null);
            toast.success('Video added to playlist!');
        } catch (error) {
            console.error('Error adding video to playlist:', error.message);
            toast.error('Failed to add video to playlist.');
        } finally {
            setAddingVideoId(null);
        }
    };

    const handleAddNewVideo = async (newVideo) => {
        try {
            const { data: videoData, error: videoError } = await supabase
                .from('videos')
                .insert([{
                    title: newVideo.title,
                    description: newVideo.description,
                    thumbnail: newVideo.thumbnail,
                    url: newVideo.url,
                    source: newVideo.source,
                    user_id: user.id
                }])
                .select()
                .single();

            if (videoError) throw videoError;

            let positionToInsert;
            if (insertPosition !== null) {
                positionToInsert = insertPosition;
            } else {
                positionToInsert = playlistItems.length > 0 ? Math.max(...playlistItems.map(v => v.position)) + 1 : 0;
            }

            const { data: pvData, error: pvError } = await supabase
                .from('playlist_videos')
                .insert([{
                    playlist_id: id,
                    video_id: videoData.id,
                    position: positionToInsert
                }])
                .select(`
                    id,
                    position,
                    video:videos (
                        id,
                        title,
                        description,
                        thumbnail,
                        url,
                        source,
                        progress_seconds,
                        duration_seconds,
                        is_completed
                    )
                `)
                .single();

            if (pvError) throw pvError;

            let newItems = [...playlistItems];
            if (insertPosition !== null) {
                newItems.splice(positionToInsert, 0, pvData);
                newItems = newItems.map((item, index) => ({ ...item, position: index }));
                
                const videoUpdates = newItems.filter(i => !i.type).map(item => ({ id: item.id, playlist_id: id, video_id: item.video.id, position: item.position }));
                const cellUpdates = newItems.filter(i => i.type).map(item => ({ id: item.id, playlist_id: id, type: item.type, content: item.content, position: item.position }));
                
                if (videoUpdates.length > 0) await supabase.from('playlist_videos').upsert(videoUpdates);
                if (cellUpdates.length > 0) await supabase.from('playlist_cells').upsert(cellUpdates);
            } else {
                newItems.push(pvData);
            }

            setPlaylistItems(newItems);
            setAvailableVideos([videoData, ...availableVideos]);
            setShowAddVideoModal(false);
            setShowAddModal(false);
            setInsertPosition(null);
            toast.success('New video added to playlist!');
        } catch (error) {
            console.error('Error adding new video:', error.message);
            toast.error('Failed to add video. Please try again.');
        }
    };

    const handleRemoveItem = async (itemId, isCell = false) => {
        try {
            const table = isCell ? 'playlist_cells' : 'playlist_videos';
            const { error } = await supabase.from(table).delete().eq('id', itemId);
            if (error) throw error;
            setPlaylistItems(playlistItems.filter(pv => pv.id !== itemId));
            toast.success('Item removed from playlist.');
        } catch (error) {
            console.error('Error removing item:', error.message);
            toast.error('Failed to remove item from playlist.');
        }
    };

    const handleSaveCell = async (updatedCell) => {
        try {
            const { error } = await supabase.from('playlist_cells').update({ content: updatedCell.content }).eq('id', updatedCell.id);
            if (error) throw error;
            setPlaylistItems(items => items.map(i => i.id === updatedCell.id ? updatedCell : i));
        } catch (error) {
            console.error('Error saving cell:', error.message);
            toast.error('Failed to save cell.');
        }
    };

    const handleAddCell = async (type, indexToInsertAt) => {
        try {
            const newPos = indexToInsertAt;
            const newCellTemp = { type, content: '', position: newPos, playlist_id: id };
            
            const { data: newCell, error } = await supabase.from('playlist_cells').insert([newCellTemp]).select().single();
            if (error) throw error;
            
            const updatedItems = [...playlistItems];
            updatedItems.splice(newPos, 0, newCell);
            
            const newlyIndexed = updatedItems.map((item, idx) => ({ ...item, position: idx }));
            setPlaylistItems(newlyIndexed);
            
            const videoUpdates = newlyIndexed.filter(i => !i.type).map(item => ({ id: item.id, playlist_id: id, video_id: item.video.id, position: item.position }));
            const cellUpdates = newlyIndexed.filter(i => i.type).map(item => ({ id: item.id, playlist_id: id, type: item.type, content: item.content, position: item.position }));
            
            if (videoUpdates.length > 0) await supabase.from('playlist_videos').upsert(videoUpdates);
            if (cellUpdates.length > 0) await supabase.from('playlist_cells').upsert(cellUpdates);
            
            toast.success('Cell added! Click Edit to start typing.');
        } catch (error) {
            console.error('Error adding cell:', error.message);
            toast.error('Failed to add cell.');
        }
    };

    const openAddVideoDialog = (index = null) => {
        setInsertPosition(index);
        setShowAddModal(true);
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
            setPlaylistItems((items) => {
                const oldIndex = items.findIndex((item) => item.id === active.id);
                const newIndex = items.findIndex((item) => item.id === over.id);
                const newItems = arrayMove(items, oldIndex, newIndex);
                const updatedItems = newItems.map((item, index) => ({ ...item, position: index }));

                const videoUpdates = updatedItems.filter(i => !i.type).map(item => ({
                    id: item.id, playlist_id: id, video_id: item.video.id, position: item.position
                }));
                const cellUpdates = updatedItems.filter(i => i.type).map(item => ({
                    id: item.id, playlist_id: id, type: item.type, content: item.content, position: item.position
                }));

                if (videoUpdates.length > 0) {
                    supabase.from('playlist_videos').upsert(videoUpdates).then(({ error }) => {
                        if (error) console.error('Video ordering error', error);
                    });
                }
                if (cellUpdates.length > 0) {
                    supabase.from('playlist_cells').upsert(cellUpdates).then(({ error }) => {
                        if (error) console.error('Cell ordering error', error);
                    });
                }
                return updatedItems;
            });
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
                </div>
            </Layout>
        );
    }

    if (!playlist) {
        return (
            <Layout>
                <div className="text-center py-20">
                    <h2 className="text-2xl font-bold text-ui-900 mb-4">Playlist not found</h2>
                    <Link to="/dashboard/playlists" className="text-brand-600 hover:underline">
                        Go back to playlists
                    </Link>
                </div>
            </Layout>
        );
    }

    const videosInPlaylistIds = playlistItems.filter(i => !i.type).map(pv => pv.video.id);
    const unaddedVideos = availableVideos.filter(v => !videosInPlaylistIds.includes(v.id));

    // Calculate playlist stats
    const videoItems = playlistItems.filter(i => !i.type);
    const totalVideos = videoItems.length;
    let completedCount = 0;
    let sumProgress = 0;

    videoItems.forEach(pv => {
        if (pv.video.is_completed) completedCount++;
        if (pv.video.duration_seconds > 0 && pv.video.progress_seconds > 0) {
            sumProgress += Math.min((pv.video.progress_seconds / pv.video.duration_seconds) * 100, 100);
        }
    });

    const playlistProgress = totalVideos > 0 ? Math.min(sumProgress / totalVideos, 100) : 0;
    const isPlaylistCompleted = totalVideos > 0 && completedCount === totalVideos;
    const totalItems = playlistItems.length;

    // Convert total duration of videos in playlist to hours/minutes
    let totalDurationSec = 0;
    let missingDurationCount = 0;
    
    videoItems.forEach(pv => {
        const dur = parseInt(pv.video.duration_seconds, 10);
        if (dur > 0) {
            totalDurationSec += dur;
        } else {
            missingDurationCount++;
        }
    });
    
    const durationHours = Math.floor(totalDurationSec / 3600);
    const durationMins = Math.floor((totalDurationSec % 3600) / 60);
    const durationStr = (totalDurationSec > 0 || missingDurationCount > 0)
        ? `${durationHours}h ${durationMins}m${missingDurationCount > 0 ? '+' : ''}`
        : null;

    return (
        <Layout>
            <div className="max-w-5xl mx-auto w-full pb-32">
                
                {/* Cover/Header Area */}
                <div className="bg-white border-b border-ui-200 pt-8 px-8 pb-8 shadow-sm rounded-t-2xl">
                    {/* Breadcrumb */}
                    <nav className="flex text-sm text-ui-500 mb-6 font-medium" aria-label="Breadcrumb">
                        <ol className="inline-flex items-center space-x-1 md:space-x-3">
                            <li className="inline-flex items-center">
                                <Link to="/dashboard/playlists" className="hover:text-ui-900 transition-colors flex items-center">
                                    Playlists
                                </Link>
                            </li>
                            <li>
                                <div className="flex items-center">
                                    <ChevronRight className="w-4 h-4 mx-1" />
                                    <span className="text-ui-900 line-clamp-1">{playlist.title}</span>
                                </div>
                            </li>
                        </ol>
                    </nav>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div>
                            <h1 className="text-3xl font-bold text-ui-900 tracking-tight mb-2">{playlist.title}</h1>
                            <p className="text-ui-600 max-w-2xl text-sm leading-relaxed mb-4">
                                {playlist.description || 'No description provided for this playlist.'}
                            </p>
                            
                            <div className="flex items-center gap-4 text-sm font-medium text-ui-500">
                                {durationStr && (
                                    <span className="flex items-center gap-1.5" title={missingDurationCount > 0 ? `${missingDurationCount} videos haven't been played yet, so their duration is not included.` : 'Total duration'}>
                                        <Clock className="w-4 h-4" /> {durationStr} total
                                    </span>
                                )}
                                <span className="flex items-center gap-1.5"><Layers className="w-4 h-4" /> {totalItems} items</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                            <button 
                                onClick={handleCopyLink}
                                className="p-2 border border-ui-200 rounded-lg text-ui-600 hover:bg-ui-50 transition-colors tooltip-trigger" 
                                title="Share"
                            >
                                <Share2 className="w-5 h-5" />
                            </button>
                            <button 
                                onClick={() => setEditEntity(playlist)}
                                className="p-2 border border-ui-200 rounded-lg text-ui-600 hover:bg-ui-50 transition-colors tooltip-trigger" 
                                title="Edit Settings"
                            >
                                <Settings className="w-5 h-5" />
                            </button>
                            {videoItems.length > 0 && (
                                <Link 
                                    to={`/player/${id}`}
                                    className="flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white px-5 py-2.5 rounded-lg font-medium shadow-sm transition-colors"
                                >
                                    <Play className="w-4 h-4 fill-current" />
                                    {playlistProgress > 0 && !isPlaylistCompleted ? 'Resume Learning' : 'Start Course'}
                                </Link>
                            )}
                        </div>
                    </div>
                    
                    {/* Progress Summary */}
                    {totalVideos > 0 && (
                        <div className="mt-8 bg-ui-50 rounded-lg p-4 border border-ui-100 flex items-center gap-4">
                            <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                    <path className="text-ui-200" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                    <path className="text-brand-500" strokeDasharray={`${Math.min(Math.round(playlistProgress), 100)}, 100`} strokeWidth="3" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                </svg>
                                <span className="absolute text-xs font-bold text-ui-900">{Math.round(playlistProgress)}%</span>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-ui-900">Your Progress</h4>
                                <p className="text-xs text-ui-500 mt-0.5">You've completed {completedCount} of {totalVideos} videos.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Structured Learning Content List */}
                <div className="p-8 bg-white/50 rounded-b-2xl">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-ui-400 mb-6">Course Content</h3>
                    
                    {playlistItems.length === 0 ? (
                        <div className="border border-dashed border-ui-200 rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-white shadow-sm">
                            <div className="w-16 h-16 bg-ui-50 rounded-full flex items-center justify-center mb-4">
                                <Video className="w-8 h-8 text-ui-400" />
                            </div>
                            <h3 className="text-xl font-semibold text-ui-900 mb-2">This playlist is empty</h3>
                            <p className="text-ui-500 max-w-sm mb-6">Add some videos or text cells to start building this module.</p>
                        </div>
                    ) : (
                        <div className="relative">
                            {/* Vertical Connecting Line */}
                            <div className="absolute left-[38px] top-4 bottom-4 w-px bg-ui-200 z-0"></div>

                            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                                <SortableContext items={playlistItems.map(i => i.id)} strategy={verticalListSortingStrategy}>
                                    <AddCellButton onAddCell={handleAddCell} onAddVideo={openAddVideoDialog} position_index={0} />
                                    {playlistItems.map((item, index) => (
                                        <div key={item.id}>
                                            <SortablePlaylistItem
                                                item={item}
                                                index={index}
                                                playlistId={id}
                                                extractYoutubeId={extractYoutubeId}
                                                handleRemoveItem={handleRemoveItem}
                                                handleSaveCell={handleSaveCell}
                                                isLast={index === playlistItems.length - 1}
                                            />
                                            <AddCellButton onAddCell={handleAddCell} onAddVideo={openAddVideoDialog} position_index={index + 1} />
                                        </div>
                                    ))}
                                </SortableContext>
                            </DndContext>
                        </div>
                    )}
                    
                    {/* Bottom Add Button (Always visible) */}
                    <div className="ml-14 mt-6">
                        <button 
                            onClick={() => openAddVideoDialog(null)}
                            className="flex items-center gap-2 text-sm font-medium text-ui-500 border border-dashed border-ui-300 w-full py-4 rounded-xl hover:border-brand-400 hover:text-brand-600 hover:bg-brand-50 transition-all justify-center"
                        >
                            <PlusCircle className="w-5 h-5" />
                            Add material to this module
                        </button>
                    </div>
                </div>
            </div>

            {/* Add Video Modal Overlay */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ui-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white border border-ui-200 rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl scale-in-95 duration-200">
                        <div className="p-6 border-b border-ui-100 flex justify-between items-center bg-ui-50/50 rounded-t-2xl">
                            <div>
                                <h3 className="text-xl font-bold text-ui-900">Add Videos</h3>
                                <p className="text-ui-500 text-sm mt-1">Select videos from your library to add to this playlist.</p>
                            </div>
                            <Button
                                onClick={() => { setShowAddModal(false); setInsertPosition(null); }}
                                variant="ghost"
                                size="icon"
                            >
                                ✕
                            </Button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1">
                            {/* Add New Video Section */}
                            <div className="mb-5">
                                <Button
                                    onClick={() => setShowAddVideoModal(true)}
                                    variant="ghost"
                                    className="w-full border-2 border-dashed border-ui-200 hover:border-brand-300 hover:bg-brand-50 text-ui-500 hover:text-brand-600 p-3 transition-colors"
                                    leftIcon={<PlusCircle className="w-5 h-5" />}
                                >
                                    Add New YouTube Video
                                </Button>
                            </div>

                            {/* Divider */}
                            {unaddedVideos.length > 0 && (
                                <div className="flex items-center gap-3 mb-5">
                                    <div className="flex-1 h-px bg-ui-200"></div>
                                    <span className="text-ui-400 text-xs uppercase tracking-wider font-bold">From Library</span>
                                    <div className="flex-1 h-px bg-ui-200"></div>
                                </div>
                            )}

                            {/* Library Videos */}
                            {unaddedVideos.length === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-ui-500 mb-4">No more videos in your library to add.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-3">
                                    {unaddedVideos.map(video => (
                                        <div key={video.id} className="flex items-center justify-between p-3 rounded-xl border border-ui-200 hover:border-brand-200 bg-white shadow-sm transition-colors group">
                                            <div className="flex-1 min-w-0 mr-4">
                                                <p className="text-ui-900 font-bold truncate group-hover:text-brand-600 transition-colors">{video.title}</p>
                                                <p className="text-ui-500 text-xs truncate" title={video.description || 'No description'}>
                                                    {video.description || 'No description provided.'}
                                                </p>
                                            </div>
                                            <Button
                                                onClick={() => handleAddVideoToPlaylist(video.id)}
                                                isLoading={addingVideoId === video.id}
                                                variant="secondary"
                                                size="sm"
                                                className="shrink-0 text-brand-600 group-hover:bg-brand-50 group-hover:border-brand-200"
                                            >
                                                Add
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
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

            <AddVideoModal
                isOpen={showAddVideoModal}
                onClose={() => setShowAddVideoModal(false)}
                onAddVideo={handleAddNewVideo}
            />
        </Layout>
    );
}
