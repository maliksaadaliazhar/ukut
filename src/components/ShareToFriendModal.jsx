import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { X, Search, Video, Layers, Check, Loader2, Play } from 'lucide-react';
import Button from './ui/Button';
import toast from 'react-hot-toast';

export default function ShareToFriendModal({ isOpen, onClose, friend, initialType = 'videos', onSuccess }) {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState(initialType);
    const [videos, setVideos] = useState([]);
    const [playlists, setPlaylists] = useState([]);
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [note, setNote] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSharing, setIsSharing] = useState(false);

    useEffect(() => {
        if (isOpen && user?.id) {
            setActiveTab(initialType);
            setSelectedIds(new Set());
            setSearchQuery('');
            setNote('');
            fetchLibrary();
        }
    }, [isOpen, user?.id, initialType]);

    const fetchLibrary = async () => {
        setIsLoading(true);
        try {
            const [videosRes, playlistsRes] = await Promise.all([
                supabase
                    .from('videos')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false }),
                supabase
                    .from('playlists')
                    .select('*, playlist_videos(id)')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false })
            ]);

            if (videosRes.error) throw videosRes.error;
            if (playlistsRes.error) throw playlistsRes.error;

            setVideos(videosRes.data || []);
            setPlaylists(playlistsRes.data || []);
        } catch (err) {
            console.error('Error fetching library for share:', err.message);
            toast.error('Failed to load your library');
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen || !friend) return null;

    const toggleSelection = (id) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const extractYoutubeId = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const formatDuration = (seconds) => {
        if (!seconds) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleShare = async () => {
        if (selectedIds.size === 0) {
            toast.error('Please select at least one item to share');
            return;
        }

        setIsSharing(true);
        let sharedCount = 0;

        try {
            if (activeTab === 'videos') {
                const selectedVideos = videos.filter(v => selectedIds.has(v.id));
                for (const v of selectedVideos) {
                    // Check if already shared with this friend
                    const { data: existing } = await supabase
                        .from('videos')
                        .select('id')
                        .eq('user_id', friend.id)
                        .eq('shared_by', user.id)
                        .eq('url', v.url)
                        .limit(1);

                    if (!existing || existing.length === 0) {
                        const { error: insErr } = await supabase.from('videos').insert([{
                            user_id: friend.id,
                            title: v.title,
                            description: v.description,
                            thumbnail: v.thumbnail,
                            url: v.url,
                            source: v.source,
                            duration_seconds: v.duration_seconds,
                            shared_by: user.id,
                            is_shared: true
                        }]);
                        if (insErr) console.warn('Video copy error:', insErr.message);
                    }

                    // Log in activity_feed
                    const { error: feedErr } = await supabase.from('activity_feed').insert([{
                        sender_id: user.id,
                        receiver_id: friend.id,
                        entity_type: 'video',
                        video_id: v.id,
                        message: note.trim() || null
                    }]);

                    if (feedErr) console.warn('Activity feed insert error:', feedErr.message);
                    sharedCount++;
                }
            } else {
                const selectedPlaylists = playlists.filter(p => selectedIds.has(p.id));
                for (const p of selectedPlaylists) {
                    // Check if already shared
                    const { data: existing } = await supabase
                        .from('playlists')
                        .select('id')
                        .eq('user_id', friend.id)
                        .eq('shared_by', user.id)
                        .eq('title', p.title)
                        .limit(1);

                    if (!existing || existing.length === 0) {
                        const { data: newPl, error: plErr } = await supabase
                            .from('playlists')
                            .insert([{
                                user_id: friend.id,
                                title: p.title,
                                description: p.description,
                                shared_by: user.id,
                                is_shared: true
                            }])
                            .select('id')
                            .single();

                        if (!plErr && newPl) {
                            // Copy playlist videos
                            const { data: pVideos } = await supabase
                                .from('playlist_videos')
                                .select('position, video:videos(*)')
                                .eq('playlist_id', p.id)
                                .order('position', { ascending: true });

                            if (pVideos && pVideos.length > 0) {
                                const videosToInsert = pVideos.map(pv => ({
                                    user_id: friend.id,
                                    title: pv.video.title,
                                    description: pv.video.description,
                                    thumbnail: pv.video.thumbnail,
                                    url: pv.video.url,
                                    source: pv.video.source,
                                    duration_seconds: pv.video.duration_seconds,
                                    shared_by: user.id,
                                    is_shared: true
                                }));

                                const { data: insertedVids } = await supabase
                                    .from('videos')
                                    .insert(videosToInsert)
                                    .select('id');

                                if (insertedVids && insertedVids.length > 0) {
                                    const links = insertedVids.map((iv, idx) => ({
                                        playlist_id: newPl.id,
                                        video_id: iv.id,
                                        position: pVideos[idx].position
                                    }));
                                    await supabase.from('playlist_videos').insert(links);
                                }
                            }
                        }
                    }

                    // Log in activity_feed
                    const { error: feedErr } = await supabase.from('activity_feed').insert([{
                        sender_id: user.id,
                        receiver_id: friend.id,
                        entity_type: 'playlist',
                        playlist_id: p.id,
                        message: note.trim() || null
                    }]);

                    if (feedErr) console.warn('Activity feed insert error:', feedErr.message);
                    sharedCount++;
                }
            }

            toast.success(`Shared ${sharedCount} ${activeTab === 'videos' ? 'video' : 'playlist'}${sharedCount > 1 ? 's' : ''} with @${friend.username}!`);
            if (onSuccess) onSuccess();
            onClose();
        } catch (err) {
            console.error('Error sharing items:', err.message);
            toast.error('Failed to share items');
        } finally {
            setIsSharing(false);
        }
    };

    const filteredVideos = videos.filter(v => 
        (v.title || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredPlaylists = playlists.filter(p => 
        (p.title || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <div 
                className="absolute inset-0 bg-ui-900/40 backdrop-blur-sm transition-opacity" 
                onClick={onClose}
            />
            
            <div className="relative bg-white border border-ui-200 rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[85vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="px-6 py-4 border-b border-ui-100 flex items-center justify-between shrink-0 bg-white">
                    <div>
                        <h3 className="font-display text-xl font-bold text-ui-900">Share Content</h3>
                        <p className="text-xs text-ui-500 font-medium mt-0.5">
                            Select items to send to <span className="text-brand-600 font-semibold">@{friend.username}</span>
                        </p>
                    </div>
                    <button 
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-ui-50 flex items-center justify-center text-ui-400 hover:text-ui-700 hover:bg-ui-100 transition-colors cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Subheader: Tabs & Search */}
                <div className="px-6 py-3.5 border-b border-ui-100 shrink-0 flex flex-col sm:flex-row gap-3 justify-between items-center bg-ui-50/60">
                    <div className="flex bg-ui-200/60 p-1 rounded-xl w-full sm:w-auto">
                        <button 
                            onClick={() => { setActiveTab('videos'); setSelectedIds(new Set()); }}
                            className={`flex-1 sm:flex-none px-5 py-1.5 text-sm font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                                activeTab === 'videos' 
                                    ? 'bg-white text-ui-900 shadow-sm' 
                                    : 'text-ui-600 hover:text-ui-900'
                            }`}
                        >
                            <Video className="w-4 h-4" /> Videos ({videos.length})
                        </button>
                        <button 
                            onClick={() => { setActiveTab('playlists'); setSelectedIds(new Set()); }}
                            className={`flex-1 sm:flex-none px-5 py-1.5 text-sm font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                                activeTab === 'playlists' 
                                    ? 'bg-white text-ui-900 shadow-sm' 
                                    : 'text-ui-600 hover:text-ui-900'
                            }`}
                        >
                            <Layers className="w-4 h-4" /> Playlists ({playlists.length})
                        </button>
                    </div>

                    <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ui-400" />
                        <input 
                            type="text" 
                            placeholder={`Search ${activeTab}...`} 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-white border border-ui-200 rounded-xl text-sm text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand-100 transition-all"
                        />
                    </div>
                </div>

                {/* Content Grid */}
                <div className="flex-1 overflow-y-auto p-6 bg-ui-50/40">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-16 gap-3 text-ui-400">
                            <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
                            <p className="text-sm font-medium">Loading your library...</p>
                        </div>
                    ) : activeTab === 'videos' ? (
                        filteredVideos.length === 0 ? (
                            <div className="text-center py-16 border border-dashed border-ui-200 rounded-2xl bg-white p-6">
                                <Video className="w-10 h-10 text-ui-300 mx-auto mb-2" />
                                <p className="text-sm font-semibold text-ui-800">No videos found</p>
                                <p className="text-xs text-ui-400 mt-1">
                                    {searchQuery ? 'Try another search query' : 'Add videos to your library first'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {filteredVideos.map(v => {
                                    const isSelected = selectedIds.has(v.id);
                                    const ytId = v.source === 'youtube' ? extractYoutubeId(v.url) : null;

                                    return (
                                        <div 
                                            key={v.id}
                                            onClick={() => toggleSelection(v.id)}
                                            className={`relative group cursor-pointer rounded-2xl p-2.5 transition-all shadow-sm border-2 ${
                                                isSelected 
                                                    ? 'bg-brand-50 border-brand-500 shadow-brand-500/10' 
                                                    : 'bg-white border-transparent hover:border-ui-300 ring-1 ring-ui-200 hover:shadow-md'
                                            }`}
                                        >
                                            {/* Selection check pill */}
                                            <div className={`absolute top-4 right-4 z-10 w-6 h-6 rounded-full flex items-center justify-center shadow-sm transition-all ${
                                                isSelected 
                                                    ? 'bg-brand-500 text-white scale-100' 
                                                    : 'bg-slate-900/30 text-white border border-white/60 opacity-0 group-hover:opacity-100'
                                            }`}>
                                                <Check className="w-3.5 h-3.5" />
                                            </div>

                                            {/* Thumbnail */}
                                            <div className="relative aspect-video rounded-xl overflow-hidden mb-2.5 bg-ui-100 border border-ui-200/60">
                                                {ytId ? (
                                                    <img 
                                                        src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} 
                                                        alt={v.title} 
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-slate-900">
                                                        <Play className="w-6 h-6 text-white/70" />
                                                    </div>
                                                )}
                                                {v.duration_seconds > 0 && (
                                                    <div className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shadow-sm">
                                                        {formatDuration(v.duration_seconds)}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Title */}
                                            <h4 className="text-sm font-semibold text-ui-900 line-clamp-2 leading-snug px-1">
                                                {v.title}
                                            </h4>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    ) : (
                        filteredPlaylists.length === 0 ? (
                            <div className="text-center py-16 border border-dashed border-ui-200 rounded-2xl bg-white p-6">
                                <Layers className="w-10 h-10 text-ui-300 mx-auto mb-2" />
                                <p className="text-sm font-semibold text-ui-800">No playlists found</p>
                                <p className="text-xs text-ui-400 mt-1">
                                    {searchQuery ? 'Try another search query' : 'Create playlists in your dashboard first'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {filteredPlaylists.map(p => {
                                    const isSelected = selectedIds.has(p.id);
                                    const videoCount = p.playlist_videos?.length || 0;

                                    return (
                                        <div 
                                            key={p.id}
                                            onClick={() => toggleSelection(p.id)}
                                            className={`relative group cursor-pointer rounded-2xl p-2.5 transition-all shadow-sm border-2 ${
                                                isSelected 
                                                    ? 'bg-brand-50 border-brand-500 shadow-brand-500/10' 
                                                    : 'bg-white border-transparent hover:border-ui-300 ring-1 ring-ui-200 hover:shadow-md'
                                            }`}
                                        >
                                            {/* Selection check pill */}
                                            <div className={`absolute top-4 right-4 z-10 w-6 h-6 rounded-full flex items-center justify-center shadow-sm transition-all ${
                                                isSelected 
                                                    ? 'bg-brand-500 text-white scale-100' 
                                                    : 'bg-slate-900/30 text-white border border-white/60 opacity-0 group-hover:opacity-100'
                                            }`}>
                                                <Check className="w-3.5 h-3.5" />
                                            </div>

                                            {/* Playlist Stacked Icon */}
                                            <div className="relative aspect-video mb-2.5 mt-1 mx-1">
                                                <div className="absolute -top-1.5 left-2 right-2 h-full bg-ui-200 rounded-xl border border-ui-300/60"></div>
                                                <div className="relative w-full h-full rounded-xl overflow-hidden border border-ui-200 bg-white flex items-center justify-center shadow-sm bg-gradient-to-br from-ui-50 to-ui-100">
                                                    <Layers className="w-8 h-8 text-brand-600" />
                                                    <div className="absolute bottom-2 right-2 bg-white/90 border border-ui-200 text-ui-700 text-[11px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                                                        {videoCount} {videoCount === 1 ? 'item' : 'items'}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Title */}
                                            <div className="px-1">
                                                <h4 className="text-sm font-semibold text-ui-900 line-clamp-1 leading-snug">
                                                    {p.title}
                                                </h4>
                                                <p className="text-xs text-ui-500 line-clamp-1 mt-0.5">
                                                    {p.description || 'No description'}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    )}
                </div>

                {/* Footer with note & action button */}
                <div className="p-5 bg-white border-t border-ui-100 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="w-full sm:flex-1">
                        <input 
                            type="text" 
                            placeholder="Add a message or note (optional)..." 
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            className="w-full px-4 py-2 bg-ui-50 border border-ui-200 rounded-xl text-sm text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand-100 transition-all"
                        />
                    </div>
                    
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                        <Button 
                            variant="secondary" 
                            onClick={onClose}
                            disabled={isSharing}
                        >
                            Cancel
                        </Button>
                        <Button 
                            variant="primary" 
                            onClick={handleShare}
                            disabled={isSharing || selectedIds.size === 0}
                            isLoading={isSharing}
                        >
                            Share {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
