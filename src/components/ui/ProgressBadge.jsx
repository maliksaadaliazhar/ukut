import React from 'react';
import { CheckCircle2, PlayCircle, Circle } from 'lucide-react';

export default function ProgressBadge({ progress = 0, progressSeconds = 0, isCompleted = false, className = "" }) {
    if (isCompleted || progress >= 90) {
        return (
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 text-xs font-semibold ${className}`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Completed
            </div>
        );
    }
    
    if (progressSeconds >= 60 || progress >= 10) {
        return (
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-600 text-xs font-semibold ${className}`}>
                <PlayCircle className="w-3.5 h-3.5" />
                Watching ({Math.min(Math.round(progress), 100)}%)
            </div>
        );
    }
    
    return (
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-ui-100 border border-ui-200 text-ui-600 text-xs font-semibold ${className}`}>
            <Circle className="w-3.5 h-3.5" />
            Not Started
        </div>
    );
}
