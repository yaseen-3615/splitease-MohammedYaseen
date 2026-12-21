import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  QrCode,
  Save,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SidebarLayout } from '../components/SidebarLayout';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { AVATAR_PRESETS, resolveProfileAvatarSrc } from '../utils/avatarPresets';
import { loadProfile, saveProfile } from '../utils/profileStorage';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

function resizeImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const target = Math.max(1, Math.round(Math.min(maxSize, side * (scale >= 1 ? 1 : 1))));
        const canvas = document.createElement('canvas');
        canvas.width = target;
        canvas.height = target;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process the selected image.'));
          return;
        }
        ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsPage() {
  const { user, logout, updateProfile, deleteAccount } = useAuth();
  useDocumentMeta(
    'Account settings',
    'Update your SplitEasy name, email, password, local payment preferences, or delete your account.'
  );
  const navigate = useNavigate();
  const localPrefs = loadProfile();
  const isGoogleAccount = user?.authProvider === 'google';

  // Account details form
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [accountError, setAccountError] = useState('');
  const [accountSuccess, setAccountSuccess] = useState('');
  const [accountSaving, setAccountSaving] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  // Delete account modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Local device preferences
  const [phone, setPhone] = useState(localPrefs.phone || '');
  const [upiId, setUpiId] = useState(localPrefs.upiId || '');
  const [upiQrDataUrl, setUpiQrDataUrl] = useState(localPrefs.upiQrDataUrl || '');
  const [avatarId, setAvatarId] = useState(localPrefs.avatarId || '');
  const [avatarPhotoDataUrl, setAvatarPhotoDataUrl] = useState(
    localPrefs.avatarPhotoDataUrl || ''
  );
  const [avatarError, setAvatarError] = useState('');
  const [avatarSuccess, setAvatarSuccess] = useState('');
  const [prefsError, setPrefsError] = useState('');
  const [prefsSaved, setPrefsSaved] = useState('');

  const currentAvatarSrc = resolveProfileAvatarSrc({
    avatarId,
    avatarPhotoDataUrl,
  });

  const persistLocalProfile = (overrides = {}) =>
    saveProfile({
      name: user?.name || 'User',
      username: '',
      phone: phone.trim(),
      upiId,
      upiQrDataUrl,
      avatarId,
      avatarPhotoDataUrl,
      ...overrides,
    });

  const handleSelectPresetAvatar = (presetId) => {
    setAvatarError('');
    setAvatarSuccess('');
    try {
      setAvatarId(presetId);
      setAvatarPhotoDataUrl('');
      persistLocalProfile({ avatarId: presetId, avatarPhotoDataUrl: '' });
      setAvatarSuccess('Profile avatar updated.');
    } catch (err) {
      setAvatarError(err.message || 'Could not save selected avatar.');
    }
  };

  const handleAvatarPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError('');
    setAvatarSuccess('');

    if (!file.type.startsWith('image/')) {
      setAvatarError('Please choose a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setAvatarError('Profile photo must be smaller than 4 MB.');
      return;
    }

    try {
      const dataUrl = await resizeImageToDataUrl(file, 256);
      setAvatarPhotoDataUrl(dataUrl);
      setAvatarId('');
      persistLocalProfile({ avatarId: '', avatarPhotoDataUrl: dataUrl });
      setAvatarSuccess('Profile photo saved on this device.');
    } catch (err) {
      setAvatarError(err.message || 'Could not save profile photo.');
    }
  };

  const handleResetAvatar = () => {
    setAvatarError('');
    setAvatarSuccess('');
    try {
      setAvatarId('');
      setAvatarPhotoDataUrl('');
      persistLocalProfile({ avatarId: '', avatarPhotoDataUrl: '' });
      setAvatarSuccess('Profile avatar reset to initials.');
    } catch (err) {
      setAvatarError(err.message || 'Could not reset avatar.');
    }
  };

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user?.name, user?.email]);

  useEffect(() => {
    if (!showDeleteModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !deleting) {
        setShowDeleteModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDeleteModal, deleting]);

  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    if (accountSaving) return;
    setAccountError('');
    setAccountSuccess('');

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 60) {
      setAccountError('Name must be between 2 and 60 characters.');
      return;
    }
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      setAccountError('Please enter a valid email address.');
      return;
    }

    setAccountSaving(true);
    try {
      const res = await updateProfile({ name: trimmedName, email: normalizedEmail });
      setAccountSuccess(res.message || 'Account details updated successfully.');
    } catch (err) {
      setAccountError(err.message || 'Could not update account details.');
    } finally {
      setAccountSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordSaving) return;
    setPasswordError('');
    setPasswordSuccess('');

    if (!isGoogleAccount && !currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (!PASSWORD_COMPLEXITY_REGEX.test(newPassword)) {
      setPasswordError(
        'New password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await updateProfile({
        ...(isGoogleAccount ? {} : { currentPassword }),
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordSuccess('Password updated successfully.');
    } catch (err) {
      setPasswordError(err.message || 'Could not update password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const openDeleteModal = () => {
    setDeletePassword('');
    setDeleteConfirmText('');
    setDeleteError('');
    setShowDeleteModal(true);
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deleting) return;
    setDeleteError('');

    if (isGoogleAccount) {
      if (deleteConfirmText.trim() !== 'DELETE') {
        setDeleteError('Please type DELETE to confirm permanent account deletion.');
        return;
      }
    } else if (!deletePassword) {
      setDeleteError('Please enter your current password to confirm.');
      return;
    }

    setDeleting(true);
    try {
      await deleteAccount(
        isGoogleAccount
          ? { confirmation: deleteConfirmText.trim() }
          : { currentPassword: deletePassword }
      );
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(err.message || 'Could not delete account.');
      setDeleting(false);
    }
  };

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPrefsError('Please upload a valid image file (PNG, JPG, WebP) for your UPI QR.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setPrefsError('QR image must be smaller than 1 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setUpiQrDataUrl(String(reader.result || ''));
      setPrefsError('');
    };
    reader.readAsDataURL(file);
  };

  const handleLocalPrefsSubmit = (e) => {
    e.preventDefault();
    setPrefsError('');
    setPrefsSaved('');

    try {
      persistLocalProfile();
      setPrefsSaved('Local display preferences saved on this device.');
    } catch (err) {
      setPrefsError(err.message || 'Could not save preferences.');
    }
  };

  return (
    <SidebarLayout
      title="Settings"
      subtitle="Manage your account details, security, and local preferences."
    >
      <div className="max-w-3xl space-y-6 animate-fade-slide-up">
        {/* Editable Account Details Card */}
        <Card>
          <CardHeader className="border-b border-stone-200/60 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar
                  name={user?.name || 'User'}
                  src={currentAvatarSrc}
                  colorIndex={0}
                  size="lg"
                />
                <div>
                  <CardTitle>{user?.name || 'Authenticated User'}</CardTitle>
                  {user?.email ? (
                    <a
                      href={`mailto:${user.email}`}
                      className="text-sm text-[#C96F43] hover:underline break-all"
                    >
                      {user.email}
                    </a>
                  ) : (
                    <CardDescription />
                  )}
                </div>
              </div>

              <Button variant="danger" size="sm" onClick={logout}>
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-5 space-y-6">
            {/* Profile Avatar Customization */}
            <div className="rounded-[12px] border border-[#E8D2B5] bg-[#FFF8EC] p-4 space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <Avatar
                    name={user?.name || 'User'}
                    src={currentAvatarSrc}
                    colorIndex={0}
                    size="xl"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#663B2B]">Profile avatar</p>
                    <p className="text-xs text-[#663B2B]/75 mt-0.5">
                      Pick one of 10 avatars below or upload your own photo (stored locally on this device).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#E8D2B5] bg-white px-3 text-xs font-semibold text-[#663B2B] hover:border-[#C96F43] transition-colors cursor-pointer">
                    <Upload className="h-3.5 w-3.5 text-[#C96F43]" />
                    <span>Upload photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarPhotoUpload}
                      className="sr-only"
                    />
                  </label>
                  {(avatarId || avatarPhotoDataUrl) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleResetAvatar}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Use initials</span>
                    </Button>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#663B2B]/80 mb-2">
                  Choose a preset avatar
                </p>
                <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-10">
                  {AVATAR_PRESETS.map((preset) => {
                    const isSelected = !avatarPhotoDataUrl && avatarId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPresetAvatar(preset.id)}
                        aria-label={`Select ${preset.label} avatar`}
                        aria-pressed={isSelected}
                        title={preset.label}
                        className={`relative aspect-square rounded-full overflow-hidden border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] cursor-pointer ${
                          isSelected
                            ? 'border-[#663B2B] ring-2 ring-[#C96F43] ring-offset-1 ring-offset-[#FFF8EC]'
                            : 'border-[#E8D2B5] hover:border-[#C96F43]'
                        }`}
                      >
                        <img
                          src={preset.src}
                          alt={preset.label}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {avatarError && (
                <div
                  role="alert"
                  className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {avatarError}
                </div>
              )}

              {avatarSuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-[8px] border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{avatarSuccess}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleAccountSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="relative">
                  <Input
                    label="Full Name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (accountError) setAccountError('');
                      if (accountSuccess) setAccountSuccess('');
                    }}
                    inputClassName="pl-10"
                    maxLength={60}
                  />
                  <User
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                  />
                </div>

                <div className="relative">
                  <Input
                    label="Email Address"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (accountError) setAccountError('');
                      if (accountSuccess) setAccountSuccess('');
                    }}
                    inputClassName="pl-10"
                  />
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                  />
                </div>
              </div>

              {accountError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {accountError}
                </div>
              )}

              {accountSuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50/90 px-3.5 py-2.5 text-xs font-medium text-green-700"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{accountSuccess}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs text-stone-500">
                  {isGoogleAccount
                    ? 'Signed in with Google. Changes apply to your SplitEasy profile.'
                    : 'Changes are saved directly to your SplitEasy account.'}
                </p>
                <Button type="submit" disabled={accountSaving}>
                  <Save className="h-4 w-4" />
                  <span>{accountSaving ? 'Saving...' : 'Save Account Details'}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Change Password Card */}
        {!isGoogleAccount && (
          <Card>
            <CardHeader className="border-b border-stone-200/60 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle>Change Password</CardTitle>
                  <CardDescription>
                    Update your password with at least 8 characters, upper, lower, and a number.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
                <div className="relative">
                  <Input
                    label="Current Password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                      if (passwordSuccess) setPasswordSuccess('');
                    }}
                    inputClassName="pl-10 pr-10"
                  />
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                    className="absolute right-3 top-[34px] rounded-lg p-1 text-stone-500 hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                  >
                    {showPasswords ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="New Password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                      if (passwordSuccess) setPasswordSuccess('');
                    }}
                  />
                  <Input
                    label="Confirm New Password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => {
                      setConfirmNewPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                      if (passwordSuccess) setPasswordSuccess('');
                    }}
                  />
                </div>

                {passwordError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {passwordError}
                  </div>
                )}

                {passwordSuccess && (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50/90 px-3.5 py-2.5 text-xs font-medium text-green-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button type="submit" disabled={passwordSaving}>
                    <Save className="h-4 w-4" />
                    <span>{passwordSaving ? 'Updating...' : 'Update Password'}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Local Device Preferences */}
        <div id="general" className="scroll-mt-24">
        <Card>
          <CardHeader className="border-b border-stone-200/60 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
                <QrCode className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Local Payment Display Preferences</CardTitle>
                <CardDescription>
                  Stored locally in your browser for quick reference during manual settlements.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-5">
            <form onSubmit={handleLocalPrefsSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="relative">
                  <Input
                    label="Local UPI ID Reference"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    helperText="Saved locally on this browser only (not synced to backend)."
                    inputClassName="pl-10"
                    maxLength={60}
                  />
                  <QrCode
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                  />
                </div>

                <div>
                  <Input
                    label="Local Contact Phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    helperText={
                      phone.trim() ? (
                        <a
                          href={`tel:${phone.trim().replace(/\s+/g, '')}`}
                          className="text-[#C96F43] font-medium hover:underline"
                        >
                          Call {phone.trim()}
                        </a>
                      ) : (
                        'Optional number saved on this device only.'
                      )
                    }
                    maxLength={24}
                  />
                </div>
              </div>

              <div className="glass-subtle rounded-2xl p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-stone-900">
                    Local UPI QR Reference
                  </p>
                  <p className="text-xs text-stone-600">
                    Optional QR image stored locally on this device for your reference.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300/80 bg-white/85 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:border-orange-400 hover:bg-white transition-all cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-blue-600" />
                      <span>{upiQrDataUrl ? 'Replace QR Image' : 'Upload QR Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleQrUpload}
                        className="sr-only"
                      />
                    </label>
                    {upiQrDataUrl && (
                      <Button
                        type="button"
                        variant="dangerGhost"
                        size="sm"
                        onClick={() => setUpiQrDataUrl('')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </Button>
                    )}
                  </div>
                </div>

                {upiQrDataUrl ? (
                  <div className="shrink-0 self-start sm:self-center rounded-xl border border-stone-200 bg-white p-2 shadow-xs">
                    <img
                      src={upiQrDataUrl}
                      alt="Local UPI QR Reference"
                      className="h-28 w-28 rounded-lg object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white/60 text-stone-400">
                    <QrCode className="h-7 w-7" />
                    <span className="mt-1 text-[10px] font-medium">No QR</span>
                  </div>
                )}
              </div>

              {prefsError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {prefsError}
                </div>
              )}

              {prefsSaved && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50/90 px-3.5 py-2.5 text-xs font-medium text-green-700"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{prefsSaved}</span>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit">
                  <Save className="h-4 w-4" />
                  <span>Save Local Preferences</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        </div>

        {/* Danger Zone — Delete Account */}
        <Card className="border-red-200/90 bg-red-50/40">
          <CardHeader className="border-b border-red-200/70 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-red-900">Danger Zone</CardTitle>
                <CardDescription className="text-red-800/80">
                  Permanently delete your SplitEasy account. This action cannot be undone.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-red-900/80 max-w-lg leading-relaxed">
              Deleting your account removes your login credentials and membership from all groups. Solo groups are deleted automatically; shared groups promote another active admin while preserving historical expense balances.
            </p>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={openDeleteModal}
              className="shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Account</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Delete Account Confirmation Dialog */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setShowDeleteModal(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-white/70 bg-white/95 p-6 shadow-xl backdrop-blur-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="delete-account-title"
                  className="text-base font-bold text-stone-900"
                >
                  Delete your account?
                </h2>
                <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                  This permanently deletes <strong>{user?.email}</strong>. You will be signed out immediately and cannot recover your account.
                </p>
              </div>
            </div>

            <form onSubmit={handleDeleteAccount} noValidate className="mt-5 space-y-4">
              {isGoogleAccount ? (
                <Input
                  label="Type DELETE to confirm"
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => {
                    setDeleteConfirmText(e.target.value);
                    if (deleteError) setDeleteError('');
                  }}
                  placeholder="DELETE"
                  autoComplete="off"
                />
              ) : (
                <Input
                  label="Current Password"
                  type="password"
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    if (deleteError) setDeleteError('');
                  }}
                  autoComplete="current-password"
                />
              )}

              {deleteError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {deleteError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={deleting}
                  onClick={() => setShowDeleteModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="danger" size="sm" disabled={deleting}>
                  <Trash2 className="h-4 w-4" />
                  <span>{deleting ? 'Deleting...' : 'Delete Permanently'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </SidebarLayout>
  );
}
