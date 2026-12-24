import { useEffect, useState } from 'react';
import { AtSign, CheckCircle2, Loader2, Save } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { checkUsernameAvailability } from '../services/authService';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';

export function UsernameCard() {
  const { user, updateProfile } = useAuth();
  const [username, setUsername] = useState(user?.username || '');
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setUsername(user?.username || '');
  }, [user?.username]);

  const handleCheck = async (candidate = username) => {
    const trimmed = String(candidate || '').trim();
    setError('');
    setSuccess('');
    if (!trimmed) {
      setCheckResult({ valid: false, available: false, message: 'Enter a username to check.' });
      return;
    }
    setChecking(true);
    try {
      const res = await checkUsernameAvailability(trimmed);
      setCheckResult(res);
    } catch (err) {
      setError(err.message || 'Could not check username availability.');
    } finally {
      setChecking(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setSuccess('');

    const trimmed = username.trim();
    if (!trimmed) {
      setError('Please enter a username.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateProfile({ username: trimmed });
      setSuccess(res.message || 'Username saved successfully.');
      setCheckResult(null);
    } catch (err) {
      setError(err.message || 'Could not save username.');
      if (err?.data?.suggestions?.length) {
        setCheckResult({
          valid: true,
          available: false,
          message: err.message,
          suggestions: err.data.suggestions,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-[#E8D2B5] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AtSign className="h-4 w-4 text-[#C96F43]" />
            <CardTitle>Unique username</CardTitle>
          </div>
          {!user?.username && (
            <span className="rounded-[8px] bg-[#D9A044]/25 px-2.5 py-0.5 text-xs font-semibold text-[#663B2B]">
              Setup recommended
            </span>
          )}
        </div>
        <CardDescription>
          3–20 characters (letters, numbers, underscores; no spaces or leading/trailing underscores). Case-insensitive unique.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        {!user?.username && (
          <div className="rounded-[10px] border border-[#D9A044]/60 bg-[#FFF8EC] px-3.5 py-2.5 text-xs text-[#663B2B]">
            You have not chosen a username yet. Pick one below so friends can recognize your requests easily.
          </div>
        )}

        <form onSubmit={handleSave} noValidate className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setCheckResult(null);
                  setError('');
                  setSuccess('');
                }}
                maxLength={20}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={checking || !username.trim()}
                onClick={() => handleCheck()}
              >
                {checking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Check</span>
              </Button>
              <Button type="submit" size="md" disabled={saving}>
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </Button>
            </div>
          </div>

          {checkResult && (
            <div
              role="status"
              className={`rounded-[10px] border px-3.5 py-2.5 text-xs font-medium space-y-2 ${
                checkResult.available
                  ? 'border-green-300 bg-green-50 text-green-800'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              <p>{checkResult.message}</p>
              {!checkResult.available && checkResult.suggestions?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#663B2B]">
                    Available suggestions (click to select):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {checkResult.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => {
                          setUsername(suggestion);
                          setCheckResult({
                            valid: true,
                            available: true,
                            message: `${suggestion} is available. Click Save to confirm.`,
                          });
                        }}
                        className="rounded-[8px] border border-[#E8D2B5] bg-white px-2.5 py-1 text-xs font-semibold text-[#663B2B] hover:border-[#C96F43] transition-colors cursor-pointer"
                      >
                        @{suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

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
        </form>
      </CardContent>
    </Card>
  );
}
