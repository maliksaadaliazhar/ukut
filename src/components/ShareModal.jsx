import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { X, Search, Users, Share2, Loader2, CheckCircle2 } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';
import toast from 'react-hot-toast';

export default function ShareModal({ isOpen, onClose, entity, entities, type }) {
    const { user } = useAuth();
    const [friends, setFriends] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSharing, setIsSharing] = useState(false);
    const [sharedWith, setSharedWith] = useState(new Set()); // Keep track of who we successfully shared with in this session

    useEffect(() => {
        if (isOpen && user) {
            fetchFriends();
            setSharedWith(new Set());
            setSearchQuery('');
        }
    }, [isOpen, user, entity, entities]);

    const fetchFriends = async () => {
        setIsLoading(true);
        try {
            const { data, error } = await supabase
                .from('friends')
                .select(`
                    id, 
                    friend:friend_id(id, username, first_name, last_name, avatar_url)
                `)
                .eq('user_id', user.id);
            
            if (error) throw error;
            setFriends(data || []);
        } catch (error) {
            console.error('Error fetching friends:', error.message);
            toast.error('Failed to load friends');
        } finally {
            setIsLoading(false);
        }
    };

    const handleShare = async (friendId, friendName) => {
        const itemsToShare = entities && entities.length > 0 ? entities : (entity ? [entity] : []);
        if (itemsToShare.length === 0 || !user) return;
        setIsSharing(true);
        let successCount = 0;

        try {
            for (const item of itemsToShare) {
                if (type === 'video') {
                    // Check duplicate share
                    const { data: existing } = await supabase
                        .from('videos')
                        .select('id')
                        .eq('user_id', friendId)
                        .eq('shared_by', user.id)
                        .eq('url', item.url)
                        .limit(1);

                    if (existing && existing.length > 0) continue;

                    // Clone video
                    const { error } = await supabase
                        .from('videos')
                        .insert([{
                            user_id: friendId,
                            title: item.title,
                            description: item.description,
                            thumbnail: item.thumbnail,
                            url: item.url,
                            source: item.source,
                            shared_by: user.id,
                            is_shared: true
                        }]);

                    if (error) throw error;
                    successCount++;
                } else if (type === 'playlist') {
                    // Check duplicate share
                    const { data: existing } = await supabase
                        .from('playlists')
                        .select('id')
                        .eq('user_id', friendId)
                        .eq('shared_by', user.id)
                        .eq('title', item.title)
                        .limit(1);

                    if (existing && existing.length > 0) continue;

                    // 1. Clone Playlist
                    const { data: newPlaylist, error: plError } = await supabase
                        .from('playlists')
                        .insert([{
                            user_id: friendId,
                            title: item.title,
                            description: item.description,
                            shared_by: user.id,
                            is_shared: true
                        }])
                        .select('id')
                        .single();

                    if (plError) throw plError;

                    // 2. Clone Videos inside the playlist
                    const { data: pVideos, error: pvError } = await supabase
                        .from('playlist_videos')
                        .select('position, video:videos(*)')
                        .eq('playlist_id', item.id)
                        .order('position', { ascending: true });

                    if (pvError) throw pvError;

                    if (pVideos && pVideos.length > 0) {
                        // Insert video clones
                        const videosToInsert = pVideos.map(pv => ({
                            user_id: friendId,
                            title: pv.video.title,
                            description: pv.video.description,
                            thumbnail: pv.video.thumbnail,
                            url: pv.video.url,
                            source: pv.video.source,
                            shared_by: user.id,
                            is_shared: true
                        }));

                        const { data: insertedVideos, error: viError } = await supabase
                            .from('videos')
                            .insert(videosToInsert)
                            .select('id');

                        if (viError) throw viError;

                        // Insert playlist_videos associations
                        const linksToInsert = insertedVideos.map((iv, idx) => ({
                            playlist_id: newPlaylist.id,
                            video_id: iv.id,
                            position: pVideos[idx].position
                        }));

                        const { error: linkError } = await supabase
                            .from('playlist_videos')
                            .insert(linksToInsert);

                        if (linkError) throw linkError;
                    }
                    successCount++;
                }
            }

            if (successCount > 0) {
                toast.success(itemsToShare.length > 1 ? `Shared ${successCount} ${type}s with @${friendName}` : `Shared with @${friendName}`);
                setSharedWith(prev => new Set(prev).add(friendId));
            } else if (itemsToShare.length === 1) {
                toast(`${type === 'video' ? 'Video' : 'Playlist'} already shared with @${friendName}`);
                setSharedWith(prev => new Set(prev).add(friendId));
            } else {
                toast(`All selected ${type}s already shared with @${friendName}`);
                setSharedWith(prev => new Set(prev).add(friendId));
            }
        } catch (error) {
            console.error('Error sharing:', error.message);
            toast.error('Failed to share. Something went wrong.');
        } finally {
            setIsSharing(false);
        }
    };

    if (!isOpen) return null;

    const filteredFriends = friends.filter(f => {
        const friend = f.friend;
        const query = searchQuery.toLowerCase();
        return (
            (friend.username || '').toLowerCase().includes(query) ||
            (friend.first_name || '').toLowerCase().includes(query) ||
            (friend.last_name || '').toLowerCase().includes(query)
        );
    });

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
                onClick={onClose}
            />
            
            <div className="relative bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] w-full max-w-md flex flex-col max-h-[85vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-[rgba(255,255,255,0.06)] shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-[#F0F0F0]">Share with Friends</h2>
                        <p className="text-sm text-[#8B8FA3] mt-1 line-clamp-1">Sharing {entities && entities.length > 0 ? `${entities.length} ${type}s` : `${type === 'video' ? 'video' : 'playlist'}: ${entity?.title}`}</p>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-2 -mr-2 text-[#8B8FA3] hover:text-white rounded-xl hover:bg-[rgba(255,255,255,0.05)] transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex flex-col flex-1 p-5 overflow-hidden">
                    <div className="mb-4 shrink-0">
                        <Input
                            type="text"
                            placeholder="Search friends..."
                            icon={Search}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                        {isLoading ? (
                            <div className="flex justify-center items-center h-40">
                                <Loader2 className="w-8 h-8 text-[#F4845F] animate-spin" />
                            </div>
                        ) : filteredFriends.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-40 text-center text-[#8B8FA3]">
                                <Users className="w-10 h-10 mb-2 opacity-50" />
                                <p>{searchQuery ? 'No friends found matching your search.' : 'You have no friends yet.'}</p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {filteredFriends.map(({ friend }) => {
                                    const isAlreadyShared = sharedWith.has(friend.id);
                                    
                                    return (
                                        <div key={friend.id} className="flex items-center justify-between p-3 rounded-xl bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.04)] transition-colors">
                                            <div className="flex items-center gap-3">
                                                {friend.avatar_url ? (
                                                    <img src={friend.avatar_url} alt={friend.username} className="w-10 h-10 rounded-full object-cover" />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#F4845F] to-[#E8A87C] flex items-center justify-center font-semibold text-white">
                                                        {(friend.first_name?.charAt(0) || friend.username.charAt(0)).toUpperCase()}
                                                    </div>
                                                )}
                                                <div>
                                                    <h4 className="text-sm font-medium text-[#F0F0F0]">
                                                        {friend.first_name ? `${friend.first_name} ${friend.last_name || ''}` : friend.username}
                                                    </h4>
                                                    <p className="text-xs text-[#8B8FA3]">@{friend.username}</p>
                                                </div>
                                            </div>
                                            
                                            {isAlreadyShared ? (
                                                <div className="flex items-center justify-center bg-[#4ADE80]/20 text-[#4ADE80] font-medium text-xs px-3 py-1.5 rounded-lg">
                                                    <CheckCircle2 className="w-4 h-4 mr-1.5" /> Shared
                                                </div>
                                            ) : (
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() => handleShare(friend.id, friend.username)}
                                                    disabled={isSharing}
                                                    className="text-xs px-3 py-1.5 h-auto"
                                                >
                                                    <Share2 className="w-3.5 h-3.5 mr-1.5" /> Share
                                                </Button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
