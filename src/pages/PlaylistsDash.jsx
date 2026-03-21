import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Plus, PlaySquare, Trash2, Loader2, FolderOpen, Search, SlidersHorizontal, Play, Youtube, X, Edit3 } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import AddPlaylistModal from '../components/AddPlaylistModal';
import EditModal from '../components/EditModal';
import ProgressBar from '../components/ui/ProgressBar';
import ProgressBadge from '../components/ui/ProgressBadge';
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

    // Search
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchPlaylists();
    }, [user]);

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

            const processedPlaylists = (playlistsData || []).map(playlist => {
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
                    }
                ])
                .select()
                .single();

            if (playlistError) throw playlistError;

            // 2. Import videos if present
            if (playlistData.videosToImport && playlistData.videosToImport.length > 0) {
                 // 2a. Insert all videos into 'videos' table first
                 const videosToInsert = playlistData.videosToImport.map(v => ({
                      user_id: user.id,
                      title: v.title,
                      description: v.description || null,
                      thumbnail: v.thumbnail || null,
                      url: `https://youtube.com/watch?v=${v.videoId}`,
                      source: 'youtube'
                 }));

                 const { data: insertedVideos, error: videosError } = await supabase
                       .from('videos')
                       .insert(videosToInsert)
                       .select();

                 if (videosError) throw videosError;

                 // 2b. Link videos to the new playlist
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
            fetchPlaylists(); // Refresh to get the relational data cleanly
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
                <div onClick={(e) => e.stopPropagation()} className={`${t.visible ? 'animate-in zoom-in-95 slide-in-from-bottom-5 duration-200' : 'animate-out zoom-out-95 slide-out-to-bottom-5 duration-75'} w-full max-w-[500px] bg-[#1a1d24] border border-[#2a2d35] rounded-xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] p-6 relative`}>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold text-white tracking-tight">Delete playlist</h3>
                        <button 
                            onClick={() => toast.remove(t.id)}
                            className="text-[#6c7693] hover:text-white transition-colors p-1 -mr-2 -mt-2 rounded-md hover:bg-white/5"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <p className="text-[#a0aabf] text-base mb-8 leading-relaxed">
                        Are you sure you want to delete this playlist? This will NOT delete the videos inside it.
                    </p>
                    <div className="flex justify-end gap-3 mt-2">
                        <button
                            onClick={() => toast.remove(t.id)}
                            className="px-5 py-2.5 rounded-lg text-[15px] font-medium text-white bg-[#2a2d35] border border-transparent hover:bg-[#3a3d45] active:scale-95 transition-all"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={() => {
                                toast.remove(t.id);
                                performDelete(id);
                            }}
                            className="px-5 py-2.5 rounded-lg text-[15px] font-medium text-white bg-blue-600 hover:bg-blue-500 active:scale-95 transition-all outline-none"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </div>
        ), { duration: Infinity, id: `delete-playlist-${id}` });
    };

    const extractYoutubeId = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const filteredPlaylists = playlists.filter(p =>
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <Layout>
            <div className="flex flex-col gap-8">
                {/* Header Section */}
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Your Playlists</h1>
                        <p className="text-[#8c96ac]">Create and manage curated collections of videos.</p>
                    </div>
                    <Button
                        onClick={() => setIsAdding(true)}
                        leftIcon={<Plus className="w-5 h-5"/>}
                    >
                         New Playlist
                    </Button>
                </div>

                {/* Search and Filter Section */}
                <div className="flex flex-col sm:flex-row gap-4 items-center w-full">
                    <div className="relative flex-1 w-full max-w-[450px]">
                        <Input
                            type="text"
                            icon={Search}
                            placeholder="Search playlists..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <Button variant="secondary" size="icon" className="w-[50px] h-[50px]">
                        <SlidersHorizontal className="w-5 h-5 text-[#6c7693]" />
                    </Button>
                </div>

                {/* Add Playlist Modal */}
                <AddPlaylistModal 
                    isOpen={isAdding} 
                    onClose={() => setIsAdding(false)} 
                    onAddPlaylist={handleAddPlaylist} 
                />

                {/* Playlists Grid */}
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    </div>
                ) : playlists.length === 0 ? (
                    <div className="border border-dashed border-[#2a2d35] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#1a1d24]/50">
                        <div className="w-16 h-16 bg-[#2a2d35] rounded-full flex items-center justify-center mb-4">
                            <PlaySquare className="w-8 h-8 text-[#6c7693]" />
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">No playlists yet</h3>
                        <p className="text-[#8c96ac] max-w-sm mb-6">Group your videos together into easily shareable playlists.</p>
                        <Button
                            onClick={() => setIsAdding(true)}
                            variant="primary"
                            className="bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 shadow-none hover:shadow-none font-medium px-6"
                        >
                            Create Playlist
                        </Button>
                    </div>
                ) : filteredPlaylists.length === 0 ? (
                    <div className="border border-dashed border-[#2a2d35] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#1a1d24]/50">
                        <p className="text-[#8c96ac]">No playlists match your search.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredPlaylists.map((playlist) => (
                            <div key={playlist.id} className="group flex flex-col bg-[#1e293b] border border-[#334155] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:border-[#475569] hover:-translate-y-1 hover:shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]" onClick={() => navigate(`/playlist/${playlist.id}`)}>

                                {/* 16:9 Thumbnail Area */}
                                <div className="w-full relative overflow-hidden flex items-center justify-center bg-[#0f172a] border-b border-[#334155]" style={{ aspectRatio: '16/9' }}>
                                    {playlist.firstVideo?.source === 'youtube' && extractYoutubeId(playlist.firstVideo?.url) ? (
                                        <img
                                            src={`https://img.youtube.com/vi/${extractYoutubeId(playlist.firstVideo.url)}/hqdefault.jpg`}
                                            alt={playlist.title}
                                            className="w-full h-full object-cover opacity-80 transition-all duration-300 group-hover:opacity-100 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-[#1e293b] to-[#334155]">
                                            <PlaySquare className="w-12 h-12 text-[#4a5568] transition-all duration-300 group-hover:text-white/50 group-hover:scale-105" />
                                        </div>
                                    )}

                                    {/* Video Count Badge */}
                                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-md text-xs font-medium text-white/90">
                                        {playlist.videoCount > 0 && playlist.isPlaylistCompleted ? (
                                            <span className="text-emerald-400 font-bold">COMPLETED</span>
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
                                    <h3 className="text-lg font-semibold text-white mb-2 whitespace-nowrap overflow-hidden text-ellipsis transition-colors duration-200 group-hover:text-blue-400 pr-2">
                                        {playlist.title}
                                    </h3>
                                    <p className="flex-1 text-sm text-[#8c96ac] mb-6 line-clamp-2">
                                        {playlist.description || 'No description provided.'}
                                    </p>

                                    {/* Card Footer */}
                                    <div className="flex justify-between items-center pt-4 border-t border-[#334155]">
                                        <span className="text-xs text-[#4a5568]">
                                            {new Date(playlist.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </span>
                                        <div className="flex items-center gap-2 relative z-10">
                                            <Button
                                                variant="ghostDanger"
                                                size="icon"
                                                onClick={(e) => { e.stopPropagation(); handleDelete(playlist.id); }}
                                                className="w-9 h-9 hover:border-red-400/20 border-transparent border"
                                                title="Delete playlist"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={(e) => { e.stopPropagation(); setEditEntity(playlist); }}
                                                className="w-9 h-9 hover:border-blue-400/20 text-[#8c96ac] hover:text-blue-400 border-transparent border"
                                                title="Edit playlist"
                                            >
                                                <Edit3 className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={(e) => { e.stopPropagation(); navigate(`/playlist/${playlist.id}`); }}
                                                className="bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                                            >
                                                Manage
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
        </Layout>
    );
}
