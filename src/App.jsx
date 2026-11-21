import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import { Toaster } from 'react-hot-toast';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import PlaylistsDash from './pages/PlaylistsDash';
import AuthPage from './pages/AuthPage';
import Onboarding from './pages/Onboarding';
import PlaylistView from './pages/PlaylistView';
import VideosDash from './pages/VideosDash';
import VideoPlayer from './pages/VideoPlayer';
import Player from './pages/Player';
import FriendsDash from './pages/FriendsDash';
import ProfilePage from './pages/ProfilePage';

function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Toaster 
          position="top-center"
          toastOptions={{
            style: {
              background: '#161821',
              color: '#F0F0F0',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '12px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
            },
            success: {
              iconTheme: {
                primary: '#4ADE80',
                secondary: '#161821',
              },
            },
            error: {
              iconTheme: {
                primary: '#EF4444',
                secondary: '#161821',
              },
            },
          }}
        />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<AuthPage />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/videos"
            element={
              <ProtectedRoute>
                <VideosDash />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/playlists"
            element={
              <ProtectedRoute>
                <PlaylistsDash />
              </ProtectedRoute>
            }
          />
          <Route
            path="/playlist/:id"
            element={
              <ProtectedRoute>
                <PlaylistView />
              </ProtectedRoute>
            }
          />
          <Route path="/player/:id" element={<Player />} />
          <Route
            path="/video/:id"
            element={
              <ProtectedRoute>
                <VideoPlayer />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/friends"
            element={
              <ProtectedRoute>
                <FriendsDash />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
