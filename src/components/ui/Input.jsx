import React, { forwardRef } from 'react';

const Input = forwardRef(({
    label,
    icon: Icon,
    error,
    className = '',
    inputClassName = '',
    fullWidth = true,
    ...props
}, ref) => {
    return (
        <div className={`${fullWidth ? 'w-full' : ''} ${className}`}>
            {label && (
                <label className="block text-sm font-medium text-[#c0c8d8] mb-2">
                    {label}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <Icon className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 ${error ? 'text-red-400' : 'text-[#6c7693]'}`} />
                )}
                <input
                    ref={ref}
                    className={`
                        w-full bg-[#0f1115] border rounded-xl py-3 px-4 text-white font-[Inter] text-base transition-all
                        focus:outline-none focus:ring-1 
                        placeholder:text-[#4a5568]
                        ${Icon ? 'pl-12' : ''}
                        ${error 
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                            : 'border-[#2a2d35] focus:border-blue-500 focus:ring-blue-500'
                        }
                        ${inputClassName}
                    `}
                    {...props}
                />
            </div>
            {error && (
                <p className="mt-1.5 text-sm text-red-400 font-medium">{error}</p>
            )}
        </div>
    );
});

Input.displayName = 'Input';

export default Input;
