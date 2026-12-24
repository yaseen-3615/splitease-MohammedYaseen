import { useId } from 'react';

export function Input({
  label,
  error,
  helperText,
  prefix,
  id: providedId,
  className = '',
  inputClassName = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = providedId || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-stone-700">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3.5 text-sm font-semibold text-orange-600">
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={`w-full h-10 rounded-xl border bg-white/55 backdrop-blur-md text-sm text-stone-900 placeholder:text-stone-400 transition-all focus:bg-white/85 focus:outline-none focus:ring-2 focus:ring-offset-0 ${
            prefix ? 'pl-8 pr-3.5' : 'px-3.5'
          } ${
            error
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
              : 'border-stone-300/80 hover:border-orange-400 focus:border-blue-600 focus:ring-blue-600/20'
          } ${inputClassName}`}
          {...props}
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="text-xs text-stone-500">
          {helperText}
        </p>
      )}
    </div>
  );
}
