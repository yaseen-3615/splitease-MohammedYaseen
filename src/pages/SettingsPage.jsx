import { useState } from 'react';
import {
  AtSign,
  CheckCircle2,
  Phone,
  QrCode,
  Save,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { loadProfile, saveProfile } from '../utils/profileStorage';

export function SettingsPage() {
  const initial = loadProfile();

  const [name, setName] = useState(initial.name);
  const [username, setUsername] = useState(initial.username);
  const [phone, setPhone] = useState(initial.phone);
  const [upiId, setUpiId] = useState(initial.upiId);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState(initial.upiQrDataUrl);

  const [profileError, setProfileError] = useState('');
  const [profileSaved, setProfileSaved] = useState('');

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileError('Please upload a valid image file (PNG, JPG, WebP) for your UPI QR.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setProfileError('QR image must be smaller than 1 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setUpiQrDataUrl(String(reader.result || ''));
      setProfileError('');
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSaved('');

    try {
      saveProfile({ name, username, phone, upiId, upiQrDataUrl });
      setProfileSaved('Profile & UPI details saved.');
    } catch (err) {
      setProfileError(err.message || 'Could not update profile.');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip bg-gradient-to-br from-[#F3E6D3] via-[#EAD4B4] to-[#E2C29B]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 -left-20 h-96 w-96 rounded-full bg-orange-500/35 blur-3xl" />
        <div className="absolute top-1/4 -right-24 h-[28rem] w-[28rem] rounded-full bg-amber-400/45 blur-3xl" />
        <div className="absolute -bottom-24 left-1/4 h-96 w-96 rounded-full bg-rose-400/30 blur-3xl" />
        <div className="absolute bottom-10 right-1/4 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
      </div>

      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-10 space-y-6 animate-fade-slide-up">
        <div className="glass-surface flex items-center gap-3.5 rounded-2xl p-5">
          <Avatar name={name || 'You'} colorIndex={0} size="lg" />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900">
              Profile & Payment Settings
            </h1>
            <p className="text-xs text-stone-600">
              {username ? `@${username}` : 'Set your username, phone, and UPI details'}
            </p>
          </div>
        </div>

        <Card>
          <CardHeader className="border-b border-stone-200/60 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
                <User className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Profile & Payment Details</CardTitle>
                <CardDescription>
                  Save your name, username, phone number, and UPI ID / QR code.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-5">
            <form onSubmit={handleProfileSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="relative">
                  <Input
                    label="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your display name"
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
                    label="Username (for group search)"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g., yaseen_k"
                    helperText="Lowercase letters, numbers, underscores (3–24 chars)."
                    inputClassName="pl-10"
                    maxLength={24}
                  />
                  <AtSign
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                  />
                </div>

                <div className="relative">
                  <Input
                    label="Phone Number"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g., +91 98765 43210"
                    inputClassName="pl-10"
                    maxLength={18}
                  />
                  <Phone
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                  />
                </div>

                <div className="relative">
                  <Input
                    label="UPI ID"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g., yaseen@okaxis"
                    helperText="Displayed for quick balance settlements."
                    inputClassName="pl-10"
                    maxLength={60}
                  />
                  <QrCode
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-orange-600"
                  />
                </div>
              </div>

              <div className="glass-subtle rounded-2xl p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-stone-900">
                    UPI QR Code Display
                  </p>
                  <p className="text-xs text-stone-600">
                    Upload your UPI QR image so group members can scan and pay you directly.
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
                      alt="User UPI QR Code"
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

              {profileError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {profileError}
                </div>
              )}

              {profileSaved && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50/90 px-3.5 py-2.5 text-xs font-medium text-green-700"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{profileSaved}</span>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit">
                  <Save className="h-4 w-4" />
                  <span>Save Profile</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
