import React, { useState } from 'react';
import { X, FolderPlus } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';

export default function CreateBatchPlaylistModal({ isOpen, onClose, onSubmit, selectedCount = 0, isMerge = false }) {
    const [playlistTitle, setPlaylistTitle] = useState('');
    const [playlistDesc, setPlaylistDesc] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async () => {
        if (!playlistTitle.trim()) return;
        setLoading(true);
        try {
            await onSubmit(playlistTitle, playlistDesc);
            setPlaylistTitle('');
            setPlaylistDesc('');
            // onClose is typically called by the parent after success, but we can keep it here or leave to parent
        } finally {
            setLoading(false);
        }
    };

    const title = isMerge ? "Merge Playlists" : "Create new playlist";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-ui-900/40 backdrop-blur-sm transition-opacity" 
                onClick={onClose}
            />
            
            <div className="relative bg-white border border-ui-200 rounded-2xl shadow-xl w-full max-w-lg flex flex-col animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-5 border-b border-ui-100">
                    <h2 className="text-xl font-bold text-ui-900 flex items-center gap-2">
                        <FolderPlus className="w-5 h-5 text-brand-500" />
                        {title}
                    </h2>
                    <button onClick={onClose} className="text-ui-400 hover:text-ui-900 transition-colors p-1 rounded-md hover:bg-ui-50 cursor-pointer">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-4">
                    {selectedCount > 0 && (
                        <div className="text-sm text-ui-500 mb-2">
                            {isMerge ? `Merging ${selectedCount} playlists into a new one.` : `Adding ${selectedCount} videos to a new playlist.`}
                        </div>
                    )}
                    <Input
                        label="Playlist Name"
                        value={playlistTitle}
                        onChange={(e) => setPlaylistTitle(e.target.value)}
                        placeholder="e.g. My Favorites"
                        autoFocus
                    />
                    <Input
                        label="Description (Optional)"
                        value={playlistDesc}
                        onChange={(e) => setPlaylistDesc(e.target.value)}
                        placeholder="What is this playlist about?"
                    />
                </div>

                <div className="p-5 border-t border-ui-100 flex justify-end gap-3 bg-ui-50/50 rounded-b-2xl">
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button 
                        onClick={handleSubmit} 
                        disabled={loading || !playlistTitle.trim()}
                        isLoading={loading}
                    >
                        {isMerge ? 'Merge Playlists' : 'Create Playlist'}
                    </Button>
                </div>
            </div>
        </div>
    );
}
