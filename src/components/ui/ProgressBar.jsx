import React from 'react';

export default function ProgressBar({ progress = 0, variant = 'thumbnail', className = "" }) {
    const safeProgress = Math.min(Math.max(progress, 0), 100);
    
    if (variant === 'detailed') {
        return (
            <div className={`flex items-center gap-3 ${className}`}>
                <div className="flex-1 bg-[#1e293b] h-2 rounded-full overflow-hidden border border-[#2a2d35]">
                    <div 
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 ease-out shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                        style={{ width: `${safeProgress}%` }}
                    />
                </div>
                <span className="text-xs font-medium text-[#8c96ac] w-8 text-right shrink-0">
                    {Math.round(safeProgress)}%
                </span>
            </div>
        );
    }

    // Thumbnail variant (thin line at the bottom)
    return (
        <div className={`absolute bottom-0 left-0 right-0 h-1.5 bg-black/50 z-10 ${className}`}>
            <div 
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 ease-out shadow-[0_0_8px_rgba(99,102,241,0.8)]"
                style={{ width: `${safeProgress}%` }}
            />
        </div>
    );
}
