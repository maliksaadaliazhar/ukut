import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Layout from '../components/Layout';
import { Link, useNavigate } from 'react-router-dom';
import {
    Chart as ChartJS,
    BarElement,
    LineElement,
    PointElement,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Play, Video, List, Clock, Search, Plus, Check, TrendingUp } from 'lucide-react';

ChartJS.register(BarElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);

/* ─── Chart helpers (light + dark) ─── */
const CHART_PALETTE = {
    light: { tooltipBg: '#ffffff', title: '#0f172a', body: '#475569', border: '#e2e8f0', grid: 'rgba(0,0,0,0.04)', tick: '#64748b' },
    dark: { tooltipBg: '#1c1e2a', title: '#F0F0F0', body: '#aaafbf', border: 'rgba(255,255,255,0.08)', grid: 'rgba(255,255,255,0.05)', tick: '#8f95a8' },
};

const buildChartOptions = (isDark) => {
    const c = isDark ? CHART_PALETTE.dark : CHART_PALETTE.light;
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: c.tooltipBg,
                titleColor: c.title,
                bodyColor: c.body,
                borderColor: c.border,
                borderWidth: 1,
                padding: 10,
                cornerRadius: 8,
                boxPadding: 4,
            },
        },
        scales: {
            x: {
                grid: { color: c.grid, drawBorder: false },
                ticks: { color: c.tick, font: { family: "'Inter', sans-serif", size: 11 } },
                border: { display: false },
            },
            y: {
                grid: { color: c.grid, drawBorder: false },
                ticks: { color: c.tick, font: { family: "'Inter', sans-serif", size: 11 } },
                border: { display: false },
            },
        },
    };
};

const CHART_OPTIONS = { light: buildChartOptions(false), dark: buildChartOptions(true) };

const buildActivityChartOptions = (isDark) => {
    const base = CHART_OPTIONS[isDark ? 'dark' : 'light'];
    return {
        ...base,
        plugins: {
            ...base.plugins,
            legend: {
                display: true,
                position: 'top',
                labels: {
                    color: (isDark ? CHART_PALETTE.dark : CHART_PALETTE.light).tick, boxWidth: 10, boxHeight: 10, borderRadius: 3,
                    usePointStyle: false, padding: 14,
                    font: { family: "'Inter', sans-serif", size: 11 },
                },
            },
        },
    };
};

const ACTIVITY_CHART_OPTIONS = { light: buildActivityChartOptions(false), dark: buildActivityChartOptions(true) };

function TimeSpentChart({ dataDef }) {
    const { isDark } = useTheme();
    const chartRef = useRef(null);
    const [gradientBg, setGradientBg] = useState(null);

    useEffect(() => {
        const ctx = chartRef.current?.ctx;
        if (!ctx) return;
        const g = ctx.createLinearGradient(0, 0, 0, 160);
        g.addColorStop(0, 'rgba(249,115,22,0.2)');
        g.addColorStop(1, 'rgba(249,115,22,0)');
        setGradientBg(g);
    }, [dataDef]);

    if (!dataDef) return null;

    const data = {
        ...dataDef,
        datasets: dataDef.datasets.map(ds => ({
            ...ds,
            backgroundColor: gradientBg || 'rgba(249,115,22,0.1)',
        }))
    };
    return <Line ref={chartRef} data={data} options={CHART_OPTIONS[isDark ? 'dark' : 'light']} />;
}

/* ─── Utility ─── */
function extractYoutubeId(url) {
    if (!url) return null;
    const match = url.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
    return match && match[2].length === 11 ? match[2] : null;
}

function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
}

