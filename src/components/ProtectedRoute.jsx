import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
    const { user, profile, loading, profileChecked } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0f1115] flex items-center justify-center text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F4845F]"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/signup" />;
    }

    // Wait for profile to actually load before rendering children
    if (!profileChecked) {
        return (
            <div className="min-h-screen bg-[#0f1115] flex items-center justify-center text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#F4845F]"></div>
            </div>
        );
    }

    // If they are logged in but don't have a completed profile, force them to onboarding
    if (!profile) {
        return <Navigate to="/onboarding" />;
    }

    return children;
}
