import { useState, useRef, useEffect } from 'react';
import { Plus, Video, FileText } from 'lucide-react';

export default function AddCellButton({ onAddCell, onAddVideo, position_index }) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div ref={containerRef} className="add-cell-container h-6 relative z-10 flex items-center justify-center ml-0 sm:-ml-8 my-1">
            {!isOpen ? (
                <div 
                    onClick={() => setIsOpen(true)}
                    className="add-cell-zone w-full flex items-center gap-2 cursor-pointer group/btn"
                >
                    <div className="flex-1 h-px bg-brand-200 opacity-40 md:opacity-0 md:group-hover/btn:opacity-100 transition-opacity"></div>
                    <button className="flex items-center gap-1 bg-brand-50 border border-brand-200 text-brand-600 px-3 py-1 rounded-full text-xs font-semibold shadow-sm group-hover/btn:bg-brand-500 group-hover/btn:text-white transition-colors opacity-80 md:opacity-0 md:group-hover/btn:opacity-100">
                        <Plus className="w-3 h-3" /> Add Cell
                    </button>
                    <div className="flex-1 h-px bg-brand-200 opacity-40 md:opacity-0 md:group-hover/btn:opacity-100 transition-opacity"></div>
                </div>
            ) : (
                <div className="flex items-center gap-2 scale-in-center">
                    <div className="flex-1 h-px bg-brand-200 w-12"></div>
                    <div className="bg-white border border-ui-200 rounded-full flex items-center p-1 shadow-md">
                        <button
                            onClick={(e) => { e.stopPropagation(); onAddCell('markdown', position_index); setIsOpen(false); }}
                            className="flex items-center gap-1.5 hover:bg-ui-50 text-ui-700 hover:text-brand-600 text-xs px-3 py-1.5 rounded-full font-medium transition-colors"
                        >
                            <FileText className="w-3.5 h-3.5" /> Markdown
                        </button>
                        <div className="w-px h-3 bg-ui-200 mx-1"></div>
                        <button
                            onClick={(e) => { e.stopPropagation(); onAddVideo(position_index); setIsOpen(false); }}
                            className="flex items-center gap-1.5 hover:bg-ui-50 text-ui-700 hover:text-brand-600 text-xs px-3 py-1.5 rounded-full font-medium transition-colors"
                        >
                            <Video className="w-3.5 h-3.5" /> Video
                        </button>
                        <button 
                            onClick={(e) => { e.stopPropagation(); setIsOpen(false); }} 
                            className="ml-1 p-1 text-ui-400 hover:text-ui-600 rounded-full hover:bg-ui-50 transition-colors"
                        >
                            <Plus className="w-3.5 h-3.5 rotate-45" />
                        </button>
                    </div>
                    <div className="flex-1 h-px bg-brand-200 w-12"></div>
                </div>
            )}
        </div>
    );
}
