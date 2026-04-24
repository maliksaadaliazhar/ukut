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
        primary: "bg-brand-600 hover:bg-brand-700 text-white shadow-sm shadow-brand-500/20 active:scale-[0.97]",
        secondary: "bg-white border border-ui-200 text-ui-700 hover:bg-ui-50",
        danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-transparent hover:border-red-200",
        ghost: "bg-transparent text-ui-500 hover:text-ui-900 hover:bg-ui-50",
        ghostDanger: "bg-transparent text-ui-500 hover:text-red-600 hover:bg-red-50"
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
