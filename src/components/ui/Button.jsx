import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Button({
    children,
    variant = 'primary',
    size = 'md',
    className = '',
    isLoading = false,
    disabled = false,
    leftIcon,
    rightIcon,
    ...props
}) {
    const baseStyles = "inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
    
    const variants = {
        primary: "bg-[#F4845F] hover:bg-[#e6734e] text-white shadow-[0_2px_8px_rgba(244,132,95,0.15)] hover:shadow-[0_4px_16px_rgba(244,132,95,0.25)] active:scale-[0.97]",
        secondary: "bg-[#1c1e2a] border border-[rgba(255,255,255,0.06)] text-[#F0F0F0] hover:bg-[#22253a] hover:border-[rgba(255,255,255,0.12)]",
        danger: "bg-[rgba(239,68,68,0.12)] text-red-400 hover:bg-[rgba(239,68,68,0.2)] border border-transparent hover:border-red-500/30",
        ghost: "bg-transparent text-[#8B8FA3] hover:text-[#F0F0F0] hover:bg-[rgba(255,255,255,0.05)]",
        ghostDanger: "bg-transparent text-[#4E5263] hover:text-red-400 hover:bg-[rgba(239,68,68,0.1)]"
    };

    const sizes = {
        sm: "text-sm px-3 py-1.5 rounded-lg gap-1.5",
        md: "text-md px-5 py-2.5 rounded-xl gap-2",
        lg: "text-lg px-6 py-3.5 rounded-xl gap-2.5",
        icon: "p-2 rounded-xl justify-center"
    };

    return (
        <button
            className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
            disabled={disabled || isLoading}
            {...props}
        >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin -ml-1 mr-1" />}
            {!isLoading && leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            {children}
            {!isLoading && rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
        </button>
    );
}
