import React from 'react';

export default function ProgressBar({ progress = 0, variant = 'thumbnail', className = "" }) {
    const safeProgress = Math.min(Math.max(progress, 0), 100);
    
    if (variant === 'detailed') {
        return (
            <div className={`flex items-center gap-3 ${className}`}>
                <div className="flex-1 bg-ui-200 h-2 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-500 ease-out rounded-full"
                        style={{ width: `${safeProgress}%` }}
                    />
                </div>
                <span className="text-xs font-semibold text-emerald-600 w-8 text-right shrink-0">
                    {Math.round(safeProgress)}%
                </span>
            </div>
        );
    }

    // Thumbnail variant (thin line at the bottom)
    return (
        <div className={`absolute bottom-0 left-0 right-0 h-1 bg-black/40 z-10 ${className}`}>
            <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-500 ease-out"
                style={{ width: `${safeProgress}%` }}
            />
        </div>
    );
}