function formatProgress(seconds) {
    if (!seconds) return '0 min';
    const mins = Math.round(seconds / 60);
    if (mins < 60) return `${mins} min`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

/* ─── Main Component ─── */
export default function Dashboard() {
    const { user, profile } = useAuth();
    const { isDark } = useTheme();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    const [videoCount, setVideoCount] = useState(0);
    const [playlistCount, setPlaylistCount] = useState(0);
    const [completedPlaylists, setCompletedPlaylists] = useState([]);
    const [continueVideo, setContinueVideo] = useState(null);
    const [completedVideoCount, setCompletedVideoCount] = useState(0);
    const [totalWatchSeconds, setTotalWatchSeconds] = useState(0);
    const [timeSpentChartData, setTimeSpentChartData] = useState(null);
    const [activityChartData, setActivityChartData] = useState(null);

    const firstName = profile?.first_name || (user?.email ? user.email.split('@')[0] : 'there');

    useEffect(() => {
        if (user?.id) fetchDashboardData();
    }, [user?.id]);

    const fetchDashboardData = async () => {
        try {
            const [videosCountRes, playlistsCountRes, profileRes] = await Promise.all([
                supabase.from('videos').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
                supabase.from('playlists').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
                supabase.from('profiles').select('total_watch_seconds').eq('id', user.id).single(),
            ]);
            setVideoCount(videosCountRes.count || 0);
            setPlaylistCount(playlistsCountRes.count || 0);
            setTotalWatchSeconds(profileRes.data?.total_watch_seconds || 0);

            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
            const fromDate = sevenDaysAgo.toISOString().slice(0, 10);

            const [logsRes, recentCompletedRes] = await Promise.all([
                supabase.from('activity_logs').select('seconds_watched, session_date').eq('user_id', user.id).gte('session_date', fromDate),
                supabase.from('videos').select('updated_at').eq('user_id', user.id).eq('is_completed', true).gte('updated_at', fromDate)
            ]);

            const logs = logsRes.data || [];
            const recentVids = recentCompletedRes.data || [];

            if (logs.length > 0 || recentVids.length > 0) {
                const days = Array.from({ length: 7 }, (_, i) => {
                    const d = new Date();
                    d.setDate(d.getDate() - (6 - i));
                    return d.toISOString().slice(0, 10);
                });
                const labels = days.map(d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' }));

                const hoursPerDay = days.map(d =>
                    Number((logs.filter(l => l.session_date === d).reduce((sum, l) => sum + l.seconds_watched, 0) / 3600).toFixed(2))
                );

                setTimeSpentChartData({
                    labels,
                    datasets: [{
                        label: 'Hours',
                        data: hoursPerDay,
                        borderColor: '#F97316',
                        borderWidth: 2.5,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#F97316',
                        pointBorderColor: 'transparent',
                        pointRadius: 4,
                        pointHoverRadius: 6,
                    }],
                });

                const vidsPerDay = days.map(d => recentVids.filter(v => v.updated_at.startsWith(d)).length);

                setActivityChartData({
                    labels,
                    datasets: [
                        { label: 'Videos', data: vidsPerDay, backgroundColor: 'rgba(249,115,22,0.75)', borderRadius: 6 },
                    ],
                });
            }

            const { count: completedVids } = await supabase.from('videos').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_completed', true);
            setCompletedVideoCount(completedVids || 0);

            const { data: inProgressVideos } = await supabase.from('videos').select('id, title, description, url, source, progress_seconds, duration_seconds')
                .eq('user_id', user.id).eq('is_completed', false).gt('progress_seconds', 0).order('updated_at', { ascending: false }).limit(10);

            if (inProgressVideos && inProgressVideos.length > 0) {
                const videoIds = inProgressVideos.map(v => v.id);
                const { data: pvRows } = await supabase.from('playlist_videos').select('video_id, playlist:playlists (id, title, playlist_videos(video:videos(progress_seconds, duration_seconds, is_completed)))').in('video_id', videoIds).limit(10);

                let matched = null;
                for (const vid of inProgressVideos) {
                    const pvRow = pvRows?.find(r => r.video_id === vid.id);
                    if (pvRow?.playlist) { matched = { video: vid, playlist: pvRow.playlist }; break; }
                }

                if (matched) {
                    const allVids = (matched.playlist.playlist_videos || []).map(pv => pv.video).filter(Boolean);
                    let sumP = 0;
                    allVids.forEach(v => {
                        if (v.duration_seconds > 0 && v.progress_seconds > 0) sumP += Math.min((v.progress_seconds / v.duration_seconds) * 100, 100);
                    });
                    const overallProgress = allVids.length > 0 ? sumP / allVids.length : 0;
                    setContinueVideo({
                        video: matched.video, playlist: matched.playlist, playlistProgress: Math.round(overallProgress),
                        totalVideoCount: allVids.length, remainingSeconds: matched.video.duration_seconds > matched.video.progress_seconds ? matched.video.duration_seconds - matched.video.progress_seconds : 0,
                    });
                } else {
                    const vid = inProgressVideos[0];
                    setContinueVideo({
                        video: vid, playlist: null, playlistProgress: Math.round((vid.progress_seconds / (vid.duration_seconds || 1)) * 100),
                        totalVideoCount: null, remainingSeconds: vid.duration_seconds > vid.progress_seconds ? vid.duration_seconds - vid.progress_seconds : 0,
                    });
                }
            }

            const { data: allPlaylists } = await supabase.from('playlists')
                .select('id, title, created_at, playlist_videos(video:videos(is_completed, duration_seconds, url, source))')
                .eq('user_id', user.id).order('created_at', { ascending: false });

            if (allPlaylists) {
                const completed = allPlaylists.map(pl => {
                    const vids = (pl.playlist_videos || []).map(pv => pv.video).filter(Boolean);
                    const totalVids = vids.length;
                    const completedCount = vids.filter(v => v.is_completed).length;
                    const isCompleted = totalVids > 0 && completedCount === totalVids;
                    const totalDuration = vids.reduce((sum, v) => sum + (v.duration_seconds || 0), 0);
                    const firstVid = vids[0] || null;
                    return { ...pl, totalVids, completedCount, isCompleted, totalDuration, firstVid };
                }).filter(pl => pl.isCompleted).slice(0, 4);
                setCompletedPlaylists(completed);
            }

        } catch (err) {
            console.error('[Dashboard] fetch error:', err.message);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500" />
                </div>
            </Layout>
        );
    }

    const ytId = continueVideo ? extractYoutubeId(continueVideo.video?.url) : null;

    return (
        <Layout>
            <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 p-4 sm:p-6 md:p-8 pb-12">

                {/* ── TOPBAR ── */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="font-display text-xl sm:text-2xl font-bold text-ui-900 tracking-tight">
                            {getGreeting()}, {firstName} 👋
                        </h1>
                        <p className="text-sm text-ui-500 mt-1">
                            Here's your learning overview for today.
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                        <Link to="/dashboard/videos" className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 bg-white border border-ui-200 hover:bg-ui-50 text-ui-700 text-sm font-semibold rounded-lg shadow-sm transition-colors">
                            <Search className="w-4 h-4" /> Search
                        </Link>
                        <button onClick={() => navigate('/dashboard/videos')} className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-lg shadow-sm shadow-brand-500/20 transition-transform transform hover:-translate-y-0.5">
                            <Plus className="w-4 h-4" /> Add Video
                        </button>
                    </div>
                </div>

                {/* ── HERO (Dark Theme Preserved as requested) ── */}
                {continueVideo ? (
                    <div className="relative overflow-hidden rounded-2xl bg-ui-900 shadow-xl border border-ui-800">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-500 via-brand-400 to-transparent"></div>
                        <div className="absolute -top-32 -right-32 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute -bottom-20 left-1/4 w-64 h-64 bg-brand-500/5 rounded-full blur-2xl pointer-events-none"></div>

                        <div className="relative z-10 p-4 sm:p-6 md:p-8 flex flex-col md:flex-row gap-5 md:gap-8 items-start md:items-center justify-between">
                            <div className="flex-1 w-full min-w-0">
                                <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 mb-3.5 sm:mb-6">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 bg-brand-500/10 text-brand-400 text-[10px] font-bold uppercase tracking-wider rounded-full border border-brand-500/20">
                                        <Clock className="w-3 h-3" /> Continue where you left
                                    </span>
                                    {continueVideo.remainingSeconds > 0 && (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 bg-white/5 text-ui-300 text-[11px] font-medium rounded-full border border-white/10">
                                            <Clock className="w-3 h-3 text-brand-400" /> {formatProgress(continueVideo.remainingSeconds)} left
                                        </span>
                                    )}
                                </div>

                                {/* Mobile-optimized media + title row */}
                                <div className="flex items-start gap-3.5 md:block mb-4 md:mb-0">
                                    <Link
                                        to={continueVideo.playlist ? `/player/${continueVideo.playlist.id}` : `/video/${continueVideo.video.id}`}
                                        className="md:hidden relative w-28 sm:w-36 aspect-video rounded-xl overflow-hidden bg-ui-800 border border-ui-700 shadow-lg shrink-0 group"
                                    >
                                        {ytId ? (
                                            <img src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`} alt={continueVideo.video.title} className="w-full h-full object-cover opacity-85" />
                                        ) : (
                                            <div className="absolute inset-0 bg-gradient-to-br from-brand-900 to-ui-900"></div>
                                        )}
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                            <div className="w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-md">
                                                <Play className="w-3.5 h-3.5 ml-0.5 text-brand-600 fill-brand-600" />
                                            </div>
                                        </div>
                                    </Link>

                                    <div className="flex-1 min-w-0">
                                        <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-ui-400 mb-0.5 sm:mb-1">
                                            {continueVideo.playlist ? 'Playlist' : 'In progress'}
                                        </div>
                                        <h2 className="font-display text-lg sm:text-2xl md:text-3xl font-bold text-white leading-snug sm:leading-tight mb-1 sm:mb-2 line-clamp-2">
                                            {continueVideo.playlist?.title || continueVideo.video.title}
                                        </h2>
                                        <p className="text-xs sm:text-sm text-ui-300 md:mb-6 line-clamp-2 max-w-2xl">
                                            {continueVideo.playlist ? (
                                                <>Currently on: <span className="text-brand-400 font-semibold">{continueVideo.video.title}</span></>
                                            ) : (
                                                continueVideo.video.description || 'Continue watching this video'
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
                                    <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-ui-400">
                                        <Video className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-400" />
                                        <strong className="text-white">
                                            {continueVideo.totalVideoCount ? `${continueVideo.totalVideoCount} videos` : continueVideo.video.duration_seconds ? formatProgress(continueVideo.video.duration_seconds) : 'Video'}
                                        </strong>
                                    </div>
                                    {continueVideo.video.progress_seconds > 0 && (
                                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-ui-400">
                                            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-400" />
                                            Watched {formatProgress(continueVideo.video.progress_seconds)}
                                        </div>
                                    )}
                                </div>

                                <div className="mb-5 sm:mb-8 max-w-md">
                                    <div className="flex justify-between text-xs text-ui-400 mb-1.5 sm:mb-2">
                                        <span>{continueVideo.playlist ? 'Playlist Progress' : 'Video Progress'}</span>
                                        <strong className="text-brand-400">{continueVideo.playlistProgress}%</strong>
                                    </div>
                                    <div className="h-1.5 bg-ui-800 rounded-full overflow-hidden">
                                        <div className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full animate-fill-bar" style={{ width: `${continueVideo.playlistProgress}%` }}></div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2.5 sm:gap-3">
                                    <Link to={continueVideo.playlist ? `/player/${continueVideo.playlist.id}` : `/video/${continueVideo.video.id}`} className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-brand-600 hover:bg-brand-500 text-white text-sm sm:text-base font-semibold rounded-xl transition-all shadow-lg shadow-brand-500/20 hover:-translate-y-0.5">
                                        <Play className="w-4 h-4 fill-white" /> Resume {continueVideo.playlist ? 'Learning' : 'Video'}
                                    </Link>
                                    {continueVideo.playlist && (
                                        <Link to={`/playlist/${continueVideo.playlist.id}`} className="flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 text-sm sm:text-base font-medium rounded-xl transition-colors shrink-0">
                                            <List className="w-4 h-4" /> <span className="hidden sm:inline">View Playlist</span><span className="sm:hidden">Syllabus</span>
                                        </Link>
                                    )}
                                </div>
                            </div>

                            <div className="hidden md:flex w-64 shrink-0 flex-col items-center gap-4">
                                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-ui-800 border border-ui-700 shadow-2xl group">
                                    {ytId ? (
                                        <img src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`} alt={continueVideo.video.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-300" />
                                    ) : (
                                        <div className="absolute inset-0 bg-gradient-to-br from-brand-900 to-ui-900"></div>
                                    )}
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <Link to={continueVideo.playlist ? `/player/${continueVideo.playlist.id}` : `/video/${continueVideo.video.id}`} className="w-12 h-12 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-xl transform transition-transform group-hover:scale-110">
                                            <Play className="w-5 h-5 ml-1 text-brand-600 fill-brand-600" />
                                        </Link>
                                    </div>
                                </div>
                                <div className="text-center text-xs text-ui-400">
                                    <span className="block text-ui-200 font-semibold mb-0.5 line-clamp-1">{continueVideo.video.title}</span>
                                    {continueVideo.playlistProgress}% completed
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="relative overflow-hidden rounded-2xl bg-ui-900 shadow-xl border border-ui-800 p-5 sm:p-8 flex items-center gap-8">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-500 via-brand-400 to-transparent"></div>
                        <div className="flex-1">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-500/10 text-brand-400 text-[10px] font-bold uppercase tracking-wider rounded-full border border-brand-500/20 mb-4">
                                <Clock className="w-3 h-3" /> Continue where you left
                            </span>
                            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mb-2">Nothing in progress yet</h2>
                            <p className="text-ui-400 text-sm mb-6">Start watching a video or playlist and your progress will appear here.</p>
                            <div className="flex flex-wrap gap-3">
                                <Link to="/dashboard/playlists" className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-lg shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5">
                                    <Play className="w-4 h-4 fill-white" /> Browse Playlists
                                </Link>
                                <Link to="/dashboard/videos" className="flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium rounded-lg transition-colors">
                                    <Video className="w-4 h-4" /> My Videos
                                </Link>
                            </div>
                        </div>
                        <div className="hidden md:flex w-48 h-32 rounded-xl bg-ui-800 border border-ui-700 items-center justify-center text-ui-600">
                            <Video className="w-12 h-12" />
                        </div>
                    </div>
                )}

                {/* ── STAT CARDS ── */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl border border-ui-200 p-5 shadow-sm hover:shadow-md hover:border-ui-300 transition-all group">
                        <div className="w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 mb-4 group-hover:scale-110 transition-transform">
                            <Video className="w-5 h-5" />
                        </div>
                        <div className="font-display text-2xl font-bold text-ui-900 mb-1">{videoCount}</div>
                        <div className="text-xs font-medium text-ui-500 mb-3">Videos Saved</div>
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold bg-ui-50 text-ui-600 px-2 py-1 rounded-md">
                            <TrendingUp className="w-3 h-3 text-brand-500" /> in your library
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-ui-200 p-5 shadow-sm hover:shadow-md hover:border-ui-300 transition-all group">
                        <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center text-green-600 mb-4 group-hover:scale-110 transition-transform">
                            <Check className="w-5 h-5" />
                        </div>
                        <div className="font-display text-2xl font-bold text-ui-900 mb-1">{completedVideoCount}</div>
                        <div className="text-xs font-medium text-ui-500 mb-3">Videos Completed</div>
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold bg-ui-50 text-ui-600 px-2 py-1 rounded-md">
                            <TrendingUp className="w-3 h-3 text-green-500" /> {videoCount > 0 ? `${Math.round((completedVideoCount / videoCount) * 100)}% done` : 'Start learning'}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-ui-200 p-5 shadow-sm hover:shadow-md hover:border-ui-300 transition-all group">
                        <div className="w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 mb-4 group-hover:scale-110 transition-transform">
                            <List className="w-5 h-5" />
                        </div>
                        <div className="font-display text-2xl font-bold text-ui-900 mb-1">{playlistCount}</div>
                        <div className="text-xs font-medium text-ui-500 mb-3">Total Playlists</div>
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold bg-ui-50 text-ui-600 px-2 py-1 rounded-md">
                            <TrendingUp className="w-3 h-3 text-brand-500" /> {completedPlaylists.length > 0 ? `${completedPlaylists.length} completed` : 'Keep learning'}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-ui-200 p-5 shadow-sm hover:shadow-md hover:border-ui-300 transition-all group">
                        <div className="w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 mb-4 group-hover:scale-110 transition-transform">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div className="font-display text-2xl font-bold text-ui-900 mb-1">
                            {totalWatchSeconds >= 3600 ? `${Math.floor(totalWatchSeconds / 3600)}h` : totalWatchSeconds > 0 ? `${Math.floor(totalWatchSeconds / 60)}m` : '—'}
                        </div>
                        <div className="text-xs font-medium text-ui-500 mb-3">Hours Learned</div>
                        {totalWatchSeconds > 0 ? (
                            <div className="inline-flex items-center gap-1 text-[10px] font-bold bg-ui-50 text-ui-600 px-2 py-1 rounded-md">
                                <TrendingUp className="w-3 h-3 text-brand-500" /> {Math.floor(totalWatchSeconds / 60)} min total
                            </div>
                        ) : (
                            <div className="inline-flex items-center gap-1 text-[10px] font-bold bg-ui-50 text-ui-500 px-2 py-1 rounded-md">
                                Watch to track
                            </div>
                        )}
                    </div>
                </div>

                {/* ── CHARTS & RIGHT COLUMN ── */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">

                        {/* Charts */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white border border-ui-200 rounded-xl p-5 shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-bold text-ui-900 text-sm">Weekly Activity</h3>
                                    <span className="text-[10px] font-medium text-ui-500 uppercase tracking-wider">Last 7 Days</span>
                                </div>
                                <div className="h-48">
                                    {activityChartData ? (
                                        <Bar data={activityChartData} options={ACTIVITY_CHART_OPTIONS[isDark ? 'dark' : 'light']} />
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-ui-400 text-sm">Finish a lesson to see your chart!</div>
                                    )}
                                </div>
                            </div>

                            <div className="bg-white border border-ui-200 rounded-xl p-5 shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-bold text-ui-900 text-sm">Time Spent Learning</h3>
                                    <span className="text-[10px] font-medium text-ui-500 uppercase tracking-wider">Last 7 Days</span>
                                </div>
                                <div className="h-48">
                                    {timeSpentChartData ? (
                                        <TimeSpentChart dataDef={timeSpentChartData} />
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-ui-400 text-sm">Start watching to track time!</div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Completed Playlists */}
                        <div className="bg-white border border-ui-200 rounded-xl p-5 shadow-sm">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="font-bold text-ui-900 text-sm">Completed Playlists</h3>
                                <Link to="/dashboard/playlists" className="text-xs font-semibold text-brand-600 hover:text-brand-700">View all &rarr;</Link>
                            </div>

                            {completedPlaylists.length === 0 ? (
                                <div className="text-center py-8">
                                    <div className="text-3xl mb-3">🎯</div>
                                    <div className="text-sm font-bold text-ui-900 mb-1">No completed playlists yet</div>
                                    <div className="text-xs text-ui-500">Finish all videos in a playlist to see it here.</div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {completedPlaylists.map(pl => (
                                        <Link key={pl.id} to={`/playlist/${pl.id}`} className="flex items-center gap-4 p-3 rounded-xl hover:bg-ui-50 border border-transparent hover:border-ui-200 transition-all group">
                                            <div className="w-12 h-12 rounded-lg bg-ui-100 flex-shrink-0 overflow-hidden border border-ui-200 flex items-center justify-center text-ui-400">
                                                {pl.firstVid && pl.firstVid.source === 'youtube' && extractYoutubeId(pl.firstVid.url) ? (
                                                    <img src={`https://img.youtube.com/vi/${extractYoutubeId(pl.firstVid.url)}/mqdefault.jpg`} alt={pl.title} className="w-full h-full object-cover" />
                                                ) : (
                                                    <List className="w-5 h-5" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-sm font-bold text-ui-900 truncate mb-1 group-hover:text-brand-600 transition-colors">{pl.title}</h4>
                                                <div className="text-xs text-ui-500 flex items-center gap-2">
                                                    <span>{pl.totalVids} video{pl.totalVids !== 1 ? 's' : ''}</span>
                                                    <span>•</span>
                                                    <span>{new Date(pl.created_at).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                            <div className="hidden sm:flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md border border-green-100">
                                                <Check className="w-3 h-3" /> 100%
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="lg:col-span-1">
                        <div className="bg-white border border-ui-200 rounded-xl p-5 shadow-sm h-full">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="font-bold text-ui-900 text-sm">Recent Activity</h3>
                            </div>

                            {continueVideo ? (
                                <div className="relative pl-5 border-l-2 border-ui-100 space-y-6">
                                    <div className="relative">
                                        <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-brand-500 ring-4 ring-brand-50"></div>
                                        <div className="text-[10px] font-bold text-ui-400 uppercase tracking-wider mb-1">In progress</div>
                                        <div className="text-sm font-bold text-ui-900 leading-snug mb-1">{continueVideo.video.title}</div>
                                        <div className="text-xs text-ui-500 flex items-center gap-1.5">
                                            <Video className="w-3 h-3 text-brand-500" />
                                            {continueVideo.playlist?.title || 'Standalone video'} · {continueVideo.playlistProgress}% done
                                        </div>
                                    </div>

                                    {[{ time: 'Earlier today', title: 'Activity log coming soon', sub: 'Track your full history' }, { time: 'This week', title: 'Session tracking', sub: 'Per-day breakdown coming soon' }].map((item, i) => (
                                        <div key={i} className="relative opacity-50">
                                            <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-ui-200 border-2 border-white ring-2 ring-ui-100"></div>
                                            <div className="text-[10px] font-bold text-ui-400 uppercase tracking-wider mb-1">{item.time}</div>
                                            <div className="text-sm font-bold text-ui-900 leading-snug mb-1">{item.title}</div>
                                            <div className="text-xs text-ui-500">{item.sub}</div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <div className="text-3xl mb-3">📋</div>
                                    <div className="text-sm font-bold text-ui-900 mb-1">No activity yet</div>
                                    <div className="text-xs text-ui-500">Your history will appear here.</div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

            </div>
        </Layout>
    );
}
