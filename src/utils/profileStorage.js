const PROFILE_KEY = 'spliteasy_profile_v1';
const CONTACTS_KEY = 'spliteasy_contacts_v1';

const DEFAULT_PROFILE = {
  name: '',
  username: '',
  phone: '',
  upiId: '',
  upiQrDataUrl: '',
  avatarId: '',
  avatarPhotoDataUrl: '',
};

export const PROFILE_UPDATED_EVENT = 'spliteasy:profile-updated';

export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(updates) {
  const trimmedName = String(updates.name || '').trim();
  const normalizedUsername = String(updates.username || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '');
  const trimmedPhone = String(updates.phone || '').trim();
  const trimmedUpi = String(updates.upiId || '').trim();

  if (!trimmedName) {
    throw new Error('Display name cannot be empty.');
  }
  if (normalizedUsername && !/^[a-z0-9_]{3,24}$/.test(normalizedUsername)) {
    throw new Error(
      'Username must be 3–24 characters using lowercase letters, numbers, or underscores.'
    );
  }
  if (trimmedPhone && !/^[+\d\s()-]{7,18}$/.test(trimmedPhone)) {
    throw new Error('Please enter a valid phone number.');
  }
  if (trimmedUpi && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(trimmedUpi)) {
    throw new Error('Please enter a valid UPI ID.');
  }

  const nextProfile = {
    name: trimmedName,
    username: normalizedUsername,
    phone: trimmedPhone,
    upiId: trimmedUpi,
    upiQrDataUrl: updates.upiQrDataUrl || '',
    avatarId: updates.avatarId || '',
    avatarPhotoDataUrl: updates.avatarPhotoDataUrl || '',
  };

  localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail: nextProfile }));
  }
  return nextProfile;
}

export function saveContact(member) {
  const name = String(member?.name || '').trim();
  if (!name) return;

  try {
    const raw = localStorage.getItem(CONTACTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const exists = list.some(
      (c) =>
        c.name.toLowerCase() === name.toLowerCase() &&
        (c.username || '') === (member.username || '')
    );
    if (!exists) {
      const next = [
        {
          id: member.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name,
          username: member.username || '',
          phone: member.phone || '',
        },
        ...list,
      ].slice(0, 50);
      localStorage.setItem(CONTACTS_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
}

export function searchDirectory(query) {
  const q = String(query || '').trim().toLowerCase().replace(/^@/, '');
  if (!q) return [];

  const candidates = [];
  const profile = loadProfile();
  if (profile.name) {
    candidates.push({ id: 'self-profile', ...profile });
  }

  try {
    const raw = localStorage.getItem(CONTACTS_KEY);
    const contacts = raw ? JSON.parse(raw) : [];
    for (const c of contacts) {
      if (!candidates.some((item) => item.name.toLowerCase() === c.name.toLowerCase())) {
        candidates.push(c);
      }
    }
  } catch {
    // Ignore storage errors
  }

  return candidates
    .filter((entry) => {
      const matchName = entry.name?.toLowerCase().includes(q);
      const matchUsername = entry.username?.toLowerCase().includes(q);
      const matchPhone = entry.phone?.toLowerCase().includes(q);
      return matchName || matchUsername || matchPhone;
    })
    .slice(0, 8);
}
