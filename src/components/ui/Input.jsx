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
                <label className="block text-xs font-semibold text-[#8B8FA3] mb-2 uppercase tracking-[0.08em]">
                    {label}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <Icon className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 ${error ? 'text-red-400' : 'text-[#4E5263]'}`} />
                )}
                <input
                    ref={ref}
                    className={`
                        w-full bg-[#1c1e2a] border rounded-xl py-3 px-4 text-[#F0F0F0] font-[Inter] text-base transition-all duration-200
                        focus:outline-none focus:ring-1 
                        placeholder:text-[#4E5263]
                        ${Icon ? 'pl-12' : ''}
                        ${error 
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                            : 'border-[rgba(255,255,255,0.06)] focus:border-[#F4845F] focus:ring-[#F4845F]'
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
