import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, PlaySquare, LogOut, Video, Menu, X, Users, ChevronRight } from 'lucide-react';
import ProfileEditModal from './ProfileEditModal';

export default function Layout({ children }) {
    const { signOut, user, profile } = useAuth();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(() => {
        const saved = localStorage.getItem('sidebar_collapsed');
        return saved === 'true';
    });

    const toggleCollapse = () => {
        const newVal = !isCollapsed;
        setIsCollapsed(newVal);
        localStorage.setItem('sidebar_collapsed', newVal);
    };

    const navigation = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'My Videos', href: '/dashboard/videos', icon: Video },
        { name: 'My Playlists', href: '/dashboard/playlists', icon: PlaySquare },
        { name: 'Friends', href: '/dashboard/friends', icon: Users },
    ];

    return (
        <div className="min-h-screen bg-[#0c0d10] text-[#F0F0F0] flex">
            {/* Mobile Header with Hamburger (Visible only on lg down) */}
            <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[#161821] border-b border-[rgba(255,255,255,0.06)] z-30 flex items-center justify-between px-4">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#F4845F] rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">UK</span>
                    </div>
                    <span className="text-xl font-bold text-[#F0F0F0]">
                        UKut
                    </span>
                </div>
                <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="p-2 text-[#8B8FA3] hover:text-white hover:bg-[rgba(255,255,255,0.05)] rounded-xl transition-colors"
                >
                    {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
            </div>

            {/* Backdrop for mobile drawer */}
            {isMobileMenuOpen && (
                <div 
                    className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar */}
            <div className={`
                fixed top-0 bottom-0 left-0 ${isCollapsed ? 'w-[72px]' : 'w-64'} bg-[#161821] border-r border-[rgba(255,255,255,0.06)] flex flex-col z-50 transition-all duration-300 ease-in-out
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
                lg:translate-x-0 lg:z-10
            `}>
                <div className={`h-16 flex items-center ${isCollapsed ? 'justify-center' : 'justify-start px-6'} border-b border-[rgba(255,255,255,0.06)] relative`}>
                    <Link to="/dashboard" className="flex items-center gap-3">
                        <div className="w-8 h-8 flex-shrink-0 bg-[#F4845F] rounded-lg flex items-center justify-center relative overflow-hidden group">
                            <span className="text-white font-bold text-sm z-10">UK</span>
                            <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
                        </div>
                        {!isCollapsed && (
                            <span className="text-xl font-bold text-[#F0F0F0] whitespace-nowrap">
                                UKut
                            </span>
                        )}
                    </Link>
                </div>

                {/* Floating Toggle Button */}
                <button
                    onClick={toggleCollapse}
                    className="hidden lg:flex absolute -right-3 top-5 w-6 h-6 bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-full items-center justify-center text-[#8B8FA3] hover:text-white hover:border-[#F4845F] hover:bg-[#1c1e2a] transition-all z-50 group hover:shadow-[0_0_10px_rgba(244,132,95,0.15)] cursor-pointer"
                    title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-300 ${isCollapsed ? '' : 'rotate-180'}`} />
                </button>

                <div className="flex-1 py-6 px-2 flex flex-col gap-1">
                    {navigation.map((item) => {
                        const isActive = location.pathname === item.href;
                        return (
                            <div key={item.name} className="relative group/nav">
                                <Link
                                    to={item.href}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className={`flex items-center gap-3 ${isCollapsed ? 'justify-center px-2' : 'px-4'} py-3 rounded-xl transition-all duration-200 ${isActive
                                        ? 'bg-[rgba(244,132,95,0.12)] text-[#F4845F] font-medium'
                                        : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.04)]'
                                        }`}
                                >
                                    <item.icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#F4845F]' : ''}`} />
                                    {!isCollapsed && item.name}
                                </Link>
                                {isCollapsed && (
                                    <div className="absolute left-[calc(100%+8px)] top-1/2 -translate-y-1/2 px-3 py-1.5 bg-[#1c1e2a] text-[#F0F0F0] text-sm font-medium rounded-lg opacity-0 pointer-events-none group-hover/nav:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-xl border border-[rgba(255,255,255,0.06)]">
                                        {item.name}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className={`p-4 border-t border-[rgba(255,255,255,0.06)] ${isCollapsed ? 'flex flex-col items-center gap-2' : ''}`}>
                    {isCollapsed ? (
                        <>
                            <button 
                                onClick={() => setIsProfileModalOpen(true)}
                                className="w-9 h-9 flex-shrink-0 rounded-full bg-gradient-to-tr from-[#F4845F] to-[#E8A87C] flex items-center justify-center text-sm font-semibold text-white overflow-hidden border border-[rgba(255,255,255,0.1)]"
                                title="Edit profile"
                            >
                                {profile?.avatar_url ? (
                                    <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    (profile?.first_name?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase()
                                )}
                            </button>
                            <button
                                onClick={() => signOut()}
                                className="p-2 rounded-xl text-[#8B8FA3] hover:text-red-400 hover:bg-[rgba(239,68,68,0.08)] transition-all cursor-pointer"
                                title="Sign Out"
                            >
                                <LogOut className="w-5 h-5" />
                            </button>
                        </>
                    ) : (
                        <>
                            <button 
                                onClick={() => setIsProfileModalOpen(true)}
                                className="w-full flex items-center gap-3 px-4 py-3 mb-2 rounded-xl hover:bg-[rgba(255,255,255,0.04)] transition-colors text-left group"
                            >
                                <div className="w-9 h-9 flex-shrink-0 rounded-full bg-gradient-to-tr from-[#F4845F] to-[#E8A87C] flex items-center justify-center text-sm font-semibold text-white overflow-hidden border border-[rgba(255,255,255,0.1)]">
                                    {profile?.avatar_url ? (
                                        <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                    ) : (
                                        (profile?.first_name?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase()
                                    )}
                                </div>
                                <div className="flex flex-col overflow-hidden">
                                    <span className="text-sm font-medium truncate text-[#F0F0F0] group-hover:text-white transition-colors">
                                        {profile?.first_name ? `${profile.first_name} ${profile.last_name}` : user?.email}
                                    </span>
                                    <span className="text-[11px] text-[#8B8FA3] truncate mt-0.5">
                                        {profile?.username ? `@${profile.username}` : 'Free Plan'}
                                    </span>
                                </div>
                            </button>
                            <button
                                onClick={() => signOut()}
                                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#8B8FA3] hover:text-red-400 hover:bg-[rgba(239,68,68,0.08)] transition-all group cursor-pointer"
                            >
                                <LogOut className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                                <span className="font-medium">Sign Out</span>
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Main Content Area */}
            <div className={`flex-1 ${isCollapsed ? 'lg:ml-[72px]' : 'lg:ml-64'} min-h-screen flex flex-col min-w-0 transition-all duration-300`}>
                <main className="p-4 pt-20 lg:p-8 lg:pt-8 max-w-7xl mx-auto w-full flex-1">
                    {children}
                </main>
            </div>

            <ProfileEditModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
        </div>
    );
}
