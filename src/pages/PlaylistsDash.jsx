import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Plus, Trash2, Search, Share2, GitMerge, ListPlus, Clock, MoreHorizontal, Atom, Video, FileText, Code2, LineChart, Cpu, BookOpen, Palette, Filter, CheckSquare } from 'lucide-react';
import AddPlaylistModal from '../components/AddPlaylistModal';
import EditModal from '../components/EditModal';
import ShareModal from '../components/ShareModal';
import BatchToolbar from '../components/BatchToolbar';
import ConfirmModal from '../components/ConfirmModal';
import CreateBatchPlaylistModal from '../components/CreateBatchPlaylistModal';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

// A set of gradients and icons to cycle through for the card headers to make them look distinct
const THEME_STYLES = [
    { gradient: 'from-slate-800 to-slate-900', icon: Atom, iconColor: 'text-brand-500' },
    { gradient: 'from-blue-600 to-indigo-700', icon: Code2, iconColor: 'text-blue-500' },
    { gradient: 'from-emerald-600 to-teal-700', icon: LineChart, iconColor: 'text-emerald-500' },
    { gradient: 'from-purple-600 to-fuchsia-700', icon: Cpu, iconColor: 'text-purple-500' },
    { gradient: 'from-amber-500 to-orange-600', icon: BookOpen, iconColor: 'text-amber-500' },
    { gradient: 'from-rose-500 to-pink-600', icon: Palette, iconColor: 'text-rose-500' },
];

