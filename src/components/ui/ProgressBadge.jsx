import React from 'react';
import { CheckCircle2, PlayCircle, Circle } from 'lucide-react';

export default function ProgressBadge({ progress = 0, progressSeconds = 0, isCompleted = false, className = "" }) {
    if (isCompleted || progress >= 90) {
        return (
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[rgba(74,222,128,0.12)] border border-[rgba(74,222,128,0.2)] text-[#4ADE80] text-xs font-semibold ${className}`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Completed
            </div>
        );
    }
    
    if (progressSeconds >= 60 || progress >= 10) {
        return (
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[rgba(244,132,95,0.12)] border border-[rgba(244,132,95,0.2)] text-[#F4845F] text-xs font-semibold ${className}`}>
                <PlayCircle className="w-3.5 h-3.5" />
                Watching ({Math.round(progress)}%)
            </div>
        );
    }
    
    return (
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1c1e2a] border border-[rgba(255,255,255,0.06)] text-[#8B8FA3] text-xs font-semibold ${className}`}>
            <Circle className="w-3.5 h-3.5" />
            Not Started
        </div>
    );
}
