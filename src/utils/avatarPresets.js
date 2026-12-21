function toDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const AVATAR_PRESETS = [
  {
    id: 'cocoa-fox',
    label: 'Cocoa Minimal',
    bg: '#E8D2B5',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#E8D2B5"/>
      <circle cx="40" cy="31" r="14" fill="#663B2B"/>
      <path d="M16 74c0-14 10.7-24 24-24s24 10 24 24" fill="#C96F43"/>
    </svg>`),
  },
  {
    id: 'terracotta-sun',
    label: 'Sunrise Arch',
    bg: '#FFF4E3',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#FFF4E3"/>
      <circle cx="40" cy="36" r="18" fill="#D9A044"/>
      <path d="M8 62c12-10 20-12 32-12s20 2 32 12v18H8V62Z" fill="#C96F43"/>
      <path d="M8 70c12-7 22-9 32-9s20 2 32 9v10H8V70Z" fill="#663B2B"/>
    </svg>`),
  },
  {
    id: 'sage-leaf',
    label: 'Botanical Sage',
    bg: '#DDE5DC',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#DDE5DC"/>
      <path d="M40 66V26" stroke="#3F5E45" stroke-width="5" stroke-linecap="round"/>
      <path d="M40 48c-14 0-22-9-22-22 13 0 22 9 22 22Z" fill="#5D8463"/>
      <path d="M40 40c14 0 22-9 22-22-13 0-22 9-22 22Z" fill="#3F5E45"/>
    </svg>`),
  },
  {
    id: 'amber-glasses',
    label: 'Warm Scholar',
    bg: '#F4DFC1',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#F4DFC1"/>
      <circle cx="40" cy="38" r="22" fill="#D9A044"/>
      <rect x="21" y="31" width="16" height="11" rx="5" fill="#663B2B"/>
      <rect x="43" y="31" width="16" height="11" rx="5" fill="#663B2B"/>
      <rect x="37" y="35" width="6" height="3" fill="#663B2B"/>
      <path d="M32 51c4 3 12 3 16 0" stroke="#663B2B" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`),
  },
  {
    id: 'slate-wave',
    label: 'Coastal Slate',
    bg: '#D9E3E8',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#D9E3E8"/>
      <circle cx="54" cy="24" r="9" fill="#D9A044"/>
      <path d="M0 50c12-10 24 10 36 0s24-10 44 0v30H0V50Z" fill="#4E6B7C"/>
      <path d="M0 62c14-8 26 8 40 0s26-8 40 0v18H0V62Z" fill="#2F4858"/>
    </svg>`),
  },
  {
    id: 'plum-cat',
    label: 'Cozy Cat',
    bg: '#E8DCE3',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#E8DCE3"/>
      <path d="M22 36L24 17l13 11H43l13-11 2 19a18 18 0 0 1-36 0Z" fill="#7B506F"/>
      <circle cx="33" cy="40" r="2.8" fill="#FFF4E3"/>
      <circle cx="47" cy="40" r="2.8" fill="#FFF4E3"/>
      <path d="M37 46h6l-3 4-3-4Z" fill="#D9A044"/>
    </svg>`),
  },
  {
    id: 'espresso-cup',
    label: 'Morning Brew',
    bg: '#663B2B',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#663B2B"/>
      <path d="M20 34h32v14a16 16 0 0 1-32 0V34Z" fill="#FFF4E3"/>
      <path d="M52 38h5a7 7 0 0 1 0 14h-5" stroke="#FFF4E3" stroke-width="5" stroke-linecap="round"/>
      <rect x="16" y="62" width="44" height="5" rx="2.5" fill="#D9A044"/>
      <path d="M30 20c0 4 4 4 4 8M42 18c0 4 4 4 4 8" stroke="#E8D2B5" stroke-width="3" stroke-linecap="round"/>
    </svg>`),
  },
  {
    id: 'rust-peaks',
    label: 'Desert Peaks',
    bg: '#F2E0D5',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#F2E0D5"/>
      <circle cx="25" cy="24" r="8" fill="#D9A044"/>
      <path d="M6 72L32 34l20 26 10-13 14 25H6Z" fill="#A44A3F"/>
      <path d="M30 72l22-28 22 28H30Z" fill="#663B2B"/>
    </svg>`),
  },
  {
    id: 'teal-compass',
    label: 'Traveler',
    bg: '#D5E6E7',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#D5E6E7"/>
      <circle cx="40" cy="40" r="24" stroke="#3D7A80" stroke-width="5"/>
      <path d="M40 22l7 18-7 18-7-18 7-18Z" fill="#C96F43"/>
      <circle cx="40" cy="40" r="3.5" fill="#FFF4E3"/>
    </svg>`),
  },
  {
    id: 'honey-home',
    label: 'Roommate House',
    bg: '#C96F43',
    src: toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none">
      <rect width="80" height="80" fill="#C96F43"/>
      <path d="M16 40L40 20l24 20" stroke="#FFF4E3" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M23 38h34v25H23V38Z" fill="#FFF4E3"/>
      <rect x="35" y="47" width="10" height="16" rx="2" fill="#663B2B"/>
    </svg>`),
  },
];

export function getPresetAvatar(avatarId) {
  return AVATAR_PRESETS.find((preset) => preset.id === avatarId) || null;
}

export function resolveProfileAvatarSrc(profile) {
  if (profile?.avatarPhotoDataUrl) {
    return profile.avatarPhotoDataUrl;
  }
  const preset = getPresetAvatar(profile?.avatarId);
  return preset ? preset.src : '';
}
