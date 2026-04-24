import React from 'react';
import { X, Trash2, Share2, FolderPlus, GitMerge } from 'lucide-react';

export default function BatchToolbar({ selectedCount, onClear, actions }) {
    if (selectedCount === 0) return null;

    return (
        <section className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 animate-in slide-in-from-bottom-10">
            <div className="bg-ui-900 text-white px-6 py-4 rounded-2xl shadow-2xl shadow-brand-500/20 border border-ui-700 flex items-center gap-6 backdrop-blur-md">
                
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-500 text-white flex items-center justify-center font-bold text-sm">
                        {selectedCount}
                    </div>
                    <span className="font-medium">Selected</span>
                </div>
                
                <div className="w-px h-8 bg-ui-700"></div>
                
                <div className="flex items-center gap-2">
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
                                className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${baseColorClass}`}
                            >
                                <Icon className="w-4 h-4" /> {action.label}
                            </button>
                        );
                    })}
                </div>
                
                <button 
                    onClick={onClear}
                    className="ml-4 p-2 hover:bg-ui-800 rounded-full text-ui-400 hover:text-white transition-colors"
                    title="Clear selection"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </section>
    );
}
