import React, { useState } from 'react';
import { X, FolderPlus } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';

export default function CreateBatchPlaylistModal({ isOpen, onClose, onSave, title = "Create new playlist" }) {
    const [playlistTitle, setPlaylistTitle] = useState('');
    const [playlistDesc, setPlaylistDesc] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async () => {
        if (!playlistTitle.trim()) return;
        setLoading(true);
        try {
            await onSave(playlistTitle, playlistDesc);
            setPlaylistTitle('');
            setPlaylistDesc('');
            onClose();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
                onClick={onClose}
            />
            
            <div className="relative bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] w-full max-w-lg flex flex-col animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-5 border-b border-[rgba(255,255,255,0.06)]">
                    <h2 className="text-xl font-bold text-[#F0F0F0] flex items-center gap-2">
                        <FolderPlus className="w-5 h-5 text-[#F4845F]" />
                        {title}
                    </h2>
                    <button onClick={onClose} className="text-[#4E5263] hover:text-[#F0F0F0] transition-colors p-1 rounded-md hover:bg-white/5 cursor-pointer">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-4">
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
                        placeholder="What are these videos about?"
                    />
                </div>

                <div className="p-5 border-t border-[rgba(255,255,255,0.06)] flex justify-end gap-3 bg-[#12141b] rounded-b-2xl">
                    <Button variant="ghost" onClick={onClose} className="text-[#8B8FA3] hover:text-[#F0F0F0]">
                        Cancel
                    </Button>
                    <Button 
                        onClick={handleSubmit} 
                        disabled={loading || !playlistTitle.trim()}
                        isLoading={loading}
                    >
                        Create
                    </Button>
                </div>
            </div>
        </div>
    );
}
