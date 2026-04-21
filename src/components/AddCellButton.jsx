import { useState } from 'react';
import { Plus, Type, FileText } from 'lucide-react';
import Button from './ui/Button';

export default function AddCellButton({ onAddCell, position_index }) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="w-full relative flex items-center justify-center -my-3 h-8 z-10 opacity-0 hover:opacity-100 transition-opacity group">
            <div className="absolute inset-0 flex items-center">
                <div className="w-full h-px bg-gradient-to-r from-transparent via-[#F4845F]/30 to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
            </div>
            {!isOpen ? (
                <button
                    onClick={() => setIsOpen(true)}
                    className="relative bg-[#161821] border border-[rgba(244,132,95,0.3)] w-8 h-8 rounded-full flex items-center justify-center text-[#F4845F] hover:bg-[#F4845F] hover:text-white transition-all shadow-[0_4px_12px_rgba(0,0,0,0.5)] cursor-pointer"
                    title="Insert block here"
                >
                    <Plus className="w-4 h-4" />
                </button>
            ) : (
                <div className="relative bg-[#161821] border border-[rgba(255,255,255,0.1)] rounded-2xl flex items-center p-1.5 shadow-2xl scale-in-center">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { onAddCell('markdown', position_index); setIsOpen(false); }}
                        className="text-[#E8A87C] hover:bg-[#E8A87C]/10 text-xs px-3 py-1.5"
                    >
                        <FileText className="w-3.5 h-3.5 mr-1.5" /> Markdown
                    </Button>
                    <div className="w-px h-4 bg-white/10 mx-1"></div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { onAddCell('text', position_index); setIsOpen(false); }}
                        className="text-[#E8A87C] hover:bg-[#E8A87C]/10 text-xs px-3 py-1.5"
                    >
                        <Type className="w-3.5 h-3.5 mr-1.5" /> Text
                    </Button>
                    <button onClick={() => setIsOpen(false)} className="ml-2 text-[#8B8FA3] hover:text-white mr-1.5">
                        <Plus className="w-4 h-4 rotate-45 transition-transform" />
                    </button>
                </div>
            )}
        </div>
    );
}
