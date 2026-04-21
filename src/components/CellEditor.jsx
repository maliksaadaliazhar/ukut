import { useState, useRef, useCallback } from 'react';
import { Save, X } from 'lucide-react';
import Button from './ui/Button';

export default function CellEditor({ cell, onSave, onCancel }) {
    const [content, setContent] = useState(cell.content || '');
    const textareaRef = useRef(null);

    // Auto-resize without moving cursor - use callback ref for initial focus only
    const initRef = useCallback((node) => {
        textareaRef.current = node;
        if (node) {
            node.style.height = 'auto';
            node.style.height = `${node.scrollHeight}px`;
            node.focus();
            node.setSelectionRange(node.value.length, node.value.length);
        }
    }, []);

    const handleInput = (e) => {
        setContent(e.target.value);
        // Auto-resize on input without useEffect (no cursor reset)
        e.target.style.height = 'auto';
        e.target.style.height = `${e.target.scrollHeight}px`;
    };

    const handleKeyDown = (e) => {
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            onSave({ ...cell, content });
        }
    };

    return (
        <div className="w-full flex justify-center items-center h-full p-5 relative group group/editor">
             {/* Toolbar - always visible in edit mode */}
             <div className="absolute top-4 right-4 flex gap-2 z-10 bg-[#1c1e2a] p-1.5 rounded-xl border border-[rgba(255,255,255,0.08)] shadow-xl">
                 <Button
                     onClick={(e) => { e.stopPropagation(); onCancel(); }}
                     variant="ghost"
                     size="sm"
                     className="text-[#8B8FA3] hover:text-[#F0F0F0]"
                 >
                     <X className="w-4 h-4 mr-1.5" /> Cancel
                 </Button>
                 <Button
                     onClick={(e) => { e.stopPropagation(); onSave({...cell, content}); }}
                     size="sm"
                 >
                     <Save className="w-4 h-4 mr-1.5" /> Save
                 </Button>
             </div>
             
            <div className="w-full mt-10">
                {cell.type === 'markdown' && (
                    <div className="text-xs font-mono text-[#E8A87C]/60 mb-2 pl-2 border-l-2 border-[#E8A87C]/20 uppercase tracking-widest">
                        Markdown & KaTeX Supported · Ctrl+S to save
                    </div>
                )}
                <textarea
                    ref={initRef}
                    value={content}
                    onChange={handleInput}
                    onKeyDown={handleKeyDown}
                    placeholder={cell.type === 'markdown' ? "Write markdown here... e.g., # Headings, **bold**, or $$ math $$" : "Write text here..."}
                    className="w-full min-h-[150px] bg-[#161821] text-[#d1d5e0] border border-[rgba(255,255,255,0.06)] rounded-xl p-5 focus:outline-none focus:border-[rgba(232,168,124,0.4)] focus:shadow-[0_0_20px_rgba(232,168,124,0.08)] transition-all resize-none font-mono text-sm leading-[1.8]"
                />
            </div>
        </div>
    );
}
