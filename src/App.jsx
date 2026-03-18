import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { Toaster } from 'react-hot-toast';
import Dashboard from './pages/Dashboard';
import PlaylistsDash from './pages/PlaylistsDash';
import AuthPage from './pages/AuthPage';
import PlaylistView from './pages/PlaylistView';
import VideosDash from './pages/VideosDash';
import VideoPlayer from './pages/VideoPlayer';
import Player from './pages/Player';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename="/ukut">
        <Toaster 
          position="top-center"
          toastOptions={{
            style: {
              background: '#0c0d10',
              color: '#fff',
              border: '1px solid #2a2d35',
              borderRadius: '12px'
            },
            success: {
              iconTheme: {
                primary: '#3b82f6',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        <Routes>
          <Route path="/" element={<AuthPage />} />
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
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
