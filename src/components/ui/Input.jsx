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
                <label className="block text-xs font-semibold text-ui-500 mb-2 uppercase tracking-[0.08em]">
                    {label}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <Icon className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 ${error ? 'text-red-400' : 'text-ui-400'}`} />
                )}
                <input
                    ref={ref}
                    className={`
                        w-full bg-white border border-ui-200 rounded-xl py-3 px-4 text-ui-900 font-sans text-base transition-all duration-200
                        focus:outline-none focus:ring-2 
                        placeholder:text-ui-400
                        ${Icon ? 'pl-12' : ''}
                        ${error 
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-100' 
                            : 'focus:border-brand-300 focus:ring-brand-100'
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
