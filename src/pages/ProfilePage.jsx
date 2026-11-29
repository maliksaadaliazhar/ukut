import { useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Camera, Plus, Edit2, AtSign, Loader2, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
    const { user, profile, updateProfile } = useAuth();
    
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    
    const [firstName, setFirstName] = useState(profile?.first_name || '');
    const [lastName, setLastName] = useState(profile?.last_name || '');
    const [username, setUsername] = useState(profile?.username || '');
    
    const fileInputRef = useRef(null);

    const handleSave = async () => {
        setLoading(true);
        try {
            const updates = {
                first_name: firstName,
                last_name: lastName,
                username: username
            };
            
            const { error } = await supabase
                .from('profiles')
                .update(updates)
                .eq('id', user.id);
                
            if (error) {
                if (error.code === '23505' && error.message.includes('username')) {
                    throw new Error('Username already taken.');
                }
                throw error;
            }
            
            await updateProfile();
            setIsEditing(false);
            toast.success('Profile updated successfully!');
        } catch (error) {
            console.error('Error updating profile:', error.message);
            toast.error(error.message || 'Failed to update profile.');
        } finally {
            setLoading(false);
        }
    };

    const handleAvatarUpload = async (event) => {
        try {
            setUploading(true);
            const file = event.target.files[0];
            if (!file) return;

            const fileExt = file.name.split('.').pop();
            const filePath = `${user.id}-${Math.random()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            const { error: updateError } = await supabase
                .from('profiles')
                .update({ avatar_url: publicUrl })
                .eq('id', user.id);

            if (updateError) throw updateError;

            await updateProfile();
            toast.success('Avatar updated successfully!');
        } catch (error) {
            console.error('Error uploading avatar:', error.message);
            toast.error('Error uploading avatar.');
        } finally {
            setUploading(false);
        }
    };

    const getInitials = () => {
        if (profile?.first_name && profile?.last_name) {
            return `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase();
        }
        if (profile?.first_name) {
            return profile.first_name[0].toUpperCase();
        }
        return user?.email?.charAt(0).toUpperCase() || 'U';
    };

    const displayName = profile?.first_name ? `${profile.first_name} ${profile.last_name || ''}`.trim() : user?.email;

    return (
        <Layout>
            <div className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 sm:px-6 sm:py-12 relative z-10">

                <div className="mb-6 sm:mb-8 text-center sm:text-left">
                    <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-2">My Profile</h1>
                    <p className="text-slate-600 text-sm sm:text-base">Manage your personal information and identity.</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
                    
                    {/* Header decorative block */}
                    <div className="h-24 w-full bg-gradient-to-r from-slate-100 to-slate-50 border-b border-slate-100 absolute top-0 left-0 z-0"></div>

                    {!isEditing ? (
                        /* VIEW MODE */
                        <div className="relative z-10 p-5 sm:p-8 flex flex-col animate-in fade-in duration-300">
                            <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 mb-8">
                                <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 mt-4 sm:mt-8">
                                    
                                    <div className="w-28 h-28 rounded-full bg-brand-50 border-4 border-white text-brand-600 flex items-center justify-center font-display font-bold text-4xl shadow-md ring-1 ring-slate-100 shrink-0 overflow-hidden">
                                        {profile?.avatar_url ? (
                                            <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                        ) : (
                                            getInitials()
                                        )}
                                    </div>
                                    
                                    <div className="text-center sm:text-left pb-1">
                                        <h2 className="font-display text-2xl font-bold text-slate-900 leading-tight">{displayName}</h2>
                                        <p className="text-slate-500 font-medium mt-1">{profile?.username ? `@${profile.username}` : user?.email}</p>
                                    </div>
                                </div>

                                <div className="mt-4 sm:mt-12">
                                    <button 
                                        onClick={() => setIsEditing(true)} 
                                        className="bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 text-slate-700 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center gap-2"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                        Edit Profile
                                    </button>
                                </div>
                            </div>

                            <div className="border-t border-slate-100 pt-8 grid grid-cols-1 sm:grid-cols-2 gap-8">
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">First Name</label>
                                    <div className="text-slate-900 font-medium text-lg">{profile?.first_name || '—'}</div>
                                </div>
                                
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Last Name</label>
                                    <div className="text-slate-900 font-medium text-lg">{profile?.last_name || '—'}</div>
                                </div>
                                
                                <div className="sm:col-span-2">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Username</label>
                                    <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 px-4 py-2 rounded-lg text-slate-700 font-medium">
                                        <AtSign className="w-4 h-4 text-slate-400" />
                                        {profile?.username || '—'}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* EDIT MODE */
                        <div className="relative z-10 p-5 sm:p-8 flex flex-col animate-in fade-in duration-300">
                            <div className="flex items-center justify-between mb-8 mt-4 sm:mt-8">
                                <h2 className="font-display text-xl font-bold text-slate-900">Edit Profile</h2>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8 mb-8 pb-8 border-b border-slate-100">
                                <div 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="relative group cursor-pointer shrink-0"
                                >
                                    <div className={`w-28 h-28 rounded-full bg-brand-50 border-4 border-white text-brand-600 flex items-center justify-center font-display font-bold text-4xl shadow-md ring-1 ring-slate-100 transition-all ${uploading ? 'opacity-50' : 'group-hover:blur-[2px]'} overflow-hidden`}>
                                        {profile?.avatar_url ? (
                                            <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                        ) : (
                                            getInitials()
                                        )}
                                    </div>
                                    
                                    {!uploading && (
                                        <div className="absolute inset-0 rounded-full bg-slate-900/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Camera className="w-8 h-8 text-white drop-shadow-md" />
                                        </div>
                                    )}

                                    {uploading && (
                                        <div className="absolute inset-0 rounded-full flex flex-col items-center justify-center">
                                            <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
                                        </div>
                                    )}

                                    <div className="absolute bottom-0 right-0 w-8 h-8 bg-brand-600 border-2 border-white rounded-full flex items-center justify-center shadow-sm text-white group-hover:scale-110 transition-transform">
                                        <Plus className="w-4 h-4" />
                                    </div>
                                </div>
                                
                                <div className="text-center sm:text-left flex-1">
                                    <h3 className="text-sm font-bold text-slate-900 mb-1">Profile Picture</h3>
                                    <p className="text-xs text-slate-500 max-w-xs leading-relaxed mb-4">Upload a new picture. We recommend a square image at least 400x400px.</p>
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        onChange={handleAvatarUpload} 
                                        accept="image/*" 
                                        className="hidden" 
                                    />
                                    <button 
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={uploading}
                                        className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2 mx-auto sm:mx-0"
                                    >
                                        <UploadCloud className="w-4 h-4" />
                                        {uploading ? 'Uploading...' : 'Upload Image'}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">First Name</label>
                                        <input 
                                            type="text" 
                                            value={firstName}
                                            onChange={(e) => setFirstName(e.target.value)}
                                            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-900 font-medium focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all shadow-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">Last Name</label>
                                        <input 
                                            type="text" 
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-900 font-medium focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all shadow-sm"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Username</label>
                                    <div className="relative group/input">
                                        <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within/input:text-brand-500 transition-colors" />
                                        <input 
                                            type="text" 
                                            value={username}
                                            onChange={(e) => setUsername(e.target.value)}
                                            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-900 font-medium focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all shadow-sm"
                                            placeholder="Choose a unique username"
                                        />
                                    </div>
                                    <p className="text-xs text-slate-500 mt-2">This is how other users will find and mention you.</p>
                                </div>
                            </div>

                            <div className="mt-10 pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
                                <button 
                                    onClick={() => {
                                        setFirstName(profile?.first_name || '');
                                        setLastName(profile?.last_name || '');
                                        setUsername(profile?.username || '');
                                        setIsEditing(false);
                                    }}
                                    disabled={loading}
                                    className="px-6 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-all"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleSave}
                                    disabled={loading}
                                    className="flex items-center justify-center min-w-[120px] px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-brand-500/20 transition-all"
                                >
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
}
