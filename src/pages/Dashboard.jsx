import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Link } from 'react-router-dom';
import { Video, PlaySquare, TrendingUp, Eye, Loader2, ArrowRight, BarChart3, Clock } from 'lucide-react';
import ProgressBar from '../components/ui/ProgressBar';

export default function Dashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState({ videoCount: 0, playlistCount: 0 });
    const [loading, setLoading] = useState(true);
    const [recentVideos, setRecentVideos] = useState([]);

    useEffect(() => {
        fetchStats();
    }, [user]);

    const fetchStats = async () => {
        try {
            const [videosRes, playlistsRes, recentRes] = await Promise.all([
                supabase.from('videos').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
                supabase.from('playlists').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
                supabase.from('videos').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(4),
            ]);

            setStats({
                videoCount: videosRes.count || 0,
                playlistCount: playlistsRes.count || 0,
            });
            setRecentVideos(recentRes.data || []);
        } catch (error) {
            console.error('Error fetching stats:', error.message);
        } finally {
            setLoading(false);
        }
    };

    const extractYoutubeId = (url) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="flex flex-col gap-8">
                {/* Welcome Header */}
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">
                        Welcome back{user?.email ? `, ${user.email.split('@')[0]}` : ''} 👋
                    </h1>
                    <p className="text-[#8c96ac]">Here's an overview of your UKut account.</p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Total Videos */}
                    <div className="bg-[#1a1d24] border border-[#2a2d35] rounded-2xl p-6 hover:border-[#3a3d45] transition-all group">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-12 h-12 bg-blue-600/10 rounded-xl flex items-center justify-center">
                                <Video className="w-6 h-6 text-blue-500" />
                            </div>
                            <TrendingUp className="w-5 h-5 text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <p className="text-[#8c96ac] text-sm font-medium mb-1">Total Videos</p>
                        <p className="text-3xl font-bold text-white">{stats.videoCount}</p>
                    </div>

                    {/* Total Playlists */}
                    <div className="bg-[#1a1d24] border border-[#2a2d35] rounded-2xl p-6 hover:border-[#3a3d45] transition-all group">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-12 h-12 bg-purple-600/10 rounded-xl flex items-center justify-center">
                                <PlaySquare className="w-6 h-6 text-purple-500" />
                            </div>
                            <TrendingUp className="w-5 h-5 text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <p className="text-[#8c96ac] text-sm font-medium mb-1">Total Playlists</p>
                        <p className="text-3xl font-bold text-white">{stats.playlistCount}</p>
                    </div>

                    {/* Views — Coming Soon */}
                    <div className="bg-[#1a1d24] border border-[#2a2d35] rounded-2xl p-6 hover:border-[#3a3d45] transition-all group relative overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-12 h-12 bg-amber-600/10 rounded-xl flex items-center justify-center">
                                <Eye className="w-6 h-6 text-amber-500" />
                            </div>
                        </div>
                        <p className="text-[#8c96ac] text-sm font-medium mb-1">Total Views</p>
                        <p className="text-3xl font-bold text-white">—</p>
                        <div className="absolute top-3 right-3 bg-amber-500/10 text-amber-500 text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-md">
                            Coming Soon
                        </div>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
                    <Link
                        to="/dashboard/videos"
                        className="flex-1 bg-[#1a1d24] border border-[#2a2d35] rounded-2xl p-4 sm:p-6 hover:border-blue-500/30 hover:shadow-lg hover:shadow-blue-900/10 transition-all group flex items-center justify-between"
                    >
                        <div className="flex items-center gap-3 sm:gap-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-600/10 rounded-xl flex items-center justify-center group-hover:bg-blue-600/20 transition-colors shrink-0">
                                <Video className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500" />
                            </div>
                            <div>
                                <h3 className="text-white font-semibold text-sm sm:text-base group-hover:text-blue-400 transition-colors">My Videos</h3>
                                <p className="text-[#6c7693] text-xs sm:text-sm">Browse and manage videos</p>
                            </div>
                        </div>
                        <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-[#4a5568] group-hover:text-blue-400 group-hover:translate-x-1 transition-all shrink-0" />
                    </Link>

                    <Link
                        to="/dashboard/playlists"
                        className="flex-1 bg-[#1a1d24] border border-[#2a2d35] rounded-2xl p-4 sm:p-6 hover:border-purple-500/30 hover:shadow-lg hover:shadow-purple-900/10 transition-all group flex items-center justify-between"
                    >
                        <div className="flex items-center gap-3 sm:gap-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-600/10 rounded-xl flex items-center justify-center group-hover:bg-purple-600/20 transition-colors shrink-0">
                                <PlaySquare className="w-5 h-5 sm:w-6 sm:h-6 text-purple-500" />
                            </div>
                            <div>
                                <h3 className="text-white font-semibold text-sm sm:text-base group-hover:text-purple-400 transition-colors">My Playlists</h3>
                                <p className="text-[#6c7693] text-xs sm:text-sm">Create and organize</p>
                            </div>
                        </div>
                        <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-[#4a5568] group-hover:text-purple-400 group-hover:translate-x-1 transition-all shrink-0" />
                    </Link>
                </div>

                {/* Recent Videos */}
                {recentVideos.length > 0 && (
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                                <Clock className="w-5 h-5 text-[#6c7693]" />
                                Recently Added
                            </h2>
                            <Link to="/dashboard/videos" className="text-sm text-blue-500 hover:text-blue-400 transition-colors flex items-center gap-1">
                                View all <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {recentVideos.map(video => (
                                <div key={video.id} className="bg-[#1a1d24] border border-[#2a2d35] rounded-xl overflow-hidden hover:border-[#3a3d45] transition-all group">
                                    <div className="aspect-video bg-[#0f1115] relative overflow-hidden">
                                        {video.source === 'youtube' && extractYoutubeId(video.url) ? (
                                            <img
                                                src={`https://img.youtube.com/vi/${extractYoutubeId(video.url)}/hqdefault.jpg`}
                                                alt={video.title}
                                                className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity"
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-gradient-to-tr from-[#1a1d24] to-[#2a2d35] flex items-center justify-center">
                                                <Video className="w-8 h-8 text-[#4a5568]" />
                                            </div>
                                        )}
                                        {/* Thumbnail Progress Bar */}
                                        {video.duration_seconds > 0 && (
                                            <ProgressBar 
                                                progress={(video.progress_seconds / video.duration_seconds) * 100} 
                                                variant="thumbnail" 
                                            />
                                        )}
                                    </div>
                                    <div className="p-3">
                                        <h4 className="text-white text-sm font-medium truncate">{video.title}</h4>
                                        <p className="text-[#4a5568] text-xs mt-1">{new Date(video.created_at).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Analytics Coming Soon */}
                <div className="bg-[#1a1d24] border border-dashed border-[#2a2d35] rounded-2xl p-8 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-[#2a2d35] rounded-full flex items-center justify-center mb-4">
                        <BarChart3 className="w-8 h-8 text-[#6c7693]" />
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2">Analytics Coming Soon</h3>
                    <p className="text-[#6c7693] max-w-md text-sm">
                        We're working on detailed analytics including view counts, engagement metrics, and playlist performance. Stay tuned!
                    </p>
                </div>
            </div>
        </Layout>
    );
}
