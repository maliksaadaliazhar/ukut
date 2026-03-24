import React, { useState, useEffect, useCallback } from 'react';
import { Search, Link as LinkIcon, X, Loader2, Video, Plus } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';
import { searchYoutube, getVideoDetails, extractYoutubeId, debounce } from '../lib/youtube';
import toast from 'react-hot-toast';

export default function AddVideoModal({ isOpen, onClose, onAddVideo }) {
  const [activeTab, setActiveTab] = useState('link'); // 'link' or 'search'
  const [url, setUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [previewData, setPreviewData] = useState(null);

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
        const data = await searchYoutube(query, 'video');
        setResults(data || []);
      } catch (err) {
        toast.error(err.message || "Failed to search.");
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
        const videoId = extractYoutubeId(url);
        if (videoId) {
          setLoading(true);
          setPreviewData(null);
          try {
            const data = await getVideoDetails(videoId);
            setPreviewData({ ...data, url, videoId });
          } catch (err) {
            toast.error(err.message || "Could not fetch video details");
          } finally {
            setLoading(false);
          }
        } else {
           setPreviewData(null);
        }
      }
    };
    handleUrlPaste();
  }, [url, activeTab]);

  const handleSelectSearchResult = async (video) => {
    const videoUrl = `https://www.youtube.com/watch?v=${video.id}`;
    setPreviewData({ ...video, url: videoUrl, videoId: video.id });
    setActiveTab('link'); // Switch to link preview mode
  };

  const handleSubmit = async () => {
    if (!previewData) return;
    setLoading(true);
    await onAddVideo({
      title: previewData.title,
      description: previewData.description,
      thumbnail: previewData.thumbnail,
      url: previewData.url,
      source: 'youtube'
    });
    setLoading(false);
    onClose();
    resetState();
  };

  const resetState = () => {
    setUrl('');
    setSearchQuery('');
    setPreviewData(null);
    setResults([]);
    setActiveTab('link');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#161821] border border-[rgba(255,255,255,0.06)] rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-[0_16px_64px_rgba(0,0,0,0.5)] overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-5">
        
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-[rgba(255,255,255,0.06)]">
          <h2 className="text-xl font-bold text-[#F0F0F0] flex items-center gap-2">
            <Video className="w-5 h-5 text-[#F4845F]" />
            Add YouTube Video
          </h2>
          <button onClick={() => { onClose(); resetState(); }} className="text-[#4E5263] hover:text-[#F0F0F0] transition-colors p-1 rounded-md hover:bg-white/5 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[rgba(255,255,255,0.06)]">
          <button
            className={`flex-1 py-3 text-sm font-medium transition-colors cursor-pointer ${activeTab === 'link' ? 'text-[#F4845F] border-b-2 border-[#F4845F] bg-[rgba(244,132,95,0.05)]' : 'text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-white/5'}`}
            onClick={() => setActiveTab('link')}
          >
            Paste Link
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
          {activeTab === 'link' ? (
            <div className="space-y-6">
              <Input
                label="YouTube URL"
                type="url"
                icon={LinkIcon}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
              />
              
              {loading && !previewData && (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-8 h-8 text-[#F4845F] animate-spin" />
                </div>
              )}

              {previewData && (
                <div className="bg-[#0c0d10] border border-[rgba(255,255,255,0.06)] rounded-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4">
                  <img src={previewData.thumbnail} alt={previewData.title} className="w-full aspect-video object-cover border-b border-[rgba(255,255,255,0.06)]" />
                  <div className="p-4">
                    <h3 className="text-[#F0F0F0] font-semibold line-clamp-2">{previewData.title}</h3>
                    <p className="text-[#4E5263] text-sm mt-1 line-clamp-3">{previewData.description}</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <Input
                type="text"
                icon={Search}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for videos..."
                autoFocus
              />
              
              <div className="space-y-3 mt-4">
                {loading ? (
                  <div className="flex justify-center py-8">
                      <Loader2 className="w-8 h-8 text-[#F4845F] animate-spin" />
                  </div>
                ) : results.length > 0 ? (
                  results.map((video) => (
                    <div 
                      key={video.id} 
                      onClick={() => handleSelectSearchResult(video)}
                      className="flex gap-4 p-3 bg-[#0c0d10] border border-[rgba(255,255,255,0.06)] rounded-xl cursor-pointer hover:border-[rgba(244,132,95,0.3)] hover:bg-[#161821] transition-all group"
                    >
                      <img src={video.thumbnail} alt={video.title} className="w-32 h-20 object-cover rounded-lg bg-black shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-[#F0F0F0] font-medium text-sm line-clamp-2 group-hover:text-[#F4845F] transition-colors">{video.title}</h4>
                        <p className="text-[#4E5263] text-xs mt-1 line-clamp-2">{video.description}</p>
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
            disabled={!previewData || loading}
            isLoading={loading}
            leftIcon={<Plus className="w-5 h-5" />}
          >
            Add Video
          </Button>
        </div>
      </div>
    </div>
  );
}
