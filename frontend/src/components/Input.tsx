import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, type = 'text', error, ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5">
        <label className="block text-xs font-bold text-cyber-neonBlue tracking-widest uppercase font-mono">
          {label}
        </label>
        <input
          type={type}
          ref={ref}
          {...props}
          className={`h-[46px] w-full px-4 bg-slate-950/80 border ${
            error ? 'border-cyber-neonRed shadow-[0_0_10px_rgba(255,0,127,0.3)]' : 'border-slate-800 focus:border-cyber-neonBlue'
          } rounded-lg text-white font-mono text-xs placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-cyber-neonBlue/50 transition-all duration-300`}
        />
        {error && (
          <p className="text-cyber-neonRed text-[11px] font-semibold tracking-wide font-mono mt-1">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';