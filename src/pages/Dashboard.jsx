import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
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

ChartJS.register(BarElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);


/* ─── SVG Icons (match HTML design exactly) ─── */
const IconVideo = ({ size = 18, style }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
        <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
);
const IconBook = ({ size = 18, style }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
        <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
        <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
    </svg>
);
const IconClock = ({ size = 18, style }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
        <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
);
const IconList = ({ size = 18, style }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
        <line x1="8" y1="6" x2="21" y2="6" />
        <line x1="8" y1="12" x2="21" y2="12" />
        <line x1="8" y1="18" x2="21" y2="18" />
        <line x1="3" y1="6" x2="3.01" y2="6" />
        <line x1="3" y1="12" x2="3.01" y2="12" />
        <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
);
const IconSearch = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);
const IconPlus = ({ size = 14 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
);
const IconPlay = ({ size = 15, fill = '#111' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill}>
        <path d="M8 5v14l11-7z" />
    </svg>
);
const IconListLines = ({ size = 14 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="4" y1="6" x2="20" y2="6" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="18" x2="14" y2="18" />
    </svg>
);
const IconCheck = ({ size = 10 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
);
const IconArrowUp = ({ size = 10 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
        <polyline points="18 15 12 9 6 15" />
    </svg>
);

/* ─── Chart helpers ─── */
const WEEKLY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CHART_COMMON_OPTIONS = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: { display: false },
        tooltip: {
            backgroundColor: 'rgba(12,14,21,0.9)',
            titleColor: '#F0F2F8',
            bodyColor: '#8B909E',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            padding: 10,
            cornerRadius: 8,
        },
    },
    scales: {
        x: {
            grid: { color: 'rgba(255,255,255,0.06)', drawBorder: false },
            ticks: { color: '#8B909E', font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 } },
            border: { display: false },
        },
        y: {
            grid: { color: 'rgba(255,255,255,0.06)', drawBorder: false },
            ticks: { color: '#8B909E', font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 } },
            border: { display: false },
        },
    },
};

// chart data is built dynamically from activity_logs in state

const ACTIVITY_CHART_OPTIONS = {
    ...CHART_COMMON_OPTIONS,
    plugins: {
        ...CHART_COMMON_OPTIONS.plugins,
        legend: {
            display: true,
            position: 'top',
            labels: {
                color: '#8B909E', boxWidth: 10, boxHeight: 10, borderRadius: 3,
                usePointStyle: false, padding: 14,
                font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 },
            },
        },
    },
};

