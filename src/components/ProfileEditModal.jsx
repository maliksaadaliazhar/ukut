import { useState, useRef, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { X, Camera } from 'lucide-react';
import Input from './ui/Input';
import Button from './ui/Button';
import toast from 'react-hot-toast';

export default function ProfileEditModal({ isOpen, onClose }) {
    const { user, profile, refreshProfile } = useAuth();
    
    // Only set initial state when modal opens, so it grabs the freshest profile data
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [username, setUsername] = useState('');
    const [usernameError, setUsernameError] = useState('');
    
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(null);
    
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        if (isOpen && profile) {
            setFirstName(profile.first_name || '');
            setLastName(profile.last_name || '');
            setUsername(profile.username || '');
            setAvatarPreview(profile.avatar_url || null);
            setAvatarFile(null);
            setUsernameError('');
        }
    }, [isOpen, profile]);

    if (!isOpen) return null;

    const handleSafeUsernameChange = (e) => {
        let val = e.target.value.toLowerCase();
        if (/[^a-z0-9_]/.test(val)) {
            setUsernameError('Lowercase letters, numbers, and underscores only.');
            return;
        }
        setUsernameError('');
        setUsername(val);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        if (!file.type.startsWith('image/')) {
            toast.error('Please upload an image file');
            return;
        }

        if (file.size > 5 * 1024 * 1024) { // 5MB limit
            toast.error('Image size must be less than 5MB');
            return;
        }

        setAvatarFile(file);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!firstName.trim() || !lastName.trim() || !username.trim()) {
            toast.error('All fields are required');
            return;
        }

        if (usernameError) {
            toast.error('Fix validation errors before saving');
            return;
        }

        setLoading(true);
        try {
            // Check uniqueness if changed
            if (username !== profile?.username) {
                const { data: existingUser } = await supabase
                    .from('profiles')
                    .select('username')
                    .eq('username', username)
                    .neq('id', user.id)
                    .maybeSingle();
                    
                if (existingUser) {
                    setUsernameError('Username is already taken');
                    setLoading(false);
                    return;
                }
            }

            let avatar_url = profile?.avatar_url;

            // Handle image upload
            if (avatarFile) {
                const fileExt = avatarFile.name.split('.').pop();
                const fileName = `${user.id}-${Date.now()}.${fileExt}`;
                const filePath = `${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from('avatars')
                    .upload(filePath, avatarFile, { upsert: true });

                if (uploadError) throw uploadError;

                const { data } = supabase.storage
                    .from('avatars')
                    .getPublicUrl(filePath);
                
                avatar_url = data.publicUrl;
            }

            const { error: upsertError } = await supabase
                .from('profiles')
                .update({
                    username,
                    first_name: firstName.trim(),
                    last_name: lastName.trim(),
                    avatar_url
                })
                .eq('id', user.id);

            if (upsertError) throw upsertError;

            toast.success('Profile updated successfully!');
            await refreshProfile();
            onClose();
        } catch (err) {
            console.error(err);
            toast.error(err.message || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            
            <div className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl w-full max-w-md shadow-2xl relative z-10 overflow-hidden animate-fade-in">
                <div className="flex justify-between items-center p-6 border-b border-[rgba(255,255,255,0.05)]">
                    <h2 className="text-xl font-bold text-[#F0F0F0]">Edit Profile</h2>
                    <button onClick={onClose} className="text-[#8B8FA3] hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>
                
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Avatar Upload Section */}
                    <div className="flex flex-col items-center gap-4">
                        <div 
                            className="relative group cursor-pointer" 
                            onClick={() => fileInputRef.current?.click()}
                            title="Click to upload"
                        >
                            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#F4845F] to-[#E8A87C] flex items-center justify-center text-3xl font-semibold text-white overflow-hidden shadow-lg border-4 border-[#1c1e2a]">
                                {avatarPreview ? (
                                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    (profile?.first_name?.charAt(0) || user?.email?.charAt(0) || 'U').toUpperCase()
                                )}
                            </div>
                            <div className="absolute inset-0 bg-black/50 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Camera className="text-white w-8 h-8" />
                            </div>
                        </div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept="image/*"
                            className="hidden"
                        />
                        <button 
                            type="button" 
                            onClick={() => fileInputRef.current?.click()}
                            className="text-sm text-[#F4845F] hover:text-[#e6734e] hover:underline"
                        >
                            Change Profile Picture
                        </button>
                    </div>

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <Input
                                label="First Name"
                                value={firstName}
                                onChange={(e) => setFirstName(e.target.value)}
                                required
                            />
                            <Input
                                label="Last Name"
                                value={lastName}
                                onChange={(e) => setLastName(e.target.value)}
                                required
                            />
                        </div>
                        
                        <div>
                            <Input
                                label="Username"
                                value={username}
                                onChange={handleSafeUsernameChange}
                                required
                            />
                            {usernameError && (
                                <p className="text-[#EF4444] text-xs mt-1 ml-1">{usernameError}</p>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-3 justify-end pt-2 border-t border-[rgba(255,255,255,0.05)] pt-6 mt-2">
                        <Button variant="ghost" type="button" onClick={onClose} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" isLoading={loading}>
                            Save Changes
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
