import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Plus, PlaySquare, Trash2, Loader2, FolderOpen, Search, SlidersHorizontal, Play, Youtube, X, Edit3, Share2, CheckSquare, Square, GitMerge } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import AddPlaylistModal from '../components/AddPlaylistModal';
import EditModal from '../components/EditModal';
import ShareModal from '../components/ShareModal';
import ProgressBar from '../components/ui/ProgressBar';
import BatchToolbar from '../components/BatchToolbar';
import ConfirmModal from '../components/ConfirmModal';
import CreateBatchPlaylistModal from '../components/CreateBatchPlaylistModal';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function PlaylistsDash() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [playlists, setPlaylists] = useState([]);
    const [loading, setLoading] = useState(true);

    // New Playlist Modal State
    const [isAdding, setIsAdding] = useState(false);
    const [editEntity, setEditEntity] = useState(null);
    const [shareEntity, setShareEntity] = useState(null);
    const [shareEntities, setShareEntities] = useState(null);

    // Batch Selection State
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedItems, setSelectedItems] = useState(new Set());
    const [showBatchDelete, setShowBatchDelete] = useState(false);
    const [showBatchMerge, setShowBatchMerge] = useState(false);

    // Search & Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all'); // all, mine, shared
    const [friendFilter, setFriendFilter] = useState('all');
    const [sharedProfiles, setSharedProfiles] = useState([]);

    useEffect(() => {
        if (user?.id) fetchPlaylists();
    }, [user?.id]);

    const fetchPlaylists = async () => {
        try {
            const { data: playlistsData, error } = await supabase
                .from('playlists')
                .select(`
                    *,
                    playlist_videos (
                        video:videos (
                            url,
                            source,
                            progress_seconds,
                            duration_seconds,
                            is_completed
                        )
                    )
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const plData = playlistsData || [];
            
            // Extract unique shared_by IDs
            const sharerIds = [...new Set(plData.filter(p => p.is_shared && p.shared_by).map(p => p.shared_by))];
            
            if (sharerIds.length > 0) {
                const { data: profilesData } = await supabase
                    .from('profiles')
                    .select('id, username')
                    .in('id', sharerIds);
                
                if (profilesData) {
                    setSharedProfiles(profilesData);
                }
            }

            const processedPlaylists = plData.map(playlist => {
                const videos = (playlist.playlist_videos || []).map(pv => pv.video).filter(Boolean);
                const firstVideo = videos.length > 0 ? videos[0] : null;

                let completedCount = 0;
                let sumProgress = 0;

                videos.forEach(v => {
                    if (v.is_completed) completedCount++;
                    if (v.duration_seconds > 0 && v.progress_seconds > 0) {
                        sumProgress += (v.progress_seconds / v.duration_seconds) * 100;
                    }
                });

                const playlistProgress = videos.length > 0 ? sumProgress / videos.length : 0;
                const isPlaylistCompleted = videos.length > 0 && completedCount === videos.length;

                return {
                    ...playlist,
                    videoCount: videos.length,
                    completedCount,
                    playlistProgress,
                    isPlaylistCompleted,
                    firstVideo
                };
            });

            setPlaylists(processedPlaylists);
        } catch (error) {
            console.error('Error fetching playlists:', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddPlaylist = async (playlistData) => {
        try {
            // 1. Create the new playlist
            const { data: newPlaylist, error: playlistError } = await supabase
                .from('playlists')
                .insert([
                    {
                        user_id: user.id,
                        title: playlistData.title,
                        description: playlistData.description || null,
                        is_shared: false
                    }
                ])
                .select()
                .single();

            if (playlistError) throw playlistError;

            // 2. Import videos if present
            if (playlistData.videosToImport && playlistData.videosToImport.length > 0) {
                const videosToInsert = playlistData.videosToImport.map(v => ({
                    user_id: user.id,
                    title: v.title,
                    description: v.description || null,
                    thumbnail: v.thumbnail || null,
                    url: `https://youtube.com/watch?v=${v.videoId}`,
                    source: 'youtube',
                    is_shared: false
                }));

                const { data: insertedVideos, error: videosError } = await supabase
                    .from('videos')
                    .insert(videosToInsert)
                    .select();

                if (videosError) throw videosError;

                const linkingToInsert = insertedVideos.map((insertedVideo, index) => ({
                    playlist_id: newPlaylist.id,
                    video_id: insertedVideo.id,
                    position: index
                }));

                const { error: linkingError } = await supabase
                    .from('playlist_videos')
                    .insert(linkingToInsert);

                if (linkingError) throw linkingError;
            }

            toast.success('Playlist created successfully!');
            fetchPlaylists(); // Refresh
        } catch (error) {
            console.error('Error adding playlist:', error.message);
            toast.error(error.message || 'Failed to create playlist');
        }
    };

    const performDelete = async (id) => {
        try {
            const { error } = await supabase
                .from('playlists')
                .delete()
                .eq('id', id);

            if (error) throw error;
            setPlaylists(prev => prev.filter(p => p.id !== id));
            toast.success('Playlist deleted.');
        } catch (error) {
            console.error('Error deleting playlist:', error.message);
            toast.error('Failed to delete playlist.');
        }
    };

    const handleDelete = (id) => {
        toast.custom((t) => (
            <div className={`${t.visible ? 'animate-in fade-in duration-200' : 'animate-out fade-out duration-75'} fixed w-screen h-screen top-0 left-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-[9999] pointer-events-auto`}>
                <div onClick={(e) => e.stopPropagation()} className={`${t.visible ? 'animate-in zoom-in-95 slide-in-from-bottom-5 duration-200' : 'animate-out zoom-out-95 slide-out-to-bottom-5 duration-75'} w-full max-w-[500px] bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] p-6 relative`}>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold text-[#F0F0F0] tracking-tight">Delete playlist</h3>
                        <button
                            onClick={() => toast.remove(t.id)}
                            className="text-[#4E5263] hover:text-white transition-colors p-1 -mr-2 -mt-2 rounded-md hover:bg-white/5"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <p className="text-[#8B8FA3] text-base mb-8 leading-relaxed">
                        Are you sure you want to delete this playlist? This will NOT delete the videos inside it.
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
        ), { duration: Infinity, id: `delete-playlist-${id}` });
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
                .from('playlists')
                .delete()
                .in('id', Array.from(selectedItems));
            if (error) throw error;
            
            setPlaylists(prev => prev.filter(p => !selectedItems.has(p.id)));
            toast.success(`Deleted ${selectedItems.size} playlists.`);
            toggleSelectionMode();
        } catch (error) {
            console.error('Error batch deleting playlists:', error.message);
            toast.error('Failed to delete playlists.');
        }
    };

    const handleMergePlaylists = async (title, description) => {
        try {
            // Create new playlist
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

            // Fetch video IDs from selected playlists
            const selectedIds = Array.from(selectedItems);
            const { data: pVideos, error: pvError } = await supabase
                .from('playlist_videos')
                .select('video_id')
                .in('playlist_id', selectedIds)
                .order('position', { ascending: true }); // approximate ordering

            if (pvError) throw pvError;

            // Get unique video IDs
            const uniqueVideoIds = [...new Set(pVideos.map(pv => pv.video_id))];

            if (uniqueVideoIds.length > 0) {
                const linkingToInsert = uniqueVideoIds.map((videoId, index) => ({
                    playlist_id: newPlaylist.id,
                    video_id: videoId,
                    position: index
                }));

                const { error: linkingError } = await supabase
                    .from('playlist_videos')
                    .insert(linkingToInsert);

                if (linkingError) throw linkingError;
            }

            toast.success('Playlists merged successfully!');
            fetchPlaylists(); // Refresh
            toggleSelectionMode();
            navigate(`/playlist/${newPlaylist.id}`);
        } catch (error) {
            console.error('Error merging playlists:', error.message);
            toast.error('Failed to merge playlists.');
        }
    };

    const extractYoutubeId = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const filteredPlaylists = playlists.filter(p => {
        const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
                              
        if (!matchesSearch) return false;
        
        if (filterType === 'mine' && p.is_shared) return false;
        if (filterType === 'shared' && !p.is_shared) return false;
        
        if (filterType === 'shared' && friendFilter !== 'all') {
            if (p.shared_by !== friendFilter) return false;
        }
        
        return true;
    });

    return (
        <Layout>
            <div className="flex flex-col gap-8">
                {/* Header Section */}
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-[#F0F0F0] mb-2 tracking-tight">Your Playlists</h1>
                        <p className="text-[#8B8FA3]">Create and manage curated collections of videos.</p>
                    </div>
                    <div className="flex gap-3">
                        <Button
                            onClick={toggleSelectionMode}
                            variant={isSelectionMode ? "secondary" : "ghost"}
                            className={isSelectionMode ? "bg-[rgba(232,168,124,0.15)] text-[#E8A87C]" : "text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-white/5"}
                        >
                            {isSelectionMode ? 'Cancel' : 'Select'}
                        </Button>
                        <Button
                            onClick={() => setIsAdding(true)}
                            leftIcon={<Plus className="w-5 h-5" />}
                        >
                            New Playlist
                        </Button>
                    </div>
                </div>

                {/* Add Playlist Modal */}
                <AddPlaylistModal
                    isOpen={isAdding}
                    onClose={() => setIsAdding(false)}
                    onAddPlaylist={handleAddPlaylist}
                />

                {/* Search and Filters Row */}
                <div className="flex flex-col xl:flex-row gap-4 items-start xl:items-center w-full">
                    <div className="relative flex-1 w-full xl:max-w-[450px]">
                        <Input
                            type="text"
                            icon={Search}
                            placeholder="Search playlists..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    
                    <div className="flex flex-nowrap items-center gap-2 bg-[#161821] p-1.5 rounded-2xl border border-[rgba(255,255,255,0.06)] shrink-0 overflow-x-auto w-full xl:w-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                        <button 
                            onClick={() => { setFilterType('all'); setFriendFilter('all'); }}
                            className={`px-4 py-2 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${filterType === 'all' ? 'bg-[rgba(244,132,95,0.15)] text-[#E8A87C]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.04)]'}`}
                        >
                            All
                        </button>
                        <button 
                            onClick={() => { setFilterType('mine'); setFriendFilter('all'); }}
                            className={`px-4 py-2 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${filterType === 'mine' ? 'bg-[rgba(244,132,95,0.15)] text-[#E8A87C]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.04)]'}`}
                        >
                            My Playlists
                        </button>
                        <button 
                            onClick={() => setFilterType('shared')}
                            className={`px-4 py-2 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${filterType === 'shared' ? 'bg-[rgba(244,132,95,0.15)] text-[#E8A87C]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.04)]'}`}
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

                {/* Playlists Grid */}
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F4845F]"></div>
                    </div>
                ) : playlists.length === 0 ? (
                    <div className="border border-dashed border-[rgba(255,255,255,0.06)] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#161821]/50">
                        <div className="w-16 h-16 bg-[#1c1e2a] rounded-full flex items-center justify-center mb-4">
                            <PlaySquare className="w-8 h-8 text-[#4E5263]" />
                        </div>
                        <h3 className="text-xl font-semibold text-[#F0F0F0] mb-2">No playlists yet</h3>
                        <p className="text-[#8B8FA3] max-w-sm mb-6">Group your videos together into easily shareable playlists.</p>
                        <Button
                            onClick={() => setIsAdding(true)}
                            variant="ghost"
                            className="text-[#F4845F] hover:bg-[rgba(244,132,95,0.1)] font-medium px-6"
                        >
                            Create Playlist
                        </Button>
                    </div>
                ) : filteredPlaylists.length === 0 ? (
                    <div className="border border-dashed border-[rgba(255,255,255,0.06)] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#161821]/50">
                        <p className="text-[#8B8FA3]">No playlists match your filters.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredPlaylists.map((playlist) => (
                            <div 
                                key={playlist.id} 
                                className={`group flex flex-col bg-[#161821] border ${isSelectionMode && selectedItems.has(playlist.id) ? 'border-[#E8A87C]' : 'border-[rgba(255,255,255,0.06)]'} rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_12px_40px_rgba(0,0,0,0.4)]`} 
                                onClick={() => {
                                    if (isSelectionMode) {
                                        toggleItemSelection(playlist.id);
                                    } else {
                                        navigate(`/playlist/${playlist.id}`);
                                    }
                                }}
                            >
                                {/* 16:9 Thumbnail Area */}
                                <div className="w-full relative overflow-hidden flex items-center justify-center bg-[#0c0d10] border-b border-[rgba(255,255,255,0.06)]" style={{ aspectRatio: '16/9' }}>
                                    {/* Selection Checkbox Overlay */}
                                    {isSelectionMode && (
                                        <div className="absolute top-3 left-3 z-20">
                                            <div className={`p-1 rounded-md bg-black/40 backdrop-blur-sm border ${selectedItems.has(playlist.id) ? 'border-[#E8A87C] text-[#E8A87C]' : 'border-[rgba(255,255,255,0.2)] text-white/50 hover:text-white'}`}>
                                                {selectedItems.has(playlist.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                                            </div>
                                        </div>
                                    )}

                                    {playlist.firstVideo?.source === 'youtube' && extractYoutubeId(playlist.firstVideo?.url) ? (
                                        <img
                                            src={`https://img.youtube.com/vi/${extractYoutubeId(playlist.firstVideo.url)}/hqdefault.jpg`}
                                            alt={playlist.title}
                                            className="w-full h-full object-cover opacity-80 transition-opacity duration-200 group-hover:opacity-100"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-[#161821] to-[#1c1e2a]">
                                            <PlaySquare className="w-12 h-12 text-[#4E5263] transition-colors duration-200 group-hover:text-white/50" />
                                        </div>
                                    )}

                                    {/* Badges */}
                                    <div className={`absolute ${isSelectionMode ? 'top-11' : 'top-3'} left-3 flex flex-col gap-2 transition-all`}>
                                        {playlist.is_shared && (
                                            <div className="bg-[#E8A87C]/90 backdrop-blur-md px-2 py-1 rounded-lg text-[10px] font-bold text-[#161821] uppercase tracking-wider flex items-center gap-1 shadow-md">
                                                <Share2 className="w-3 h-3" /> Shared
                                            </div>
                                        )}
                                    </div>

                                    {/* Video Count Badge */}
                                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-semibold text-white/90">
                                        {playlist.videoCount > 0 && playlist.isPlaylistCompleted ? (
                                            <span className="text-[#4ADE80] font-bold">COMPLETED</span>
                                        ) : (
                                            <>
                                                <Youtube className="w-3 h-3" />
                                                {playlist.completedCount} / {playlist.videoCount || 0}
                                            </>
                                        )}
                                    </div>

                                    {/* Settings progress bar on thumbnail if not completed */}
                                    {playlist.videoCount > 0 && (
                                        <ProgressBar
                                            progress={playlist.playlistProgress}
                                            variant="thumbnail"
                                        />
                                    )}
                                </div>

                                {/* Content Area */}
                                <div className="flex-1 flex flex-col p-5">
                                    <h3 className="text-lg font-semibold text-[#F0F0F0] mb-2 whitespace-nowrap overflow-hidden text-ellipsis pr-2">
                                        {playlist.title}
                                    </h3>
                                    <p className="flex-1 text-sm text-[#8B8FA3] mb-6 line-clamp-2">
                                        {playlist.description || 'No description provided.'}
                                    </p>

                                    {/* Card Footer */}
                                    <div className="flex justify-between items-center pt-4 border-t border-[rgba(255,255,255,0.04)]">
                                        <span className="text-xs text-[#4E5263]">
                                            {new Date(playlist.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </span>
                                        <div className="flex items-center gap-1 relative z-10">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={(e) => { e.stopPropagation(); setShareEntity(playlist); }}
                                                className="w-9 h-9 hover:bg-[rgba(232,168,124,0.1)] text-[#8B8FA3] hover:text-[#E8A87C]"
                                                title="Share playlist"
                                            >
                                                <Share2 className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={(e) => { e.stopPropagation(); setEditEntity(playlist); }}
                                                className="w-9 h-9 hover:bg-[rgba(244,132,95,0.1)] text-[#8B8FA3] hover:text-[#F4845F]"
                                                title="Edit playlist"
                                            >
                                                <Edit3 className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghostDanger"
                                                size="icon"
                                                onClick={(e) => { e.stopPropagation(); handleDelete(playlist.id); }}
                                                className="w-9 h-9"
                                                title="Delete playlist"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <EditModal
                isOpen={!!editEntity}
                onClose={() => setEditEntity(null)}
                entity={editEntity}
                type="playlist"
                onSave={(updated) => {
                    setPlaylists(playlists.map(p => p.id === updated.id ? { ...p, ...updated } : p));
                }}
            />

            <ShareModal
                isOpen={!!shareEntity || !!shareEntities}
                onClose={() => { setShareEntity(null); setShareEntities(null); }}
                entity={shareEntity}
                entities={shareEntities}
                type="playlist"
            />

            {isSelectionMode && (
                <BatchToolbar 
                    selectedCount={selectedItems.size}
                    onClear={() => setSelectedItems(new Set())}
                    actions={[
                        { label: 'Delete', icon: Trash2, variant: 'danger', show: true, onClick: () => setShowBatchDelete(true) },
                        { label: 'Share', icon: Share2, variant: 'ghost', show: true, onClick: () => setShareEntities(playlists.filter(p => selectedItems.has(p.id))) },
                        { label: 'Merge', icon: GitMerge, variant: 'ghost', show: selectedItems.size > 1, onClick: () => setShowBatchMerge(true) },
                    ]}
                />
            )}

            <ConfirmModal
                isOpen={showBatchDelete}
                onClose={() => setShowBatchDelete(false)}
                onConfirm={handleBatchDeleteConfirm}
                title="Delete selected playlists?"
                message="Are you sure you want to delete the selected playlists? This will NOT delete the videos inside them."
                confirmText="Delete Playlists"
            />

            <CreateBatchPlaylistModal
                isOpen={showBatchMerge}
                onClose={() => setShowBatchMerge(false)}
                onSave={handleMergePlaylists}
                title="Merge selected playlists"
            />
        </Layout>
    );
}
