import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { 
    Search, UserPlus, Users, MoreVertical, Play, Plus, 
    Layers, Copy, Video, Check, X, Loader2, ArrowLeft, 
    Clock, UserMinus, Sparkles, BookOpen, LogOut, 
    Trash2, Key, Info, RefreshCw, FolderPlus, MessageSquare, Send
} from 'lucide-react';
import toast from 'react-hot-toast';
import ShareToFriendModal from '../components/ShareToFriendModal';
import ShareToGroupModal from '../components/ShareToGroupModal';
import ConfirmModal from '../components/ConfirmModal';
import Button from '../components/ui/Button';

export default function FriendsDash() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('friends'); // friends, groups, find, requests
    
    // Friends List State
    const [friends, setFriends] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [selectedFriend, setSelectedFriend] = useState(null);
    const [friendsFilter, setFriendsFilter] = useState('');
    
    // Activity & Chat Feed State (Friends)
    const [activityFeed, setActivityFeed] = useState([]);
    const [isLoadingFeed, setIsLoadingFeed] = useState(false);
    const [friendInputText, setFriendInputText] = useState('');
    const [isSendingFriendMsg, setIsSendingFriendMsg] = useState(false);
    const feedBottomRef = useRef(null);

    // Share Modal State (Friends)
    const [showShareModal, setShowShareModal] = useState(false);
    const [shareModalType, setShareModalType] = useState('videos');

    // Friend Options Menu & Confirm Modal
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [showUnfriendModal, setShowUnfriendModal] = useState(false);

    // Search (Find Friends)
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    
    // Data Loading
    const [isLoading, setIsLoading] = useState(true);

    // =========================================================================
    // Study Groups State
    // =========================================================================
    const [studyGroups, setStudyGroups] = useState([]);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [selectedGroupTab, setSelectedGroupTab] = useState('chat'); // 'chat' | 'videos' | 'playlists' | 'members'
    const [groupVideos, setGroupVideos] = useState([]);
    const [groupPlaylists, setGroupPlaylists] = useState([]);
    const [groupMembers, setGroupMembers] = useState([]);
    const [groupChatMessages, setGroupChatMessages] = useState([]);
    const [groupInputText, setGroupInputText] = useState('');
    const [isSendingGroupMsg, setIsSendingGroupMsg] = useState(false);
    const groupFeedBottomRef = useRef(null);

    const [isLoadingGroups, setIsLoadingGroups] = useState(false);
    const [isLoadingGroupDetails, setIsLoadingGroupDetails] = useState(false);
    const [groupFilter, setGroupFilter] = useState('');
    const [groupsError, setGroupsError] = useState(null);

    // Group Share Modal
    const [showShareGroupModal, setShowShareGroupModal] = useState(false);
    const [groupShareModalType, setGroupShareModalType] = useState('videos');

    // Group Modals & Dropdown
    const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [newGroupDesc, setNewGroupDesc] = useState('');
    const [isCreatingGroup, setIsCreatingGroup] = useState(false);

    const [showJoinGroupModal, setShowJoinGroupModal] = useState(false);
    const [inviteCodeInput, setInviteCodeInput] = useState('');
    const [isJoiningGroup, setIsJoiningGroup] = useState(false);

    const [isGroupMenuOpen, setIsGroupMenuOpen] = useState(false);

    const [showLeaveGroupModal, setShowLeaveGroupModal] = useState(false);
    const [showDeleteGroupModal, setShowDeleteGroupModal] = useState(false);
    const [videoToRemove, setVideoToRemove] = useState(null);
    const [playlistToRemove, setPlaylistToRemove] = useState(null);
    const [memberToRemove, setMemberToRemove] = useState(null);

    // Initial Fetch for Friends & Groups
    useEffect(() => {
        if (user?.id) {
            fetchSocialData();
            fetchStudyGroups();
        }
    }, [user?.id]);

    // Active Friend Activity Feed
    const selectedFriendRef = useRef(selectedFriend);
    const selectedGroupRef = useRef(selectedGroup);

    useEffect(() => {
        selectedFriendRef.current = selectedFriend;
    }, [selectedFriend]);

    useEffect(() => {
        selectedGroupRef.current = selectedGroup;
    }, [selectedGroup]);

    useEffect(() => {
        if (selectedFriend?.id) {
            fetchActivityFeed(selectedFriend.id);
        } else {
            setActivityFeed([]);
        }
    }, [selectedFriend?.id]);

    // Active Study Group Details
    useEffect(() => {
        if (selectedGroup?.id) {
            fetchGroupDetails(selectedGroup.id);
        } else {
            setGroupVideos([]);
            setGroupPlaylists([]);
            setGroupMembers([]);
            setGroupChatMessages([]);
        }
    }, [selectedGroup?.id]);

    // Close menus when clicking outside
    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (isMenuOpen && !e.target.closest('.friend-menu-container')) {
                setIsMenuOpen(false);
            }
            if (isGroupMenuOpen && !e.target.closest('.group-menu-container')) {
                setIsGroupMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [isMenuOpen, isGroupMenuOpen]);

    // Persistent Realtime listener for chat messages
    useEffect(() => {
        if (!user?.id) return;

        const channelName = `ukut_chat_sync_${user.id}`;
        const channel = supabase
            .channel(channelName)
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'chat_messages' },
                async (payload) => {
                    const newRow = payload.new;
                    if (!newRow) return;

                    const curFriend = selectedFriendRef.current;
                    const curGroup = selectedGroupRef.current;

                    // 1. Friend chat check
                    if (
                        curFriend?.id &&
                        !newRow.group_id &&
                        ((newRow.sender_id === curFriend.id && newRow.receiver_id === user.id) ||
                         (newRow.sender_id === user.id && newRow.receiver_id === curFriend.id))
                    ) {
                        setActivityFeed(prev => {
                            if (prev.some(m => m.id === newRow.id)) return prev;
                            const tempIdx = prev.findIndex(m => 
                                m.id?.toString().startsWith('temp-') && 
                                m.sender_id === newRow.sender_id && 
                                m.message === newRow.message
                            );
                            if (tempIdx !== -1) {
                                const copy = [...prev];
                                copy[tempIdx] = { ...newRow, feedType: 'chat' };
                                return copy;
                            }
                            return [...prev, { ...newRow, feedType: 'chat' }];
                        });
                        setTimeout(() => feedBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
                    }

                    // 2. Group chat check
                    if (curGroup?.id && newRow.group_id === curGroup.id) {
                        let senderObj = null;
                        if (newRow.sender_id === user.id) {
                            senderObj = {
                                id: user.id,
                                username: user.user_metadata?.username || 'You',
                                first_name: user.user_metadata?.first_name || '',
                                last_name: user.user_metadata?.last_name || '',
                                avatar_url: user.user_metadata?.avatar_url || null
                            };
                        } else {
                            const { data: p } = await supabase
                                .from('profiles')
                                .select('id, username, first_name, last_name, avatar_url')
                                .eq('id', newRow.sender_id)
                                .single();
                            senderObj = p;
                        }

                        setGroupChatMessages(prev => {
                            if (prev.some(m => m.id === newRow.id)) return prev;
                            const tempIdx = prev.findIndex(m => 
                                m.id?.toString().startsWith('temp-') && 
                                m.sender_id === newRow.sender_id && 
                                m.message === newRow.message
                            );
                            if (tempIdx !== -1) {
                                const copy = [...prev];
                                copy[tempIdx] = { ...newRow, sender: senderObj };
                                return copy;
                            }
                            return [...prev, { ...newRow, sender: senderObj }];
                        });
                        setTimeout(() => groupFeedBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user?.id]);

    // Background polling fallback (guarantees live chat sync without requiring page reload)
    useEffect(() => {
        if (!user?.id) return;

        const interval = setInterval(async () => {
            if (typeof document !== 'undefined' && document.hidden) return;

            const curFriend = selectedFriendRef.current;
            const curGroup = selectedGroupRef.current;

            // Poll active friend chat
            if (curFriend?.id) {
                try {
                    const { data: newMsgs, error } = await supabase
                        .from('chat_messages')
                        .select('id, created_at, message, sender_id, receiver_id')
                        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${curFriend.id}),and(sender_id.eq.${curFriend.id},receiver_id.eq.${user.id})`)
                        .is('group_id', null)
                        .order('created_at', { ascending: false })
                        .limit(25);

                    if (!error && newMsgs && newMsgs.length > 0) {
                        setActivityFeed(prev => {
                            const existingIds = new Set(prev.map(m => m.id));
                            const missing = newMsgs.filter(m => !existingIds.has(m.id));
                            if (missing.length === 0) return prev;

                            const incoming = missing.map(m => ({ ...m, feedType: 'chat' }));
                            const merged = [...prev, ...incoming].sort(
                                (a, b) => new Date(a.created_at) - new Date(b.created_at)
                            );
                            setTimeout(() => feedBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
                            return merged;
                        });
                    }
                } catch {
                    // Ignore background polling errors
                }
            }

            // Poll active group chat
            if (curGroup?.id) {
                try {
                    const { data: newGroupMsgs, error } = await supabase
                        .from('chat_messages')
                        .select(`
                            id,
                            created_at,
                            message,
                            sender_id,
                            sender:sender_id (id, username, first_name, last_name, avatar_url)
                        `)
                        .eq('group_id', curGroup.id)
                        .order('created_at', { ascending: false })
                        .limit(25);

                    if (!error && newGroupMsgs && newGroupMsgs.length > 0) {
                        setGroupChatMessages(prev => {
                            const existingIds = new Set(prev.map(m => m.id));
                            const missing = newGroupMsgs.filter(m => !existingIds.has(m.id));
                            if (missing.length === 0) return prev;

                            const merged = [...prev, ...missing].sort(
                                (a, b) => new Date(a.created_at) - new Date(b.created_at)
                            );
                            setTimeout(() => groupFeedBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
                            return merged;
                        });
                    }
                } catch {
                    // Ignore background polling errors
                }
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [user?.id]);

    // =========================================================================
    // Friends Handlers
    // =========================================================================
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

    const fetchActivityFeed = async (friendId) => {
        if (!user?.id || !friendId) return;
        setIsLoadingFeed(true);
        try {
            const [activityRes, chatRes, myVideosRes] = await Promise.all([
                supabase
                    .from('activity_feed')
                    .select(`
                        id,
                        created_at,
                        entity_type,
                        message,
                        sender_id,
                        receiver_id,
                        video_id,
                        playlist_id,
                        video:video_id(id, title, url, source, duration_seconds),
                        playlist:playlist_id(id, title, description)
                    `)
                    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`)
                    .order('created_at', { ascending: true }),
                supabase
                    .from('chat_messages')
                    .select(`
                        id,
                        created_at,
                        message,
                        sender_id,
                        receiver_id
                    `)
                    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`)
                    .is('group_id', null)
                    .order('created_at', { ascending: true }),
                supabase
                    .from('videos')
                    .select('id, title, url, source, duration_seconds')
                    .eq('user_id', user.id)
            ]);

            const rawActivities = (activityRes.data || []).map(a => {
                let vid = a.video;
                if (!vid && a.entity_type === 'video' && a.video_id) {
                    vid = (myVideosRes.data || []).find(mv => mv.id === a.video_id);
                }
                return {
                    ...a,
                    video: vid,
                    feedType: 'activity'
                };
            });

            let rawChats = [];
            if (!chatRes.error && chatRes.data) {
                rawChats = chatRes.data.map(c => ({
                    ...c,
                    feedType: 'chat'
                }));
            }

            const merged = [...rawActivities, ...rawChats].sort(
                (a, b) => new Date(a.created_at) - new Date(b.created_at)
            );

            setActivityFeed(merged);
            
            setTimeout(() => {
                feedBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } catch (err) {
            console.error('Error fetching activity feed:', err.message);
        } finally {
            setIsLoadingFeed(false);
        }
    };

    const handleSendFriendMessage = async (e) => {
        e?.preventDefault();
        if (!friendInputText.trim() || !selectedFriend?.id || !user?.id) return;

        const text = friendInputText.trim();
        setFriendInputText('');
        setIsSendingFriendMsg(true);

        const tempId = 'temp-' + Date.now();
        const optimisticMsg = {
            id: tempId,
            created_at: new Date().toISOString(),
            message: text,
            sender_id: user.id,
            receiver_id: selectedFriend.id,
            feedType: 'chat'
        };
        setActivityFeed(prev => [...prev, optimisticMsg]);
        setTimeout(() => {
            feedBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);

        try {
            const { data, error } = await supabase
                .from('chat_messages')
                .insert([
                    {
                        sender_id: user.id,
                        receiver_id: selectedFriend.id,
                        message: text
                    }
                ])
                .select()
                .single();

            if (error) {
                if (error.code === '42P01' || error.message?.includes('does not exist')) {
                    toast.error('Table chat_messages not found. Run chat_messages.sql in Supabase.');
                    setActivityFeed(prev => prev.filter(m => m.id !== tempId));
                    return;
                }
                throw error;
            }

            if (data) {
                setActivityFeed(prev => {
                    const hasRealtime = prev.some(m => m.id === data.id);
                    if (hasRealtime) {
                        return prev.filter(m => m.id !== tempId);
                    }
                    return prev.map(m => m.id === tempId ? { ...data, feedType: 'chat' } : m);
                });
            }
        } catch (err) {
            console.error('Error sending friend message:', err.message);
            toast.error('Failed to send message');
            setActivityFeed(prev => prev.filter(m => m.id !== tempId));
        } finally {
            setIsSendingFriendMsg(false);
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

    const handleUnfriend = async () => {
        if (!selectedFriend || !user) return;
        try {
            const { error } = await supabase
                .from('friends')
                .delete()
                .or(`and(user_id.eq.${user.id},friend_id.eq.${selectedFriend.id}),and(user_id.eq.${selectedFriend.id},friend_id.eq.${user.id})`);

            if (error) throw error;

            toast.success(`Removed @${selectedFriend.username} from friends`);
            setSelectedFriend(null);
            fetchSocialData();
        } catch (err) {
            console.error('Error removing friend:', err.message);
            toast.error('Failed to remove friend');
        }
    };

    const handleCopyProfileLink = () => {
        if (!selectedFriend) return;
        const link = `${window.location.origin}/dashboard/friends`;
        navigator.clipboard.writeText(link);
        toast.success(`Copied profile link for @${selectedFriend.username}`);
        setIsMenuOpen(false);
    };

    // =========================================================================
    // Study Groups Handlers
    // =========================================================================
    const fetchStudyGroups = async () => {
        if (!user?.id) return;
        setIsLoadingGroups(true);
        setGroupsError(null);
        try {
            const { data, error } = await supabase
                .from('study_group_members')
                .select(`
                    id,
                    role,
                    joined_at,
                    group:group_id (
                        id,
                        name,
                        description,
                        created_by,
                        invite_code,
                        created_at,
                        creator:created_by (id, username, first_name, last_name, avatar_url)
                    )
                `)
                .eq('user_id', user.id)
                .order('joined_at', { ascending: false });

            if (error) {
                if (error.message?.includes('recursion') || error.code === '42P17') {
                    setGroupsError('recursion');
                } else {
                    throw error;
                }
                return;
            }

            const valid = (data || []).filter(item => item.group != null);
            setStudyGroups(valid);

            if (valid.length > 0) {
                setSelectedGroup(prev => {
                    if (!prev) return valid[0].group;
                    const found = valid.find(g => g.group.id === prev.id);
                    return found ? found.group : valid[0].group;
                });
            } else {
                setSelectedGroup(null);
            }
        } catch (err) {
            console.error('Error fetching study groups:', err.message);
            toast.error('Failed to load study groups');
        } finally {
            setIsLoadingGroups(false);
        }
    };

    const fetchGroupDetails = async (groupId) => {
        if (!groupId) return;
        setIsLoadingGroupDetails(true);
        try {
            const [membersRes, playlistsRes, videosRes, chatRes] = await Promise.all([
                supabase
                    .from('study_group_members')
                    .select(`
                        id,
                        role,
                        joined_at,
                        user:user_id (id, username, first_name, last_name, avatar_url)
                    `)
                    .eq('group_id', groupId)
                    .order('joined_at', { ascending: true }),
                supabase
                    .from('study_group_playlists')
                    .select(`
                        id,
                        added_at,
                        shared_by,
                        sharer:shared_by (id, username, first_name, last_name, avatar_url),
                        playlist:playlist_id (
                            id,
                            title,
                            description,
                            created_at,
                            playlist_videos (id)
                        )
                    `)
                    .eq('group_id', groupId)
                    .order('added_at', { ascending: false }),
                supabase
                    .from('study_group_videos')
                    .select(`
                        id,
                        added_at,
                        shared_by,
                        sharer:shared_by (id, username, first_name, last_name, avatar_url),
                        video:video_id (
                            id,
                            title,
                            url,
                            source,
                            duration_seconds
                        )
                    `)
                    .eq('group_id', groupId)
                    .order('added_at', { ascending: false }),
                supabase
                    .from('chat_messages')
                    .select(`
                        id,
                        created_at,
                        message,
                        sender_id,
                        sender:sender_id (id, username, first_name, last_name, avatar_url)
                    `)
                    .eq('group_id', groupId)
                    .order('created_at', { ascending: true })
            ]);

            if (membersRes.error && !membersRes.error.message?.includes('recursion')) {
                throw membersRes.error;
            }
            if (playlistsRes.error && !playlistsRes.error.message?.includes('recursion')) {
                throw playlistsRes.error;
            }

            const validMembers = membersRes.data || [];
            const validPlaylists = (playlistsRes.data || []).filter(p => p.playlist != null);
            const validVideos = (videosRes.data || []).filter(v => v.video != null);

            setGroupMembers(validMembers);
            setGroupPlaylists(validPlaylists);
            setGroupVideos(validVideos);

            // Construct unified Discussion Stream with text chat, shared videos, and shared syllabi
            const videoFeedItems = validVideos.map(v => ({
                id: `sgv-${v.id}`,
                created_at: v.added_at,
                feedType: 'video',
                sender_id: v.shared_by,
                sender: v.sharer,
                video: v.video
            }));

            const playlistFeedItems = validPlaylists.map(p => ({
                id: `sgp-${p.id}`,
                created_at: p.added_at,
                feedType: 'playlist',
                sender_id: p.shared_by,
                sender: p.sharer,
                playlist: p.playlist
            }));

            const rawChatItems = (chatRes.data || []).map(c => ({
                ...c,
                feedType: 'chat'
            }));

            const mergedGroupDiscussion = [...videoFeedItems, ...playlistFeedItems, ...rawChatItems].sort(
                (a, b) => new Date(a.created_at) - new Date(b.created_at)
            );

            setGroupChatMessages(mergedGroupDiscussion);
            setTimeout(() => {
                groupFeedBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } catch (err) {
            console.error('Error fetching group details:', err.message);
        } finally {
            setIsLoadingGroupDetails(false);
        }
    };

    const handleSendGroupMessage = async (e) => {
        e?.preventDefault();
        if (!groupInputText.trim() || !selectedGroup?.id || !user?.id) return;

        const text = groupInputText.trim();
        setGroupInputText('');
        setIsSendingGroupMsg(true);

        const tempId = 'temp-' + Date.now();
        const optimisticMsg = {
            id: tempId,
            created_at: new Date().toISOString(),
            message: text,
            sender_id: user.id,
            sender: {
                id: user.id,
                username: user.user_metadata?.username || 'You',
                first_name: user.user_metadata?.first_name || '',
                avatar_url: user.user_metadata?.avatar_url || null
            }
        };
        setGroupChatMessages(prev => [...prev, optimisticMsg]);
        setTimeout(() => {
            groupFeedBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);

        try {
            const { data, error } = await supabase
                .from('chat_messages')
                .insert([
                    {
                        sender_id: user.id,
                        group_id: selectedGroup.id,
                        message: text
                    }
                ])
                .select(`
                    id,
                    created_at,
                    message,
                    sender_id,
                    sender:sender_id (id, username, first_name, last_name, avatar_url)
                `)
                .single();

            if (error) {
                if (error.code === '42P01' || error.message?.includes('does not exist')) {
                    toast.error('Table chat_messages not found. Run chat_messages.sql in Supabase.');
                    setGroupChatMessages(prev => prev.filter(m => m.id !== tempId));
                    return;
                }
                throw error;
            }

            if (data) {
                setGroupChatMessages(prev => {
                    const hasRealtime = prev.some(m => m.id === data.id);
                    if (hasRealtime) {
                        return prev.filter(m => m.id !== tempId);
                    }
                    return prev.map(m => m.id === tempId ? data : m);
                });
            }
        } catch (err) {
            console.error('Error sending group message:', err.message);
            toast.error('Failed to send message');
            setGroupChatMessages(prev => prev.filter(m => m.id !== tempId));
        } finally {
            setIsSendingGroupMsg(false);
        }
    };

    const handleCreateGroup = async (e) => {
        e?.preventDefault();
        if (!newGroupName.trim()) {
            toast.error('Please enter a group name');
            return;
        }

        setIsCreatingGroup(true);
        try {
            const { data: groupData, error: groupErr } = await supabase
                .from('study_groups')
                .insert([
                    {
                        name: newGroupName.trim(),
                        description: newGroupDesc.trim() || null,
                        created_by: user.id
                    }
                ])
                .select(`
                    id,
                    name,
                    description,
                    created_by,
                    invite_code,
                    created_at,
                    creator:created_by (id, username, first_name, last_name, avatar_url)
                `)
                .single();

            if (groupErr) throw groupErr;

            const { error: memErr } = await supabase
                .from('study_group_members')
                .insert([
                    {
                        group_id: groupData.id,
                        user_id: user.id,
                        role: 'admin'
                    }
                ]);

            if (memErr) throw memErr;

            toast.success(`Group "${groupData.name}" created!`);
            setShowCreateGroupModal(false);
            setNewGroupName('');
            setNewGroupDesc('');
            setSelectedGroup(groupData);
            await fetchStudyGroups();
        } catch (err) {
            console.error('Error creating group:', err.message);
            toast.error(err.message || 'Failed to create group');
        } finally {
            setIsCreatingGroup(false);
        }
    };

    const handleJoinGroup = async (e) => {
        e?.preventDefault();
        const cleanCode = inviteCodeInput.trim().toLowerCase();
        if (!cleanCode) {
            toast.error('Please enter an invite code');
            return;
        }

        setIsJoiningGroup(true);
        try {
            const { data: groupData, error: groupErr } = await supabase
                .from('study_groups')
                .select(`
                    id,
                    name,
                    description,
                    created_by,
                    invite_code,
                    created_at,
                    creator:created_by (id, username, first_name, last_name, avatar_url)
                `)
                .eq('invite_code', cleanCode)
                .maybeSingle();

            if (groupErr) throw groupErr;
            if (!groupData) {
                toast.error('No study group found with this code. Check with your classmate.');
                return;
            }

            const { data: existing, error: existErr } = await supabase
                .from('study_group_members')
                .select('id')
                .eq('group_id', groupData.id)
                .eq('user_id', user.id)
                .maybeSingle();

            if (existErr) throw existErr;

            if (existing) {
                toast('You are already a member of this group!', { icon: '👋' });
                setSelectedGroup(groupData);
                setShowJoinGroupModal(false);
                setInviteCodeInput('');
                return;
            }

            const { error: joinErr } = await supabase
                .from('study_group_members')
                .insert([
                    {
                        group_id: groupData.id,
                        user_id: user.id,
                        role: 'member'
                    }
                ]);

            if (joinErr) throw joinErr;

            toast.success(`Welcome to ${groupData.name}!`);
            setShowJoinGroupModal(false);
            setInviteCodeInput('');
            setSelectedGroup(groupData);
            await fetchStudyGroups();
        } catch (err) {
            console.error('Error joining group:', err.message);
            toast.error(err.message || 'Failed to join group');
        } finally {
            setIsJoiningGroup(false);
        }
    };

    const handleCopyInviteCode = (code) => {
        if (!code) return;
        navigator.clipboard.writeText(code);
        toast.success(`Invite code "${code}" copied to clipboard!`);
    };

    const handleLeaveGroup = async () => {
        if (!selectedGroup || !user) return;
        try {
            const { error } = await supabase
                .from('study_group_members')
                .delete()
                .eq('group_id', selectedGroup.id)
                .eq('user_id', user.id);

            if (error) throw error;

            toast.success(`Left ${selectedGroup.name}`);
            setShowLeaveGroupModal(false);
            setSelectedGroup(null);
            await fetchStudyGroups();
        } catch (err) {
            console.error('Error leaving group:', err.message);
            toast.error('Failed to leave group');
        }
    };

    const handleDeleteGroup = async () => {
        if (!selectedGroup || !user) return;
        try {
            const { error } = await supabase
                .from('study_groups')
                .delete()
                .eq('id', selectedGroup.id);

            if (error) throw error;

            toast.success(`Group "${selectedGroup.name}" deleted`);
            setShowDeleteGroupModal(false);
            setSelectedGroup(null);
            await fetchStudyGroups();
        } catch (err) {
            console.error('Error deleting group:', err.message);
            toast.error('Failed to delete group');
        }
    };

    const handleRemoveVideo = async () => {
        if (!videoToRemove) return;
        try {
            const { error } = await supabase
                .from('study_group_videos')
                .delete()
                .eq('id', videoToRemove.id);

            if (error) throw error;

            toast.success('Video removed from group');
            setVideoToRemove(null);
            if (selectedGroup?.id) {
                fetchGroupDetails(selectedGroup.id);
            }
        } catch (err) {
            console.error('Error removing video from group:', err.message);
            toast.error('Failed to remove video');
        }
    };

    const handleRemovePlaylist = async () => {
        if (!playlistToRemove) return;
        try {
            const { error } = await supabase
                .from('study_group_playlists')
                .delete()
                .eq('id', playlistToRemove.id);

            if (error) throw error;

            toast.success('Syllabus removed from group');
            setPlaylistToRemove(null);
            if (selectedGroup?.id) {
                fetchGroupDetails(selectedGroup.id);
            }
        } catch (err) {
            console.error('Error removing playlist from group:', err.message);
            toast.error('Failed to remove syllabus');
        }
    };

    const handleRemoveMember = async () => {
        if (!memberToRemove) return;
        try {
            const { error } = await supabase
                .from('study_group_members')
                .delete()
                .eq('id', memberToRemove.id);

            if (error) throw error;

            toast.success(`Removed @${memberToRemove.user?.username || 'member'} from group`);
            setMemberToRemove(null);
            if (selectedGroup?.id) {
                fetchGroupDetails(selectedGroup.id);
            }
        } catch (err) {
            console.error('Error removing member:', err.message);
            toast.error('Failed to remove member');
        }
    };

    const copyFixSql = () => {
        const sql = `-- Run this in Supabase SQL Editor:
DROP POLICY IF EXISTS "Members can view roster of their groups" ON public.study_group_members;
DROP POLICY IF EXISTS "Users can view groups they belong to" ON public.study_groups;
DROP POLICY IF EXISTS "Group members can view group playlists" ON public.study_group_playlists;
DROP POLICY IF EXISTS "Group members can share playlists" ON public.study_group_playlists;
DROP POLICY IF EXISTS "study_groups_select" ON public.study_groups;
DROP POLICY IF EXISTS "study_group_members_select" ON public.study_group_members;
DROP POLICY IF EXISTS "study_group_playlists_select" ON public.study_group_playlists;

CREATE POLICY "study_groups_select" ON public.study_groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "study_group_members_select" ON public.study_group_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "study_group_playlists_select" ON public.study_group_playlists FOR SELECT TO authenticated USING (true);
CREATE POLICY "Group members can share playlists" ON public.study_group_playlists FOR INSERT TO authenticated WITH CHECK (auth.uid() = shared_by);`;
        navigator.clipboard.writeText(sql);
        toast.success('SQL fix script copied to clipboard!');
    };

    // Helper Functions
    const extractYoutubeId = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const formatTimestamp = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        const now = new Date();
        const diffMs = now - d;
        const diffSecs = Math.floor(diffMs / 1000);
        const diffMins = Math.floor(diffSecs / 60);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffSecs < 60) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    };

    const formatDuration = (seconds) => {
        if (!seconds) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const renderAvatar = (profile) => {
        if (profile?.avatar_url) {
            return <img src={profile.avatar_url} alt={profile.username || 'User'} className="w-full h-full object-cover" />;
        }
        return (
            <div className="w-full h-full bg-ui-200 flex items-center justify-center font-display font-bold text-ui-600 text-sm">
                {(profile?.first_name?.charAt(0) || profile?.username?.charAt(0) || 'U').toUpperCase()}
            </div>
        );
    };

    const filteredFriends = friends.filter(f => {
        const query = friendsFilter.toLowerCase();
        const friend = f.friend;
        return (
            (friend?.username || '').toLowerCase().includes(query) ||
            (friend?.first_name || '').toLowerCase().includes(query) ||
            (friend?.last_name || '').toLowerCase().includes(query)
        );
    });

    const filteredStudyGroups = studyGroups.filter(item => {
        const query = groupFilter.toLowerCase();
        const g = item.group;
        return (
            (g?.name || '').toLowerCase().includes(query) ||
            (g?.description || '').toLowerCase().includes(query) ||
            (g?.invite_code || '').toLowerCase().includes(query)
        );
    });

    const currentMembership = studyGroups.find(g => g.group?.id === selectedGroup?.id);
    const isGroupAdmin = currentMembership?.role === 'admin' || selectedGroup?.created_by === user?.id;

    return (
        <Layout>
            <div className="flex-1 relative overflow-hidden bg-slate-50 h-[calc(100dvh-128px)] md:h-[calc(100vh-64px)] flex flex-col">
                
                {/* Header Sub-Nav */}
                <div className="bg-white border-b border-ui-200 shrink-0 relative z-20 px-3 sm:px-6 h-16 flex items-center justify-between shadow-xs">
                    <div className="flex bg-ui-100 p-1 rounded-xl shadow-inner border border-ui-200/60 overflow-x-auto hide-scrollbar max-w-full">
                        <button 
                            onClick={() => setActiveTab('friends')} 
                            className={`px-3 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer ${
                                activeTab === 'friends' 
                                    ? 'bg-white text-ui-900 shadow-sm' 
                                    : 'text-ui-600 hover:text-ui-900'
                            }`}
                        >
                            <Users className="w-4 h-4" /> My Friends ({friends.length})
                        </button>
                        <button 
                            onClick={() => setActiveTab('groups')} 
                            className={`px-3 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer ${
                                activeTab === 'groups' 
                                    ? 'bg-white text-ui-900 shadow-sm' 
                                    : 'text-ui-600 hover:text-ui-900'
                            }`}
                        >
                            <Layers className="w-4 h-4 text-brand-600" /> Study Groups ({studyGroups.length})
                        </button>
                        <button 
                            onClick={() => setActiveTab('find')} 
                            className={`px-3 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer ${
                                activeTab === 'find' 
                                    ? 'bg-white text-ui-900 shadow-sm' 
                                    : 'text-ui-600 hover:text-ui-900'
                            }`}
                        >
                            <Search className="w-4 h-4" /> Find Friends
                        </button>
                        <button 
                            onClick={() => setActiveTab('requests')} 
                            className={`px-3 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-200 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer ${
                                activeTab === 'requests' 
                                    ? 'bg-white text-ui-900 shadow-sm' 
                                    : 'text-ui-600 hover:text-ui-900'
                            }`}
                        >
                            <div className="relative">
                                <UserPlus className="w-4 h-4" />
                                {pendingRequests.length > 0 && (
                                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-brand-500 rounded-full border border-white"></div>
                                )}
                            </div>
                            Requests {pendingRequests.length > 0 && `(${pendingRequests.length})`}
                        </button>
                    </div>
                </div>

                <div className="flex-1 min-h-0 flex overflow-hidden w-full relative">
                    
                    {/* ================================================================= */}
                    {/* VIEW: MY FRIENDS */}
                    {/* ================================================================= */}
                    {activeTab === 'friends' && (
                        <>
                            {/* Left Sidebar: Friends List */}
                            <aside className={`w-full md:w-80 bg-white border-r border-ui-200 flex flex-col h-full shrink-0 ${
                                selectedFriend ? 'hidden md:flex' : 'flex'
                            }`}>
                                <div className="p-4 border-b border-ui-100 bg-ui-50/50">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ui-400" />
                                        <input 
                                            type="text" 
                                            placeholder="Filter friends..." 
                                            value={friendsFilter}
                                            onChange={(e) => setFriendsFilter(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2 bg-white border border-ui-200 rounded-xl text-sm focus:outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand-100 transition-all placeholder:text-ui-400 text-ui-900" 
                                        />
                                    </div>
                                </div>
                                
                                <div className="flex-1 overflow-y-auto py-2">
                                    <div className="text-xs font-bold text-ui-400 uppercase tracking-wider px-5 mb-2 mt-2">
                                        Friends ({filteredFriends.length})
                                    </div>
                                    
                                    {isLoading ? (
                                        <div className="flex items-center justify-center py-12 gap-2 text-ui-400 text-sm">
                                            <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> Loading friends...
                                        </div>
                                    ) : friends.length === 0 ? (
                                        <div className="px-5 py-8 text-center text-sm text-ui-500">
                                            <Users className="w-8 h-8 text-ui-300 mx-auto mb-2" />
                                            <p className="font-semibold text-ui-700">No friends yet</p>
                                            <p className="text-xs text-ui-400 mt-1">Use the Find Friends tab to connect with peers.</p>
                                            <button 
                                                onClick={() => setActiveTab('find')} 
                                                className="mt-4 px-4 py-1.5 text-xs font-semibold bg-brand-50 text-brand-600 rounded-lg hover:bg-brand-100 transition-colors cursor-pointer"
                                            >
                                                Find Friends
                                            </button>
                                        </div>
                                    ) : filteredFriends.length === 0 ? (
                                        <p className="px-5 py-4 text-sm text-ui-500">No friends match "{friendsFilter}".</p>
                                    ) : (
                                        filteredFriends.map(f => (
                                            <div 
                                                key={f.id} 
                                                onClick={() => setSelectedFriend(f.friend)}
                                                className={`mx-2 px-3 py-2.5 rounded-xl flex items-center gap-3 cursor-pointer transition-all group ${
                                                    selectedFriend?.id === f.friend.id 
                                                        ? 'bg-brand-50 border border-brand-200 shadow-xs' 
                                                        : 'hover:bg-ui-50 border border-transparent'
                                                }`}
                                            >
                                                <div className="relative shrink-0">
                                                    <div className="w-10 h-10 rounded-full overflow-hidden border border-ui-200">
                                                        {renderAvatar(f.friend)}
                                                    </div>
                                                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></div>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className={`text-sm font-semibold truncate ${
                                                        selectedFriend?.id === f.friend.id ? 'text-brand-900 font-bold' : 'text-ui-900'
                                                    }`}>
                                                        {f.friend.first_name ? `${f.friend.first_name} ${f.friend.last_name || ''}` : f.friend.username}
                                                    </h4>
                                                    <p className={`text-xs truncate ${
                                                        selectedFriend?.id === f.friend.id ? 'text-brand-600 font-medium' : 'text-ui-500'
                                                    }`}>
                                                        @{f.friend.username}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </aside>

                            {/* Right Main Content: Activity & Chat Feed */}
                            <div className={`flex-1 flex flex-col h-full bg-slate-50 relative bg-grid-pattern ${
                                !selectedFriend ? 'hidden md:flex' : 'flex'
                            }`}>
                                {selectedFriend ? (
                                    <>
                                        {/* Friend Header */}
                                        <div className="h-16 px-6 bg-white/90 backdrop-blur-md border-b border-ui-200 flex items-center justify-between shrink-0 sticky top-0 z-10">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <button 
                                                    onClick={() => setSelectedFriend(null)}
                                                    className="md:hidden p-1.5 -ml-2 text-ui-500 hover:text-ui-900 rounded-lg hover:bg-ui-100 transition-colors"
                                                    title="Back to friends list"
                                                >
                                                    <ArrowLeft className="w-5 h-5" />
                                                </button>

                                                <div className="w-9 h-9 rounded-full overflow-hidden border border-ui-200 shrink-0">
                                                    {renderAvatar(selectedFriend)}
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="font-display font-bold text-ui-900 text-sm leading-tight truncate">
                                                        {selectedFriend.first_name ? `${selectedFriend.first_name} ${selectedFriend.last_name || ''}` : selectedFriend.username}
                                                    </h3>
                                                    <span className="text-xs text-ui-500 font-medium flex items-center gap-1.5">
                                                        <span>@{selectedFriend.username}</span>
                                                        <span className="text-ui-300">•</span>
                                                        <span className="text-brand-600">Shared Study Space</span>
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Header Actions Menu */}
                                            <div className="relative friend-menu-container">
                                                <button 
                                                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                                                    className="w-8 h-8 rounded-lg bg-ui-100 hover:bg-ui-200/80 flex items-center justify-center text-ui-600 hover:text-ui-900 transition-colors cursor-pointer"
                                                    title="Friend options"
                                                >
                                                    <MoreVertical className="w-4 h-4" />
                                                </button>

                                                {isMenuOpen && (
                                                    <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-ui-200 py-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
                                                        <button 
                                                            onClick={handleCopyProfileLink}
                                                            className="w-full text-left px-4 py-2 text-xs font-semibold text-ui-700 hover:bg-ui-50 flex items-center gap-2 cursor-pointer"
                                                        >
                                                            <Copy className="w-3.5 h-3.5 text-ui-400" /> Copy Profile Link
                                                        </button>
                                                        <div className="my-1 border-t border-ui-100"></div>
                                                        <button 
                                                            onClick={() => { setIsMenuOpen(false); setShowUnfriendModal(true); }}
                                                            className="w-full text-left px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                                                        >
                                                            <UserMinus className="w-3.5 h-3.5 text-red-500" /> Remove Friend
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Activity & Chat Messages Area */}
                                        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
                                            {isLoadingFeed ? (
                                                <div className="flex flex-col items-center justify-center py-20 gap-3 text-ui-400">
                                                    <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
                                                    <p className="text-xs font-medium">Loading conversation...</p>
                                                </div>
                                            ) : activityFeed.length === 0 ? (
                                                <div className="flex flex-col items-center justify-center py-20 px-4 text-center max-w-md mx-auto">
                                                    <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 mb-4 shadow-sm">
                                                        <Sparkles className="w-7 h-7" />
                                                    </div>
                                                    <h4 className="font-display font-bold text-ui-900 text-lg mb-1">
                                                        Start Learning Together
                                                    </h4>
                                                    <p className="text-ui-500 text-sm mb-6 leading-relaxed">
                                                        Send text messages or share lectures and playlists with <span className="font-semibold text-ui-700">@{selectedFriend.username}</span> to collaborate.
                                                    </p>
                                                    <div className="flex gap-3">
                                                        <Button 
                                                            variant="primary" 
                                                            size="sm"
                                                            onClick={() => { setShareModalType('videos'); setShowShareModal(true); }}
                                                            leftIcon={<Video className="w-4 h-4" />}
                                                        >
                                                            Share a Video
                                                        </Button>
                                                        <Button 
                                                            variant="secondary" 
                                                            size="sm"
                                                            onClick={() => { setShareModalType('playlists'); setShowShareModal(true); }}
                                                            leftIcon={<Layers className="w-4 h-4" />}
                                                        >
                                                            Share a Playlist
                                                        </Button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="flex justify-center my-2">
                                                        <div className="bg-white border border-ui-200 px-3 py-1 rounded-full text-[11px] font-semibold text-ui-500 shadow-xs uppercase tracking-wider">
                                                            Conversation & Shared Activity
                                                        </div>
                                                    </div>

                                                    {activityFeed.map((item) => {
                                                        const isMe = item.sender_id === user.id;

                                                        // If it's a direct chat text message
                                                        if (item.feedType === 'chat') {
                                                            return (
                                                                <div 
                                                                    key={item.id}
                                                                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                                                                >
                                                                    <div className="flex items-center gap-2 mb-1 px-1 text-[11px] text-ui-400">
                                                                        <span>{isMe ? 'You' : `@${selectedFriend.username}`}</span>
                                                                        <span>•</span>
                                                                        <span>{formatTimestamp(item.created_at)}</span>
                                                                    </div>
                                                                    <div className={`max-w-md px-4 py-2.5 rounded-2xl shadow-2xs text-sm leading-relaxed whitespace-pre-wrap break-words ${
                                                                        isMe 
                                                                            ? 'bg-brand-600 text-white rounded-tr-xs' 
                                                                            : 'bg-white border border-ui-200 text-ui-900 rounded-tl-xs'
                                                                    }`}>
                                                                        {item.message}
                                                                    </div>
                                                                </div>
                                                            );
                                                        }

                                                        // Otherwise it's a shared activity item (video or playlist)
                                                        return (
                                                            <div 
                                                                key={item.id}
                                                                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                                                            >
                                                                <div className="flex items-center gap-2 mb-1.5 px-1 text-xs text-ui-400">
                                                                    <span>{isMe ? 'You shared' : `@${selectedFriend.username} shared`}</span>
                                                                    <span>•</span>
                                                                    <span>{formatTimestamp(item.created_at)}</span>
                                                                </div>

                                                                <div className={`max-w-md w-full rounded-2xl p-4 shadow-xs border transition-all ${
                                                                    isMe 
                                                                        ? 'bg-brand-50/70 border-brand-200 text-ui-900 rounded-tr-xs' 
                                                                        : 'bg-white border-ui-200 text-ui-900 rounded-tl-xs'
                                                                }`}>
                                                                    {item.message && (
                                                                        <p className="text-sm text-ui-700 mb-3 whitespace-pre-wrap leading-relaxed">
                                                                            {item.message}
                                                                        </p>
                                                                    )}

                                                                    {item.entity_type === 'video' && (
                                                                        item.video ? (
                                                                            <div className="bg-white rounded-xl border border-ui-200 overflow-hidden shadow-2xs group">
                                                                                <div className="relative aspect-video bg-black/5 overflow-hidden">
                                                                                    {extractYoutubeId(item.video.url) ? (
                                                                                        <img 
                                                                                            src={`https://img.youtube.com/vi/${extractYoutubeId(item.video.url)}/mqdefault.jpg`} 
                                                                                            alt={item.video.title}
                                                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                                                        />
                                                                                    ) : (
                                                                                        <div className="w-full h-full flex items-center justify-center bg-ui-100 text-ui-400">
                                                                                            <Video className="w-8 h-8" />
                                                                                        </div>
                                                                                    )}
                                                                                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                                                        <div className="w-10 h-10 rounded-full bg-white/90 text-brand-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                                                                            <Play className="w-5 h-5 ml-0.5 fill-current" />
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                                <div className="p-3">
                                                                                    <h5 className="font-bold text-sm text-ui-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
                                                                                        {item.video.title}
                                                                                    </h5>
                                                                                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-ui-100 text-xs">
                                                                                        <span className="text-ui-500 capitalize">{item.video.source || 'YouTube'}</span>
                                                                                        <Link 
                                                                                            to={`/video/${item.video.id}`}
                                                                                            className="font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                                                                                        >
                                                                                            Watch Now <Play className="w-3 h-3 fill-current" />
                                                                                        </Link>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        ) : (
                                                                            <div className="bg-white rounded-xl border border-ui-200 p-3.5 shadow-2xs flex items-center gap-3">
                                                                                <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 shrink-0">
                                                                                    <Video className="w-5 h-5" />
                                                                                </div>
                                                                                <div className="min-w-0 flex-1">
                                                                                    <h5 className="font-bold text-xs text-ui-900 truncate">
                                                                                        Shared Video
                                                                                    </h5>
                                                                                    <p className="text-[11px] text-ui-500 mt-0.5">
                                                                                        Run friends_sharing_fix.sql in Supabase to sync video details
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                        )
                                                                    )}

                                                                    {item.entity_type === 'playlist' && (
                                                                        item.playlist ? (
                                                                            <div className="bg-white rounded-xl border border-ui-200 p-4 shadow-2xs group hover:border-ui-300 transition-colors">
                                                                                <div className="flex items-start gap-3">
                                                                                    <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 shrink-0">
                                                                                        <Layers className="w-5 h-5" />
                                                                                    </div>
                                                                                    <div className="min-w-0 flex-1">
                                                                                        <span className="text-[10px] font-bold text-brand-600 tracking-wider uppercase">Syllabus Playlist</span>
                                                                                        <h5 className="font-bold text-sm text-ui-900 truncate group-hover:text-brand-600 transition-colors">
                                                                                            {item.playlist.title}
                                                                                        </h5>
                                                                                        {item.playlist.description && (
                                                                                            <p className="text-xs text-ui-500 line-clamp-1 mt-0.5">
                                                                                                {item.playlist.description}
                                                                                            </p>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                                <div className="mt-3 pt-3 border-t border-ui-100 flex items-center justify-end">
                                                                                    <Link 
                                                                                        to={`/playlist/${item.playlist.id}`}
                                                                                        className="text-xs font-bold text-ui-900 hover:text-brand-600 flex items-center gap-1"
                                                                                    >
                                                                                        Open Playlist <ArrowLeft className="w-3 h-3 rotate-180" />
                                                                                    </Link>
                                                                                </div>
                                                                            </div>
                                                                        ) : (
                                                                            <div className="bg-white rounded-xl border border-ui-200 p-3.5 shadow-2xs flex items-center gap-3">
                                                                                <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 shrink-0">
                                                                                    <Layers className="w-5 h-5" />
                                                                                </div>
                                                                                <div className="min-w-0 flex-1">
                                                                                    <h5 className="font-bold text-xs text-ui-900 truncate">
                                                                                        Shared Syllabus Playlist
                                                                                    </h5>
                                                                                    <p className="text-[11px] text-ui-500 mt-0.5">
                                                                                        Run friends_sharing_fix.sql in Supabase to sync syllabus details
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                        )
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                    <div ref={feedBottomRef} className="h-2"></div>
                                                </>
                                            )}
                                        </div>

                                        {/* Bottom Messaging & Action Bar (Friends) */}
                                        <form onSubmit={handleSendFriendMessage} className="p-3 md:p-4 bg-white border-t border-ui-200 shrink-0 shadow-xs">
                                            <div className="flex items-center gap-2">
                                                {/* Attachment Shortcuts */}
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setShareModalType('videos'); setShowShareModal(true); }}
                                                        className="p-2 text-ui-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors cursor-pointer"
                                                        title="Share Video"
                                                    >
                                                        <Video className="w-5 h-5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setShareModalType('playlists'); setShowShareModal(true); }}
                                                        className="p-2 text-ui-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors cursor-pointer"
                                                        title="Share Playlist"
                                                    >
                                                        <Layers className="w-5 h-5" />
                                                    </button>
                                                </div>

                                                {/* Text Input */}
                                                <input
                                                    type="text"
                                                    placeholder={`Message @${selectedFriend.username}...`}
                                                    value={friendInputText}
                                                    onChange={(e) => setFriendInputText(e.target.value)}
                                                    className="flex-1 px-4 py-2.5 bg-ui-50 border border-ui-200 rounded-xl text-sm text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 transition-all shadow-2xs"
                                                />

                                                {/* Send Button */}
                                                <button
                                                    type="submit"
                                                    disabled={!friendInputText.trim() || isSendingFriendMsg}
                                                    className="w-10 h-10 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-all shadow-sm shadow-brand-500/20 shrink-0 cursor-pointer"
                                                    title="Send Message"
                                                >
                                                    {isSendingFriendMsg ? (
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <Send className="w-4 h-4 ml-0.5" />
                                                    )}
                                                </button>
                                            </div>
                                        </form>
                                    </>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                                        <Users className="w-12 h-12 text-ui-300 mb-3" />
                                        <h4 className="font-display font-bold text-ui-900 text-lg">Select a Friend</h4>
                                        <p className="text-sm text-ui-500 max-w-sm mt-1">
                                            Choose a friend from the left sidebar to start sharing videos and learning together.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    {/* ================================================================= */}
                    {/* VIEW: STUDY GROUPS */}
                    {/* ================================================================= */}
                    {activeTab === 'groups' && (
                        <>
                            {/* Left Sidebar: Study Groups List */}
                            <aside className={`w-full md:w-80 lg:w-96 bg-white border-r border-ui-200 flex flex-col h-full shrink-0 ${
                                selectedGroup ? 'hidden md:flex' : 'flex'
                            }`}>
                                <div className="p-4 border-b border-ui-100 bg-ui-50/50 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-display font-bold text-ui-900 text-sm flex items-center gap-2">
                                            <Users className="w-4 h-4 text-brand-600" />
                                            My Study Groups
                                            <span className="text-xs bg-ui-200/80 px-2 py-0.5 rounded-full text-ui-700 font-semibold">
                                                {studyGroups.length}
                                            </span>
                                        </h3>
                                    </div>

                                    {/* Action Buttons: Create & Join */}
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            onClick={() => setShowCreateGroupModal(true)}
                                            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer"
                                        >
                                            <Plus className="w-3.5 h-3.5" /> Create Group
                                        </button>
                                        <button
                                            onClick={() => setShowJoinGroupModal(true)}
                                            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-ui-200 hover:bg-ui-50 text-ui-700 rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer"
                                        >
                                            <Key className="w-3.5 h-3.5 text-brand-600" /> Join Code
                                        </button>
                                    </div>

                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ui-400" />
                                        <input 
                                            type="text" 
                                            placeholder="Search your groups..." 
                                            value={groupFilter}
                                            onChange={(e) => setGroupFilter(e.target.value)}
                                            className="w-full pl-9 pr-3 py-2 bg-white border border-ui-200 rounded-xl text-sm focus:outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand-100 transition-all placeholder:text-ui-400 text-ui-900" 
                                        />
                                    </div>
                                </div>

                                {/* Groups List Container */}
                                <div className="flex-1 overflow-y-auto py-2">
                                    {groupsError === 'recursion' ? (
                                        <div className="m-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 space-y-2">
                                            <div className="flex items-center gap-2 font-bold text-amber-900">
                                                <Info className="w-4 h-4 text-amber-600 shrink-0" />
                                                RLS Policy Setup Required
                                            </div>
                                            <p className="leading-relaxed">
                                                Supabase reported an RLS policy recursion. Run <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">study_groups_fix.sql</code> in your Supabase SQL editor.
                                            </p>
                                            <div className="pt-1 flex gap-2">
                                                <button
                                                    onClick={copyFixSql}
                                                    className="px-2.5 py-1.5 bg-amber-700 text-white rounded-lg text-xs font-semibold hover:bg-amber-800 transition-colors flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Copy className="w-3 h-3" /> Copy SQL
                                                </button>
                                                <button
                                                    onClick={fetchStudyGroups}
                                                    className="px-2.5 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-semibold hover:bg-amber-100/50 transition-colors flex items-center gap-1 cursor-pointer"
                                                >
                                                    <RefreshCw className="w-3 h-3" /> Refresh
                                                </button>
                                            </div>
                                        </div>
                                    ) : isLoadingGroups ? (
                                        <div className="flex items-center justify-center py-12 gap-2 text-ui-400 text-sm">
                                            <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> Loading study groups...
                                        </div>
                                    ) : studyGroups.length === 0 ? (
                                        <div className="px-5 py-10 text-center text-sm text-ui-500">
                                            <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 mx-auto mb-3">
                                                <Users className="w-6 h-6" />
                                            </div>
                                            <p className="font-bold text-ui-800 text-base">No study groups yet</p>
                                            <p className="text-xs text-ui-400 mt-1 max-w-xs mx-auto">
                                                Create a study group for your classmates or enter an invite code to join.
                                            </p>
                                            <div className="mt-4 flex flex-col gap-2 max-w-xs mx-auto">
                                                <button
                                                    onClick={() => setShowCreateGroupModal(true)}
                                                    className="w-full py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-colors cursor-pointer shadow-xs"
                                                >
                                                    Create Your First Group
                                                </button>
                                                <button
                                                    onClick={() => setShowJoinGroupModal(true)}
                                                    className="w-full py-2 bg-ui-100 text-ui-700 rounded-xl text-xs font-semibold hover:bg-ui-200 transition-colors cursor-pointer"
                                                >
                                                    Join with Invite Code
                                                </button>
                                            </div>
                                        </div>
                                    ) : filteredStudyGroups.length === 0 ? (
                                        <p className="px-5 py-4 text-sm text-ui-500">No groups match "{groupFilter}".</p>
                                    ) : (
                                        filteredStudyGroups.map(item => {
                                            const grp = item.group;
                                            const isSelected = selectedGroup?.id === grp.id;
                                            return (
                                                <div
                                                    key={item.id}
                                                    onClick={() => setSelectedGroup(grp)}
                                                    className={`mx-2 px-3.5 py-3 rounded-2xl cursor-pointer transition-all mb-1 border ${
                                                        isSelected
                                                            ? 'bg-brand-50/70 border-brand-300 shadow-xs ring-1 ring-brand-500/10'
                                                            : 'hover:bg-ui-50 border-transparent'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h4 className={`text-sm font-bold truncate ${
                                                            isSelected ? 'text-brand-900' : 'text-ui-900'
                                                        }`}>
                                                            {grp.name}
                                                        </h4>
                                                        <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md shrink-0 ${
                                                            item.role === 'admin'
                                                                ? 'bg-brand-100 text-brand-700 border border-brand-200/60'
                                                                : 'bg-ui-100 text-ui-600'
                                                        }`}>
                                                            {item.role === 'admin' ? 'Admin' : 'Member'}
                                                        </span>
                                                    </div>
                                                    {grp.description && (
                                                        <p className="text-xs text-ui-500 line-clamp-1 mt-1">
                                                            {grp.description}
                                                        </p>
                                                    )}
                                                    <div className="flex items-center gap-2 mt-2 text-[11px] text-ui-400">
                                                        <span>Code: <code className="font-mono text-ui-600 font-semibold">{grp.invite_code}</code></span>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </aside>

                            {/* Right Main Content: Group Details & Workspace */}
                            <div className={`flex-1 min-w-0 min-h-0 overflow-hidden flex flex-col h-full bg-slate-50 relative bg-grid-pattern ${
                                !selectedGroup ? 'hidden md:flex' : 'flex'
                            }`}>
                                {selectedGroup ? (
                                    <>
                                        {/* Group Header */}
                                        <div className="p-3 sm:p-5 md:px-8 bg-white/95 backdrop-blur-md border-b border-ui-200 shrink-0 sticky top-0 z-10 shadow-2xs">
                                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-4">
                                                <div className="flex items-center sm:items-start gap-2.5 sm:gap-3 min-w-0">
                                                    <button 
                                                        onClick={() => setSelectedGroup(null)}
                                                        className="md:hidden p-1.5 -ml-1 text-ui-500 hover:text-ui-900 rounded-lg hover:bg-ui-100 transition-colors shrink-0"
                                                        title="Back to groups"
                                                    >
                                                        <ArrowLeft className="w-5 h-5" />
                                                    </button>
                                                    
                                                    <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 items-center justify-center text-brand-600 shrink-0 shadow-2xs">
                                                        <Users className="w-6 h-6" />
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <h2 className="font-display text-lg sm:text-xl md:text-2xl font-extrabold text-ui-900 truncate">
                                                                {selectedGroup.name}
                                                            </h2>
                                                            <span className={`text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 rounded-full shrink-0 ${
                                                                isGroupAdmin 
                                                                    ? 'bg-brand-100 text-brand-700 border border-brand-200' 
                                                                    : 'bg-ui-100 text-ui-600'
                                                            }`}>
                                                                {isGroupAdmin ? 'Admin' : 'Member'}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-ui-500 mt-0.5 line-clamp-1 hidden sm:block">
                                                            {selectedGroup.description || 'Virtual study pod for collaborative learning'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Header Actions */}
                                                <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-2.5 flex-wrap shrink-0">
                                                    {/* Invite Code Capsule */}
                                                    <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-ui-100/90 hover:bg-ui-100 border border-ui-200 rounded-xl transition-all shadow-2xs">
                                                        <Key className="w-3.5 h-3.5 text-ui-400" />
                                                        <span className="text-xs font-mono font-bold text-ui-800 tracking-wider">
                                                            {selectedGroup.invite_code}
                                                        </span>
                                                        <button
                                                            onClick={() => handleCopyInviteCode(selectedGroup.invite_code)}
                                                            className="p-0.5 sm:p-1 hover:text-brand-600 text-ui-500 rounded transition-colors"
                                                            title="Copy invite code"
                                                        >
                                                            <Copy className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>

                                                    {/* Share Video Button */}
                                                    <button
                                                        onClick={() => { setGroupShareModalType('videos'); setShowShareGroupModal(true); }}
                                                        className="hidden sm:flex px-3.5 py-2 bg-white border border-ui-200 hover:border-brand-300 hover:bg-brand-50/50 text-ui-700 rounded-xl text-xs font-semibold transition-all items-center gap-1.5 shadow-2xs cursor-pointer group"
                                                    >
                                                        <Video className="w-3.5 h-3.5 text-ui-500 group-hover:text-brand-600 transition-colors" />
                                                        <span>Share Video</span>
                                                    </button>

                                                    {/* Share Playlist Button */}
                                                    <button
                                                        onClick={() => { setGroupShareModalType('playlists'); setShowShareGroupModal(true); }}
                                                        className="hidden sm:flex px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold transition-all items-center gap-1.5 shadow-xs shadow-brand-500/20 cursor-pointer"
                                                    >
                                                        <Layers className="w-3.5 h-3.5" />
                                                        <span>Share Playlist</span>
                                                    </button>

                                                    {/* Group Options Dropdown */}
                                                    <div className="relative group-menu-container">
                                                        <button
                                                            onClick={() => setIsGroupMenuOpen(!isGroupMenuOpen)}
                                                            className="p-2 text-ui-500 hover:text-ui-800 rounded-xl hover:bg-ui-100 border border-ui-200 transition-colors bg-white shadow-2xs cursor-pointer"
                                                        >
                                                            <MoreVertical className="w-4 h-4" />
                                                        </button>

                                                        {isGroupMenuOpen && (
                                                            <div className="absolute right-0 mt-2 w-48 bg-white border border-ui-200 rounded-2xl shadow-xl py-1.5 z-30">
                                                                <button
                                                                    onClick={() => {
                                                                        handleCopyInviteCode(selectedGroup.invite_code);
                                                                        setIsGroupMenuOpen(false);
                                                                    }}
                                                                    className="w-full px-4 py-2 text-left text-xs text-ui-700 hover:bg-ui-50 flex items-center gap-2 font-medium cursor-pointer"
                                                                >
                                                                    <Copy className="w-3.5 h-3.5 text-ui-500" /> Copy Invite Code
                                                                </button>
                                                                
                                                                {selectedGroup.created_by === user?.id ? (
                                                                    <button
                                                                        onClick={() => {
                                                                            setIsGroupMenuOpen(false);
                                                                            setShowDeleteGroupModal(true);
                                                                        }}
                                                                        className="w-full px-4 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium cursor-pointer"
                                                                    >
                                                                        <Trash2 className="w-3.5 h-3.5" /> Delete Group
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => {
                                                                            setIsGroupMenuOpen(false);
                                                                            setShowLeaveGroupModal(true);
                                                                        }}
                                                                        className="w-full px-4 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium cursor-pointer"
                                                                    >
                                                                        <LogOut className="w-3.5 h-3.5" /> Leave Group
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Subtabs: Discussion Chat, Videos, Syllabi & Members */}
                                            <div className="flex gap-4 mt-3 sm:mt-5 border-b border-ui-100 -mb-3 sm:-mb-5 overflow-x-auto hide-scrollbar">
                                                <button
                                                    onClick={() => setSelectedGroupTab('chat')}
                                                    className={`pb-2.5 sm:pb-3 text-xs md:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                                                        selectedGroupTab === 'chat'
                                                            ? 'border-brand-600 text-brand-600'
                                                            : 'border-transparent text-ui-500 hover:text-ui-800'
                                                    }`}
                                                >
                                                    <MessageSquare className="w-4 h-4" />
                                                    Discussion ({groupChatMessages.length})
                                                </button>
                                                <button
                                                    onClick={() => setSelectedGroupTab('videos')}
                                                    className={`pb-3 text-xs md:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                                                        selectedGroupTab === 'videos'
                                                            ? 'border-brand-600 text-brand-600'
                                                            : 'border-transparent text-ui-500 hover:text-ui-800'
                                                    }`}
                                                >
                                                    <Video className="w-4 h-4" />
                                                    Shared Videos ({groupVideos.length})
                                                </button>
                                                <button
                                                    onClick={() => setSelectedGroupTab('playlists')}
                                                    className={`pb-3 text-xs md:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                                                        selectedGroupTab === 'playlists'
                                                            ? 'border-brand-600 text-brand-600'
                                                            : 'border-transparent text-ui-500 hover:text-ui-800'
                                                    }`}
                                                >
                                                    <Layers className="w-4 h-4" />
                                                    Shared Syllabi ({groupPlaylists.length})
                                                </button>
                                                <button
                                                    onClick={() => setSelectedGroupTab('members')}
                                                    className={`pb-3 text-xs md:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                                                        selectedGroupTab === 'members'
                                                            ? 'border-brand-600 text-brand-600'
                                                            : 'border-transparent text-ui-500 hover:text-ui-800'
                                                    }`}
                                                >
                                                    <Users className="w-4 h-4" />
                                                    Members Roster ({groupMembers.length})
                                                </button>
                                            </div>
                                        </div>

                                        {/* Group Tab Content */}
                                        <div className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
                                            {isLoadingGroupDetails ? (
                                                <div className="flex-1 flex flex-col items-center justify-center text-ui-400 gap-2">
                                                    <Loader2 className="w-7 h-7 animate-spin text-brand-500" />
                                                    <span className="text-sm font-medium">Loading group details...</span>
                                                </div>
                                            ) : selectedGroupTab === 'chat' ? (
                                                /* Discussion Chat Tab */
                                                <>
                                                    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
                                                        {groupChatMessages.length === 0 ? (
                                                            <div className="max-w-md mx-auto text-center py-16 px-6 bg-white border border-dashed border-ui-200 rounded-3xl shadow-xs">
                                                                <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 mx-auto mb-4">
                                                                    <MessageSquare className="w-7 h-7" />
                                                                </div>
                                                                <h3 className="font-display font-bold text-ui-900 text-lg mb-1">
                                                                    Welcome to #{selectedGroup.name}
                                                                </h3>
                                                                <p className="text-xs text-ui-500 leading-relaxed mb-6">
                                                                    This is the start of your group's study discussion. Send text messages, ask questions, or share course materials.
                                                                </p>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <div className="flex justify-center my-2">
                                                                    <div className="bg-white border border-ui-200 px-3 py-1 rounded-full text-[11px] font-semibold text-ui-500 shadow-xs uppercase tracking-wider">
                                                                        Group Discussion
                                                                    </div>
                                                                </div>

                                                                {groupChatMessages.map((item) => {
                                                                    const isMe = item.sender_id === user.id;
                                                                    const senderName = isMe 
                                                                        ? 'You' 
                                                                        : (item.sender?.first_name ? `${item.sender.first_name} ${item.sender.last_name || ''}`.trim() : item.sender?.username || 'Member');
                                                                    const senderHandle = isMe ? '' : `@${item.sender?.username || 'member'}`;

                                                                    // 1. Shared Video Feed Item
                                                                    if (item.feedType === 'video' && item.video) {
                                                                        return (
                                                                            <div key={item.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                                                                <div className="flex items-center gap-2 mb-1.5 px-1 text-xs text-ui-400">
                                                                                    {!isMe && (
                                                                                        <div className="w-5 h-5 rounded-full overflow-hidden border border-ui-200 shrink-0">
                                                                                            {renderAvatar(item.sender)}
                                                                                        </div>
                                                                                    )}
                                                                                    <span className="font-semibold text-ui-700">{senderName}</span>
                                                                                    {senderHandle && <span>{senderHandle}</span>}
                                                                                    <span>•</span>
                                                                                    <span className="text-brand-600 font-medium">shared a video</span>
                                                                                    <span>•</span>
                                                                                    <span>{formatTimestamp(item.created_at)}</span>
                                                                                </div>

                                                                                <div className={`max-w-md w-full rounded-2xl p-4 shadow-xs border transition-all ${
                                                                                    isMe 
                                                                                        ? 'bg-brand-50/70 border-brand-200 text-ui-900 rounded-tr-xs' 
                                                                                        : 'bg-white border-ui-200 text-ui-900 rounded-tl-xs'
                                                                                }`}>
                                                                                    <div className="bg-white rounded-xl border border-ui-200 overflow-hidden shadow-2xs group">
                                                                                        <div className="relative aspect-video bg-black/5 overflow-hidden">
                                                                                            {extractYoutubeId(item.video.url) ? (
                                                                                                <img 
                                                                                                    src={`https://img.youtube.com/vi/${extractYoutubeId(item.video.url)}/mqdefault.jpg`} 
                                                                                                    alt={item.video.title}
                                                                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                                                                />
                                                                                            ) : (
                                                                                                <div className="w-full h-full flex items-center justify-center bg-ui-100 text-ui-400">
                                                                                                    <Video className="w-8 h-8" />
                                                                                                </div>
                                                                                            )}
                                                                                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                                                                <div className="w-10 h-10 rounded-full bg-white/90 text-brand-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                                                                                    <Play className="w-5 h-5 ml-0.5 fill-current" />
                                                                                                </div>
                                                                                            </div>
                                                                                        </div>
                                                                                        <div className="p-3">
                                                                                            <h5 className="font-bold text-sm text-ui-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
                                                                                                {item.video.title}
                                                                                            </h5>
                                                                                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-ui-100 text-xs">
                                                                                                <span className="text-ui-500 capitalize">{item.video.source || 'YouTube'}</span>
                                                                                                <Link 
                                                                                                    to={`/video/${item.video.id}`}
                                                                                                    className="font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                                                                                                >
                                                                                                    Watch Now <Play className="w-3 h-3 fill-current" />
                                                                                                </Link>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    }

                                                                    // 2. Shared Playlist / Syllabus Feed Item
                                                                    if (item.feedType === 'playlist' && item.playlist) {
                                                                        return (
                                                                            <div key={item.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                                                                <div className="flex items-center gap-2 mb-1.5 px-1 text-xs text-ui-400">
                                                                                    {!isMe && (
                                                                                        <div className="w-5 h-5 rounded-full overflow-hidden border border-ui-200 shrink-0">
                                                                                            {renderAvatar(item.sender)}
                                                                                        </div>
                                                                                    )}
                                                                                    <span className="font-semibold text-ui-700">{senderName}</span>
                                                                                    {senderHandle && <span>{senderHandle}</span>}
                                                                                    <span>•</span>
                                                                                    <span className="text-brand-600 font-medium">shared a syllabus</span>
                                                                                    <span>•</span>
                                                                                    <span>{formatTimestamp(item.created_at)}</span>
                                                                                </div>

                                                                                <div className={`max-w-md w-full rounded-2xl p-4 shadow-xs border transition-all ${
                                                                                    isMe 
                                                                                        ? 'bg-brand-50/70 border-brand-200 text-ui-900 rounded-tr-xs' 
                                                                                        : 'bg-white border-ui-200 text-ui-900 rounded-tl-xs'
                                                                                }`}>
                                                                                    <div className="bg-white rounded-xl border border-ui-200 p-4 shadow-2xs group hover:border-ui-300 transition-colors">
                                                                                        <div className="flex items-start gap-3">
                                                                                            <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 shrink-0">
                                                                                                <Layers className="w-5 h-5" />
                                                                                            </div>
                                                                                            <div className="min-w-0 flex-1">
                                                                                                <span className="text-[10px] font-bold text-brand-600 tracking-wider uppercase">Syllabus Playlist</span>
                                                                                                <h5 className="font-bold text-sm text-ui-900 truncate group-hover:text-brand-600 transition-colors">
                                                                                                    {item.playlist.title}
                                                                                                </h5>
                                                                                                {item.playlist.description && (
                                                                                                    <p className="text-xs text-ui-500 line-clamp-1 mt-0.5">
                                                                                                        {item.playlist.description}
                                                                                                    </p>
                                                                                                )}
                                                                                            </div>
                                                                                        </div>
                                                                                        <div className="mt-3 pt-3 border-t border-ui-100 flex items-center justify-end">
                                                                                            <Link 
                                                                                                to={`/playlist/${item.playlist.id}`}
                                                                                                className="text-xs font-bold text-ui-900 hover:text-brand-600 flex items-center gap-1"
                                                                                            >
                                                                                                Open Playlist <ArrowLeft className="w-3 h-3 rotate-180" />
                                                                                            </Link>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    }

                                                                    // 3. Regular Chat Message
                                                                    if (isMe) {
                                                                        return (
                                                                            <div key={item.id} className="flex flex-col items-end">
                                                                                <div className="flex items-center gap-2 mb-1 px-1 text-[11px] text-ui-400">
                                                                                    <span>You</span>
                                                                                    <span>•</span>
                                                                                    <span>{formatTimestamp(item.created_at)}</span>
                                                                                </div>
                                                                                <div className="max-w-[85%] sm:max-w-md bg-brand-600 text-white px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl rounded-tr-xs shadow-2xs text-sm leading-relaxed whitespace-pre-wrap break-words">
                                                                                    {item.message}
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    }

                                                                    return (
                                                                        <div key={item.id} className="flex items-start gap-2.5 sm:gap-3">
                                                                            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border border-ui-200 shrink-0 mt-0.5">
                                                                                {renderAvatar(item.sender)}
                                                                            </div>
                                                                            <div className="flex flex-col items-start max-w-[85%] sm:max-w-md min-w-0">
                                                                                <div className="flex items-center gap-2 mb-1 text-[11px] text-ui-400">
                                                                                    <span className="font-bold text-ui-800">
                                                                                        {senderName}
                                                                                    </span>
                                                                                    <span>{senderHandle}</span>
                                                                                    <span>•</span>
                                                                                    <span>{formatTimestamp(item.created_at)}</span>
                                                                                </div>
                                                                                <div className="bg-white border border-ui-200 text-ui-900 px-4 py-2.5 rounded-2xl rounded-tl-xs shadow-2xs text-sm leading-relaxed whitespace-pre-wrap break-words">
                                                                                    {item.message}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                                <div ref={groupFeedBottomRef} className="h-2"></div>
                                                            </>
                                                        )}
                                                    </div>

                                                    {/* Group Chat Input Bar */}
                                                    <form onSubmit={handleSendGroupMessage} className="p-3 md:p-4 bg-white border-t border-ui-200 shrink-0 shadow-xs">
                                                        <div className="flex items-center gap-2">
                                                            {/* Quick Attach Shortcuts */}
                                                            <div className="flex items-center gap-1 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => { setGroupShareModalType('videos'); setShowShareGroupModal(true); }}
                                                                    className="p-2 text-ui-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors cursor-pointer"
                                                                    title="Share Video to Group"
                                                                >
                                                                    <Video className="w-5 h-5" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => { setGroupShareModalType('playlists'); setShowShareGroupModal(true); }}
                                                                    className="p-2 text-ui-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors cursor-pointer"
                                                                    title="Share Playlist to Group"
                                                                >
                                                                    <Layers className="w-5 h-5" />
                                                                </button>
                                                            </div>

                                                            {/* Text Input */}
                                                            <input
                                                                type="text"
                                                                placeholder={`Message #${selectedGroup.name}...`}
                                                                value={groupInputText}
                                                                onChange={(e) => setGroupInputText(e.target.value)}
                                                                className="flex-1 min-w-0 px-3 sm:px-4 py-2 sm:py-2.5 bg-ui-50 border border-ui-200 rounded-xl text-sm text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 transition-all shadow-2xs"
                                                            />

                                                            {/* Send Button */}
                                                            <button
                                                                type="submit"
                                                                disabled={!groupInputText.trim() || isSendingGroupMsg}
                                                                className="w-10 h-10 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-all shadow-sm shadow-brand-500/20 shrink-0 cursor-pointer"
                                                                title="Send to Group"
                                                            >
                                                                {isSendingGroupMsg ? (
                                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                                ) : (
                                                                    <Send className="w-4 h-4 ml-0.5" />
                                                                )}
                                                            </button>
                                                        </div>
                                                    </form>
                                                </>
                                            ) : selectedGroupTab === 'videos' ? (
                                                /* Videos Tab */
                                                <>
                                                    <div className="flex-1 overflow-y-auto p-6 md:p-8">
                                                        {groupVideos.length === 0 ? (
                                                            <div className="max-w-md mx-auto text-center py-16 px-6 bg-white border border-dashed border-ui-200 rounded-3xl shadow-xs">
                                                                <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 mx-auto mb-4">
                                                                    <Video className="w-7 h-7" />
                                                                </div>
                                                                <h3 className="font-display font-bold text-ui-900 text-lg mb-1">No Videos Shared Yet</h3>
                                                                <p className="text-xs text-ui-500 leading-relaxed mb-6">
                                                                    Share educational YouTube videos, lectures, and tutorials with your classmates so everyone can watch in sync.
                                                                </p>
                                                                <Button
                                                                    variant="primary"
                                                                    leftIcon={<Plus className="w-4 h-4" />}
                                                                    onClick={() => { setGroupShareModalType('videos'); setShowShareGroupModal(true); }}
                                                                >
                                                                    Share First Video
                                                                </Button>
                                                            </div>
                                                        ) : (
                                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                                                {groupVideos.map(item => {
                                                                    const v = item.video;
                                                                    const ytId = extractYoutubeId(v?.url);
                                                                    const canRemove = item.shared_by === user?.id || isGroupAdmin;

                                                                    return (
                                                                        <div 
                                                                            key={item.id}
                                                                            className="bg-white border border-ui-200 rounded-2xl p-4 shadow-xs hover:shadow-md hover:border-ui-300 transition-all flex flex-col justify-between group"
                                                                        >
                                                                            <div>
                                                                                <div className="relative aspect-video rounded-xl overflow-hidden bg-ui-100 mb-3 border border-ui-200/80">
                                                                                    {ytId ? (
                                                                                        <img 
                                                                                            src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} 
                                                                                            alt={v?.title}
                                                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                                                        />
                                                                                    ) : (
                                                                                        <div className="w-full h-full flex items-center justify-center text-ui-400">
                                                                                            <Video className="w-8 h-8" />
                                                                                        </div>
                                                                                    )}
                                                                                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                                                        <div className="w-10 h-10 rounded-full bg-white/90 text-brand-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                                                                            <Play className="w-5 h-5 ml-0.5 fill-current" />
                                                                                        </div>
                                                                                    </div>
                                                                                    {v?.duration_seconds > 0 && (
                                                                                        <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded font-mono font-medium">
                                                                                            {formatDuration(v.duration_seconds)}
                                                                                        </span>
                                                                                    )}
                                                                                    {canRemove && (
                                                                                        <button
                                                                                            onClick={() => setVideoToRemove(item)}
                                                                                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-white/90 text-ui-500 hover:text-rose-600 p-1.5 rounded-lg shadow-sm transition-all cursor-pointer"
                                                                                            title="Remove from group"
                                                                                        >
                                                                                            <Trash2 className="w-3.5 h-3.5" />
                                                                                        </button>
                                                                                    )}
                                                                                </div>

                                                                                <h4 className="font-display font-bold text-ui-900 text-sm mb-1 group-hover:text-brand-600 transition-colors line-clamp-2">
                                                                                    {v?.title}
                                                                                </h4>
                                                                            </div>

                                                                            <div className="pt-3 border-t border-ui-100 mt-2">
                                                                                <div className="flex items-center justify-between text-xs text-ui-500 mb-3">
                                                                                    <span className="text-[11px] text-ui-400 capitalize">{v?.source || 'YouTube'}</span>
                                                                                    <div className="flex items-center gap-1.5">
                                                                                        <div className="w-4 h-4 rounded-full overflow-hidden border border-ui-200">
                                                                                            {renderAvatar(item.sharer)}
                                                                                        </div>
                                                                                        <span className="text-[11px] font-medium truncate max-w-[100px]">
                                                                                            @{item.sharer?.username || 'member'}
                                                                                        </span>
                                                                                    </div>
                                                                                </div>

                                                                                <Link
                                                                                    to={`/video/${v?.id}`}
                                                                                    className="w-full py-2.5 px-4 bg-ui-900 hover:bg-brand-600 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs"
                                                                                >
                                                                                    <Play className="w-3.5 h-3.5 fill-current" />
                                                                                    Watch Video
                                                                                </Link>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Bottom Action Bar */}
                                                    <div className="p-4 md:p-5 bg-white border-t border-ui-200 shrink-0 shadow-xs flex gap-3">
                                                        <button 
                                                            onClick={() => { setGroupShareModalType('videos'); setShowShareGroupModal(true); }}
                                                            className="flex-1 bg-white border border-ui-200 hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-700 text-ui-700 h-11 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                                                        >
                                                            <Video className="w-4 h-4 text-brand-600" />
                                                            <span>Share Another Video</span>
                                                        </button>
                                                        <button 
                                                            onClick={() => setSelectedGroupTab('chat')}
                                                            className="flex-1 bg-ui-100 hover:bg-ui-200 text-ui-800 h-11 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
                                                        >
                                                            <MessageSquare className="w-4 h-4 text-ui-600" />
                                                            <span>Back to Discussion</span>
                                                        </button>
                                                    </div>
                                                </>
                                            ) : selectedGroupTab === 'playlists' ? (
                                                /* Syllabi / Playlists Tab */
                                                <>
                                                    <div className="flex-1 overflow-y-auto p-6 md:p-8">
                                                        {groupPlaylists.length === 0 ? (
                                                            <div className="max-w-md mx-auto text-center py-16 px-6 bg-white border border-dashed border-ui-200 rounded-3xl shadow-xs">
                                                                <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 mx-auto mb-4">
                                                                    <Layers className="w-7 h-7" />
                                                                </div>
                                                                <h3 className="font-display font-bold text-ui-900 text-lg mb-1">No Syllabi Shared Yet</h3>
                                                                <p className="text-xs text-ui-500 leading-relaxed mb-6">
                                                                    Share full courses, playlists, and reading syllabi from your library so group members can follow along.
                                                                </p>
                                                                <Button
                                                                    variant="primary"
                                                                    leftIcon={<Plus className="w-4 h-4" />}
                                                                    onClick={() => { setGroupShareModalType('playlists'); setShowShareGroupModal(true); }}
                                                                >
                                                                    Share First Syllabus
                                                                </Button>
                                                            </div>
                                                        ) : (
                                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                                                {groupPlaylists.map(item => {
                                                                    const pl = item.playlist;
                                                                    const videoCount = pl?.playlist_videos?.length || 0;
                                                                    const canRemove = item.shared_by === user?.id || isGroupAdmin;

                                                                    return (
                                                                        <div 
                                                                            key={item.id}
                                                                            className="bg-white border border-ui-200 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-ui-300 transition-all flex flex-col justify-between group"
                                                                        >
                                                                            <div>
                                                                                <div className="flex items-start justify-between gap-3 mb-3">
                                                                                <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 shrink-0">
                                                                                    <Layers className="w-5 h-5" />
                                                                                </div>
                                                                                {canRemove && (
                                                                                    <button
                                                                                        onClick={() => setPlaylistToRemove(item)}
                                                                                        className="opacity-0 group-hover:opacity-100 text-ui-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-all cursor-pointer"
                                                                                        title="Remove from group"
                                                                                    >
                                                                                        <Trash2 className="w-4 h-4" />
                                                                                    </button>
                                                                                )}
                                                                            </div>

                                                                            <h4 className="font-display font-bold text-ui-900 text-base mb-1.5 group-hover:text-brand-600 transition-colors line-clamp-1">
                                                                                {pl?.title}
                                                                            </h4>
                                                                            <p className="text-xs text-ui-500 line-clamp-2 leading-relaxed mb-4">
                                                                                {pl?.description || 'Curated study playlist with lessons and reading cells.'}
                                                                            </p>
                                                                        </div>

                                                                        <div className="pt-4 border-t border-ui-100 mt-2">
                                                                            <div className="flex items-center justify-between text-xs text-ui-500 mb-4">
                                                                                <span className="font-semibold text-ui-700">
                                                                                    {videoCount} {videoCount === 1 ? 'lesson' : 'lessons'}
                                                                                </span>
                                                                                <div className="flex items-center gap-1.5">
                                                                                    <div className="w-4 h-4 rounded-full overflow-hidden border border-ui-200">
                                                                                        {renderAvatar(item.sharer)}
                                                                                    </div>
                                                                                    <span className="truncate max-w-[100px]">
                                                                                        @{item.sharer?.username || 'member'}
                                                                                    </span>
                                                                                </div>
                                                                            </div>

                                                                            <Link
                                                                                to={`/playlist/${pl?.id}`}
                                                                                className="w-full py-2.5 px-4 bg-ui-900 hover:bg-ui-800 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs group-hover:bg-brand-600"
                                                                            >
                                                                                <Play className="w-3.5 h-3.5 fill-current" />
                                                                                Open Syllabus
                                                                            </Link>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Bottom Action Bar */}
                                                <div className="p-4 md:p-5 bg-white border-t border-ui-200 shrink-0 shadow-xs flex gap-3">
                                                    <button 
                                                        onClick={() => { setGroupShareModalType('playlists'); setShowShareGroupModal(true); }}
                                                        className="flex-1 bg-white border border-ui-200 hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-700 text-ui-700 h-11 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                                                    >
                                                        <Layers className="w-4 h-4 text-brand-600" />
                                                        <span>Share Another Playlist</span>
                                                    </button>
                                                    <button 
                                                        onClick={() => setSelectedGroupTab('chat')}
                                                        className="flex-1 bg-ui-100 hover:bg-ui-200 text-ui-800 h-11 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
                                                    >
                                                        <MessageSquare className="w-4 h-4 text-ui-600" />
                                                        <span>Back to Discussion</span>
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            /* Members Roster Tab */
                                            <div className="flex-1 overflow-y-auto p-6 md:p-8">
                                                <div className="max-w-3xl space-y-3">
                                                    {groupMembers.map(item => {
                                                        const memberUser = item.user;
                                                        const isCreator = selectedGroup.created_by === memberUser?.id;
                                                        const isSelf = memberUser?.id === user?.id;
                                                        const canRemove = isGroupAdmin && !isSelf && !isCreator;

                                                        return (
                                                            <div
                                                                key={item.id}
                                                                className="bg-white border border-ui-200 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-xs hover:border-ui-300 transition-all"
                                                            >
                                                                <div className="flex items-center gap-3.5 min-w-0">
                                                                    <div className="w-11 h-11 rounded-full overflow-hidden border border-ui-200 shrink-0">
                                                                        {renderAvatar(memberUser)}
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <div className="flex items-center gap-2">
                                                                            <h4 className="font-bold text-sm text-ui-900 truncate">
                                                                                {memberUser?.first_name ? `${memberUser.first_name} ${memberUser.last_name || ''}` : memberUser?.username}
                                                                            </h4>
                                                                            {isSelf && (
                                                                                <span className="text-[10px] bg-ui-100 text-ui-600 px-1.5 py-0.5 rounded font-semibold">
                                                                                    You
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-xs text-ui-400">
                                                                            @{memberUser?.username} • Joined {formatTimestamp(item.joined_at)}
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                <div className="flex items-center gap-3 shrink-0">
                                                                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                                                                        item.role === 'admin'
                                                                            ? 'bg-brand-50 text-brand-700 border border-brand-200'
                                                                            : 'bg-ui-100 text-ui-600'
                                                                    }`}>
                                                                        {item.role === 'admin' ? 'Admin' : 'Member'}
                                                                    </span>

                                                                    {canRemove && (
                                                                        <button
                                                                            onClick={() => setMemberToRemove(item)}
                                                                            className="p-1.5 text-ui-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                                            title="Remove member"
                                                                        >
                                                                            <UserMinus className="w-4 h-4" />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                /* No Group Selected Placeholder */
                                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
                                    <div className="w-16 h-16 rounded-3xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600 mb-5 shadow-xs">
                                        <Users className="w-8 h-8" />
                                    </div>
                                    <h3 className="font-display font-extrabold text-2xl text-ui-900 mb-2">Select a Study Group</h3>
                                    <p className="text-sm text-ui-500 leading-relaxed mb-6">
                                        Choose a group from the list to join the discussion, view shared videos and syllabi, or share courses from your library.
                                    </p>
                                    <div className="flex items-center gap-3">
                                        <Button
                                            variant="primary"
                                            leftIcon={<Plus className="w-4 h-4" />}
                                            onClick={() => setShowCreateGroupModal(true)}
                                        >
                                            Create Group
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            leftIcon={<Key className="w-4 h-4" />}
                                            onClick={() => setShowJoinGroupModal(true)}
                                        >
                                            Join with Code
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}

                    {/* ================================================================= */}
                    {/* VIEW: FIND FRIENDS */}
                    {/* ================================================================= */}
                    {activeTab === 'find' && (
                        <div className="w-full h-full overflow-y-auto bg-grid-pattern">
                            <div className="max-w-2xl mx-auto px-6 py-12">
                                <div className="text-center mb-8">
                                    <h2 className="font-display text-3xl font-bold text-ui-900 mb-2">Find Friends</h2>
                                    <p className="text-ui-600 text-sm">Search for classmates or learning partners by username.</p>
                                </div>

                                <div className="relative mb-10 shadow-sm rounded-xl">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ui-400" />
                                    <input 
                                        type="text" 
                                        placeholder="e.g. coding_ninja" 
                                        value={searchQuery}
                                        onChange={(e) => handleSearch(e.target.value)}
                                        className="w-full pl-12 pr-4 py-4 bg-white border border-ui-200 rounded-2xl text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all text-base shadow-sm"
                                    />
                                </div>

                                {isSearching ? (
                                    <div className="flex items-center justify-center gap-2 text-ui-400 py-8">
                                        <Loader2 className="w-5 h-5 animate-spin text-brand-500" /> Searching...
                                    </div>
                                ) : searchQuery.trim().length > 0 ? (
                                    <>
                                        <div className="text-xs font-bold text-ui-400 uppercase tracking-wider mb-4 px-1">Search Results</div>
                                        <div className="space-y-3">
                                            {searchResults.length > 0 ? (
                                                searchResults.map(profile => (
                                                    <div key={profile.id} className="bg-white border border-ui-200 p-4 rounded-2xl shadow-xs flex items-center justify-between hover:shadow-md hover:border-ui-300 transition-all">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 rounded-full overflow-hidden border border-ui-100">
                                                                {renderAvatar(profile)}
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-ui-900">{profile.first_name ? `${profile.first_name} ${profile.last_name || ''}` : profile.username}</h4>
                                                                <p className="text-sm text-ui-500">@{profile.username}</p>
                                                            </div>
                                                        </div>
                                                        <button 
                                                            onClick={() => sendRequest(profile.id, profile.username)}
                                                            className="bg-brand-50 text-brand-600 hover:bg-brand-600 hover:text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors shadow-xs cursor-pointer"
                                                        >
                                                            Add Friend
                                                        </button>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-ui-500 p-6 text-center border border-dashed border-ui-200 rounded-2xl bg-white/70">
                                                    No users found for "{searchQuery}". Make sure the username is exact.
                                                </div>
                                            )}
                                        </div>
                                    </>
                                ) : null}
                            </div>
                        </div>
                    )}

                    {/* ================================================================= */}
                    {/* VIEW: REQUESTS */}
                    {/* ================================================================= */}
                    {activeTab === 'requests' && (
                        <div className="w-full h-full overflow-y-auto bg-grid-pattern">
                            <div className="max-w-2xl mx-auto px-6 py-12">
                                <div className="flex items-center justify-between mb-8">
                                    <div>
                                        <h2 className="font-display text-3xl font-bold text-ui-900 mb-1">Friend Requests</h2>
                                        <p className="text-ui-600 text-sm">Review and manage incoming requests from peers.</p>
                                    </div>
                                    <div className="bg-brand-100 text-brand-700 px-3.5 py-1 rounded-full text-sm font-bold shadow-xs">
                                        {pendingRequests.length} Pending
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {pendingRequests.length === 0 ? (
                                        <div className="text-ui-500 p-8 text-center border border-dashed border-ui-200 rounded-2xl bg-white/70">
                                            No pending friend requests at the moment.
                                        </div>
                                    ) : (
                                        pendingRequests.map(req => (
                                            <div key={req.id} className="bg-white border border-ui-200 p-5 rounded-2xl shadow-xs hover:shadow-md transition-shadow">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-sm">
                                                            {renderAvatar(req.sender)}
                                                        </div>
                                                        <div>
                                                            <h4 className="font-bold text-ui-900 text-lg">{req.sender.first_name ? `${req.sender.first_name} ${req.sender.last_name || ''}` : req.sender.username}</h4>
                                                            <p className="text-sm text-ui-500">@{req.sender.username}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 w-full sm:w-auto">
                                                        <button 
                                                            onClick={() => handleRequest(req.id, req.sender.id, 'reject')}
                                                            className="flex-1 sm:flex-none bg-white border border-ui-200 hover:bg-ui-50 text-ui-700 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-xs cursor-pointer"
                                                        >
                                                            Reject
                                                        </button>
                                                        <button 
                                                            onClick={() => handleRequest(req.id, req.sender.id, 'accept')}
                                                            className="flex-1 sm:flex-none bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-xs shadow-slate-900/20 cursor-pointer"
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

            {/* ================================================================= */}
            {/* MODALS */}
            {/* ================================================================= */}

            {/* Share to Friend Modal */}
            <ShareToFriendModal
                isOpen={showShareModal}
                onClose={() => setShowShareModal(false)}
                friend={selectedFriend}
                initialType={shareModalType}
                onSuccess={() => {
                    if (selectedFriend?.id) {
                        fetchActivityFeed(selectedFriend.id);
                    }
                }}
            />

            {/* Share Content to Study Group Modal */}
            <ShareToGroupModal
                isOpen={showShareGroupModal}
                onClose={() => setShowShareGroupModal(false)}
                group={selectedGroup}
                initialType={groupShareModalType}
                onSuccess={() => {
                    if (selectedGroup?.id) {
                        fetchGroupDetails(selectedGroup.id);
                    }
                }}
            />

            {/* Create Study Group Modal */}
            {showCreateGroupModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
                    <div 
                        className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-ui-200 overflow-hidden animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-6 border-b border-ui-100 flex items-center justify-between bg-white shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600">
                                    <FolderPlus className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-display font-bold text-lg text-ui-900">Create Study Group</h3>
                                    <p className="text-xs text-ui-500">Organize a cohort for syllabus study</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setShowCreateGroupModal(false)}
                                className="p-2 text-ui-400 hover:text-ui-600 rounded-xl hover:bg-ui-100 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateGroup} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-ui-700 uppercase tracking-wider mb-1.5">
                                    Group Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Distributed Systems 2026"
                                    value={newGroupName}
                                    onChange={(e) => setNewGroupName(e.target.value)}
                                    className="w-full px-4 py-2.5 bg-white border border-ui-200 rounded-xl text-sm text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-ui-700 uppercase tracking-wider mb-1.5">
                                    Description (Optional)
                                </label>
                                <textarea
                                    rows={3}
                                    placeholder="What will this group be studying together?"
                                    value={newGroupDesc}
                                    onChange={(e) => setNewGroupDesc(e.target.value)}
                                    className="w-full px-4 py-2.5 bg-white border border-ui-200 rounded-xl text-sm text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all resize-none"
                                />
                            </div>

                            <div className="pt-2 flex items-center justify-end gap-3">
                                <Button
                                    variant="secondary"
                                    type="button"
                                    onClick={() => setShowCreateGroupModal(false)}
                                    disabled={isCreatingGroup}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="primary"
                                    type="submit"
                                    disabled={!newGroupName.trim() || isCreatingGroup}
                                    isLoading={isCreatingGroup}
                                >
                                    Create Group
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Join Study Group Modal */}
            {showJoinGroupModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
                    <div 
                        className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-ui-200 overflow-hidden animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-6 border-b border-ui-100 flex items-center justify-between bg-white shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600">
                                    <Key className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-display font-bold text-lg text-ui-900">Join Study Group</h3>
                                    <p className="text-xs text-ui-500">Enter your classmate's 8-character invite code</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setShowJoinGroupModal(false)}
                                className="p-2 text-ui-400 hover:text-ui-600 rounded-xl hover:bg-ui-100 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleJoinGroup} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-ui-700 uppercase tracking-wider mb-1.5">
                                    Invite Code *
                                </label>
                                <input
                                    type="text"
                                    required
                                    maxLength={16}
                                    placeholder="e.g. 8a3f1b2c"
                                    value={inviteCodeInput}
                                    onChange={(e) => setInviteCodeInput(e.target.value.trim())}
                                    className="w-full px-4 py-2.5 font-mono text-center text-lg uppercase tracking-widest bg-ui-50 border border-ui-200 rounded-xl text-ui-900 placeholder:text-ui-400 focus:outline-none focus:border-brand-500 focus:bg-white focus:ring-1 focus:ring-brand-500 transition-all"
                                />
                                <p className="text-[11px] text-ui-400 mt-1.5 text-center">
                                    Ask your study group creator or peer for their group invite code.
                                </p>
                            </div>

                            <div className="pt-2 flex items-center justify-end gap-3">
                                <Button
                                    variant="secondary"
                                    type="button"
                                    onClick={() => setShowJoinGroupModal(false)}
                                    disabled={isJoiningGroup}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="primary"
                                    type="submit"
                                    disabled={!inviteCodeInput.trim() || isJoiningGroup}
                                    isLoading={isJoiningGroup}
                                >
                                    Join Group
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirm Leave Group Modal */}
            <ConfirmModal
                isOpen={showLeaveGroupModal}
                onClose={() => setShowLeaveGroupModal(false)}
                onConfirm={handleLeaveGroup}
                title={`Leave ${selectedGroup?.name || 'Group'}?`}
                message="Are you sure you want to leave this study group? You will lose access to its shared syllabi until re-invited."
                confirmText="Leave Group"
                isDanger={true}
            />

            {/* Confirm Delete Group Modal */}
            <ConfirmModal
                isOpen={showDeleteGroupModal}
                onClose={() => setShowDeleteGroupModal(false)}
                onConfirm={handleDeleteGroup}
                title={`Delete ${selectedGroup?.name || 'Group'}?`}
                message="Are you sure you want to permanently delete this group? All shared syllabi and member connections for this group will be removed."
                confirmText="Delete Group"
                isDanger={true}
            />

            {/* Confirm Remove Video Modal */}
            <ConfirmModal
                isOpen={!!videoToRemove}
                onClose={() => setVideoToRemove(null)}
                onConfirm={handleRemoveVideo}
                title="Remove Video from Group?"
                message={`Are you sure you want to remove "${videoToRemove?.video?.title || 'this video'}" from ${selectedGroup?.name || 'the group'}?`}
                confirmText="Remove Video"
                isDanger={true}
            />

            {/* Confirm Remove Playlist Modal */}
            <ConfirmModal
                isOpen={!!playlistToRemove}
                onClose={() => setPlaylistToRemove(null)}
                onConfirm={handleRemovePlaylist}
                title="Remove Syllabus from Group?"
                message={`Are you sure you want to remove "${playlistToRemove?.playlist?.title || 'this playlist'}" from ${selectedGroup?.name || 'the group'}?`}
                confirmText="Remove Syllabus"
                isDanger={true}
            />

            {/* Confirm Remove Member Modal */}
            <ConfirmModal
                isOpen={!!memberToRemove}
                onClose={() => setMemberToRemove(null)}
                onConfirm={handleRemoveMember}
                title={`Remove @${memberToRemove?.user?.username || 'member'}?`}
                message={`Are you sure you want to remove @${memberToRemove?.user?.username || 'this member'} from ${selectedGroup?.name || 'the group'}?`}
                confirmText="Remove Member"
                isDanger={true}
            />

            {/* Confirm Unfriend Modal */}
            <ConfirmModal 
                isOpen={showUnfriendModal}
                onClose={() => setShowUnfriendModal(false)}
                onConfirm={handleUnfriend}
                title={`Remove @${selectedFriend?.username || ''}?`}
                message={`Are you sure you want to remove @${selectedFriend?.username || ''} from your friends? You will no longer share study spaces until re-connected.`}
                confirmText="Remove Friend"
                isDanger={true}
            />
        </Layout>
    );
}
