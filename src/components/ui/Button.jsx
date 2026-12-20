const VARIANT_CLASSES = {
  // High-contrast Electric Cobalt for primary interaction focus buttons
  primary:
    'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 shadow-lg shadow-blue-600/30 focus-visible:ring-blue-600 border border-blue-500/40',
  // Warm frosted-beige secondary button with Electric Cobalt focus ring
  secondary:
    'bg-[#FAF4EA]/85 backdrop-blur-md text-stone-800 border border-stone-300/80 hover:bg-white/95 hover:border-orange-400 active:bg-[#EFE2CE] shadow-xs focus-visible:ring-blue-600',
  ghost:
    'bg-transparent text-stone-700 hover:bg-[#EFE2CE]/80 hover:text-stone-900 focus-visible:ring-blue-600',
  danger:
    'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-sm shadow-red-600/25 focus-visible:ring-blue-600',
  dangerGhost:
    'bg-transparent text-stone-400 hover:text-red-600 hover:bg-red-50/90 focus-visible:ring-blue-600',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs rounded-xl gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl justify-center',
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
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFE3D0] disabled:pointer-events-none disabled:opacity-50 cursor-pointer ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
