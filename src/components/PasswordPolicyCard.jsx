import { useState } from 'react';
import { Check, CheckCircle2, Eye, EyeOff, Lock, Save, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';

export const AUTHORITATIVE_PASSWORD_REGEX =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%&.]).{8,}$/;

const PASSWORD_CHECKS = [
  { id: 'len', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'At least one uppercase letter (A–Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'At least one lowercase letter (a–z)', test: (p) => /[a-z]/.test(p) },
  { id: 'digit', label: 'At least one digit (0–9)', test: (p) => /[0-9]/.test(p) },
  {
    id: 'special',
    label: 'At least one permitted special character (! @ # $ % & .)',
    test: (p) => /[!@#$%&.]/.test(p),
  },
];

export function PasswordPolicyCard() {
  const { user, updateProfile } = useAuth();
  const isGoogleAccount = user?.authProvider === 'google';

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setSuccess('');

    if (!isGoogleAccount && !currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (!AUTHORITATIVE_PASSWORD_REGEX.test(newPassword)) {
      setError(
        'Password must meet all requirements: 8+ characters, uppercase, lowercase, digit, and one of !@#$%&.'
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateProfile({
        ...(isGoogleAccount ? {} : { currentPassword }),
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccess(
        res.message ||
          'Password updated successfully. Other active sessions have been signed out.'
      );
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-[#E8D2B5] pb-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#C96F43]" />
          <CardTitle>
            {isGoogleAccount ? 'Set a local password' : 'Change password'}
          </CardTitle>
        </div>
        <CardDescription>
          {isGoogleAccount
            ? 'Your account uses Google Sign-In. You can also set a local password without disabling Google Sign-In.'
            : 'Changing your password immediately signs out other active sessions.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {!isGoogleAccount && (
            <div className="relative">
              <Input
                label="Current password"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setError('');
                  setSuccess('');
                }}
                inputClassName="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                className="absolute right-3 top-[34px] rounded-[8px] p-1 text-[#663B2B]/70 hover:text-[#663B2B] cursor-pointer"
              >
                {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="relative">
              <Input
                label="New password"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError('');
                  setSuccess('');
                }}
                inputClassName="pr-10"
              />
              {isGoogleAccount && (
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                  className="absolute right-3 top-[34px] rounded-[8px] p-1 text-[#663B2B]/70 hover:text-[#663B2B] cursor-pointer"
                >
                  {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              )}
            </div>
            <Input
              label="Confirm password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => {
                setConfirmNewPassword(e.target.value);
                setError('');
                setSuccess('');
              }}
            />
          </div>

          {/* Live Requirement Checklist */}
          <ul className="rounded-[12px] border border-[#E8D2B5] bg-[#FFF8EC] p-3.5 space-y-1.5 text-xs">
            {PASSWORD_CHECKS.map((rule) => {
              const passed = rule.test(newPassword);
              return (
                <li
                  key={rule.id}
                  className={`flex items-center gap-2 font-medium ${
                    passed ? 'text-green-800' : 'text-[#663B2B]/75'
                  }`}
                >
                  {passed ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-green-700" />
                  ) : (
                    <X className="h-3.5 w-3.5 shrink-0 text-[#663B2B]/40" />
                  )}
                  <span>{rule.label}</span>
                </li>
              );
            })}
          </ul>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[8px] border border-green-200 bg-green-50 px-3.5 py-2.5 text-xs font-medium text-green-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save password'}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
