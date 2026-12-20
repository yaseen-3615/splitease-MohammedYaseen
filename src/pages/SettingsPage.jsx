import { useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  Mail,
  QrCode,
  Save,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { SidebarLayout } from '../components/SidebarLayout';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { loadProfile, saveProfile } from '../utils/profileStorage';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const localPrefs = loadProfile();

  const [upiId, setUpiId] = useState(localPrefs.upiId || '');
  const [upiQrDataUrl, setUpiQrDataUrl] = useState(localPrefs.upiQrDataUrl || '');
  const [prefsError, setPrefsError] = useState('');
  const [prefsSaved, setPrefsSaved] = useState('');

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
      saveProfile({
        name: user?.name || 'User',
        username: '',
        phone: '',
        upiId,
        upiQrDataUrl,
      });
      setPrefsSaved('Local display preferences saved on this device.');
    } catch (err) {
      setPrefsError(err.message || 'Could not save preferences.');
    }
  };

  return (
    <SidebarLayout
      title="Settings"
      subtitle="View your authenticated account details and local preferences."
    >
      <div className="max-w-3xl space-y-6 animate-fade-slide-up">
        {/* Authenticated Account Card (Read-Only from GET /api/auth/me) */}
        <Card>
          <CardHeader className="border-b border-stone-200/60 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={user?.name || 'User'} colorIndex={0} size="lg" />
                <div>
                  <CardTitle>{user?.name || 'Authenticated User'}</CardTitle>
                  <CardDescription>{user?.email || ''}</CardDescription>
                </div>
              </div>

              <Button
                variant="danger"
                size="sm"
                onClick={logout}
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="glass-subtle rounded-xl p-3.5 flex items-center gap-3">
                <User className="h-4 w-4 text-orange-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Full Name
                  </p>
                  <p className="truncate text-sm font-semibold text-stone-900">
                    {user?.name || '—'}
                  </p>
                </div>
              </div>

              <div className="glass-subtle rounded-xl p-3.5 flex items-center gap-3">
                <Mail className="h-4 w-4 text-orange-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Email Address
                  </p>
                  <p className="truncate text-sm font-semibold text-stone-900">
                    {user?.email || '—'}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-xs text-stone-500">
              Account identity is managed by your SplitEasy JWT session (<code>/api/auth/me</code>). Server-side profile editing is not enabled in this version.
            </p>
          </CardContent>
        </Card>

        {/* Local Device Preferences */}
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
              <div className="relative">
                <Input
                  label="Local UPI ID Reference"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="Enter UPI ID"
                  helperText="Saved locally on this browser only (not synced to backend)."
                  inputClassName="pl-10"
                  maxLength={60}
                />
                <QrCode
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                />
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
    </SidebarLayout>
  );
}
