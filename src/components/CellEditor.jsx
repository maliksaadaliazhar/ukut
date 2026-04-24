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
             <div className="absolute top-4 right-4 flex gap-2 z-10 bg-white p-1.5 rounded-xl border border-ui-200 shadow-lg">
                 <Button
                     onClick={(e) => { e.stopPropagation(); onCancel(); }}
                     variant="ghost"
                     size="sm"
                     className="text-ui-500 hover:text-ui-900"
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
                    <div className="text-xs font-mono text-brand-500/80 mb-2 pl-2 border-l-2 border-brand-200 uppercase tracking-widest">
                        Markdown & KaTeX Supported · Ctrl+S to save
                    </div>
                )}
                <textarea
                    ref={initRef}
                    value={content}
                    onChange={handleInput}
                    onKeyDown={handleKeyDown}
                    placeholder={cell.type === 'markdown' ? "Write markdown here... e.g., # Headings, **bold**, or $$ math $$" : "Write text here..."}
                    className="w-full min-h-[150px] bg-white text-ui-900 border border-ui-200 rounded-xl p-5 focus:outline-none focus:border-brand-300 focus:ring-4 focus:ring-brand-50 transition-all resize-none font-mono text-sm leading-[1.8]"
                />
            </div>
        </div>
    );
}