export default function PlaylistsDash() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [playlists, setPlaylists] = useState([]);
    const [loading, setLoading] = useState(true);

    const [isAdding, setIsAdding] = useState(false);
    const [editEntity, setEditEntity] = useState(null);
    const [shareEntity, setShareEntity] = useState(null);
    const [shareEntities, setShareEntities] = useState(null);

    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedItems, setSelectedItems] = useState(new Set());
    const [showBatchDelete, setShowBatchDelete] = useState(false);
    const [showBatchMerge, setShowBatchMerge] = useState(false);
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('recent'); // recent, progress, az

    useEffect(() => {
        if (user?.id) fetchPlaylists();
    }, [user?.id]);

    const fetchPlaylists = async () => {
        try {
            const { data: playlistsData, error } = await supabase
                .from('playlists')
                .select(`*, playlist_videos(video:videos(url, source, progress_seconds, duration_seconds, is_completed)), playlist_cells(id)`)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const processedPlaylists = (playlistsData || []).map((playlist, index) => {
                const videos = (playlist.playlist_videos || []).map(pv => pv.video).filter(Boolean);
                const cellCount = playlist.playlist_cells ? playlist.playlist_cells.length : 0;

                let completedCount = 0;
                let sumProgress = 0;

                videos.forEach(v => {
                    if (v.is_completed) completedCount++;
                    if (v.duration_seconds > 0 && v.progress_seconds > 0) {
                        sumProgress += Math.min((v.progress_seconds / v.duration_seconds) * 100, 100);
                    }
                });

                const playlistProgress = videos.length > 0 ? Math.min(Math.round(sumProgress / videos.length), 100) : 0;
                const isPlaylistCompleted = videos.length > 0 && completedCount === videos.length;

                // Assign a deterministic theme style based on ID
                const themeIndex = playlist.id.toString().charCodeAt(0) % THEME_STYLES.length;
                const theme = THEME_STYLES[themeIndex];

                return { ...playlist, videoCount: videos.length, cellCount, completedCount, playlistProgress, isPlaylistCompleted, theme };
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
            const { data: newPlaylist, error: playlistError } = await supabase
                .from('playlists')
                .insert([{ user_id: user.id, title: playlistData.title, description: playlistData.description || null, is_shared: false }])
                .select().single();

            if (playlistError) throw playlistError;

            if (playlistData.videosToImport && playlistData.videosToImport.length > 0) {
                const videosToInsert = playlistData.videosToImport.map(v => ({
                    user_id: user.id, title: v.title, description: v.description || null, thumbnail: v.thumbnail || null, url: `https://youtube.com/watch?v=${v.videoId}`, source: 'youtube', is_shared: false, duration_seconds: v.duration_seconds || 0
                }));

                const { data: insertedVideos, error: videosError } = await supabase.from('videos').insert(videosToInsert).select();
                if (videosError) throw videosError;

                const linkingToInsert = insertedVideos.map((insertedVideo, index) => ({
                    playlist_id: newPlaylist.id, video_id: insertedVideo.id, position: index
                }));

                const { error: linkingError } = await supabase.from('playlist_videos').insert(linkingToInsert);
                if (linkingError) throw linkingError;
            }

            toast.success('Playlist created successfully!');
            fetchPlaylists();
            setIsAdding(false);
        } catch (error) {
            console.error('Error adding playlist:', error.message);
            toast.error(error.message || 'Failed to create playlist');
        }
    };

    const performDelete = async (id) => {
        try {
            const { error } = await supabase.from('playlists').delete().eq('id', id);
            if (error) throw error;
            setPlaylists(prev => prev.filter(p => p.id !== id));
            toast.success('Playlist deleted.');
        } catch (error) {
            console.error('Error deleting playlist:', error.message);
            toast.error('Failed to delete playlist.');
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
            const { error } = await supabase.from('playlists').delete().in('id', Array.from(selectedItems));
            if (error) throw error;
            setPlaylists(prev => prev.filter(p => !selectedItems.has(p.id)));
            toast.success(`Deleted ${selectedItems.size} playlists.`);
            toggleSelectionMode();
            setShowBatchDelete(false);
        } catch (error) {
            console.error('Error batch deleting playlists:', error.message);
            toast.error('Failed to delete playlists.');
            setShowBatchDelete(false);
        }
    };

    const handleBatchMergeConfirm = async (title, description) => {
        try {
            const { data: newPlaylist, error: playlistError } = await supabase.from('playlists').insert([{ user_id: user.id, title, description: description || null, is_shared: false }]).select().single();
            if (playlistError) throw playlistError;

            const { data: existingLinks, error: linksError } = await supabase.from('playlist_videos').select('video_id').in('playlist_id', Array.from(selectedItems));
            if (linksError) throw linksError;

            const uniqueVideoIds = [...new Set(existingLinks.map(l => l.video_id))];

            if (uniqueVideoIds.length > 0) {
                const linkingToInsert = uniqueVideoIds.map((videoId, index) => ({ playlist_id: newPlaylist.id, video_id: videoId, position: index }));
                const { error: linkingError } = await supabase.from('playlist_videos').insert(linkingToInsert);
                if (linkingError) throw linkingError;
            }

            toast.success('Playlists merged successfully!');
            toggleSelectionMode();
            setShowBatchMerge(false);
            navigate(`/playlist/${newPlaylist.id}`);
        } catch (error) {
            console.error('Error merging playlists:', error.message);
            toast.error('Failed to merge playlists.');
            setShowBatchMerge(false);
        }
    };

    const filteredPlaylists = playlists
        .filter(p => p.title.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => {
            if (sortBy === 'az') return a.title.localeCompare(b.title);
            if (sortBy === 'progress') return b.playlistProgress - a.playlistProgress;
            return new Date(b.created_at) - new Date(a.created_at); // recent
        });

    return (
        <Layout>
            <div className="p-4 sm:p-8 max-w-7xl mx-auto w-full pb-32">

                {/* Header */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6 sm:mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-ui-900 tracking-tight">Your Playlists</h1>
                        <p className="text-sm text-ui-500 mt-1">Manage and organize your structured learning paths.</p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
                        <div className="relative w-full sm:w-48">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ui-400" />
                            <input
                                type="text"
                                placeholder="Search..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-white border border-ui-200 rounded-lg text-sm text-ui-700 outline-none focus:border-brand-300 transition-colors"
                            />
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                            <div className="relative group flex-1 sm:flex-initial">
                                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ui-400 pointer-events-none" />
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="w-full pl-9 pr-7 py-2 bg-white border border-ui-200 rounded-lg text-sm text-ui-700 outline-none focus:border-brand-300 appearance-none font-medium cursor-pointer hover:bg-ui-50"
                                >
                                    <option value="recent">Recent</option>
                                    <option value="progress">Progress</option>
                                    <option value="az">A-Z</option>
                                </select>
                            </div>
                            <button
                                onClick={toggleSelectionMode}
                                className={`px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg transition-colors border shrink-0 ${isSelectionMode ? 'bg-brand-50 border-brand-200 text-brand-600' : 'bg-white border-ui-200 text-ui-700 hover:bg-ui-50'}`}
                            >
                                {isSelectionMode ? 'Cancel' : 'Select'}
                            </button>
                            <button
                                onClick={() => setIsAdding(true)}
                                className="flex items-center justify-center gap-1.5 sm:gap-2 bg-brand-500 hover:bg-brand-600 text-white px-3.5 sm:px-4 py-2 rounded-lg font-medium text-sm transition-colors shadow-sm shrink-0"
                            >
                                <Plus className="w-4 h-4" />
                                <span className="hidden sm:inline">Create Playlist</span>
                                <span className="sm:hidden">New</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Grid Layout */}
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-brand-500"></div>
                    </div>
                ) : playlists.length === 0 ? (
                    <div className="border border-dashed border-ui-200 rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-white shadow-sm">
                        <div className="w-16 h-16 bg-ui-50 rounded-full flex items-center justify-center mb-4">
                            <ListPlus className="w-8 h-8 text-ui-400" />
                        </div>
                        <h3 className="text-xl font-bold text-ui-900 mb-2">No playlists yet</h3>
                        <p className="text-ui-500 max-w-sm mb-6">Create your first playlist to start organizing your learning materials.</p>
                        <button
                            onClick={() => setIsAdding(true)}
                            className="flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors shadow-sm"
                        >
                            <Plus className="w-4 h-4" />
                            Create Playlist
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredPlaylists.map((playlist) => {
                            const isSelected = selectedItems.has(playlist.id);
                            const ThemeIcon = playlist.theme.icon;

                            return (
                                <div
                                    key={playlist.id}
                                    onClick={() => isSelectionMode ? toggleItemSelection(playlist.id) : navigate(`/playlist/${playlist.id}`)}
                                    className={`bg-white border ${isSelected ? 'border-brand-500 ring-2 ring-brand-500/20' : 'border-ui-200'} rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:border-ui-300 transition-all cursor-pointer group relative flex flex-col h-full`}
                                >
                                    {/* Checkbox for batch actions */}
                                    {(isSelectionMode || isSelected) && (
                                        <div className="absolute top-4 left-4 z-20" onClick={(e) => e.stopPropagation()}>
                                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isSelected ? 'bg-brand-500 border-brand-500' : 'bg-white border-ui-300'}`}>
                                                {isSelected && <CheckSquare className="w-4 h-4 text-white" />}
                                            </div>
                                        </div>
                                    )}

                                    {/* Card Header area (color block) */}
                                    <div className={`h-24 bg-gradient-to-r ${playlist.theme.gradient} relative p-4 flex justify-end`}>
                                        <div className="relative">
                                            <button
                                                className="w-8 h-8 bg-white/10 hover:bg-white/20 backdrop-blur rounded flex items-center justify-center text-white transition-colors peer"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    // Options menu could be implemented here
                                                    setEditEntity(playlist);
                                                }}
                                            >
                                                <MoreHorizontal className="w-4 h-4" />
                                            </button>
                                        </div>

                                        {/* Decorative icon */}
                                        <div className="absolute -bottom-6 left-5 w-12 h-12 bg-white rounded-lg border border-ui-200 flex items-center justify-center shadow-sm">
                                            <ThemeIcon className={`w-6 h-6 ${playlist.theme.iconColor}`} />
                                        </div>
                                    </div>

                                    {/* Card Body */}
                                    <div className="pt-8 p-5 flex-1 flex flex-col">
                                        <h3 className="text-lg font-semibold text-ui-900 mb-1 group-hover:text-brand-600 transition-colors line-clamp-1" title={playlist.title}>
                                            {playlist.title}
                                        </h3>
                                        <div className="flex items-center text-xs text-ui-500 mb-4 gap-3 font-medium">
                                            <span className="flex items-center gap-1"><Video className="w-3.5 h-3.5" /> {playlist.videoCount} videos</span>
                                            <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> {playlist.cellCount} readings</span>
                                        </div>

                                        <p className="text-sm text-ui-600 line-clamp-2 mb-6 flex-1" title={playlist.description || 'No description'}>
                                            {playlist.description || 'No description provided.'}
                                        </p>

                                        <div className="mt-auto">
                                            <div className="flex items-center justify-between text-xs mb-2">
                                                <span className="font-medium text-ui-700">Progress</span>
                                                <span className={`font-semibold ${playlist.isPlaylistCompleted ? 'text-emerald-600' : playlist.theme.iconColor}`}>
                                                    {playlist.playlistProgress}%
                                                </span>
                                            </div>
                                            <div className="w-full bg-ui-100 rounded-full h-2 mb-4">
                                                <div
                                                    className={`h-2 rounded-full ${playlist.isPlaylistCompleted ? 'bg-emerald-500' : 'bg-brand-500'}`}
                                                    style={{ width: `${playlist.playlistProgress}%` }}
                                                ></div>
                                            </div>

                                            <div className="flex items-center justify-between pt-4 border-t border-ui-100">
                                                <span className="text-[11px] text-ui-400 font-medium uppercase tracking-wide">
                                                    Updated {new Date(playlist.updated_at || playlist.created_at).toLocaleDateString()}
                                                </span>
                                                <div className="flex gap-1 items-center">
                                                    <button onClick={(e) => { e.stopPropagation(); setShareEntity(playlist); }} className="p-1.5 text-ui-400 hover:text-blue-500 hover:bg-blue-50 rounded-md transition-colors" title="Share">
                                                        <Share2 className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(playlist.id); }} className="p-1.5 text-ui-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors" title="Delete">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <BatchToolbar
                    selectedCount={selectedItems.size}
                    onClear={() => { setIsSelectionMode(false); setSelectedItems(new Set()); }}
                    actions={[
                        { label: 'Merge to New Playlist', icon: GitMerge, show: true, onClick: () => setShowBatchMerge(true) },
                        {
                            label: 'Share', icon: Share2, show: true, onClick: () => {
                                const selectedPls = playlists.filter(p => selectedItems.has(p.id));
                                setShareEntities(selectedPls);
                            }
                        },
                        { label: 'Delete', icon: Trash2, show: true, variant: 'danger', onClick: () => setShowBatchDelete(true) }
                    ]}
                />

                <ConfirmModal isOpen={showBatchDelete} onClose={() => setShowBatchDelete(false)} onConfirm={handleBatchDeleteConfirm} title="Delete Selected Playlists" message={`Are you sure you want to delete ${selectedItems.size} playlists? The videos inside them will NOT be deleted.`} confirmText="Delete" isDanger={true} />
                <ConfirmModal isOpen={!!deleteConfirmId} onClose={() => setDeleteConfirmId(null)} onConfirm={() => { performDelete(deleteConfirmId); setDeleteConfirmId(null); }} title="Delete Playlist" message="Are you sure you want to delete this playlist? The videos inside it will NOT be deleted." confirmText="Delete" isDanger={true} />
                <CreateBatchPlaylistModal isOpen={showBatchMerge} onClose={() => setShowBatchMerge(false)} onSubmit={handleBatchMergeConfirm} selectedCount={selectedItems.size} isMerge={true} />

                <AddPlaylistModal isOpen={isAdding} onClose={() => setIsAdding(false)} onAddPlaylist={handleAddPlaylist} />
                {editEntity && <EditModal isOpen={!!editEntity} onClose={() => setEditEntity(null)} entity={editEntity} type="playlist" onSave={(updated) => setPlaylists(playlists.map(p => p.id === updated.id ? { ...p, ...updated } : p))} />}
                {shareEntity && <ShareModal isOpen={!!shareEntity} onClose={() => setShareEntity(null)} entity={shareEntity} type="playlist" />}
                {shareEntities && <ShareModal isOpen={!!shareEntities} onClose={() => setShareEntities(null)} entity={shareEntities} type="playlist" isBatch={true} />}
            </div>
        </Layout>
    );
}
