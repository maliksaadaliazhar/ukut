import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { X, Plus, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AddVideoToPlaylistModal({ isOpen, onClose, videosToImport }) {
    const { user } = useAuth();
    const [playlists, setPlaylists] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (isOpen && user?.id) {
            fetchPlaylists();
        }
    }, [isOpen, user?.id]);

    const fetchPlaylists = async () => {
        try {
            const { data, error } = await supabase
                .from('playlists')
                .select('id, title')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPlaylists(data || []);
        } catch (error) {
            console.error('Error fetching playlists:', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddToPlaylist = async (playlistId) => {
        setSaving(true);
        try {
            // Get current max position
            const { data: existingLinks, error: linksError } = await supabase
                .from('playlist_videos')
                .select('position')
                .eq('playlist_id', playlistId)
                .order('position', { ascending: false })
                .limit(1);

            if (linksError) throw linksError;

            let startPosition = existingLinks && existingLinks.length > 0 ? existingLinks[0].position + 1 : 0;

            const linkingToInsert = videosToImport.map((video, index) => ({
                playlist_id: playlistId,
                video_id: video.id,
                position: startPosition + index
            }));

            const { error: insertError } = await supabase
                .from('playlist_videos')
                .insert(linkingToInsert);

            if (insertError) throw insertError;

            toast.success(`Added ${videosToImport.length} video(s) to playlist.`);
            onClose();
        } catch (error) {
            console.error('Error adding to playlist:', error.message);
            toast.error('Failed to add to playlist.');
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center p-5 border-b border-slate-100">
                    <h3 className="text-lg font-bold text-slate-900">Add to Playlist</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-900 transition-colors p-1 rounded-md hover:bg-slate-100">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                
                <div className="p-5 max-h-[60vh] overflow-y-auto">
                    <p className="text-sm text-slate-500 mb-4">
                        Select a playlist to add {videosToImport.length} video(s) to.
                    </p>

                    {loading ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
                        </div>
                    ) : playlists.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-sm">
                            You don't have any playlists yet.
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {playlists.map(playlist => (
                                <button
                                    key={playlist.id}
                                    onClick={() => handleAddToPlaylist(playlist.id)}
                                    disabled={saving}
                                    className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-brand-50 text-left transition-colors group disabled:opacity-50"
                                >
                                    <span className="font-semibold text-slate-700 group-hover:text-brand-700">{playlist.title}</span>
                                    <Plus className="w-4 h-4 text-slate-400 group-hover:text-brand-500" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div className="p-5 border-t border-slate-100 bg-slate-50 flex justify-end">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
