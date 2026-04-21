import React from 'react';
import { X, Trash2, Share2, FolderPlus, GitMerge } from 'lucide-react';
import Button from './ui/Button';

export default function BatchToolbar({ selectedCount, onClear, actions }) {
    if (selectedCount === 0) return null;

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 animate-in slide-in-from-bottom-10 duration-300">
            <div className="bg-[#161821]/90 backdrop-blur-md border border-[rgba(255,255,255,0.06)] shadow-[0_-10px_40px_rgba(0,0,0,0.5)] rounded-2xl p-2 flex items-center gap-2">
                
                <div className="flex items-center gap-2 pl-3 pr-4 border-r border-[rgba(255,255,255,0.06)]">
                    <span className="bg-[#4E5263] text-white text-xs font-bold px-2 py-0.5 rounded-full">
                        {selectedCount}
                    </span>
                    <span className="text-[#F0F0F0] text-sm font-medium whitespace-nowrap">Selected</span>
                </div>

                <div className="flex items-center gap-1.5 px-2">
                    {actions.map((action, idx) => {
                        if (!action.show) return null;

                        const Icon = action.icon;
                        const isDanger = action.variant === 'danger';

                        return (
                            <Button
                                key={idx}
                                variant={isDanger ? 'ghostDanger' : 'ghost'}
                                size="sm"
                                onClick={action.onClick}
                                className={`text-sm h-10 px-3 ${!isDanger && 'hover:bg-[rgba(244,132,95,0.1)] hover:text-[#F4845F] text-[#8B8FA3]'}`}
                                leftIcon={<Icon className="w-4 h-4" />}
                            >
                                {action.label}
                            </Button>
                        );
                    })}
                </div>

                <div className="pl-2 pr-1 border-l border-[rgba(255,255,255,0.06)]">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClear}
                        className="w-10 h-10 text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-white/5"
                        title="Clear selection"
                    >
                        <X className="w-5 h-5" />
                    </Button>
                </div>

            </div>
        </div>
    );
}
