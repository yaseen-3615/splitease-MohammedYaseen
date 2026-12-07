import { getAvatarPalette, getInitials } from '../../utils/calculations';

const SIZE_CLASSES = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
};

export function Avatar({ name, colorIndex = 0, size = 'md', className = '' }) {
  const palette = getAvatarPalette(colorIndex);
  const initials = getInitials(name);

  return (
    <span
      title={name}
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1 ring-inset select-none ${
        palette.bg
      } ${palette.text} ${palette.ring} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
    >
      {initials}
    </span>
  );
}
