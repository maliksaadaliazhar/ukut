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
            
            const { data, error } = await supabase
                .from(tableName)
                .update({ 
                    title: title.trim(), 
                    description: description.trim() 
                })
                .eq('id', entity.id)
                .eq('user_id', user.id)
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
            <div className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl w-full max-w-lg shadow-[0_16px_64px_rgba(0,0,0,0.5)] animate-in zoom-in-95">
                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b border-[rgba(255,255,255,0.06)]">
                    <h2 className="text-xl font-bold text-[#F0F0F0] flex items-center gap-2">
                        <Edit3 className="w-5 h-5 text-[#F4845F]" />
                        Edit {type === 'video' ? 'Video' : 'Playlist'}
                    </h2>
                    <button onClick={onClose} className="text-[#4E5263] hover:text-[#F0F0F0] transition-colors p-1 rounded-md hover:bg-white/5 disabled:opacity-50 cursor-pointer" disabled={loading}>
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
                        <label className="block text-xs font-semibold text-[#8B8FA3] uppercase tracking-[0.08em]">
                            Description
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Add a description..."
                            disabled={loading}
                            rows={4}
                            className="w-full bg-[#1c1e2a] border border-[rgba(255,255,255,0.06)] rounded-xl px-4 py-3 text-[#F0F0F0] placeholder:text-[#4E5263] focus:outline-none focus:ring-1 focus:ring-[#F4845F] focus:border-[#F4845F] transition-all resize-none"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="p-5 border-t border-[rgba(255,255,255,0.06)] flex justify-end gap-3 bg-[#12141b] rounded-b-2xl">
                    <Button variant="ghost" onClick={onClose} disabled={loading} className="text-[#8B8FA3] hover:text-[#F0F0F0]">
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
