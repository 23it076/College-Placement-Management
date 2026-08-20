import React from 'react';

const Input = ({
    label,
    id,
    type = 'text',
    placeholder,
    value,
    onChange,
    disabled = false,
    className = '',
    ...rest
}) => {
    const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]/g, '-') : undefined);

    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            {label && <label htmlFor={inputId} className="text-sm font-medium text-slate-400 ml-1">{label}</label>}
            <input
                id={inputId}
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                disabled={disabled}
                className="bg-slate-900/50 border border-white/10 rounded-lg px-4 py-2.5 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                {...rest}
            />
        </div>
    );
};

export default Input;
