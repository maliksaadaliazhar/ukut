import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LayoutDashboard, Library, Youtube, Users, Search, Bell, Sun, Moon, ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

export default function Layout({ children }) {
    const { signOut, user, profile } = useAuth();
    const location = useLocation();
    const { isDark, toggleTheme } = useTheme();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
        try {
            return localStorage.getItem('ukut_sidebar_collapsed') === 'true';
        } catch {
            return false;
        }
    });

    const toggleSidebar = () => {
        setIsSidebarCollapsed(prev => {
            const next = !prev;
            try {
                localStorage.setItem('ukut_sidebar_collapsed', String(next));
            } catch {}
            return next;
        });
    };

    // Close profile dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isProfileOpen && !event.target.closest('.profile-dropdown-container')) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isProfileOpen]);

    const navigation = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Playlists', href: '/dashboard/playlists', icon: Library },
        { name: 'Saved Videos', href: '/dashboard/videos', icon: Youtube },
    ];

    const socialNav = [
        { name: 'Friends & Study Groups', href: '/dashboard/friends', icon: Users },
    ];

    return (
        <div className="flex h-[100dvh] w-full bg-ui-50 dark:bg-navy text-ui-900 font-sans antialiased overflow-hidden selection:bg-brand-200 selection:text-brand-900">
            
            {/* Mobile Header (Visible only on md down) */}
            <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-ui-200 z-30 flex items-center justify-between px-4">
                <Link to="/dashboard" className="flex items-center gap-2 text-brand-500 font-bold text-xl tracking-tight">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-brand-500">
                        <rect x="2" y="4" width="20" height="16" rx="4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M10 9L15 12L10 15V9Z" fill="currentColor"/>
                    </svg>
                    UKut
                </Link>
                <div className="flex items-center gap-1.5">
                    <button
                        onClick={toggleTheme}
                        className="p-2 text-ui-500 hover:text-ui-900 rounded-full hover:bg-ui-100 transition-colors cursor-pointer"
                        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                    >
                        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                    </button>

                    <div className="relative profile-dropdown-container">
                        <button
                            onClick={() => setIsProfileOpen(!isProfileOpen)}
                            className="flex items-center gap-1 p-1 hover:opacity-80 transition-opacity cursor-pointer"
                            aria-label="Account menu"
                        >
                            {profile?.avatar_url ? (
                                <img src={profile.avatar_url} alt="Avatar" className="w-8 h-8 rounded-full border border-ui-200 object-cover" />
                            ) : (
                                <div className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center text-xs font-bold text-white border border-ui-200">
                                    {(profile?.first_name?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase()}
                                </div>
                            )}
                        </button>

                        {isProfileOpen && (
                            <div className="absolute right-0 top-[calc(100%+8px)] w-48 bg-white rounded-xl shadow-card border border-ui-200 transition-all transform origin-top-right z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                <div className="p-3 border-b border-ui-100 bg-ui-50/50">
                                    <p className="text-sm font-semibold text-ui-900 truncate">
                                        {profile?.first_name ? `${profile.first_name} ${profile.last_name || ''}` : user?.email}
                                    </p>
                                    <p className="text-xs text-ui-500 truncate">
                                        {profile?.username ? `@${profile.username}` : 'Free Plan'}
                                    </p>
                                </div>
                                <div className="p-1">
                                    <Link
                                        to="/dashboard/profile"
                                        onClick={() => setIsProfileOpen(false)}
                                        className="block px-3 py-2 text-sm text-ui-600 hover:text-ui-900 hover:bg-ui-50 rounded-lg transition-colors"
                                    >
                                        Your Profile
                                    </Link>
                                    <button
                                        onClick={() => { setIsProfileOpen(false); signOut(); }}
                                        className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                    >
                                        Sign out
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ================= SIDEBAR (Desktop) ================= */}
            <aside className={`
                hidden md:flex bg-white border-r border-ui-200 flex-col flex-shrink-0 z-20 transition-all duration-300 ease-in-out
                ${isSidebarCollapsed ? 'md:w-0 md:border-r-0 md:overflow-hidden' : 'md:w-64'}
            `}>
                <div className="w-64 h-full flex flex-col">
                    {/* Logo & Collapse Button */}
                    <div className="h-16 flex items-center justify-between px-6 border-b border-ui-100 shrink-0">
                        <Link to="/dashboard" className="flex items-center gap-2 text-brand-500 font-bold text-xl tracking-tight">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-brand-500">
                                <rect x="2" y="4" width="20" height="16" rx="4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                                <path d="M10 9L15 12L10 15V9Z" fill="currentColor"/>
                            </svg>
                            UKut
                        </Link>
                        <button
                            onClick={toggleSidebar}
                            className="hidden md:flex p-1.5 text-ui-400 hover:text-ui-700 hover:bg-ui-100 rounded-lg transition-colors cursor-pointer"
                            title="Collapse sidebar"
                        >
                            <PanelLeftClose className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
                        <p className="px-3 text-xs font-semibold text-ui-400 uppercase tracking-wider mb-2">Learning Area</p>
                        
                        {navigation.map((item) => {
                            const isActive = location.pathname === item.href;
                            return (
                                <Link
                                    key={item.name}
                                    to={item.href}
                                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                                        isActive 
                                            ? 'bg-brand-50 text-brand-600' 
                                            : 'text-ui-600 hover:bg-ui-50 hover:text-ui-900'
                                    }`}
                                >
                                    <item.icon className="w-5 h-5 shrink-0" />
                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}

                        <div className="pt-6 pb-2">
                            <p className="px-3 text-xs font-semibold text-ui-400 uppercase tracking-wider mb-2">Social</p>
                        </div>
                        
                        {socialNav.map((item) => {
                            const isActive = location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
                            return (
                                <Link
                                    key={item.name}
                                    to={item.href}
                                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                                        isActive 
                                            ? 'bg-brand-50 text-brand-600' 
                                            : 'text-ui-600 hover:bg-ui-50 hover:text-ui-900'
                                    }`}
                                >
                                    <item.icon className="w-5 h-5 shrink-0" />
                                    <span>{item.name}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Storage/Upgrade Hook */}
                    <div className="p-4 m-4 bg-ui-50 rounded-lg border border-ui-100 shrink-0">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-ui-600">Study Goal</span>
                            <span className="text-xs font-semibold text-brand-600">80%</span>
                        </div>
                        <div className="w-full bg-ui-200 rounded-full h-1.5 mb-3">
                            <div className="bg-brand-500 h-1.5 rounded-full" style={{ width: '80%' }}></div>
                        </div>
                        <p className="text-xs text-ui-500 mb-3">4 hours learned this week. Keep it up!</p>
                    </div>
                </div>
            </aside>

            {/* ================= MAIN CONTENT AREA ================= */}
            <div className="flex-1 flex flex-col min-w-0 bg-ui-50 dark:bg-navy relative pt-16 md:pt-0">
                
                {/* Topbar */}
                <header className="hidden md:flex h-16 bg-white border-b border-ui-200 items-center justify-between px-8 z-10 sticky top-0 shrink-0">
                    {/* Left side: Toggle button + optional Logo when collapsed + Search */}
                    <div className="flex items-center gap-3 flex-1 max-w-lg">
                        <button
                            onClick={toggleSidebar}
                            className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
                                isSidebarCollapsed 
                                    ? 'text-brand-600 bg-brand-50 hover:bg-brand-100' 
                                    : 'text-ui-500 hover:text-ui-900 hover:bg-ui-100'
                            }`}
                            title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                        >
                            {isSidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
                        </button>

                        {isSidebarCollapsed && (
                            <Link to="/dashboard" className="flex items-center gap-2 text-brand-500 font-bold text-xl tracking-tight shrink-0 mr-2 transition-all">
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-brand-500">
                                    <rect x="2" y="4" width="20" height="16" rx="4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    <path d="M10 9L15 12L10 15V9Z" fill="currentColor"/>
                                </svg>
                                UKut
                            </Link>
                        )}

                        {/* Search */}
                        <div className="relative group flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ui-400 group-focus-within:text-brand-500 transition-colors" />
                            <input type="text" placeholder="Search playlists, videos, or concepts..." className="w-full pl-10 pr-4 py-2 bg-ui-50 border border-transparent rounded-lg text-sm focus:bg-white focus:border-brand-300 focus:ring-2 focus:ring-brand-100 outline-none transition-all placeholder:text-ui-400" />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-1">
                                <kbd className="px-1.5 py-0.5 text-[10px] font-medium text-ui-400 bg-white border border-ui-200 rounded">⌘</kbd>
                                <kbd className="px-1.5 py-0.5 text-[10px] font-medium text-ui-400 bg-white border border-ui-200 rounded">K</kbd>
                            </div>
                        </div>
                    </div>

                    {/* Global Actions */}
                    <div className="flex items-center gap-4 pl-4">
                        <button
                            onClick={toggleTheme}
                            className="p-2 text-ui-500 hover:text-ui-900 rounded-full hover:bg-ui-100 transition-colors cursor-pointer"
                            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                        >
                            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                        <button className="p-2 text-ui-500 hover:text-ui-900 rounded-full hover:bg-ui-100 transition-colors relative cursor-pointer">
                            <Bell className="w-5 h-5" />
                            <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 border-2 border-white rounded-full"></span>
                        </button>
                        <div className="h-8 w-px bg-ui-200 mx-1"></div>
                        
                        <div className="relative profile-dropdown-container">
                            <button 
                                onClick={() => setIsProfileOpen(!isProfileOpen)} 
                                className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
                            >
                                {profile?.avatar_url ? (
                                    <img src={profile.avatar_url} alt="Avatar" className="w-8 h-8 rounded-full border border-ui-200 object-cover" />
                                ) : (
                                    <div className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center text-xs font-bold text-white border border-ui-200">
                                        {(profile?.first_name?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase()}
                                    </div>
                                )}
                                <ChevronDown className="w-4 h-4 text-ui-400" />
                            </button>

                            {/* Dropdown */}
                            {isProfileOpen && (
                                <div className="absolute right-0 top-[calc(100%+8px)] w-48 bg-white rounded-xl shadow-card border border-ui-200 transition-all transform origin-top-right z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                    <div className="p-3 border-b border-ui-100 bg-ui-50/50">
                                        <p className="text-sm font-semibold text-ui-900 truncate">
                                            {profile?.first_name ? `${profile.first_name} ${profile.last_name || ''}` : user?.email}
                                        </p>
                                        <p className="text-xs text-ui-500 truncate">
                                            {profile?.username ? `@${profile.username}` : 'Free Plan'}
                                        </p>
                                    </div>
                                    <div className="p-1">
                                        <Link 
                                            to="/dashboard/profile" 
                                            onClick={() => setIsProfileOpen(false)}
                                            className="block px-3 py-2 text-sm text-ui-600 hover:text-ui-900 hover:bg-ui-50 rounded-lg transition-colors"
                                        >
                                            Your Profile
                                        </Link>
                                        <button 
                                            onClick={() => { setIsProfileOpen(false); signOut(); }} 
                                            className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                        >
                                            Sign out
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
                    {children}
                </main>
            </div>

            {/* ================= MOBILE BOTTOM TOOLBAR ================= */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-lg border-t border-ui-200 px-2 pb-[env(safe-area-inset-bottom)]">
                <div className="grid grid-cols-4 h-16 items-center">
                    {[
                        { name: 'Home', href: '/dashboard', icon: LayoutDashboard, exact: true },
                        { name: 'Playlists', href: '/dashboard/playlists', icon: Library, exact: false },
                        { name: 'Videos', href: '/dashboard/videos', icon: Youtube, exact: false },
                        { name: 'Friends', href: '/dashboard/friends', icon: Users, exact: false },
                    ].map((item) => {
                        const isActive = item.exact
                            ? location.pathname === item.href
                            : location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.name}
                                to={item.href}
                                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors relative ${
                                    isActive
                                        ? 'text-brand-600'
                                        : 'text-ui-500 hover:text-ui-900'
                                }`}
                            >
                                <div className={`px-3 py-1 rounded-full transition-colors ${isActive ? 'bg-brand-50' : ''}`}>
                                    <Icon className="w-5 h-5" />
                                </div>
                                <span className={`text-[11px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                                    {item.name}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
