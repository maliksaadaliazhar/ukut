import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Search, UserPlus, Users, UserCheck, UserX, Check, X, Loader2 } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

export default function FriendsDash() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('find'); // find, pending, friends
    
    // Lists
    const [friends, setFriends] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    
    // Search
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    
    // Data Loading
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (user?.id) fetchSocialData();
    }, [user?.id]);

    const fetchSocialData = async () => {
        setIsLoading(true);
        try {
            // 1. Fetch Friends
            const { data: friendsData, error: friendsError } = await supabase
                .from('friends')
                .select(`
                    id, 
                    created_at,
                    friend:friend_id(id, username, first_name, last_name, avatar_url)
                `)
                .eq('user_id', user.id);
            if (friendsError) throw friendsError;
            setFriends(friendsData || []);

            // 2. Fetch Pending Requests (Incoming)
            const { data: reqData, error: reqError } = await supabase
                .from('friend_requests')
                .select(`
                    id,
                    created_at,
                    sender:sender_id(id, username, first_name, last_name, avatar_url)
                `)
                .eq('receiver_id', user.id)
                .eq('status', 'pending');
            if (reqError) throw reqError;
            setPendingRequests(reqData || []);

        } catch (err) {
            console.error('Error fetching social data:', err.message);
            toast.error('Failed to load friends data');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearch = async (query) => {
        setSearchQuery(query);
        if (!query.trim()) {
            setSearchResults([]);
            return;
        }

        setIsSearching(true);
        try {
            // Need to exclude self, current friends, and pending requests (both sent and received)
            const { data: sentReqs } = await supabase.from('friend_requests').select('receiver_id').eq('sender_id', user.id).in('status', ['pending']);
            const { data: recvReqs } = await supabase.from('friend_requests').select('sender_id').eq('receiver_id', user.id).in('status', ['pending']);
            
            const excludeIds = [
                user.id,
                ...friends.map(f => f.friend.id),
                ...(sentReqs || []).map(r => r.receiver_id),
                ...(recvReqs || []).map(r => r.sender_id)
            ];

            const { data, error } = await supabase
                .from('profiles')
                .select('id, username, first_name, last_name, avatar_url')
                .ilike('username', `${query}%`)
                .limit(50); // Get more to filter locally safely

            if (error) throw error;

            const filtered = (data || [])
                .filter(p => !excludeIds.includes(p.id))
                .slice(0, 10); // Limit exactly to 10 as requested
            
            setSearchResults(filtered);
        } catch (err) {
            console.error('Error searching users:', err.message);
        } finally {
            setIsSearching(false);
        }
    };

    const sendRequest = async (receiverId, username) => {
        try {
            const { error } = await supabase
                .from('friend_requests')
                .insert([{ sender_id: user.id, receiver_id: receiverId, status: 'pending' }]);
            
            if (error) throw error;
            
            toast.success(`Friend request sent to @${username}`);
            // Remove from search results instantly
            setSearchResults(prev => prev.filter(p => p.id !== receiverId));
        } catch (err) {
            console.error('Error sending request:', err.message);
            toast.error('Failed to send request');
        }
    };

    const handleRequest = async (requestId, senderId, action) => {
        try {
            if (action === 'accept') {
                // 1. Update status
                const { error: updErr } = await supabase
                    .from('friend_requests')
                    .update({ status: 'accepted' })
                    .eq('id', requestId);
                if (updErr) throw updErr;

                // 2. Insert mutual friends (A->B, B->A)
                const { error: frErr } = await supabase
                    .from('friends')
                    .insert([
                        { user_id: user.id, friend_id: senderId },
                        { user_id: senderId, friend_id: user.id }
                    ]);
                if (frErr) throw frErr;
                
                toast.success('Friend request accepted!');
            } else if (action === 'reject') {
                const { error: updErr } = await supabase
                    .from('friend_requests')
                    .update({ status: 'rejected' })
                    .eq('id', requestId);
                if (updErr) throw updErr;
                
                toast.success('Friend request rejected');
            }
            
            // Refresh data
            fetchSocialData();
        } catch (err) {
            console.error('Error handling request:', err.message);
            toast.error('Failed to update request');
        }
    };

    const removeFriend = async (friendId, friendName) => {
        toast.custom((t) => (
            <div className={`${t.visible ? 'animate-in fade-in duration-200' : 'animate-out fade-out duration-75'} fixed w-screen h-screen top-0 left-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-[9999] pointer-events-auto`}>
                <div onClick={(e) => e.stopPropagation()} className={`${t.visible ? 'animate-in zoom-in-95 slide-in-from-bottom-5 duration-200' : 'animate-out zoom-out-95 slide-out-to-bottom-5 duration-75'} w-full max-w-[500px] bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] p-6 relative`}>
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold text-[#F0F0F0] tracking-tight">Remove Friend</h3>
                        <button onClick={() => toast.remove(t.id)} className="text-[#4E5263] hover:text-white transition-colors p-1 -mr-2 -mt-2 rounded-md hover:bg-white/5">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <p className="text-[#8B8FA3] text-base mb-8 leading-relaxed">
                        Are you sure you want to remove @{friendName} from your friends list? Shared content will remain.
                    </p>
                    <div className="flex justify-end gap-3 mt-2">
                        <button onClick={() => toast.remove(t.id)} className="px-5 py-2.5 rounded-xl text-[15px] font-medium text-[#F0F0F0] bg-[#1c1e2a] border border-[rgba(255,255,255,0.06)] hover:bg-[#22253a] active:scale-95 transition-all cursor-pointer">
                            Cancel
                        </button>
                        <button
                            onClick={async () => {
                                toast.remove(t.id);
                                try {
                                    // Remove mutual friendship both ways
                                    const { error } = await supabase
                                        .from('friends')
                                        .delete()
                                        .or(`and(user_id.eq.${user.id},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${user.id})`);
                                    
                                    if (error) throw error;

                                    // Clear friend_requests history so they can send requests again in the future
                                    await supabase
                                        .from('friend_requests')
                                        .delete()
                                        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`);
                                    
                                    toast.success('Friend removed');
                                    fetchSocialData();
                                } catch (err) {
                                    console.error('Error removing friend:', err.message);
                                    toast.error('Failed to remove friend');
                                }
                            }}
                            className="px-5 py-2.5 rounded-xl text-[15px] font-medium text-white bg-red-500 hover:bg-red-400 active:scale-95 transition-all outline-none cursor-pointer"
                        >
                            Remove
                        </button>
                    </div>
                </div>
            </div>
        ), { duration: Infinity, id: `remove-${friendId}` });
    };

    const renderAvatar = (profile) => {
        if (profile?.avatar_url) {
            return <img src={profile.avatar_url} alt={profile.username} className="w-12 h-12 rounded-full object-cover border border-[rgba(255,255,255,0.1)]" />;
        }
        return (
            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#F4845F] to-[#E8A87C] flex items-center justify-center text-lg font-semibold text-white border border-[rgba(255,255,255,0.1)]">
                {(profile?.first_name?.charAt(0) || profile?.username?.charAt(0) || 'U').toUpperCase()}
            </div>
        );
    };

    return (
        <Layout>
            <div className="flex flex-col gap-8 max-w-4xl mx-auto">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-[#F0F0F0] mb-2 tracking-tight">Friends</h1>
                        <p className="text-[#8B8FA3]">Connect with friends and share your favorite videos and playlists.</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 border-b border-[rgba(255,255,255,0.06)] pb-px">
                    <button
                        onClick={() => setActiveTab('friends')}
                        className={`px-4 py-3 text-sm font-medium transition-colors relative flex items-center gap-2 ${activeTab === 'friends' ? 'text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0]'}`}
                    >
                        <Users className="w-4 h-4" />
                        My Friends ({friends.length})
                        {activeTab === 'friends' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4845F] rounded-t-full"></div>}
                    </button>
                    <button
                        onClick={() => setActiveTab('pending')}
                        className={`px-4 py-3 text-sm font-medium transition-colors relative flex items-center gap-2 ${activeTab === 'pending' ? 'text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0]'}`}
                    >
                        <UserCheck className="w-4 h-4" />
                        Pending Requests {pendingRequests.length > 0 && <span className="bg-[#F4845F] text-white text-[10px] px-1.5 py-0.5 rounded-full ml-1">{pendingRequests.length}</span>}
                        {activeTab === 'pending' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4845F] rounded-t-full"></div>}
                    </button>
                    <button
                        onClick={() => setActiveTab('find')}
                        className={`px-4 py-3 text-sm font-medium transition-colors relative flex items-center gap-2 ${activeTab === 'find' ? 'text-[#F4845F]' : 'text-[#8B8FA3] hover:text-[#F0F0F0]'}`}
                    >
                        <Search className="w-4 h-4" />
                        Find Friends
                        {activeTab === 'find' && <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4845F] rounded-t-full"></div>}
                    </button>
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center h-40">
                        <Loader2 className="w-8 h-8 text-[#F4845F] animate-spin" />
                    </div>
                ) : (
                    <div className="min-h-[400px]">
                        {/* MY FRIENDS TAB */}
                        {activeTab === 'friends' && (
                            <div className="flex flex-col gap-4">
                                {friends.length === 0 ? (
                                    <div className="border border-dashed border-[rgba(255,255,255,0.06)] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#161821]/50">
                                        <div className="w-16 h-16 bg-[#1c1e2a] rounded-full flex items-center justify-center mb-4">
                                            <Users className="w-8 h-8 text-[#4E5263]" />
                                        </div>
                                        <h3 className="text-xl font-semibold text-[#F0F0F0] mb-2">No friends yet</h3>
                                        <p className="text-[#8B8FA3] max-w-sm">Use the Find Friends tab to connect with other users.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {friends.map(f => (
                                            <div key={f.id} className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl p-4 flex items-center justify-between hover:border-[rgba(255,255,255,0.12)] transition-colors">
                                                <div className="flex items-center gap-4">
                                                    {renderAvatar(f.friend)}
                                                    <div>
                                                        <h4 className="text-[#F0F0F0] font-medium">{f.friend.first_name ? `${f.friend.first_name} ${f.friend.last_name || ''}` : f.friend.username}</h4>
                                                        <p className="text-[#8B8FA3] text-sm">@{f.friend.username}</p>
                                                    </div>
                                                </div>
                                                <Button 
                                                    variant="ghostDanger" 
                                                    size="icon" 
                                                    onClick={() => removeFriend(f.friend.id, f.friend.username)}
                                                    title="Remove friend"
                                                >
                                                    <UserX className="w-5 h-5" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* PENDING REQUESTS TAB */}
                        {activeTab === 'pending' && (
                            <div className="flex flex-col gap-4">
                                {pendingRequests.length === 0 ? (
                                    <div className="border border-dashed border-[rgba(255,255,255,0.06)] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#161821]/50">
                                        <div className="w-16 h-16 bg-[#1c1e2a] rounded-full flex items-center justify-center mb-4">
                                            <UserCheck className="w-8 h-8 text-[#4E5263]" />
                                        </div>
                                        <h3 className="text-xl font-semibold text-[#F0F0F0] mb-2">No pending requests</h3>
                                        <p className="text-[#8B8FA3] max-w-sm">When someone sends you a friend request, it will appear here.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {pendingRequests.map(req => (
                                            <div key={req.id} className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl p-4 flex items-center justify-between hover:border-[rgba(255,255,255,0.12)] transition-colors">
                                                <div className="flex items-center gap-4">
                                                    {renderAvatar(req.sender)}
                                                    <div>
                                                        <h4 className="text-[#F0F0F0] font-medium">{req.sender.first_name ? `${req.sender.first_name} ${req.sender.last_name || ''}` : req.sender.username}</h4>
                                                        <p className="text-[#8B8FA3] text-sm">@{req.sender.username}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Button 
                                                        variant="primary" 
                                                        size="icon" 
                                                        onClick={() => handleRequest(req.id, req.sender.id, 'accept')}
                                                        className="w-9 h-9 bg-[#4ADE80] hover:bg-[#3bca6b] text-white !border-none"
                                                        title="Accept"
                                                    >
                                                        <Check className="w-5 h-5" />
                                                    </Button>
                                                    <Button 
                                                        variant="ghostDanger" 
                                                        size="icon" 
                                                        onClick={() => handleRequest(req.id, req.sender.id, 'reject')}
                                                        className="w-9 h-9"
                                                        title="Reject"
                                                    >
                                                        <X className="w-5 h-5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* FIND FRIENDS TAB */}
                        {activeTab === 'find' && (
                            <div className="flex flex-col gap-6">
                                <div className="max-w-md w-full">
                                    <Input
                                        type="text"
                                        placeholder="Search by username..."
                                        icon={Search}
                                        value={searchQuery}
                                        onChange={(e) => handleSearch(e.target.value)}
                                    />
                                </div>
                                
                                {isSearching ? (
                                    <div className="flex items-center gap-2 text-[#8B8FA3]">
                                        <Loader2 className="w-4 h-4 animate-spin" /> Searching...
                                    </div>
                                ) : searchQuery.trim().length > 0 ? (
                                    searchResults.length > 0 ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {searchResults.map(profile => (
                                                <div key={profile.id} className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl p-4 flex items-center justify-between hover:border-[rgba(255,255,255,0.12)] transition-colors">
                                                    <div className="flex items-center gap-4">
                                                        {renderAvatar(profile)}
                                                        <div>
                                                            <h4 className="text-[#F0F0F0] font-medium">{profile.first_name ? `${profile.first_name} ${profile.last_name || ''}` : profile.username}</h4>
                                                            <p className="text-[#8B8FA3] text-sm">@{profile.username}</p>
                                                        </div>
                                                    </div>
                                                    <Button 
                                                        variant="secondary" 
                                                        onClick={() => sendRequest(profile.id, profile.username)}
                                                        className="text-xs px-3 py-1.5 h-auto text-[#F4845F] border-[rgba(244,132,95,0.2)] hover:bg-[rgba(244,132,95,0.1)]"
                                                    >
                                                        <UserPlus className="w-4 h-4 mr-1.5 inline" /> Send Request
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-[#8B8FA3] p-4 text-center border border-dashed border-[rgba(255,255,255,0.06)] rounded-xl">
                                            No users found for "@{searchQuery}". Make sure the username is correct.
                                        </div>
                                    )
                                ) : (
                                    <div className="border border-dashed border-[rgba(255,255,255,0.06)] rounded-2xl p-12 flex flex-col items-center justify-center text-center bg-[#161821]/50">
                                        <div className="w-16 h-16 bg-[#1c1e2a] rounded-full flex items-center justify-center mb-4">
                                            <Search className="w-8 h-8 text-[#4E5263]" />
                                        </div>
                                        <p className="text-[#8B8FA3] max-w-sm">Find friends by username</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Layout>
    );
}
