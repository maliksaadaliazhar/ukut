import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Plus, Video, Trash2, Link as LinkIcon, Loader2, Play, Search, SlidersHorizontal, X, Edit3, Share2, CheckSquare, Square, FolderPlus } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import AddVideoModal from '../components/AddVideoModal';
import EditModal from '../components/EditModal';
import ShareModal from '../components/ShareModal';
import ProgressBar from '../components/ui/ProgressBar';
import BatchToolbar from '../components/BatchToolbar';
import ConfirmModal from '../components/ConfirmModal';
import CreateBatchPlaylistModal from '../components/CreateBatchPlaylistModal';
import toast from 'react-hot-toast';

export default function VideosDash() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAdding, setIsAdding] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [editEntity, setEditEntity] = useState(null);
    const [shareEntity, setShareEntity] = useState(null);
    const [shareEntities, setShareEntities] = useState(null);

    // Batch Selection State
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedItems, setSelectedItems] = useState(new Set());
    const [showBatchDelete, setShowBatchDelete] = useState(false);
    const [showBatchCreatePlaylist, setShowBatchCreatePlaylist] = useState(false);

    // Filters
    const [filterType, setFilterType] = useState('all'); // all, mine, shared
    const [friendFilter, setFriendFilter] = useState('all');
    const [sharedProfiles, setSharedProfiles] = useState([]);

    useEffect(() => {
        if (user?.id) fetchVideos();
    }, [user?.id]);

    const fetchVideos = async () => {
        try {
            const { data, error } = await supabase
                .from('videos')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            
            const vids = data || [];
            
            // Extract unique shared_by IDs
            const sharerIds = [...new Set(vids.filter(v => v.is_shared && v.shared_by).map(v => v.shared_by))];
            
            if (sharerIds.length > 0) {
                const { data: profilesData } = await supabase
                    .from('profiles')
                    .select('id, username')
                    .in('id', sharerIds);
                
                if (profilesData) {
                    setSharedProfiles(profilesData);
                }
            }

            setVideos(vids);
        } catch (error) {
            console.error('Error fetching videos:', error.message);
        } finally {
            setLoading(false);
        }
    };

    const extractYoutubeId = (url) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const handleAddVideo = async (videoData) => {
        try {
            const { data, error } = await supabase
                .from('videos')
                .insert([
                    {
                        user_id: user.id,
                        title: videoData.title,
                        description: videoData.description || null,
                        thumbnail: videoData.thumbnail || null,
                        url: videoData.url,
                        source: videoData.source,
                        is_shared: false
                    }
                ])
                .select();

            if (error) throw error;

            setVideos([data[0], ...videos]);
            setIsAdding(false);
            toast.success('Video added to your library!');
        } catch (error) {
            console.error('Error adding video:', error.message);
            toast.error(error.message || 'Failed to add video');
        }
    };

    const performDelete = async (id) => {
        try {
            const { error } = await supabase
                .from('videos')
                .delete()
                .eq('id', id);

            if (error) throw error;
            setVideos(prev => prev.filter(v => v.id !== id));
            toast.success('Video deleted successfully.');
        } catch (error) {
            console.error('Error deleting video:', error.message);
            toast.error('Failed to delete video.');
        }
    };

    const handleDelete = (id) => {
        toast.custom((t) => (
            <div className={`${t.visible ? 'animate-in fade-in duration-200' : 'animate-out fade-out duration-75'} fixed w-screen h-screen top-0 left-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-[9999] pointer-events-auto`}>
                <div onClick={(e) => e.stopPropagation()} className={`${t.visible ? 'animate-in zoom-in-95 slide-in-from-bottom-5 duration-200' : 'animate-out zoom-out-95 slide-out-to-bottom-5 duration-75'} w-full max-w-[500px] bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] p-6 relative`}>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold text-[#F0F0F0] tracking-tight">Delete video</h3>
                        <button
                            onClick={() => toast.remove(t.id)}
                            className="text-[#4E5263] hover:text-white transition-colors p-1 -mr-2 -mt-2 rounded-md hover:bg-white/5"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <p className="text-[#8B8FA3] text-base mb-8 leading-relaxed">
                        Are you sure you want to delete this video? This action cannot be undone.
                    </p>
                    <div className="flex justify-end gap-3 mt-2">
                        <button
                            onClick={() => toast.remove(t.id)}
                            className="px-5 py-2.5 rounded-xl text-[15px] font-medium text-[#F0F0F0] bg-[#1c1e2a] border border-[rgba(255,255,255,0.06)] hover:bg-[#22253a] active:scale-95 transition-all cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={() => {
                                toast.remove(t.id);
                                performDelete(id);
                            }}
                            className="px-5 py-2.5 rounded-xl text-[15px] font-medium text-white bg-red-500 hover:bg-red-400 active:scale-95 transition-all outline-none cursor-pointer"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </div>
        ), { duration: Infinity, id: `delete-${id}` });
    };

    const toggleSelectionMode = () => {
        setIsSelectionMode(!isSelectionMode);
        setSelectedItems(new Set());
    };

    const toggleItemSelection = (id) => {
        const newSet = new Set(selectedItems);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        setSelectedItems(newSet);
    };

    const handleBatchDeleteConfirm = async () => {
        try {
            const { error } = await supabase
                .from('videos')
                .delete()
                .in('id', Array.from(selectedItems));
            if (error) throw error;
            
            setVideos(prev => prev.filter(v => !selectedItems.has(v.id)));
            toast.success(`Deleted ${selectedItems.size} videos.`);
            toggleSelectionMode();
        } catch (error) {
            console.error('Error batch deleting videos:', error.message);
            toast.error('Failed to delete videos.');
        }
    };

    const handleCreateBatchPlaylist = async (title, description) => {
        try {
            const { data: newPlaylist, error: playlistError } = await supabase
                .from('playlists')
                .insert([{
                    user_id: user.id,
                    title,
                    description: description || null,
                    is_shared: false
                }])
                .select()
                .single();

            if (playlistError) throw playlistError;

            const videosToLink = Array.from(selectedItems);
            const linkingToInsert = videosToLink.map((videoId, index) => ({
                playlist_id: newPlaylist.id,
                video_id: videoId,
                position: index
            }));

            const { error: linkingError } = await supabase
                .from('playlist_videos')
                .insert(linkingToInsert);

            if (linkingError) throw linkingError;

            toast.success('Playlist created out of selected videos!');
            toggleSelectionMode();
            navigate(`/playlist/${newPlaylist.id}`);
        } catch (error) {
            console.error('Error creating batch playlist:', error.message);
            toast.error('Failed to create playlist.');
        }
    };

    const handlePlayVideo = (video) => {
        navigate(`/video/${video.id}`);
    };

    const filteredVideos = videos.filter(v => {
        const matchesSearch = v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              v.url.toLowerCase().includes(searchQuery.toLowerCase());
                              
        if (!matchesSearch) return false;
        
        if (filterType === 'mine' && v.is_shared) return false;
        if (filterType === 'shared' && !v.is_shared) return false;
        
        if (filterType === 'shared' && friendFilter !== 'all') {
            if (v.shared_by !== friendFilter) return false;
        }
        
        return true;
    });

    return (
        <Layout>
            <div className="flex flex-col gap-8">
                {/* Header Section */}
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-[#F0F0F0] mb-2 tracking-tight">Your Video Library</h1>
                        <p className="text-[#8B8FA3]">Upload, browse, and play your personal collection of videos.</p>
                    </div>
                    <div className="flex gap-3">
                        <Button
                            onClick={toggleSelectionMode}
                            variant={isSelectionMode ? "secondary" : "ghost"}
                            className={isSelectionMode ? "bg-[rgba(244,132,95,0.15)] text-[#F4845F]" : "text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-white/5"}
                        >
                            {isSelectionMode ? 'Cancel' : 'Select'}
                        </Button>
                        <Button
                            onClick={() => setIsAdding(true)}
                            leftIcon={<Plus className="w-5 h-5" />}
                        >
                            Add Video
                        </Button>
                    </div>
                </div>

                {/* Add Video Modal */}
                <AddVideoModal
                    isOpen={isAdding}
                    onClose={() => setIsAdding(false)}
                    onAddVideo={handleAddVideo}
                />

                {/* Search and Filters Row */}
                <div className="flex flex-col xl:flex-row gap-4 items-start xl:items-center w-full">
                    <div className="relative flex-1 w-full xl:max-w-[450px]">
                        <Input
                            type="text"
                            icon={Search}
                            placeholder="Search videos..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    
                    <div className="flex flex-nowrap items-center gap-2 bg-[#161821] p-1.5 rounded-2xl border border-[rgba(255,255,255,0.06)] shrink-0 overflow-x-auto w-full xl:w-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                        <button 
                            onClick={() => { setFilterType('all'); setFriendFilter('all'); }}
                            className={`px-4 py-2 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${filterType === 'all' ? 'bg-[rgba(244,132,95,0.15)] text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.04)]'}`}
                        >
                            All
                        </button>
                        <button 
                            onClick={() => { setFilterType('mine'); setFriendFilter('all'); }}
                            className={`px-4 py-2 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${filterType === 'mine' ? 'bg-[rgba(244,132,95,0.15)] text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.04)]'}`}
                        >
                            My Videos
                        </button>
                        <button 
                            onClick={() => setFilterType('shared')}
                            className={`px-4 py-2 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${filterType === 'shared' ? 'bg-[rgba(244,132,95,0.15)] text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.04)]'}`}
                        >
                            Shared with me
                        </button>
                        
                        {filterType === 'shared' && sharedProfiles.length > 0 && (
                            <>
                                <div className="w-px h-6 bg-[rgba(255,255,255,0.1)] mx-1 shrink-0"></div>
                                <select 
                                    className="bg-transparent text-[#e6e6e6] text-sm font-medium px-2 py-1 outline-none cursor-pointer shrink-0"
                                    value={friendFilter}
                                    onChange={(e) => setFriendFilter(e.target.value)}
                                >
                                    <option value="all" className="bg-[#1c1e2a]">All Friends</option>
                                    {sharedProfiles.map(p => (
                                        <option key={p.id} value={p.id} className="bg-[#1c1e2a]">@{p.username}</option>
                                    ))}
                                </select>
                            </>
                        )}
                    </div>
                </div>

                {/* Video Grid */}
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F4845F]"></div>
                    </div>
                ) : videos.length === 0 ? (
                    <div className="border border-dashed border-[rgba(255,255,255,0.06)] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#161821]/50">
                        <div className="w-16 h-16 bg-[#1c1e2a] rounded-full flex items-center justify-center mb-4">
                            <Video className="w-8 h-8 text-[#4E5263]" />
                        </div>
                        <h3 className="text-xl font-semibold text-[#F0F0F0] mb-2">No videos yet</h3>
                        <p className="text-[#8B8FA3] max-w-sm mb-6">You haven't added any videos to your library. Add your first video to get started.</p>
                        <Button
                            onClick={() => setIsAdding(true)}
                            variant="ghost"
                            className="text-[#F4845F] hover:bg-[rgba(244,132,95,0.1)] font-medium px-6"
                        >
                            Add a Video
                        </Button>
                    </div>
                ) : filteredVideos.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-[#8B8FA3]">No videos match your filters.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredVideos.map((video) => {
                            const youtubeId = extractYoutubeId(video.url);

                            return (
                                <div
                                    key={video.id}
                                    onClick={() => {
                                        if (isSelectionMode) {
                                            toggleItemSelection(video.id);
                                        } else {
                                            handlePlayVideo(video);
                                        }
                                    }}
                                    className={`group bg-[#161821] border ${isSelectionMode && selectedItems.has(video.id) ? 'border-[#F4845F]' : 'border-[rgba(255,255,255,0.06)]'} rounded-2xl overflow-hidden transition-all duration-200 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_12px_40px_rgba(0,0,0,0.4)] cursor-pointer`}
                                >
                                    <div className="aspect-video bg-[#0c0d10] relative overflow-hidden flex items-center justify-center border-b border-[rgba(255,255,255,0.06)]">
                                        {/* Selection Checkbox Overlay */}
                                        {isSelectionMode && (
                                            <div className="absolute top-3 left-3 z-20">
                                                <div className={`p-1 rounded-md bg-black/40 backdrop-blur-sm border ${selectedItems.has(video.id) ? 'border-[#F4845F] text-[#F4845F]' : 'border-[rgba(255,255,255,0.2)] text-white/50 hover:text-white'}`}>
                                                    {selectedItems.has(video.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                                                </div>
                                            </div>
                                        )}

                                        {video.thumbnail ? (
                                            <img
                                                src={video.thumbnail}
                                                alt={video.title}
                                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-200"
                                            />
                                        ) : video.source === 'youtube' && youtubeId ? (
                                            <img
                                                src={`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`}
                                                alt={video.title}
                                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-200"
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-gradient-to-tr from-[#161821] to-[#1c1e2a] flex items-center justify-center">
                                                <Play className="w-12 h-12 text-[#4E5263] group-hover:text-white/50 transition-colors duration-200" />
                                            </div>
                                        )}

                                        {/* Thumbnail Progress Bar */}
                                        {video.duration_seconds > 0 && (
                                            <ProgressBar
                                                progress={(video.progress_seconds / video.duration_seconds) * 100}
                                                variant="thumbnail"
                                            />
                                        )}

                                        {/* Badges container */}
                                        <div className={`absolute ${isSelectionMode ? 'top-12' : 'top-3'} left-3 flex flex-col gap-2 transition-all`}>
                                            {video.is_shared && (
                                                <div className="bg-[#F4845F]/90 backdrop-blur-md px-2 py-1 rounded-lg text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1 shadow-md">
                                                    <Share2 className="w-3 h-3" /> Shared
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Content Area */}
                                    <div className="p-4">
                                        <h3 className="text-[#F0F0F0] font-medium line-clamp-1 mb-1" title={video.title}>
                                            {video.title}
                                        </h3>
                                        <p className="text-[#4E5263] text-xs truncate mb-4" title={video.description || 'No description'}>
                                            {video.description || 'No description provided.'}
                                        </p>

                                        <div className="flex justify-between items-center pt-3 border-t border-[rgba(255,255,255,0.04)]">
                                            <span className="text-xs text-[#4E5263]">
                                                {new Date(video.created_at).toLocaleDateString()}
                                            </span>
                                            <div className="flex items-center gap-1 relative z-10">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={(e) => { e.stopPropagation(); setShareEntity(video); }}
                                                    className="w-8 h-8 hover:bg-[rgba(244,132,95,0.1)] text-[#4E5263] hover:text-[#F4845F]"
                                                    title="Share video"
                                                >
                                                    <Share2 className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={(e) => { e.stopPropagation(); setEditEntity(video); }}
                                                    className="w-8 h-8 hover:bg-[rgba(244,132,95,0.1)] text-[#4E5263] hover:text-[#F4845F]"
                                                    title="Edit video"
                                                >
                                                    <Edit3 className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghostDanger"
                                                    size="icon"
                                                    onClick={(e) => { e.stopPropagation(); handleDelete(video.id); }}
                                                    className="w-8 h-8"
                                                    title="Delete video"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <EditModal
                isOpen={!!editEntity}
                onClose={() => setEditEntity(null)}
                entity={editEntity}
                type="video"
                onSave={(updated) => {
                    setVideos(videos.map(v => v.id === updated.id ? { ...v, ...updated } : v));
                }}
            />

            <ShareModal
                isOpen={!!shareEntity || !!shareEntities}
                onClose={() => { setShareEntity(null); setShareEntities(null); }}
                entity={shareEntity}
                entities={shareEntities}
                type="video"
            />

            {isSelectionMode && (
                <BatchToolbar 
                    selectedCount={selectedItems.size}
                    onClear={() => setSelectedItems(new Set())}
                    actions={[
                        { label: 'Delete', icon: Trash2, variant: 'danger', show: true, onClick: () => setShowBatchDelete(true) },
                        { label: 'Share', icon: Share2, variant: 'ghost', show: true, onClick: () => setShareEntities(videos.filter(v => selectedItems.has(v.id))) },
                        { label: 'Create Playlist', icon: FolderPlus, variant: 'ghost', show: true, onClick: () => setShowBatchCreatePlaylist(true) },
                    ]}
                />
            )}

            <ConfirmModal
                isOpen={showBatchDelete}
                onClose={() => setShowBatchDelete(false)}
                onConfirm={handleBatchDeleteConfirm}
                title="Delete selected videos?"
                message="Are you sure you want to delete the selected videos? This action cannot be undone."
                confirmText="Delete Videos"
            />

            <CreateBatchPlaylistModal
                isOpen={showBatchCreatePlaylist}
                onClose={() => setShowBatchCreatePlaylist(false)}
                onSave={handleCreateBatchPlaylist}
                title="Create playlist from selected videos"
            />
        </Layout>
    );
}
