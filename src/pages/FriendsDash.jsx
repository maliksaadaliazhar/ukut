import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Search, UserPlus, Users, UserCheck, MoreVertical, Play, Eye, Plus, Layers, ExternalLink, Copy, Video, Check, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function FriendsDash() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('friends'); // friends, find, requests
    
    // Lists
    const [friends, setFriends] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [selectedFriend, setSelectedFriend] = useState(null);
    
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
            
            if (friendsData && friendsData.length > 0 && !selectedFriend) {
                setSelectedFriend(friendsData[0].friend);
            }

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
                .limit(50);

            if (error) throw error;

            const filtered = (data || [])
                .filter(p => !excludeIds.includes(p.id))
                .slice(0, 10);
            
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
            setSearchResults(prev => prev.filter(p => p.id !== receiverId));
        } catch (err) {
            console.error('Error sending request:', err.message);
            toast.error('Failed to send request');
        }
    };

    const handleRequest = async (requestId, senderId, action) => {
        try {
            if (action === 'accept') {
                const { error: updErr } = await supabase.from('friend_requests').update({ status: 'accepted' }).eq('id', requestId);
                if (updErr) throw updErr;

                const { error: frErr } = await supabase.from('friends').insert([
                    { user_id: user.id, friend_id: senderId },
                    { user_id: senderId, friend_id: user.id }
                ]);
                if (frErr) throw frErr;
                
                toast.success('Friend request accepted!');
            } else if (action === 'reject') {
                const { error: updErr } = await supabase.from('friend_requests').update({ status: 'rejected' }).eq('id', requestId);
                if (updErr) throw updErr;
                
                toast.success('Friend request rejected');
            }
            
            fetchSocialData();
        } catch (err) {
            console.error('Error handling request:', err.message);
            toast.error('Failed to update request');
        }
    };

    const renderAvatar = (profile) => {
        if (profile?.avatar_url) {
            return <img src={profile.avatar_url} alt={profile.username} className="w-full h-full object-cover" />;
        }
        return (
            <div className="w-full h-full bg-slate-100 flex items-center justify-center font-display font-bold text-slate-400">
                {(profile?.first_name?.charAt(0) || profile?.username?.charAt(0) || 'U').toUpperCase()}
            </div>
        );
    };

    return (
        <Layout>
            <div className="flex-1 relative overflow-hidden bg-slate-50 h-[calc(100vh-64px)]">
                
                {/* Header Sub-Nav for Friends */}
                <div className="bg-white border-b border-slate-200 shrink-0 relative z-20 px-6 h-16 flex items-center justify-between">
                    <div className="flex bg-slate-100 p-1 rounded-full shadow-inner border border-slate-200/60">
                        <button 
                            onClick={() => setActiveTab('friends')} 
                            className={`px-5 py-1.5 text-sm font-medium rounded-full transition-all duration-200 flex items-center gap-2 ${activeTab === 'friends' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                            <Users className="w-4 h-4" /> My Friends
                        </button>
                        <button 
                            onClick={() => setActiveTab('find')} 
                            className={`px-5 py-1.5 text-sm font-medium rounded-full transition-all duration-200 flex items-center gap-2 ${activeTab === 'find' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                            <Search className="w-4 h-4" /> Find Friends
                        </button>
                        <button 
                            onClick={() => setActiveTab('requests')} 
                            className={`px-5 py-1.5 text-sm font-medium rounded-full transition-all duration-200 flex items-center gap-2 ${activeTab === 'requests' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                            <div className="relative">
                                <UserPlus className="w-4 h-4" />
                                {pendingRequests.length > 0 && <div className="absolute -top-1 -right-1 w-2 h-2 bg-brand-500 rounded-full border border-slate-100"></div>}
                            </div>
                            Requests
                        </button>
                    </div>
                </div>

                <div className="flex h-[calc(100%-64px)] w-full">
                    
                    {/* VIEW: MY FRIENDS */}
                    {activeTab === 'friends' && (
                        <>
                            {/* Left Sidebar: Friends List */}
                            <aside className="w-80 bg-white border-r border-slate-200 flex flex-col h-full shrink-0 hidden md:flex">
                                <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <input type="text" placeholder="Filter friends..." className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-brand-300 focus:ring-1 focus:ring-brand-300 transition-shadow" />
                                    </div>
                                </div>
                                
                                <div className="flex-1 overflow-y-auto py-2">
                                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-5 mb-2 mt-2">Active Friends</div>
                                    
                                    {friends.length === 0 ? (
                                        <p className="px-5 py-4 text-sm text-slate-500">No friends yet. Use the Find Friends tab to connect.</p>
                                    ) : (
                                        friends.map(f => (
                                            <div 
                                                key={f.id} 
                                                onClick={() => setSelectedFriend(f.friend)}
                                                className={`mx-2 px-3 py-2.5 rounded-xl flex items-center gap-3 cursor-pointer transition-colors group ${selectedFriend?.id === f.friend.id ? 'bg-brand-50 border border-brand-100' : 'hover:bg-slate-50 border border-transparent'}`}
                                            >
                                                <div className="relative">
                                                    <div className="w-10 h-10 rounded-full overflow-hidden">
                                                        {renderAvatar(f.friend)}
                                                    </div>
                                                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></div>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className={`text-sm font-semibold truncate ${selectedFriend?.id === f.friend.id ? 'text-brand-900' : 'text-slate-900'}`}>
                                                        {f.friend.first_name ? `${f.friend.first_name} ${f.friend.last_name || ''}` : f.friend.username}
                                                    </h4>
                                                    <p className={`text-xs truncate ${selectedFriend?.id === f.friend.id ? 'text-brand-600' : 'text-slate-500'}`}>
                                                        @{f.friend.username}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </aside>

                            {/* Right Main Content: Activity Feed */}
                            <div className="flex-1 flex flex-col h-full bg-slate-50 relative bg-grid-pattern">
                                {selectedFriend ? (
                                    <>
                                        <div className="h-16 px-6 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between shrink-0 sticky top-0 z-10">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full overflow-hidden">
                                                    {renderAvatar(selectedFriend)}
                                                </div>
                                                <div>
                                                    <h3 className="font-display font-bold text-slate-900 text-sm leading-tight">
                                                        {selectedFriend.first_name ? `${selectedFriend.first_name} ${selectedFriend.last_name || ''}` : selectedFriend.username}
                                                    </h3>
                                                    <span className="text-xs text-slate-500 font-medium">Content Sharing Space</span>
                                                </div>
                                            </div>
                                            <button className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors">
                                                <MoreVertical className="w-4 h-4" />
                                            </button>
                                        </div>

                                        <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col justify-end">
                                            {/* Dummy feed data for now until DB migration is done */}
                                            <div className="flex justify-center">
                                                <div className="bg-white border border-slate-200 px-3 py-1 rounded-full text-xs font-medium text-slate-400 shadow-sm">
                                                    No recent activity
                                                </div>
                                            </div>
                                            
                                            <div className="h-4 w-full"></div>
                                        </div>

                                        <div className="p-5 bg-white border-t border-slate-200 shrink-0">
                                            <div className="flex items-center justify-between mb-3 px-1">
                                                <span className="text-sm font-medium text-slate-600">Share content with {selectedFriend.first_name || selectedFriend.username}</span>
                                            </div>
                                            <div className="flex gap-3">
                                                <button className="flex-1 bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 text-slate-700 h-12 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-sm group">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-white flex items-center justify-center transition-colors">
                                                        <Video className="w-4 h-4" />
                                                    </div>
                                                    Share Video
                                                </button>
                                                <button className="flex-1 bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 text-slate-700 h-12 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-sm group">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-white flex items-center justify-center transition-colors">
                                                        <Layers className="w-4 h-4" />
                                                    </div>
                                                    Share Playlist
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex-1 flex items-center justify-center">
                                        <p className="text-slate-400 font-medium">Select a friend to view shared activity</p>
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    {/* VIEW: FIND FRIENDS */}
                    {activeTab === 'find' && (
                        <div className="w-full h-full overflow-y-auto bg-grid-pattern">
                            <div className="max-w-2xl mx-auto px-6 py-12">
                                <div className="text-center mb-8">
                                    <h2 className="font-display text-3xl font-bold text-slate-900 mb-2">Find Friends</h2>
                                    <p className="text-slate-600">Search for classmates or learning partners by username.</p>
                                </div>

                                <div className="relative mb-10 shadow-sm rounded-xl">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <input 
                                        type="text" 
                                        placeholder="e.g. coding_ninja" 
                                        value={searchQuery}
                                        onChange={(e) => handleSearch(e.target.value)}
                                        className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all text-lg"
                                    />
                                </div>

                                {isSearching ? (
                                    <div className="flex items-center justify-center gap-2 text-slate-400 py-8">
                                        <Loader2 className="w-5 h-5 animate-spin" /> Searching...
                                    </div>
                                ) : searchQuery.trim().length > 0 ? (
                                    <>
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 px-1">Search Results</div>
                                        <div className="space-y-3">
                                            {searchResults.length > 0 ? (
                                                searchResults.map(profile => (
                                                    <div key={profile.id} className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm flex items-center justify-between hover:shadow-md hover:border-slate-300 transition-all">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-100">
                                                                {renderAvatar(profile)}
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-slate-900">{profile.first_name ? `${profile.first_name} ${profile.last_name || ''}` : profile.username}</h4>
                                                                <p className="text-sm text-slate-500">@{profile.username}</p>
                                                            </div>
                                                        </div>
                                                        <button 
                                                            onClick={() => sendRequest(profile.id, profile.username)}
                                                            className="bg-brand-50 text-brand-600 hover:bg-brand-600 hover:text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors shadow-sm"
                                                        >
                                                            Add Friend
                                                        </button>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-slate-500 p-4 text-center border border-dashed border-slate-200 rounded-xl bg-white/50">
                                                    No users found for "{searchQuery}". Make sure the username is correct.
                                                </div>
                                            )}
                                        </div>
                                    </>
                                ) : null}
                            </div>
                        </div>
                    )}

                    {/* VIEW: REQUESTS */}
                    {activeTab === 'requests' && (
                        <div className="w-full h-full overflow-y-auto bg-grid-pattern">
                            <div className="max-w-2xl mx-auto px-6 py-12">
                                <div className="flex items-center justify-between mb-8">
                                    <div>
                                        <h2 className="font-display text-3xl font-bold text-slate-900 mb-1">Friend Requests</h2>
                                        <p className="text-slate-600">Review and manage incoming requests.</p>
                                    </div>
                                    <div className="bg-brand-100 text-brand-700 px-3 py-1 rounded-full text-sm font-bold shadow-sm">
                                        {pendingRequests.length} Pending
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {pendingRequests.length === 0 ? (
                                        <div className="text-slate-500 p-8 text-center border border-dashed border-slate-200 rounded-2xl bg-white/50">
                                            No pending friend requests at the moment.
                                        </div>
                                    ) : (
                                        pendingRequests.map(req => (
                                            <div key={req.id} className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-sm">
                                                            {renderAvatar(req.sender)}
                                                        </div>
                                                        <div>
                                                            <h4 className="font-bold text-slate-900 text-lg">{req.sender.first_name ? `${req.sender.first_name} ${req.sender.last_name || ''}` : req.sender.username}</h4>
                                                            <p className="text-sm text-slate-500">@{req.sender.username}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 w-full sm:w-auto">
                                                        <button 
                                                            onClick={() => handleRequest(req.id, req.sender.id, 'reject')}
                                                            className="flex-1 sm:flex-none bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm"
                                                        >
                                                            Reject
                                                        </button>
                                                        <button 
                                                            onClick={() => handleRequest(req.id, req.sender.id, 'accept')}
                                                            className="flex-1 sm:flex-none bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-slate-900/20"
                                                        >
                                                            Accept
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
}
