import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Plus, Play, Trash2, Search, ListVideo, Users, LayoutGrid, List, ChevronDown, Share2, ListPlus, CheckSquare, RotateCcw, CheckCircle2, Clock } from 'lucide-react';
import AddVideoModal from '../components/AddVideoModal';
import AddVideoToPlaylistModal from '../components/AddVideoToPlaylistModal';
import ShareModal from '../components/ShareModal';
import BatchToolbar from '../components/BatchToolbar';
import ConfirmModal from '../components/ConfirmModal';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function VideosDash() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);

    const [isAdding, setIsAdding] = useState(false);
    const [playlistAddEntity, setPlaylistAddEntity] = useState(null); // single or batch array
    const [shareEntity, setShareEntity] = useState(null);

    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedItems, setSelectedItems] = useState(new Set());
    const [showBatchDelete, setShowBatchDelete] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all'); // all, mine, playlists, shared, in-progress
    const [sortBy, setSortBy] = useState('newest');
    const [viewMode, setViewMode] = useState('grid');

    useEffect(() => {
        if (user?.id) fetchVideos();
    }, [user?.id]);

    const fetchVideos = async () => {
        try {
            const { data, error } = await supabase
                .from('videos')
                .select(`
                    *,
                    playlist_videos(playlist_id)
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setVideos(data || []);
        } catch (error) {
            console.error('Error fetching videos:', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddVideo = async (videoData) => {
        try {
            const { data, error } = await supabase
                .from('videos')
                .insert([{ ...videoData, user_id: user.id }])
                .select()
                .single();

            if (error) throw error;
            setVideos([data, ...videos]);
            setIsAdding(false);
            toast.success('Video added successfully!');
        } catch (error) {
            console.error('Error adding video:', error.message);
            toast.error(error.message || 'Failed to add video');
        }
    };

    const performDelete = async (id) => {
        try {
            const { error } = await supabase.from('videos').delete().eq('id', id);
            if (error) throw error;
            setVideos(prev => prev.filter(v => v.id !== id));
            toast.success('Video deleted.');
        } catch (error) {
            console.error('Error deleting video:', error.message);
            toast.error('Failed to delete video.');
        }
    };

    const toggleSelectionMode = () => {
        setIsSelectionMode(!isSelectionMode);
        setSelectedItems(new Set());
    };

    const toggleItemSelection = (id) => {
        const newSet = new Set(selectedItems);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedItems(newSet);
    };

    const handleBatchDeleteConfirm = async () => {
        try {
            const { error } = await supabase.from('videos').delete().in('id', Array.from(selectedItems));
            if (error) throw error;
            setVideos(prev => prev.filter(v => !selectedItems.has(v.id)));
            toast.success(`Deleted ${selectedItems.size} videos.`);
            toggleSelectionMode();
            setShowBatchDelete(false);
        } catch (error) {
            console.error('Error batch deleting videos:', error.message);
            toast.error('Failed to delete videos.');
            setShowBatchDelete(false);
        }
    };

    const extractYoutubeId = (url) => {
        if (!url) return null;
        const match = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
        return match && match[2].length === 11 ? match[2] : null;
    };

    const filteredVideos = videos.filter(v => {
        if (searchQuery && !v.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;

        if (filterType === 'mine') return !v.is_shared;
        if (filterType === 'playlists') return v.playlist_videos && v.playlist_videos.length > 0;
        if (filterType === 'shared') return v.is_shared;
        if (filterType === 'in-progress') return !v.is_completed && v.progress_seconds > 0;

        return true;
    }).sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
        if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
        if (sortBy === 'az') return a.title.localeCompare(b.title);
        return 0;
    });

    return (
        <Layout>
            <div className="px-4 md:px-8 pb-24 max-w-[1600px] mx-auto relative z-10 pt-5 sm:pt-8">
                {/* Header Row: Search & Actions */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-5 sm:mb-6">
                    <h1 className="font-display text-2xl md:text-3xl font-bold text-slate-900 hidden lg:block">My Library</h1>

                    <div className="flex-1 flex items-center gap-2.5 sm:gap-3 w-full md:max-w-2xl lg:ml-8">
                        <div className="relative flex-1 group">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
                            <input
                                type="text"
                                placeholder="Search videos..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-11 pr-4 py-2.5 sm:py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all shadow-sm text-sm md:text-base"
                            />
                        </div>
                        <button
                            onClick={() => setIsAdding(true)}
                            className="flex shrink-0 px-3.5 sm:px-5 py-2.5 sm:py-3 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl items-center gap-1.5 sm:gap-2 transition-all shadow-sm shadow-brand-500/20 hover:-translate-y-0.5"
                        >
                            <Plus className="w-4 h-4" />
                            <span className="hidden sm:inline">Add Video</span>
                            <span className="sm:hidden">Add</span>
                        </button>
                    </div>
                </div>

                {/* Filters & View Controls Row */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
                    {/* Filter Chips */}
                    <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar w-full sm:w-auto pb-1 sm:pb-0">
                        <button
                            onClick={() => setFilterType('all')}
                            className={`shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors shadow-sm ${filterType === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'}`}
                        >
                            All Videos
                        </button>
                        <button
                            onClick={() => setFilterType('mine')}
                            className={`shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors ${filterType === 'mine' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'}`}
                        >
                            My Videos
                        </button>
                        <button
                            onClick={() => setFilterType('playlists')}
                            className={`shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 ${filterType === 'playlists' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'}`}
                        >
                            <ListVideo className={`w-4 h-4 ${filterType === 'playlists' ? 'text-white' : 'text-slate-400'}`} /> Playlists
                        </button>
                        <button
                            onClick={() => setFilterType('shared')}
                            className={`shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 ${filterType === 'shared' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'}`}
                        >
                            <Users className={`w-4 h-4 ${filterType === 'shared' ? 'text-white' : 'text-slate-400'}`} /> Shared
                        </button>
                        <div className="w-px h-6 bg-slate-200 mx-1 hidden md:block"></div>
                        <button
                            onClick={() => setFilterType('in-progress')}
                            className={`shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors ${filterType === 'in-progress' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'}`}
                        >
                            In Progress
                        </button>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto">
                        <button
                            onClick={toggleSelectionMode}
                            className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-sm font-medium transition-colors ${isSelectionMode ? 'bg-brand-50 border-brand-200 text-brand-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                        >
                            <CheckSquare className="w-4 h-4" /> {isSelectionMode ? 'Cancel' : 'Select'}
                        </button>
                        <div className="w-px h-6 bg-slate-200"></div>
                        <div className="relative group">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="pl-3 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors appearance-none outline-none cursor-pointer"
                            >
                                <option value="newest">Sort: Newest</option>
                                <option value="oldest">Sort: Oldest</option>
                                <option value="az">Sort: A-Z</option>
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                            <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-900'}`}><LayoutGrid className="w-4 h-4" /></button>
                            <button onClick={() => setViewMode('list')} className={`p-1.5 rounded transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-900'}`}><List className="w-4 h-4" /></button>
                        </div>
                    </div>
                </div>

                {/* Grid Layout */}
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-brand-500"></div>
                    </div>
                ) : filteredVideos.length === 0 ? (
                    <div className="border border-dashed border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-white shadow-sm">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <Play className="w-8 h-8 text-slate-400 ml-1" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">No videos found</h3>
                        <p className="text-slate-500 max-w-sm mb-6">You don't have any videos matching these filters.</p>
                        <button
                            onClick={() => setIsAdding(true)}
                            className="px-6 py-2.5 bg-brand-50 text-brand-600 font-semibold rounded-lg hover:bg-brand-100 transition-colors"
                        >
                            Add Video
                        </button>
                    </div>
                ) : (
                    <div className={viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" : "grid grid-cols-1 gap-3"}>
                        {filteredVideos.map((video) => {
                            const isSelected = selectedItems.has(video.id);
                            const ytId = video.source === 'youtube' ? extractYoutubeId(video.url) : null;
                            const isCompleted = video.is_completed;
                            const progressPercent = video.duration_seconds ? (video.progress_seconds / video.duration_seconds) * 100 : 0;
                            const hasPlaylist = video.playlist_videos && video.playlist_videos.length > 0;

                            return (
                                <article
                                    key={video.id}
                                    onClick={() => isSelectionMode ? toggleItemSelection(video.id) : navigate(`/video/${video.id}`)}
                                    className={`group bg-white rounded-2xl border ${isSelected ? 'border-brand-500 ring-2 ring-brand-500/20 shadow-md' : 'border-slate-200'} overflow-hidden hover:shadow-xl hover:shadow-slate-200/50 hover:border-brand-200 transition-all duration-300 relative flex ${viewMode === 'list' ? 'flex-row items-stretch' : 'flex-col h-full'} cursor-pointer`}
                                >
                                    {/* Selection Checkbox */}
                                    {(isSelectionMode || isSelected) && (
                                        <div className="absolute top-3 left-3 z-20 transition-opacity">
                                            <div className={`w-6 h-6 backdrop-blur rounded-md shadow-sm border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-brand-500 border-brand-500 text-white' : 'bg-white/90 border-slate-300 text-transparent hover:border-brand-400'}`}>
                                                {isSelected && <CheckSquare className="w-4 h-4 opacity-100" />}
                                            </div>
                                        </div>
                                    )}

                                    {/* Thumbnail Area */}
                                    <div className={`relative aspect-video bg-slate-100 overflow-hidden shrink-0 ${viewMode === 'list' ? 'w-32 sm:w-48' : 'w-full'}`}>
                                        {ytId ? (
                                            <img src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                <Play className="w-12 h-12" />
                                            </div>
                                        )}

                                        {/* Badges */}
                                        <div className="absolute top-3 right-3 flex gap-2 z-10">
                                            {video.is_shared ? (
                                                <span className="px-2 py-1 bg-emerald-500/90 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider rounded border border-white/20 flex items-center gap-1">
                                                    <Users className="w-3 h-3" /> Shared
                                                </span>
                                            ) : hasPlaylist ? (
                                                <span className="px-2 py-1 bg-indigo-500/90 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider rounded border border-white/20 flex items-center gap-1">
                                                    <ListVideo className="w-3 h-3" /> In Playlist
                                                </span>
                                            ) : (
                                                <span className="px-2 py-1 bg-black/70 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider rounded border border-white/10">My Video</span>
                                            )}
                                        </div>

                                        {/* Duration */}
                                        {video.duration_seconds > 0 && (
                                            <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/80 backdrop-blur-sm text-white text-xs font-semibold rounded-md z-10">
                                                {(() => {
                                                    const h = Math.floor(video.duration_seconds / 3600);
                                                    const m = Math.floor((video.duration_seconds % 3600) / 60);
                                                    const s = video.duration_seconds % 60;
                                                    return h > 0
                                                        ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
                                                        : `${m}:${String(s).padStart(2, '0')}`;
                                                })()}
                                            </div>
                                        )}

                                        {/* Progress Bar */}
                                        {progressPercent > 0 && !isCompleted && (
                                            <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-800/50 z-10">
                                                <div className="h-full bg-brand-500" style={{ width: `${progressPercent}%` }}></div>
                                            </div>
                                        )}

                                        {/* Completed State Overlay */}
                                        {isCompleted && (
                                            <div className="absolute top-2 left-2 px-2 py-1 bg-green-500/90 backdrop-blur-sm text-white text-[10px] font-bold uppercase tracking-wider rounded border border-white/20 flex items-center gap-1 z-10 opacity-100 transition-opacity">
                                                <CheckCircle2 className="w-3 h-3" /> Watched
                                            </div>
                                        )}

                                        {/* Hover Action Overlay */}
                                        {!isSelectionMode && (
                                            <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 backdrop-blur-[2px] z-10">
                                                <button className="w-12 h-12 rounded-full bg-brand-500 text-white flex items-center justify-center hover:scale-110 shadow-lg shadow-brand-500/30 transition-transform duration-200">
                                                    {isCompleted ? <RotateCcw className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Content Area */}
                                    <div className={`p-4 flex flex-col flex-1 ${isCompleted ? 'opacity-80 group-hover:opacity-100 transition-opacity' : ''}`}>
                                        <h3 className="font-display font-bold text-slate-900 text-base leading-tight mb-1 line-clamp-2 group-hover:text-brand-600 transition-colors">
                                            {video.title}
                                        </h3>
                                        <p className="text-sm text-slate-500 line-clamp-1 mb-4" title={video.description || 'No description'}>
                                            {video.description || 'No description provided.'}
                                        </p>

                                        <div className="mt-auto flex items-center justify-between pt-3 border-t border-slate-100">
                                            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                                                <Clock className="w-3 h-3" /> {new Date(video.created_at).toLocaleDateString()}
                                            </div>
                                            {/* Quick Actions */}
                                            {!isSelectionMode && (
                                                <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                                    <button onClick={(e) => { e.stopPropagation(); setPlaylistAddEntity([video]); }} className="p-1.5 text-slate-400 hover:text-brand-500 hover:bg-brand-50 rounded-md transition-colors" title="Add to Playlist">
                                                        <ListPlus className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={(e) => { e.stopPropagation(); setShareEntity(video); }} className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-md transition-colors" title="Share">
                                                        <Share2 className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={(e) => { e.stopPropagation(); performDelete(video.id); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors" title="Delete">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                <BatchToolbar
                    selectedCount={selectedItems.size}
                    onClear={() => { setIsSelectionMode(false); setSelectedItems(new Set()); }}
                    actions={[
                        {
                            label: 'Add to Playlist', icon: ListPlus, show: true, onClick: () => {
                                const selectedVids = videos.filter(v => selectedItems.has(v.id));
                                setPlaylistAddEntity(selectedVids);
                            }
                        },
                        { label: 'Delete', icon: Trash2, show: true, variant: 'danger', onClick: () => setShowBatchDelete(true) }
                    ]}
                />

                <AddVideoModal isOpen={isAdding} onClose={() => setIsAdding(false)} onAddVideo={handleAddVideo} />
                <ConfirmModal isOpen={showBatchDelete} onClose={() => setShowBatchDelete(false)} onConfirm={handleBatchDeleteConfirm} title="Delete Selected Videos" message={`Are you sure you want to delete ${selectedItems.size} videos from your library?`} confirmText="Delete" isDanger={true} />
                {playlistAddEntity && <AddVideoToPlaylistModal isOpen={!!playlistAddEntity} onClose={() => { setPlaylistAddEntity(null); setIsSelectionMode(false); setSelectedItems(new Set()); }} videosToImport={playlistAddEntity} />}
                {shareEntity && <ShareModal isOpen={!!shareEntity} onClose={() => setShareEntity(null)} entity={shareEntity} type="video" />}
            </div>
        </Layout>
    );
}
