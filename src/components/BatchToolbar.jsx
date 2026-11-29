import React from 'react';
import { X, Trash2, Share2, FolderPlus, GitMerge } from 'lucide-react';

export default function BatchToolbar({ selectedCount, onClear, actions }) {
    if (selectedCount === 0) return null;

    return (
        <section className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-2rem)] sm:w-auto max-w-2xl transition-all duration-300 animate-in slide-in-from-bottom-10">
            <div className="bg-ui-900 text-white px-3.5 py-3 sm:px-6 sm:py-4 rounded-2xl shadow-2xl shadow-brand-500/20 border border-ui-700 flex flex-wrap items-center justify-between sm:justify-center gap-2.5 sm:gap-6 backdrop-blur-md">
                
                <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-500 text-white flex items-center justify-center font-bold text-xs sm:text-sm">
                        {selectedCount}
                    </div>
                    <span className="font-medium text-sm sm:text-base">Selected</span>
                </div>
                
                <div className="hidden sm:block w-px h-8 bg-ui-700"></div>
                
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {actions.map((action, idx) => {
                        if (!action.show) return null;

                        const Icon = action.icon;
                        const isDanger = action.variant === 'danger';

                        let baseColorClass = "text-ui-300 hover:text-white";
                        if (isDanger) baseColorClass = "text-red-400 hover:bg-red-900/30";
                        else if (action.label.toLowerCase().includes('share')) baseColorClass = "text-blue-400 hover:bg-ui-800";
                        else baseColorClass = "text-brand-400 hover:bg-ui-800"; // Default accent

                        return (
                            <button
                                key={idx}
                                onClick={action.onClick}
                                className={`px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 sm:gap-2 transition-colors ${baseColorClass}`}
                            >
                                <Icon className="w-4 h-4 shrink-0" /> {action.label}
                            </button>
                        );
                    })}
                </div>
                
                <button 
                    onClick={onClear}
                    className="sm:ml-2 p-1.5 sm:p-2 hover:bg-ui-800 rounded-full text-ui-400 hover:text-white transition-colors"
                    title="Clear selection"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </section>
    );
}
