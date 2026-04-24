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
    setLoading(true);
    try {
      const data = await getVideoDetails(video.id);
      const videoUrl = `https://www.youtube.com/watch?v=${video.id}`;
      setPreviewData({ ...data, url: videoUrl, videoId: video.id });
      setActiveTab('link'); // Switch to link preview mode
    } catch (err) {
      toast.error(err.message || "Could not fetch full video details");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!previewData) return;
    setLoading(true);
    await onAddVideo({
      title: previewData.title,
      description: previewData.description,
      thumbnail: previewData.thumbnail,
      url: previewData.url,
      source: 'youtube',
      duration_seconds: previewData.duration_seconds || 0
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ui-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border border-ui-200 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-5">
        
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-ui-100">
          <h2 className="text-xl font-bold text-ui-900 flex items-center gap-2">
            <Video className="w-5 h-5 text-brand-500" />
            Add YouTube Video
          </h2>
          <button onClick={() => { onClose(); resetState(); }} className="text-ui-400 hover:text-ui-900 transition-colors p-1 rounded-md hover:bg-ui-50 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-ui-100 bg-ui-50/50">
          <button
            className={`flex-1 py-3 text-sm font-semibold transition-colors cursor-pointer border-b-2 ${activeTab === 'link' ? 'text-brand-600 border-brand-500 bg-white' : 'text-ui-500 border-transparent hover:text-ui-900 hover:bg-ui-100/50'}`}
            onClick={() => setActiveTab('link')}
          >
            Paste Link
          </button>
          <button
            className={`flex-1 py-3 text-sm font-semibold transition-colors cursor-pointer border-b-2 ${activeTab === 'search' ? 'text-brand-600 border-brand-500 bg-white' : 'text-ui-500 border-transparent hover:text-ui-900 hover:bg-ui-100/50'}`}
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
                  <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
                </div>
              )}

              {previewData && (
                <div className="bg-white border border-ui-200 shadow-sm rounded-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4">
                  <img src={previewData.thumbnail} alt={previewData.title} className="w-full aspect-video object-cover border-b border-ui-100" />
                  <div className="p-4">
                    <h3 className="text-ui-900 font-bold line-clamp-2">{previewData.title}</h3>
                    <p className="text-ui-500 text-sm mt-1 line-clamp-3">{previewData.description}</p>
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
                      <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
                  </div>
                ) : results.length > 0 ? (
                  results.map((video) => (
                    <div 
                      key={video.id} 
                      onClick={() => handleSelectSearchResult(video)}
                      className="flex gap-4 p-3 bg-white border border-ui-200 rounded-xl cursor-pointer hover:border-brand-300 hover:shadow-md transition-all group"
                    >
                      <img src={video.thumbnail} alt={video.title} className="w-32 h-20 object-cover rounded-lg bg-ui-100 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-ui-900 font-bold text-sm line-clamp-2 group-hover:text-brand-600 transition-colors">{video.title}</h4>
                        <p className="text-ui-500 text-xs mt-1 line-clamp-2">{video.description}</p>
                      </div>
                    </div>
                  ))
                ) : searchQuery ? (
                  <p className="text-center text-ui-500 py-8">No results found.</p>
                ) : (
                   <p className="text-center text-ui-500 py-8">Start typing to search YouTube</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-ui-100 flex justify-end gap-3 bg-ui-50/50">
          <Button variant="ghost" onClick={() => { onClose(); resetState(); }}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!previewData || loading}
            isLoading={loading}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Video
          </Button>
        </div>
      </div>
    </div>
  );
}
