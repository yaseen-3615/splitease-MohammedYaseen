import { getAvatarPalette, getInitials } from '../../utils/calculations';

const SIZE_CLASSES = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
  xl: 'h-16 w-16 text-lg',
};

export function Avatar({ name, colorIndex = 0, size = 'md', src = '', className = '' }) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Profile avatar'}
        title={name || 'Profile avatar'}
        className={`inline-block shrink-0 rounded-full object-cover ring-1 ring-[#E8D2B5] select-none bg-[#FFF8EC] ${sizeClass} ${className}`}
      />
    );
  }

  const palette = getAvatarPalette(colorIndex);
  const initials = getInitials(name);

  return (
    <span
      title={name}
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1 ring-inset select-none ${
        palette.bg
      } ${palette.text} ${palette.ring} ${sizeClass} ${className}`}
    >
      {initials}
    </span>
  );
}
