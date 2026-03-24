import React, { useState, useEffect, useCallback } from 'react';
import { Search, Link as LinkIcon, X, Loader2, FolderOpen, Youtube, CheckSquare, Square } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';
import { searchYoutube, getPlaylistItems, extractYoutubePlaylistId, debounce } from '../lib/youtube';
import toast from 'react-hot-toast';

export default function AddPlaylistModal({ isOpen, onClose, onAddPlaylist }) {
  const [activeTab, setActiveTab] = useState('empty'); // 'empty', 'link', 'search'
  
  // Empty Playlist State
  const [emptyTitle, setEmptyTitle] = useState('');
  const [emptyDesc, setEmptyDesc] = useState('');

  // Link & Search State
  const [url, setUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [previewData, setPreviewData] = useState(null); // { title: '', videos: [] }
  const [selectedVideos, setSelectedVideos] = useState(new Set()); // Set of videoIds

  // Debounced Search
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSearch = useCallback(
    debounce(async (query) => {
      if (!query.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const data = await searchYoutube(query, 'playlist');
        setResults(data || []);
      } catch (err) {
        toast.error(err.message || "Failed to search playlists.");
      } finally {
        setLoading(false);
      }
    }, 500),
    []
  );

  useEffect(() => {
    if (activeTab === 'search') {
      debouncedSearch(searchQuery);
    }
  }, [searchQuery, activeTab, debouncedSearch]);

  // Handle URL Paste
  useEffect(() => {
    const handleUrlPaste = async () => {
      if (activeTab === 'link' && url) {
        const playlistId = extractYoutubePlaylistId(url);
        if (playlistId) {
          fetchAndPreviewPlaylist(playlistId);
        } else {
           setPreviewData(null);
        }
      }
    };
    handleUrlPaste();
  }, [url, activeTab]);

  const fetchAndPreviewPlaylist = async (playlistId) => {
      setLoading(true);
      setPreviewData(null);
      try {
        const data = await getPlaylistItems(playlistId);
        setPreviewData(data);
        // Select all by default
        setSelectedVideos(new Set(data.videos.map(v => v.videoId)));
      } catch (err) {
        toast.error(err.message || "Could not fetch playlist details");
      } finally {
        setLoading(false);
      }
  };

  const handleSelectSearchResult = (playlist) => {
    fetchAndPreviewPlaylist(playlist.id);
    setActiveTab('link'); // Switch to link/preview mode
  };

  const toggleVideoSelection = (videoId) => {
      const newSet = new Set(selectedVideos);
      if (newSet.has(videoId)) {
          newSet.delete(videoId);
      } else {
          newSet.add(videoId);
      }
      setSelectedVideos(newSet);
  };

  const toggleSelectAll = () => {
      if (!previewData) return;
      if (selectedVideos.size === previewData.videos.length) {
          setSelectedVideos(new Set());
      } else {
          setSelectedVideos(new Set(previewData.videos.map(v => v.videoId)));
      }
  };

  const handleSubmit = async () => {
    setLoading(true);
    
    if (activeTab === 'empty') {
        if (!emptyTitle) return;
        await onAddPlaylist({
            title: emptyTitle,
            description: emptyDesc,
            videosToImport: []
        });
    } else {
        if (!previewData) return;
        const videosToImport = previewData.videos.filter(v => selectedVideos.has(v.videoId));
        await onAddPlaylist({
            title: previewData.title,
            description: '',
            videosToImport: videosToImport
        });
    }

    setLoading(false);
    onClose();
    resetState();
  };

  const resetState = () => {
    setActiveTab('empty');
    setEmptyTitle('');
    setEmptyDesc('');
    setUrl('');
    setSearchQuery('');
    setPreviewData(null);
    setResults([]);
    setSelectedVideos(new Set());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-[0_16px_64px_rgba(0,0,0,0.5)] overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-5">
        
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-[rgba(255,255,255,0.06)]">
          <h2 className="text-xl font-bold text-[#F0F0F0] flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-[#F4845F]" />
            Create Playlist
          </h2>
          <button onClick={() => { onClose(); resetState(); }} className="text-[#4E5263] hover:text-[#F0F0F0] transition-colors p-1 rounded-md hover:bg-white/5 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[rgba(255,255,255,0.06)]">
          <button
            className={`flex-1 py-3 text-sm font-medium transition-colors cursor-pointer ${activeTab === 'empty' ? 'text-[#F4845F] border-b-2 border-[#F4845F] bg-[rgba(244,132,95,0.05)]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-white/5'}`}
            onClick={() => setActiveTab('empty')}
          >
            Create Empty
          </button>
          <button
            className={`flex-1 py-3 text-sm font-medium transition-colors cursor-pointer ${activeTab === 'link' ? 'text-[#F4845F] border-b-2 border-[#F4845F] bg-[rgba(244,132,95,0.05)]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-white/5'}`}
            onClick={() => { setActiveTab('link'); setPreviewData(null); setUrl(''); }}
          >
            Paste YouTube Link
          </button>
          <button
             className={`flex-1 py-3 text-sm font-medium transition-colors cursor-pointer ${activeTab === 'search' ? 'text-[#F4845F] border-b-2 border-[#F4845F] bg-[rgba(244,132,95,0.05)]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-white/5'}`}
            onClick={() => setActiveTab('search')}
          >
            Search YouTube
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          
          {/* EMPTY PLAYLIST */}
          {activeTab === 'empty' && (
             <div className="space-y-4">
                 <Input
                    label="Playlist Title"
                    value={emptyTitle}
                    onChange={(e) => setEmptyTitle(e.target.value)}
                    placeholder="e.g. Study Mix"
                    autoFocus
                 />
                 <Input
                    label="Description (Optional)"
                    value={emptyDesc}
                    onChange={(e) => setEmptyDesc(e.target.value)}
                    placeholder="What's this playlist about?"
                 />
             </div>
          )}

          {/* PASTE LINK / PREVIEW */}
          {activeTab === 'link' && (
            <div className="space-y-6">
              {!previewData && (
                <Input
                    label="YouTube Playlist URL"
                    type="url"
                    icon={LinkIcon}
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://youtube.com/playlist?list=..."
                />
              )}
              
              {loading && !previewData && (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-8 h-8 text-[#F4845F] animate-spin" />
                </div>
              )}

              {previewData && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                  <div className="flex items-center justify-between pb-4 border-b border-[rgba(255,255,255,0.06)]">
                      <div>
                          <h3 className="text-xl font-bold text-[#F0F0F0]">{previewData.title}</h3>
                          <p className="text-[#8B8FA3] text-sm mt-1">{previewData.videos.length} videos found</p>
                      </div>
                      <Button variant="secondary" onClick={toggleSelectAll} className="text-sm">
                          {selectedVideos.size === previewData.videos.length ? 'Deselect All' : 'Select All'}
                      </Button>
                  </div>

                  <div className="space-y-2">
                       {previewData.videos.map((video) => (
                           <div 
                                key={video.videoId}
                                onClick={() => toggleVideoSelection(video.videoId)}
                                className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all border ${selectedVideos.has(video.videoId) ? 'bg-[rgba(244,132,95,0.08)] border-[rgba(244,132,95,0.3)]' : 'bg-[#0c0d10] border-[rgba(255,255,255,0.06)] hover:border-[rgba(244,132,95,0.2)]'}`}
                            >
                                <div className="text-[#F4845F]">
                                    {selectedVideos.has(video.videoId) ? <CheckSquare className="w-5 h-5"/> : <Square className="w-5 h-5 text-[#4E5263]" />}
                                </div>
                                <img src={video.thumbnail} alt="" className="w-24 h-16 object-cover rounded-md bg-black shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-[#F0F0F0] text-sm font-medium line-clamp-1">{video.title}</h4>
                                    <p className="text-[#4E5263] text-xs line-clamp-1 mt-0.5">{video.description}</p>
                                </div>
                           </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SEARCH YOUTUBE PLAYLISTS */}
          {activeTab === 'search' && (
            <div className="space-y-4">
              <Input
                type="text"
                icon={Search}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for playlists..."
                autoFocus
              />
              
              <div className="space-y-3 mt-4">
                {loading ? (
                  <div className="flex justify-center py-8">
                      <Loader2 className="w-8 h-8 text-[#F4845F] animate-spin" />
                  </div>
                ) : results.length > 0 ? (
                  results.map((item) => (
                    <div 
                      key={item.id} 
                      onClick={() => handleSelectSearchResult(item)}
                      className="flex gap-4 p-3 bg-[#0c0d10] border border-[rgba(255,255,255,0.06)] rounded-xl cursor-pointer hover:border-[rgba(244,132,95,0.3)] hover:bg-[#161821] transition-all group"
                    >
                      <div className="relative w-32 h-20 shrink-0">
                          <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover rounded-lg bg-black opacity-80 group-hover:opacity-100" />
                          <div className="absolute inset-x-0 bottom-0 top-0 bg-black/40 flex items-center justify-center rounded-lg">
                              <Youtube className="w-8 h-8 text-white/80 group-hover:text-white" />
                          </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[#F0F0F0] font-medium text-sm line-clamp-2 group-hover:text-[#F4845F] transition-colors">{item.title}</h4>
                        <p className="text-[#4E5263] text-xs mt-1 line-clamp-2">{item.description}</p>
                      </div>
                    </div>
                  ))
                ) : searchQuery ? (
                  <p className="text-center text-[#4E5263] py-8">No results found.</p>
                ) : (
                   <p className="text-center text-[#4E5263] py-8">Start typing to search YouTube</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-[rgba(255,255,255,0.06)] flex justify-end gap-3 bg-[#12141b]">
          <Button variant="ghost" onClick={() => { onClose(); resetState(); }} className="text-[#8B8FA3] hover:text-[#F0F0F0]">
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || (activeTab === 'empty' && !emptyTitle) || (activeTab === 'link' && (!previewData || selectedVideos.size === 0))}
            isLoading={loading}
          >
            {activeTab === 'empty' ? 'Create Playlist' : `Import ${selectedVideos.size} Videos`}
          </Button>
        </div>
      </div>
    </div>
  );
}
