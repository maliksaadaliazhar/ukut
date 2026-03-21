import React from 'react';
import { CheckCircle2, PlayCircle, Circle } from 'lucide-react';

export default function ProgressBadge({ progress = 0, progressSeconds = 0, isCompleted = false, className = "" }) {
    if (isCompleted || progress >= 90) {
        return (
            <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium ${className}`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Completed
            </div>
        );
    }
    
    if (progressSeconds >= 60 || progress >= 10) {
        return (
            <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium ${className}`}>
                <PlayCircle className="w-3.5 h-3.5" />
                Watching ({Math.round(progress)}%)
            </div>
        );
    }
    
    return (
        <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#2a2d35] border border-[#3a3d45] text-[#8c96ac] text-xs font-medium ${className}`}>
            <Circle className="w-3.5 h-3.5" />
            Not Started
        </div>
    );
}
