import React from 'react';

export default function ProgressBar({ progress = 0, variant = 'thumbnail', className = "" }) {
    const safeProgress = Math.min(Math.max(progress, 0), 100);
    
    if (variant === 'detailed') {
        return (
            <div className={`flex items-center gap-3 ${className}`}>
                <div className="flex-1 bg-[#1c1e2a] h-2 rounded-full overflow-hidden border border-[rgba(255,255,255,0.06)]">
                    <div 
                        className="h-full bg-gradient-to-r from-[#4ADE80] to-[#22c55e] transition-all duration-500 ease-out rounded-full"
                        style={{ width: `${safeProgress}%` }}
                    />
                </div>
                <span className="text-xs font-semibold text-[#4ADE80] w-8 text-right shrink-0">
                    {Math.round(safeProgress)}%
                </span>
            </div>
        );
    }

    // Thumbnail variant (thin line at the bottom)
    return (
        <div className={`absolute bottom-0 left-0 right-0 h-1 bg-black/50 z-10 ${className}`}>
            <div 
                className="h-full bg-gradient-to-r from-[#4ADE80] to-[#22c55e] transition-all duration-500 ease-out"
                style={{ width: `${safeProgress}%` }}
            />
        </div>
    );
}
