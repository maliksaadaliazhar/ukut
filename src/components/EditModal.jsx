import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { X, Save, Edit3, Loader2 } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';
import toast from 'react-hot-toast';

export default function EditModal({ isOpen, onClose, entity, type, onSave }) {
    const { user } = useAuth();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen && entity) {
            setTitle(entity.title || '');
            setDescription(entity.description || '');
        }
    }, [isOpen, entity]);

    if (!isOpen || !entity) return null;

    const handleSave = async () => {
        if (!title.trim()) {
            toast.error("Title cannot be empty");
            return;
        }

        setLoading(true);
        try {
            const tableName = type === 'video' ? 'videos' : 'playlists';
            
            // Note: RLS will automatically block if the user doesn't own the row
            const { data, error } = await supabase
                .from(tableName)
                .update({ 
                    title: title.trim(), 
                    description: description.trim() 
                })
                .eq('id', entity.id)
                .eq('user_id', user.id) // Extra safety check ensuring ownership
                .select()
                .single();

            if (error) throw error;

            toast.success(`${type === 'video' ? 'Video' : 'Playlist'} updated successfully`);
            if (onSave) onSave(data);
            onClose();
        } catch (error) {
            console.error('Error updating:', error.message);
            toast.error("Failed to update. Make sure you are the creator.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#1a1d24] border border-[#2a2d35] rounded-2xl w-full max-w-lg shadow-2xl animate-in zoom-in-95">
                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b border-[#2a2d35]">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Edit3 className="w-5 h-5 text-blue-500" />
                        Edit {type === 'video' ? 'Video' : 'Playlist'}
                    </h2>
                    <button onClick={onClose} className="text-[#6c7693] hover:text-white transition-colors p-1 rounded-md hover:bg-white/5 disabled:opacity-50" disabled={loading}>
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                    <Input
                        label="Title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Enter title..."
                        disabled={loading}
                        autoFocus
                    />
                    
                    <div className="space-y-1">
                        <label className="block text-sm font-medium text-[#8c96ac]">
                            Description
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Add a description..."
                            disabled={loading}
                            rows={4}
                            className="w-full bg-[#0f1115] border border-[#2a2d35] rounded-xl px-4 py-3 text-white placeholder:text-[#4a5568] focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all resize-none shadow-inner"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="p-5 border-t border-[#2a2d35] flex justify-end gap-3 bg-[#16181d] rounded-b-2xl">
                    <Button variant="ghost" onClick={onClose} disabled={loading} className="text-[#8c96ac] hover:text-white">
                        Cancel
                    </Button>
                    <Button 
                        onClick={handleSave} 
                        isLoading={loading}
                        leftIcon={!loading && <Save className="w-4 h-4" />}
                    >
                        Save Changes
                    </Button>
                </div>
            </div>
        </div>
    );
}