function TimeSpentChart({ dataDef }) {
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
    return <Line ref={chartRef} data={data} options={CHART_COMMON_OPTIONS} />;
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
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);

    // Real data states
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
            // ── 1. Basic counts ──
            const [videosCountRes, playlistsCountRes, profileRes] = await Promise.all([
                supabase
                    .from('videos')
                    .select('id', { count: 'exact', head: true })
                    .eq('user_id', user.id),
                supabase
                    .from('playlists')
                    .select('id', { count: 'exact', head: true })
                    .eq('user_id', user.id),
                supabase
                    .from('profiles')
                    .select('total_watch_seconds')
                    .eq('id', user.id)
                    .single(),
            ]);
            setVideoCount(videosCountRes.count || 0);
            setPlaylistCount(playlistsCountRes.count || 0);
            setTotalWatchSeconds(profileRes.data?.total_watch_seconds || 0);

            // ── Weekly activity from activity_logs and completed videos ──
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
            const fromDate = sevenDaysAgo.toISOString().slice(0, 10);

            const [logsRes, recentCompletedRes] = await Promise.all([
                supabase
                    .from('activity_logs')
                    .select('seconds_watched, session_date')
                    .eq('user_id', user.id)
                    .gte('session_date', fromDate),
                supabase
                    .from('videos')
                    .select('updated_at')
                    .eq('user_id', user.id)
                    .eq('is_completed', true)
                    .gte('updated_at', fromDate)
            ]);

            const logs = logsRes.data || [];
            const recentVids = recentCompletedRes.data || [];

            if (logs.length > 0 || recentVids.length > 0) {
                const days = Array.from({ length: 7 }, (_, i) => {
                    const d = new Date();
                    d.setDate(d.getDate() - (6 - i));
                    return d.toISOString().slice(0, 10);
                });
                const labels = days.map(d =>
                    new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' })
                );

                // 1. Time Spent Learning (Hours)
                const hoursPerDay = days.map(d =>
                    Number((logs
                        .filter(l => l.session_date === d)
                        .reduce((sum, l) => sum + l.seconds_watched, 0) / 3600).toFixed(2))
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

                // 2. Weekly Activity (Videos/Readings max completion)
                const vidsPerDay = days.map(d => 
                    recentVids.filter(v => v.updated_at.startsWith(d)).length
                );
                const readingsPerDay = days.map(() => 0); // Placeholder until reading completion logic is fully built
                
                setActivityChartData({
                    labels,
                    datasets: [
                        {
                            label: 'Videos',
                            data: vidsPerDay,
                            backgroundColor: 'rgba(249,115,22,0.75)',
                            borderRadius: 6,
                            borderSkipped: false,
                        },
                        {
                            label: 'Readings',
                            data: readingsPerDay,
                            backgroundColor: 'rgba(249,115,22,0.35)',
                            borderRadius: 6,
                            borderSkipped: false,
                        },
                    ],
                });
            }

            // ── 2. Completed videos count ──
            const { count: completedVids } = await supabase
                .from('videos')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', user.id)
                .eq('is_completed', true);
            setCompletedVideoCount(completedVids || 0);

            // ── 3. "Continue where you left" ──
            // Find the most recently updated in-progress video that belongs to a playlist
            const { data: inProgressVideos } = await supabase
                .from('videos')
                .select('id, title, description, url, source, progress_seconds, duration_seconds')
                .eq('user_id', user.id)
                .eq('is_completed', false)
                .gt('progress_seconds', 0)
                .order('updated_at', { ascending: false })
                .limit(10);

            if (inProgressVideos && inProgressVideos.length > 0) {
                // Find which playlist this video belongs to (if any)
                const videoIds = inProgressVideos.map(v => v.id);
                const { data: pvRows } = await supabase
                    .from('playlist_videos')
                    .select(`
                        video_id,
                        playlist:playlists (
                            id,
                            title,
                            playlist_videos (
                                video:videos (
                                    progress_seconds,
                                    duration_seconds,
                                    is_completed
                                )
                            )
                        )
                    `)
                    .in('video_id', videoIds)
                    .limit(10);

                // Pick the first video that is in a playlist
                let matched = null;
                for (const vid of inProgressVideos) {
                    const pvRow = pvRows?.find(r => r.video_id === vid.id);
                    if (pvRow?.playlist) {
                        matched = { video: vid, playlist: pvRow.playlist };
                        break;
                    }
                }

                // If found in a playlist, compute that playlist's progress
                if (matched) {
                    const allVids = (matched.playlist.playlist_videos || [])
                        .map(pv => pv.video)
                        .filter(Boolean);
                    let sumP = 0;
                    allVids.forEach(v => {
                        if (v.duration_seconds > 0 && v.progress_seconds > 0) {
                            sumP += (v.progress_seconds / v.duration_seconds) * 100;
                        }
                    });
                    const overallProgress = allVids.length > 0 ? sumP / allVids.length : 0;
                    setContinueVideo({
                        video: matched.video,
                        playlist: matched.playlist,
                        playlistProgress: Math.round(overallProgress),
                        totalVideoCount: allVids.length,
                        remainingSeconds: matched.video.duration_seconds > matched.video.progress_seconds
                            ? matched.video.duration_seconds - matched.video.progress_seconds
                            : 0,
                    });
                } else {
                    // No playlist found — just use the first in-progress standalone video
                    const vid = inProgressVideos[0];
                    setContinueVideo({
                        video: vid,
                        playlist: null,
                        playlistProgress: Math.round((vid.progress_seconds / (vid.duration_seconds || 1)) * 100),
                        totalVideoCount: null,
                        remainingSeconds: vid.duration_seconds > vid.progress_seconds
                            ? vid.duration_seconds - vid.progress_seconds
                            : 0,
                    });
                }
            }

            // ── 4. Completed playlists ──
            const { data: allPlaylists } = await supabase
                .from('playlists')
                .select(`
                    id,
                    title,
                    created_at,
                    playlist_videos (
                        video:videos (
                            is_completed,
                            duration_seconds,
                            url,
                            source
                        )
                    )
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (allPlaylists) {
                const completed = allPlaylists
                    .map(pl => {
                        const vids = (pl.playlist_videos || []).map(pv => pv.video).filter(Boolean);
                        const totalVids = vids.length;
                        const completedCount = vids.filter(v => v.is_completed).length;
                        const isCompleted = totalVids > 0 && completedCount === totalVids;
                        const totalDuration = vids.reduce((sum, v) => sum + (v.duration_seconds || 0), 0);
                        const firstVid = vids[0] || null;
                        return { ...pl, totalVids, completedCount, isCompleted, totalDuration, firstVid };
                    })
                    .filter(pl => pl.isCompleted)
                    .slice(0, 4);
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
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F97316]" />
                </div>
            </Layout>
        );
    }

    const ytId = continueVideo ? extractYoutubeId(continueVideo.video?.url) : null;

    return (
        <Layout>
            {/* ── TOPBAR ── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
                <div>
                    <h1 style={{
                        fontFamily: 'var(--font-heading-dashboard)',
                        fontSize: 22, fontWeight: 700,
                        color: 'var(--dash-text-primary)',
                        letterSpacing: '-0.3px', margin: 0,
                    }}>
                        {getGreeting()}, {firstName} 👋
                    </h1>
                    <p style={{ fontSize: 13, color: 'var(--dash-text-secondary)', marginTop: 2 }}>
                        Here's your learning overview for today.
                    </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Link
                        to="/dashboard/videos"
                        className="dash-btn dash-btn-ghost"
                        style={{ textDecoration: 'none' }}
                    >
                        <IconSearch /> Search
                    </Link>
                    <button
                        className="dash-btn dash-btn-primary"
                        onClick={() => navigate('/dashboard/videos')}
                    >
                        <IconPlus /> Add Video
                    </button>
                </div>
            </div>

            {/* ── HERO ── */}
            {continueVideo ? (
                <div className="dash-hero-card">
                    <div className="dash-hero-accent-bar" />
                    <div className="dash-hero-inner">
                        {/* Tag row */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                            <div className="dash-hero-tag">
                                <IconClock size={11} />
                                Continue where you left
                            </div>
                            {continueVideo.remainingSeconds > 0 && (
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: 6,
                                    background: 'var(--dash-bg-elevated)', border: '1px solid var(--dash-border)',
                                    color: 'var(--dash-text-secondary)', fontSize: 12, fontWeight: 500,
                                    padding: '5px 12px', borderRadius: 10,
                                }}>
                                    <IconClock size={13} style={{ color: 'var(--orange)' }} />
                                    {formatProgress(continueVideo.remainingSeconds)} remaining
                                </div>
                            )}
                        </div>

                        {/* Body */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 32, alignItems: 'end' }}>
                            <div>
                                <div style={{
                                    fontSize: 11, fontWeight: 600, letterSpacing: '0.6px',
                                    textTransform: 'uppercase', color: 'var(--dash-text-muted)', marginBottom: 5,
                                }}>
                                    {continueVideo.playlist ? 'Continue where you left' : 'In progress'}
                                </div>
                                <div style={{
                                    fontFamily: 'var(--font-heading-dashboard)',
                                    fontSize: 21, fontWeight: 700,
                                    color: 'var(--dash-text-primary)',
                                    letterSpacing: '-0.3px', lineHeight: 1.25, marginBottom: 6,
                                }}>
                                    {continueVideo.playlist?.title || continueVideo.video.title}
                                </div>
                                <div style={{ fontSize: 13, color: 'var(--dash-text-secondary)', marginBottom: 18 }}>
                                    {continueVideo.playlist ? (
                                        <>Currently on: <span style={{ color: 'var(--orange)', fontWeight: 600 }}>{continueVideo.video.title}</span></>
                                    ) : (
                                        continueVideo.video.description || 'Continue watching this video'
                                    )}
                                </div>

                                {/* Meta chips */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--dash-text-secondary)' }}>
                                        <IconVideo size={13} style={{ color: 'var(--orange)', opacity: 0.8 }} />
                                        <strong style={{ color: 'var(--dash-text-primary)', fontWeight: 600 }}>
                                            {continueVideo.totalVideoCount
                                                ? `${continueVideo.totalVideoCount} videos`
                                                : continueVideo.video.duration_seconds
                                                    ? formatProgress(continueVideo.video.duration_seconds)
                                                    : 'Video'}
                                        </strong>
                                    </div>
                                    {continueVideo.video.progress_seconds > 0 && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--dash-text-secondary)' }}>
                                            <IconClock size={13} style={{ color: 'var(--orange)', opacity: 0.8 }} />
                                            Watched {formatProgress(continueVideo.video.progress_seconds)} so far
                                        </div>
                                    )}
                                </div>

                                {/* Progress */}
                                <div style={{ marginBottom: 22 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--dash-text-secondary)', marginBottom: 7 }}>
                                        <span>{continueVideo.playlist ? 'Playlist Progress' : 'Video Progress'}</span>
                                        <strong style={{ color: 'var(--orange)', fontWeight: 700, fontSize: 13 }}>
                                            {continueVideo.playlistProgress}%
                                        </strong>
                                    </div>
                                    <div className="dash-progress-bar">
                                        <div className="dash-progress-bar-fill" style={{ width: `${continueVideo.playlistProgress}%` }} />
                                    </div>
                                </div>

                                {/* Actions */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    {continueVideo.playlist ? (
                                        <Link
                                            to={`/player/${continueVideo.playlist.id}`}
                                            className="dash-btn dash-btn-primary"
                                            style={{ padding: '11px 22px', fontSize: 14, textDecoration: 'none' }}
                                        >
                                            <IconPlay size={15} fill="white" />
                                            Resume Learning
                                        </Link>
                                    ) : (
                                        <Link
                                            to={`/video/${continueVideo.video.id}`}
                                            className="dash-btn dash-btn-primary"
                                            style={{ padding: '11px 22px', fontSize: 14, textDecoration: 'none' }}
                                        >
                                            <IconPlay size={15} fill="white" />
                                            Resume Video
                                        </Link>
                                    )}
                                    {continueVideo.playlist && (
                                        <Link
                                            to={`/playlist/${continueVideo.playlist.id}`}
                                            className="dash-btn dash-btn-ghost"
                                            style={{ textDecoration: 'none' }}
                                        >
                                            <IconListLines size={14} />
                                            View Playlist
                                        </Link>
                                    )}
                                </div>
                            </div>

                            {/* Thumbnail */}
                            <div style={{ width: 200, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                                <div className="dash-hero-thumbnail">
                                    {ytId ? (
                                        <img
                                            src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                                            alt={continueVideo.video.title}
                                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.7 }}
                                        />
                                    ) : (
                                        <div style={{
                                            position: 'absolute', inset: 0,
                                            background: 'linear-gradient(135deg, rgba(249,115,22,0.15) 0%, rgba(249,115,22,0.05) 100%)',
                                        }} />
                                    )}
                                    {continueVideo.playlist ? (
                                        <Link
                                            to={`/player/${continueVideo.playlist.id}`}
                                            className="dash-hero-play-btn"
                                            style={{ position: 'relative', zIndex: 1 }}
                                        >
                                            <IconPlay size={17} fill="#111" />
                                        </Link>
                                    ) : (
                                        <Link
                                            to={`/video/${continueVideo.video.id}`}
                                            className="dash-hero-play-btn"
                                            style={{ position: 'relative', zIndex: 1 }}
                                        >
                                            <IconPlay size={17} fill="#111" />
                                        </Link>
                                    )}
                                </div>
                                <div style={{ fontSize: 11.5, color: 'var(--dash-text-secondary)', textAlign: 'center', lineHeight: 1.4 }}>
                                    <strong style={{ color: 'var(--dash-text-primary)', display: 'block', fontSize: 12 }}>
                                        {continueVideo.video.title.length > 30
                                            ? continueVideo.video.title.slice(0, 30) + '…'
                                            : continueVideo.video.title}
                                    </strong>
                                    {continueVideo.playlistProgress}% completed
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                /* ── Empty hero: no in-progress video ── */
                <div className="dash-hero-card" style={{ marginBottom: 20 }}>
                    <div className="dash-hero-accent-bar" />
                    <div className="dash-hero-inner" style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                        <div style={{ flex: 1 }}>
                            <div className="dash-hero-tag" style={{ marginBottom: 16 }}>
                                <IconClock size={11} />
                                Continue where you left
                            </div>
                            <div style={{
                                fontFamily: 'var(--font-heading-dashboard)',
                                fontSize: 20, fontWeight: 700,
                                color: 'var(--dash-text-primary)', marginBottom: 8,
                            }}>
                                Nothing in progress yet
                            </div>
                            <div style={{ fontSize: 13, color: 'var(--dash-text-secondary)', marginBottom: 20 }}>
                                Start watching a video or playlist and your progress will appear here.
                            </div>
                            <div style={{ display: 'flex', gap: 10 }}>
                                <Link
                                    to="/dashboard/playlists"
                                    className="dash-btn dash-btn-primary"
                                    style={{ textDecoration: 'none', padding: '11px 22px', fontSize: 14 }}
                                >
                                    <IconPlay size={15} fill="white" /> Browse Playlists
                                </Link>
                                <Link
                                    to="/dashboard/videos"
                                    className="dash-btn dash-btn-ghost"
                                    style={{ textDecoration: 'none' }}
                                >
                                    <IconVideo size={14} /> My Videos
                                </Link>
                            </div>
                        </div>
                        <div className="dash-hero-thumbnail" style={{ flexShrink: 0 }}>
                            <div style={{
                                position: 'absolute', inset: 0,
                                background: 'linear-gradient(135deg, rgba(249,115,22,0.15) 0%, rgba(249,115,22,0.05) 100%)',
                            }} />
                            <div style={{ color: 'var(--dash-text-muted)', position: 'relative', zIndex: 1 }}>
                                <IconVideo size={32} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── STAT CARDS ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 20 }}>
                {/* Videos Saved */}
                <div className="dash-stat-card">
                    <div className="dash-stat-icon">
                        <IconVideo size={18} style={{ color: 'var(--orange)' }} />
                    </div>
                    <div style={{ fontFamily: 'var(--font-heading-dashboard)', fontSize: 26, fontWeight: 700, color: 'var(--dash-text-primary)', letterSpacing: '-0.5px', lineHeight: 1, marginBottom: 5 }}>
                        {videoCount}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--dash-text-secondary)', fontWeight: 500, marginBottom: 10 }}>Videos Saved</div>
                    <span className="dash-stat-change">
                        <IconArrowUp size={10} /> in your library
                    </span>
                </div>

                {/* Videos Completed */}
                <div className="dash-stat-card">
                    <div className="dash-stat-icon">
                        <IconCheck size={18} />
                    </div>
                    <div style={{ fontFamily: 'var(--font-heading-dashboard)', fontSize: 26, fontWeight: 700, color: 'var(--dash-text-primary)', letterSpacing: '-0.5px', lineHeight: 1, marginBottom: 5 }}>
                        {completedVideoCount}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--dash-text-secondary)', fontWeight: 500, marginBottom: 10 }}>Videos Completed</div>
                    <span className="dash-stat-change">
                        <IconArrowUp size={10} />
                        {videoCount > 0 ? `${Math.round((completedVideoCount / videoCount) * 100)}% done` : 'Start learning'}
                    </span>
                </div>

                {/* Total Playlists */}
                <div className="dash-stat-card">
                    <div className="dash-stat-icon">
                        <IconList size={18} style={{ color: 'var(--orange)' }} />
                    </div>
                    <div style={{ fontFamily: 'var(--font-heading-dashboard)', fontSize: 26, fontWeight: 700, color: 'var(--dash-text-primary)', letterSpacing: '-0.5px', lineHeight: 1, marginBottom: 5 }}>
                        {playlistCount}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--dash-text-secondary)', fontWeight: 500, marginBottom: 10 }}>Total Playlists</div>
                    <span className="dash-stat-change">
                        <IconArrowUp size={10} />
                        {completedPlaylists.length > 0 ? `${completedPlaylists.length} completed` : 'Keep learning'}
                    </span>
                </div>

                {/* Hours Learned */}
                <div className="dash-stat-card">
                    <div className="dash-stat-icon">
                        <IconClock size={18} style={{ color: 'var(--orange)' }} />
                    </div>
                    <div style={{ fontFamily: 'var(--font-heading-dashboard)', fontSize: 26, fontWeight: 700, color: 'var(--dash-text-primary)', letterSpacing: '-0.5px', lineHeight: 1, marginBottom: 5 }}>
                        {totalWatchSeconds >= 3600
                            ? `${Math.floor(totalWatchSeconds / 3600)}h`
                            : totalWatchSeconds > 0
                                ? `${Math.floor(totalWatchSeconds / 60)}m`
                                : '—'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--dash-text-secondary)', fontWeight: 500, marginBottom: 10 }}>Hours Learned</div>
                    {totalWatchSeconds > 0 ? (
                        <span className="dash-stat-change">
                            <IconArrowUp size={10} /> {Math.floor(totalWatchSeconds / 60)} min total
                        </span>
                    ) : (
                        <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 6,
                            background: 'var(--dash-bg-elevated)', color: 'var(--dash-text-muted)',
                        }}>
                            Watch to track
                        </span>
                    )}
                </div>
            </div>

            {/* ── CHARTS + RIGHT COLUMN ── */}
            <div className="dash-content-grid" style={{ marginBottom: 20 }}>
                {/* LEFT */}
                <div>
                    {/* Charts row */}
                    <div className="dash-content-grid-full" style={{ marginBottom: 20 }}>
                        <div className="dash-card">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                                <span className="dash-section-title">Weekly Activity</span>
                                <span style={{ fontSize: 11, color: 'var(--dash-text-muted)' }}>Last 7 days</span>
                            </div>
                            <div className="dash-chart-wrap">
                                {activityChartData ? (
                                    <Bar data={activityChartData} options={ACTIVITY_CHART_OPTIONS} />
                                ) : (
                                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--dash-text-muted)', fontSize: 13 }}>
                                        No completions yet — finish a lesson to see your chart!
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="dash-card">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                                <span className="dash-section-title">Time Spent Learning</span>
                                <span style={{ fontSize: 11, color: 'var(--dash-text-muted)' }}>Last 7 days</span>
                            </div>
                            <div className="dash-chart-wrap">
                                {timeSpentChartData ? (
                                    <TimeSpentChart dataDef={timeSpentChartData} />
                                ) : (
                                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--dash-text-muted)', fontSize: 13 }}>
                                        No activity yet — start watching to track time!
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Completed Playlists */}
                    <div className="dash-card">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                            <span className="dash-section-title">Completed Playlists</span>
                            <Link to="/dashboard/playlists" className="dash-section-link" style={{ textDecoration: 'none' }}>
                                View all →
                            </Link>
                        </div>

                        {completedPlaylists.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '32px 0' }}>
                                <div style={{ fontSize: 32, marginBottom: 10 }}>🎯</div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dash-text-primary)', marginBottom: 4 }}>
                                    No completed playlists yet
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--dash-text-secondary)' }}>
                                    Finish all videos in a playlist to see it here.
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {completedPlaylists.map(pl => (
                                    <Link
                                        key={pl.id}
                                        to={`/playlist/${pl.id}`}
                                        className="dash-completed-item"
                                        style={{ textDecoration: 'none' }}
                                    >
                                        <div className="dash-completed-thumb" style={{ overflow: 'hidden', padding: 0 }}>
                                            {pl.firstVid && pl.firstVid.source === 'youtube' && extractYoutubeId(pl.firstVid.url) ? (
                                                <img 
                                                    src={`https://img.youtube.com/vi/${extractYoutubeId(pl.firstVid.url)}/mqdefault.jpg`} 
                                                    alt={pl.title} 
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                                />
                                            ) : (
                                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--dash-bg-elevated)', color: 'var(--dash-text-muted)' }}>
                                                    <IconList size={18} />
                                                </div>
                                            )}
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--dash-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 2 }}>
                                                {pl.title}
                                            </div>
                                            <div style={{ fontSize: 11.5, color: 'var(--dash-text-secondary)' }}>
                                                {pl.totalVids} video{pl.totalVids !== 1 ? 's' : ''}
                                                {pl.totalDuration > 0 ? ` · ${formatProgress(pl.totalDuration)}` : ''}
                                                {' · Completed '}
                                                {new Date(pl.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                            </div>
                                        </div>
                                        <span className="dash-completed-badge">
                                            <IconCheck size={10} /> 100%
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT COLUMN — Recent Activity placeholder */}
                <div>
                    <div className="dash-card">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                            <span className="dash-section-title">Recent Activity</span>
                            <span style={{ fontSize: 11, color: 'var(--dash-text-muted)', fontStyle: 'italic' }}>Coming soon</span>
                        </div>

                        {/* Show in-progress video as a recent activity item if available */}
                        {continueVideo ? (
                            <div className="dash-activity-timeline">
                                <div style={{ position: 'relative' }}>
                                    <div className="dash-timeline-dot" />
                                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--dash-text-muted)', marginBottom: 3 }}>
                                        In progress
                                    </div>
                                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dash-text-primary)', lineHeight: 1.4 }}>
                                        {continueVideo.video.title.length > 45
                                            ? continueVideo.video.title.slice(0, 45) + '…'
                                            : continueVideo.video.title}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--dash-text-secondary)', marginTop: 3 }}>
                                        <IconVideo size={11} style={{ color: 'var(--orange)' }} />
                                        {continueVideo.playlist?.title || 'Standalone video'} · {continueVideo.playlistProgress}% done
                                    </div>
                                </div>

                                {/* Placeholder upcoming items */}
                                {[
                                    { time: 'Earlier today', title: 'Activity log coming soon', sub: 'Track your full history' },
                                    { time: 'This week', title: 'Session tracking', sub: 'Per-day breakdown coming soon' },
                                ].map((item, i) => (
                                    <div key={i} style={{ position: 'relative', opacity: 0.4 }}>
                                        <div className="dash-timeline-dot dash-timeline-dot-action" />
                                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--dash-text-muted)', marginBottom: 3 }}>
                                            {item.time}
                                        </div>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dash-text-primary)', lineHeight: 1.4 }}>
                                            {item.title}
                                        </div>
                                        <div style={{ fontSize: 11.5, color: 'var(--dash-text-secondary)', marginTop: 3 }}>
                                            {item.sub}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '32px 0' }}>
                                <div style={{ fontSize: 32, marginBottom: 10 }}>📋</div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dash-text-primary)', marginBottom: 4 }}>
                                    No activity yet
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--dash-text-secondary)' }}>
                                    Your learning history will appear here once you start watching.
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    );
}
