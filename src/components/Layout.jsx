import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, PlaySquare, LogOut, Video, Menu, X } from 'lucide-react';

export default function Layout({ children }) {
    const { signOut, user } = useAuth();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const navigation = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'My Videos', href: '/dashboard/videos', icon: Video },
        { name: 'My Playlists', href: '/dashboard/playlists', icon: PlaySquare },
    ];

    return (
        <div className="min-h-screen bg-[#0f1115] text-white flex">
            {/* Mobile Header with Hamburger (Visible only on lg down) */}
            <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[#1a1d24] border-b border-[#2a2d35] z-30 flex items-center justify-between px-4">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center transform rotate-3">
                        <span className="text-white font-bold text-sm -rotate-3 z-10">UK</span>
                    </div>
                    <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-[#8c96ac]">
                        UKut
                    </span>
                </div>
                <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="p-2 text-[#8c96ac] hover:text-white hover:bg-[#2a2d35] rounded-xl transition-colors"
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
                fixed top-0 bottom-0 left-0 w-64 bg-[#1a1d24] border-r border-[#2a2d35] flex flex-col z-50 transition-transform duration-300 ease-in-out
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
                lg:translate-x-0 lg:z-10
            `}>
                <div className="h-16 flex items-center px-6 border-b border-[#2a2d35]">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center transform rotate-3 relative overflow-hidden group">
                            <span className="text-white font-bold text-sm -rotate-3 z-10">UK</span>
                            <div className="absolute inset-0 bg-blue-400 opacity-0 group-hover:opacity-20 transition-opacity"></div>
                        </div>
                        <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-[#8c96ac]">
                            UKut
                        </span>
                    </div>
                </div>

                <div className="flex-1 py-6 px-4 flex flex-col gap-2">
                    {navigation.map((item) => {
                        const isActive = location.pathname === item.href;
                        return (
                            <Link
                                key={item.name}
                                to={item.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                                    ? 'bg-blue-600/10 text-blue-500 font-medium'
                                    : 'text-[#8c96ac] hover:text-white hover:bg-[#2a2d35]/50'
                                    }`}
                            >
                                <item.icon className={`w-5 h-5 ${isActive ? 'text-blue-500' : ''}`} />
                                {item.name}
                            </Link>
                        );
                    })}
                </div>

                <div className="p-4 border-t border-[#2a2d35]">
                    <div className="flex items-center gap-3 px-4 py-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-sm font-semibold">
                            {user?.email?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex flex-col overflow-hidden">
                            <span className="text-sm font-medium truncate">{user?.email}</span>
                            <span className="text-xs text-[#8c96ac]">Free Plan</span>
                        </div>
                    </div>
                    <button
                        onClick={() => signOut()}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#8c96ac] hover:text-red-400 hover:bg-red-500/10 transition-all group"
                    >
                        <LogOut className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                        <span className="font-medium">Sign Out</span>
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 lg:ml-64 min-h-screen flex flex-col min-w-0">
                <main className="p-4 pt-20 lg:p-8 lg:pt-8 max-w-7xl mx-auto w-full flex-1">
                    {children}
                </main>
            </div>
        </div>
    );
}
