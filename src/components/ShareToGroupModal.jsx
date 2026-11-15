import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { X, Search, Video, Layers, Check, Loader2, Play } from 'lucide-react';
import Button from './ui/Button';
import toast from 'react-hot-toast';

export default function ShareToGroupModal({ 
    isOpen, 
    onClose, 
    group, 
    initialType = 'videos', 
    onSuccess 
}) {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState(initialType);
    const [videos, setVideos] = useState([]);
    const [playlists, setPlaylists] = useState([]);
    const [alreadySharedVideoIds, setAlreadySharedVideoIds] = useState(new Set());
    const [alreadySharedPlaylistIds, setAlreadySharedPlaylistIds] = useState(new Set());
    
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [note, setNote] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSharing, setIsSharing] = useState(false);

    useEffect(() => {
        if (isOpen && user?.id && group?.id) {
            setActiveTab(initialType);
            setSelectedIds(new Set());
            setSearchQuery('');
            setNote('');
            fetchGroupAndLibrary();
        }
    }, [isOpen, user?.id, group?.id, initialType]);

    const fetchGroupAndLibrary = async () => {
        setIsLoading(true);
        try {
            const [videosRes, playlistsRes, sharedVideosRes, sharedPlaylistsRes] = await Promise.all([
                supabase
                    .from('videos')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false }),
                supabase
                    .from('playlists')
                    .select('*, playlist_videos(id)')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false }),
                supabase
                    .from('study_group_videos')
                    .select('video_id')
                    .eq('group_id', group.id),
                supabase
                    .from('study_group_playlists')
                    .select('playlist_id')
                    .eq('group_id', group.id)
            ]);

            if (videosRes.error) throw videosRes.error;
            if (playlistsRes.error) throw playlistsRes.error;

            setVideos(videosRes.data || []);
            setPlaylists(playlistsRes.data || []);

            const sharedVids = new Set((sharedVideosRes.data || []).map(i => i.video_id));
            setAlreadySharedVideoIds(sharedVids);

            const sharedPls = new Set((sharedPlaylistsRes.data || []).map(i => i.playlist_id));
            setAlreadySharedPlaylistIds(sharedPls);
        } catch (err) {
            console.error('Error fetching library for group share:', err.message);
            toast.error('Failed to load your library');
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen || !group) return null;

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

                // 1. Fetch group members to also share video copies so they have full personal playback access
                const { data: members } = await supabase
                    .from('study_group_members')
                    .select('user_id')
                    .eq('group_id', group.id);

                for (const v of selectedVideos) {
                    // Insert into study_group_videos
                    const { error: sgvErr } = await supabase
                        .from('study_group_videos')
                        .insert([
                            {
                                group_id: group.id,
                                video_id: v.id,
                                shared_by: user.id
                            }
                        ]);

                    if (sgvErr && !sgvErr.message?.includes('duplicate')) {
                        if (sgvErr.code === '42P01' || sgvErr.message?.includes('does not exist')) {
                            toast.error('Table study_group_videos not found. Run study_group_videos.sql in Supabase.');
                            setIsSharing(false);
                            return;
                        }
                        console.warn('study_group_videos insert error:', sgvErr.message);
                    }

                    // Safely copy video for other group members so they have full personal playback access
                    if (members && members.length > 0) {
                        for (const m of members) {
                            if (m.user_id === user.id) continue;
                            try {
                                const { data: existing } = await supabase
                                    .from('videos')
                                    .select('id')
                                    .eq('user_id', m.user_id)
                                    .eq('url', v.url)
                                    .limit(1);

                                if (!existing || existing.length === 0) {
                                    await supabase.from('videos').insert([{
                                        user_id: m.user_id,
                                        title: v.title,
                                        url: v.url,
                                        source: v.source || 'youtube',
                                        duration_seconds: v.duration_seconds || 0,
                                        shared_by: user.id,
                                        is_shared: true
                                    }]);
                                }
                            } catch (copyErr) {
                                console.warn('Member video copy skipped:', copyErr?.message);
                            }
                        }
                    }

                    // Post to group chat so it appears in the discussion stream immediately!
                    try {
                        const chatNote = note.trim() 
                            ? `🎬 Shared video: "${v.title}"\n${note.trim()}`
                            : `🎬 Shared video: "${v.title}"`;

                        await supabase
                            .from('chat_messages')
                            .insert([
                                {
                                    sender_id: user.id,
                                    group_id: group.id,
                                    message: chatNote
                                }
                            ]);
                    } catch (chatErr) {
                        console.warn('Group chat notification skipped:', chatErr?.message);
                    }

                    sharedCount++;
                }
            } else {
                const selectedPlaylists = playlists.filter(p => selectedIds.has(p.id));
                for (const p of selectedPlaylists) {
                    const { error: sgpErr } = await supabase
                        .from('study_group_playlists')
                        .insert([
                            {
                                group_id: group.id,
                                playlist_id: p.id,
                                shared_by: user.id
                            }
                        ]);

                    if (sgpErr && !sgpErr.message?.includes('duplicate')) {
                        console.warn('study_group_playlists insert error:', sgpErr.message);
                    }

                    // Post to group chat so it appears in the discussion stream immediately!
                    try {
                        const chatNote = note.trim() 
                            ? `📚 Shared syllabus: "${p.title}"\n${note.trim()}`
                            : `📚 Shared syllabus: "${p.title}"`;

                        await supabase
                            .from('chat_messages')
                            .insert([
                                {
                                    sender_id: user.id,
                                    group_id: group.id,
                                    message: chatNote
                                }
                            ]);
                    } catch (chatErr) {
                        console.warn('Group chat notification skipped:', chatErr?.message);
                    }

                    sharedCount++;
                }
            }

            toast.success(`Shared ${sharedCount} ${activeTab === 'videos' ? 'video' : 'syllabus'}${sharedCount > 1 ? 's' : ''} to ${group.name}!`);
            onSuccess?.();
            onClose();
        } catch (err) {
            console.error('Error sharing items to group:', err.message);
            toast.error(err.message || 'Failed to share items');
        } finally {
            setIsSharing(false);
        }
    };

    const filteredVideos = videos.filter(v => 
        (v.title || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredPlaylists = playlists.filter(pl => 
        (pl.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (pl.description || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
            <div 
                className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-ui-200 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-6 py-4 border-b border-ui-100 flex items-center justify-between shrink-0 bg-white">
                    <div>
                        <h3 className="font-display text-xl font-bold text-ui-900">
                            Share to {group.name}
                        </h3>
                        <p className="text-xs text-ui-500 font-medium mt-0.5">
                            Select videos or playlist syllabi from your library to share with the group
                        </p>
                    </div>
                    <button 
                        onClick={onClose}
                        disabled={isSharing}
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
                                    ? 'bg-white text-ui-900 shadow-xs' 
                                    : 'text-ui-600 hover:text-ui-900'
                            }`}
                        >
                            <Video className="w-4 h-4" /> Videos ({videos.length})
                        </button>
                        <button 
                            onClick={() => { setActiveTab('playlists'); setSelectedIds(new Set()); }}
                            className={`flex-1 sm:flex-none px-5 py-1.5 text-sm font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                                activeTab === 'playlists' 
                                    ? 'bg-white text-ui-900 shadow-xs' 
                                    : 'text-ui-600 hover:text-ui-900'
                            }`}
                        >
                            <Layers className="w-4 h-4" /> Syllabi ({playlists.length})
                        </button>
                    </div>

                    <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-ui-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input 
                            type="text" 
                            placeholder={`Filter ${activeTab}...`} 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-1.5 bg-white border border-ui-200 rounded-xl text-xs focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all placeholder:text-ui-400 text-ui-900 shadow-2xs"
                        />
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-3">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-3 text-ui-400">
                            <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
                            <p className="text-xs font-medium">Loading your library...</p>
                        </div>
                    ) : activeTab === 'videos' ? (
                        filteredVideos.length === 0 ? (
                            <div className="text-center py-12 px-4 border border-dashed border-ui-200 rounded-2xl bg-ui-50/40">
                                <Video className="w-10 h-10 text-ui-300 mx-auto mb-2" />
                                <h4 className="font-bold text-ui-700 text-sm">No Videos Found</h4>
                                <p className="text-xs text-ui-500 mt-1 max-w-xs mx-auto">
                                    {searchQuery ? 'No videos match your search filter.' : "You haven't added any standalone videos to your library yet."}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {filteredVideos.map(v => {
                                    const isAlready = alreadySharedVideoIds.has(v.id);
                                    const isSelected = selectedIds.has(v.id);
                                    const ytId = extractYoutubeId(v.url);

                                    return (
                                        <div 
                                            key={v.id} 
                                            onClick={() => { if (!isAlready) toggleSelection(v.id); }}
                                            className={`p-3 rounded-2xl border transition-all flex items-center gap-3.5 relative select-none ${
                                                isAlready 
                                                    ? 'bg-ui-50/70 border-ui-200 opacity-60 cursor-not-allowed'
                                                    : isSelected 
                                                        ? 'bg-brand-50/60 border-brand-500 ring-2 ring-brand-500/10 shadow-xs cursor-pointer' 
                                                        : 'bg-white border-ui-200 hover:border-ui-300 hover:bg-ui-50/50 shadow-2xs cursor-pointer'
                                            }`}
                                        >
                                            <div className="relative w-20 h-14 rounded-xl overflow-hidden bg-ui-100 shrink-0 border border-ui-200/80">
                                                {ytId ? (
                                                    <img 
                                                        src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} 
                                                        alt={v.title}
                                                        className="w-full h-full object-cover" 
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-ui-400">
                                                        <Play className="w-5 h-5 fill-current" />
                                                    </div>
                                                )}
                                                {v.duration_seconds > 0 && (
                                                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1 py-0.5 rounded font-mono font-medium">
                                                        {formatDuration(v.duration_seconds)}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex-1 min-w-0 pr-6">
                                                <h4 className="text-xs font-bold text-ui-900 truncate leading-snug">
                                                    {v.title}
                                                </h4>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[11px] text-ui-400 capitalize">{v.source || 'video'}</span>
                                                    {isAlready && (
                                                        <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                                                            Already in group
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Checkbox */}
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                                <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
                                                    isSelected 
                                                        ? 'bg-brand-600 border-brand-600 text-white shadow-xs' 
                                                        : 'border-ui-300 bg-white'
                                                }`}>
                                                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    ) : (
                        /* Playlists Tab */
                        filteredPlaylists.length === 0 ? (
                            <div className="text-center py-12 px-4 border border-dashed border-ui-200 rounded-2xl bg-ui-50/40">
                                <Layers className="w-10 h-10 text-ui-300 mx-auto mb-2" />
                                <h4 className="font-bold text-ui-700 text-sm">No Playlists Found</h4>
                                <p className="text-xs text-ui-500 mt-1 max-w-xs mx-auto">
                                    {searchQuery ? 'No playlists match your search filter.' : "You haven't created any playlists in your library yet."}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-2.5">
                                {filteredPlaylists.map(pl => {
                                    const isAlready = alreadySharedPlaylistIds.has(pl.id);
                                    const isSelected = selectedIds.has(pl.id);
                                    const videoCount = pl.playlist_videos?.length || 0;

                                    return (
                                        <div
                                            key={pl.id}
                                            onClick={() => { if (!isAlready) toggleSelection(pl.id); }}
                                            className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 relative select-none ${
                                                isAlready 
                                                    ? 'bg-ui-50/60 border-ui-200/80 opacity-60 cursor-not-allowed'
                                                    : isSelected
                                                        ? 'bg-brand-50/70 border-brand-500 ring-2 ring-brand-500/20 shadow-xs cursor-pointer'
                                                        : 'bg-white border-ui-200 hover:border-ui-300 hover:bg-ui-50/40 shadow-2xs cursor-pointer'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0 pr-8">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                                    isSelected 
                                                        ? 'bg-brand-600 text-white' 
                                                        : 'bg-brand-50 border border-brand-100 text-brand-600'
                                                }`}>
                                                    <Layers className="w-5 h-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-bold text-sm text-ui-900 truncate">
                                                        {pl.title}
                                                    </h4>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="text-xs text-ui-500 font-medium">
                                                            {videoCount} {videoCount === 1 ? 'lesson' : 'lessons'}
                                                        </span>
                                                        {pl.description && (
                                                            <>
                                                                <span className="text-ui-300 text-xs">•</span>
                                                                <span className="text-xs text-ui-400 truncate max-w-[200px]">
                                                                    {pl.description}
                                                                </span>
                                                            </>
                                                        )}
                                                        {isAlready && (
                                                            <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                                                                Already in group
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Checkbox */}
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                                <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
                                                    isSelected 
                                                        ? 'bg-brand-600 border-brand-600 text-white shadow-xs' 
                                                        : 'border-ui-300 bg-white'
                                                }`}>
                                                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    )}
                </div>

                {/* Optional Note / Prompt for Group Discussion */}
                <div className="px-6 py-3 border-t border-ui-100 bg-white shrink-0">
                    <input 
                        type="text"
                        placeholder="Add an optional study prompt or note for the group..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full px-4 py-2 bg-ui-50 border border-ui-200 rounded-xl text-xs focus:outline-none focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 transition-all text-ui-900 placeholder:text-ui-400"
                    />
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-ui-100 bg-ui-50/50 flex items-center justify-between shrink-0">
                    <span className="text-xs text-ui-500 font-medium">
                        {selectedIds.size > 0 ? (
                            <span className="text-brand-600 font-bold">{selectedIds.size} item{selectedIds.size > 1 ? 's' : ''} selected</span>
                        ) : (
                            `Select ${activeTab} to share with group`
                        )}
                    </span>
                    <div className="flex items-center gap-3">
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
                            disabled={selectedIds.size === 0 || isSharing}
                            isLoading={isSharing}
                            leftIcon={<Check className="w-4 h-4" />}
                        >
                            Share to Group
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
