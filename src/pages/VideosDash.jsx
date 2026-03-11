import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Plus, Video, Trash2, Link as LinkIcon, Loader2, Play, Search, SlidersHorizontal, X } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

export default function VideosDash() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAdding, setIsAdding] = useState(false);

    // New Video Form State
    const [newVideoUrl, setNewVideoUrl] = useState('');
    const [newVideoTitle, setNewVideoTitle] = useState('');
    const [addLoading, setAddLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchVideos();
    }, [user]);

    const fetchVideos = async () => {
        try {
            const { data, error } = await supabase
                .from('videos')
                .select('*')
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

    const extractYoutubeId = (url) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const handleAddVideo = async (e) => {
        e.preventDefault();
        if (!newVideoUrl || !newVideoTitle) return;

        setAddLoading(true);

        // Simple source detection
        let source = 'direct';
        if (newVideoUrl.includes('youtube.com') || newVideoUrl.includes('youtu.be')) {
            source = 'youtube';
        } else if (newVideoUrl.includes('vimeo.com')) {
            source = 'vimeo';
        }

        try {
            const { data, error } = await supabase
                .from('videos')
                .insert([
                    {
                        user_id: user.id,
                        title: newVideoTitle,
                        url: newVideoUrl,
                        source: source,
                    }
                ])
                .select();

            if (error) throw error;

            setVideos([data[0], ...videos]);
            setNewVideoUrl('');
            setNewVideoTitle('');
            setIsAdding(false);
            toast.success('Video added to your library!');
        } catch (error) {
            console.error('Error adding video:', error.message);
            toast.error(error.message || 'Failed to add video');
        } finally {
            setAddLoading(false);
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
                <div onClick={(e) => e.stopPropagation()} className={`${t.visible ? 'animate-in zoom-in-95 slide-in-from-bottom-5 duration-200' : 'animate-out zoom-out-95 slide-out-to-bottom-5 duration-75'} w-full max-w-[500px] bg-[#1a1d24] border border-[#2a2d35] rounded-xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] p-6 relative`}>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold text-white tracking-tight">Delete video</h3>
                        <button 
                            onClick={() => toast.remove(t.id)}
                            className="text-[#6c7693] hover:text-white transition-colors p-1 -mr-2 -mt-2 rounded-md hover:bg-white/5"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <p className="text-[#a0aabf] text-base mb-8 leading-relaxed">
                        Are you sure you want to delete this view? This action cannot be undone.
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
        ), { duration: Infinity, id: `delete-${id}` });
    };

    const handlePlayVideo = (video) => {
        navigate(`/video/${video.id}`);
    };

    const filteredVideos = videos.filter(v =>
        v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.url.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <Layout>
            <div className="flex flex-col gap-8">
                {/* Header Section */}
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Your Video Library</h1>
                        <p className="text-[#8c96ac]">Upload, browse, and play your personal collection of videos.</p>
                    </div>
                    <Button
                        onClick={() => setIsAdding(!isAdding)}
                        leftIcon={<Plus className={`w-5 h-5 transition-transform ${isAdding ? 'rotate-45' : ''}`} />}
                    >
                        {isAdding ? 'Cancel' : 'Add Video'}
                    </Button>
                </div>

                {/* Add Video Form */}
                {isAdding && (
                    <div className="bg-[#1a1d24] border border-[#2a2d35] rounded-2xl p-6 shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
                        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                            <Video className="w-5 h-5 text-blue-500" />
                            Add New Video
                        </h2>
                        <form onSubmit={handleAddVideo} className="flex flex-col lg:flex-row gap-4 lg:items-end">
                            <div className="w-full lg:flex-1">
                                <Input
                                    label="Video Title"
                                    type="text"
                                    value={newVideoTitle}
                                    onChange={(e) => setNewVideoTitle(e.target.value)}
                                    placeholder="e.g., My Awesome Vlog"
                                    required
                                />
                            </div>
                            <div className="w-full lg:flex-1">
                                <Input
                                    label="Video URL"
                                    type="url"
                                    icon={LinkIcon}
                                    value={newVideoUrl}
                                    onChange={(e) => setNewVideoUrl(e.target.value)}
                                    placeholder="https://youtube.com/watch?v=..."
                                    required
                                />
                            </div>
                            <Button
                                type="submit"
                                isLoading={addLoading}
                                variant="secondary"
                                className="w-full lg:w-auto min-w-[120px] pb-3 pt-3 text-white bg-white/5 hover:bg-white/10 border-white/10"
                            >
                                Save Video
                            </Button>
                        </form>
                    </div>
                )}

                {/* Search and Filter Section */}
                {videos.length > 0 && (
                    <div className="flex flex-col sm:flex-row gap-4 items-center w-full">
                        <div className="relative flex-1 w-full max-w-[450px]">
                            <Input
                                type="text"
                                icon={Search}
                                placeholder="Search videos..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Button variant="secondary" size="icon" className="w-[50px] h-[50px]">
                            <SlidersHorizontal className="w-5 h-5 text-[#6c7693]" />
                        </Button>
                    </div>
                )}

                {/* Video Grid */}
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    </div>
                ) : videos.length === 0 ? (
                    <div className="border border-dashed border-[#2a2d35] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#1a1d24]/50">
                        <div className="w-16 h-16 bg-[#2a2d35] rounded-full flex items-center justify-center mb-4">
                            <Video className="w-8 h-8 text-[#6c7693]" />
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">No videos yet</h3>
                        <p className="text-[#8c96ac] max-w-sm mb-6">You haven't added any videos to your library. Add your first video to get started.</p>
                        <Button
                            onClick={() => setIsAdding(true)}
                            variant="primary"
                            className="bg-blue-600/10 text-blue-500 hover:bg-blue-600/20 shadow-none hover:shadow-none font-medium px-6"
                        >
                            Add a Video
                        </Button>
                    </div>
                ) : filteredVideos.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-[#8c96ac]">No videos match your search.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredVideos.map((video) => {
                            const youtubeId = extractYoutubeId(video.url);

                            return (
                                <div
                                    key={video.id}
                                    onClick={() => handlePlayVideo(video)}
                                    className="group bg-[#1a1d24] border border-[#2a2d35] rounded-2xl overflow-hidden hover:border-[#3a3d45] transition-all hover:shadow-xl hover:shadow-blue-900/10 cursor-pointer"
                                >
                                    <div className="aspect-video bg-[#0f1115] relative overflow-hidden flex items-center justify-center border-b border-[#2a2d35]">
                                        {video.source === 'youtube' && youtubeId ? (
                                            <img
                                                src={`https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`}
                                                alt={video.title}
                                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-300 group-hover:scale-105"
                                                onError={(e) => {
                                                    e.target.src = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;
                                                }}
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-gradient-to-tr from-[#1a1d24] to-[#2a2d35] flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                                                <Play className="w-12 h-12 text-[#4a5568] group-hover:text-white/50 transition-colors" />
                                            </div>
                                        )}


                                        {/* Source badge */}
                                        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-md text-xs font-medium text-white/90 uppercase tracking-wide">
                                            {video.source}
                                        </div>
                                    </div>

                                    {/* Content Area */}
                                    <div className="p-4">
                                        <h3 className="text-white font-medium line-clamp-1 mb-1 group-hover:text-blue-400 transition-colors" title={video.title}>
                                            {video.title}
                                        </h3>
                                        <p className="text-[#6c7693] text-xs truncate mb-4" title={video.url}>
                                            {video.url}
                                        </p>

                                        <div className="flex justify-between items-center pt-3 border-t border-[#2a2d35]">
                                            <span className="text-xs text-[#4a5568]">
                                                {new Date(video.created_at).toLocaleDateString()}
                                            </span>
                                            <Button
                                                variant="ghostDanger"
                                                size="icon"
                                                onClick={(e) => { e.stopPropagation(); handleDelete(video.id); }}
                                                className="hover:bg-red-500/10 text-[#6c7693] hover:text-red-400"
                                                title="Delete video"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </Layout>
    );
}
