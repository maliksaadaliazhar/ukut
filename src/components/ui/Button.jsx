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
    const baseStyles = "inline-flex items-center justify-center font-medium transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0f1115] disabled:opacity-50 disabled:cursor-not-allowed";
    
    const variants = {
        primary: "bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_20px_rgba(37,99,235,0.5)] focus:ring-blue-500 active:scale-95",
        secondary: "bg-[#1e293b] border border-[#334155] text-white hover:bg-[#334155] hover:border-[#475569] focus:ring-[#64748b]",
        danger: "bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-transparent hover:border-red-500/30 focus:ring-red-500",
        ghost: "bg-transparent text-[#8c96ac] hover:text-white hover:bg-white/5 focus:ring-white/20",
        ghostDanger: "bg-transparent text-[#6c7693] hover:text-red-400 hover:bg-red-400/10 focus:ring-red-400/50"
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
