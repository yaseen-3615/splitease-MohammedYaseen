const VARIANT_CLASSES = {
  primary:
    'bg-[#663B2B] text-[#FFF4E3] hover:bg-[#522E21] active:scale-[0.98] border border-[#663B2B] shadow-sm focus-visible:ring-[#C96F43]',
  secondary:
    'bg-[#FFF4E3]/80 backdrop-blur-sm text-[#663B2B] border border-[#E8D2B5] hover:bg-white/90 hover:border-[#C96F43] active:scale-[0.98] focus-visible:ring-[#C96F43]',
  ghost:
    'bg-transparent text-[#663B2B] hover:bg-[#E8D2B5]/50 active:scale-[0.98] focus-visible:ring-[#C96F43]',
  danger:
    'bg-[#991B1B] text-[#FFF4E3] hover:bg-[#7F1D1D] active:scale-[0.98] border border-[#991B1B] focus-visible:ring-[#C96F43]',
  dangerGhost:
    'bg-transparent text-[#663B2B]/70 hover:text-[#991B1B] hover:bg-red-50/90 active:scale-[0.98] focus-visible:ring-[#C96F43]',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs rounded-[8px] gap-1.5',
  md: 'h-10 px-4 text-sm rounded-[8px] gap-2',
  lg: 'h-11 px-5 text-sm rounded-[8px] gap-2',
  icon: 'h-9 w-9 p-0 rounded-[8px] justify-center',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF4E3] disabled:pointer-events-none disabled:opacity-50 cursor-pointer ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
