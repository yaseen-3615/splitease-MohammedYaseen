import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Link2, Share2, X } from 'lucide-react';
import {
  createInviteLink,
  fetchInviteLinks,
  regenerateInviteLink,
  revokeInviteLink,
} from '../services/groupService';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

const EXPIRY_PRESETS = [
  { label: '15 min', minutes: 15 },
  { label: '1 hour', minutes: 60 },
  { label: '6 hours', minutes: 360 },
  { label: '24 hours', minutes: 1440 },
  { label: '7 days', minutes: 10080 },
  { label: 'Custom', minutes: null },
];

export function ShareInviteModal({
  isOpen,
  groupId,
  groupName,
  onClose,
  onActionSuccess,
  onActionError,
}) {
  const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';

  const [inviteLinks, setInviteLinks] = useState([]);
  const [selectedPreset, setSelectedPreset] = useState(1440);
  const [customDate, setCustomDate] = useState('');
  const [customTime, setCustomTime] = useState('23:59');
  const [creatingLink, setCreatingLink] = useState(false);
  const [latestGeneratedUrl, setLatestGeneratedUrl] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [localError, setLocalError] = useState('');
  const [loadingLinks, setLoadingLinks] = useState(false);

  const loadLinks = useCallback(async () => {
    if (!groupId) return;
    setLoadingLinks(true);
    try {
      const res = await fetchInviteLinks(groupId);
      setInviteLinks(res.links || []);
    } catch {
      // ignore initial list failure gracefully
    } finally {
      setLoadingLinks(false);
    }
  }, [groupId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    loadLinks();
    setLocalError('');
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, loadLinks, onClose]);

  if (!isOpen) return null;

  const buildLinkPayload = () => {
    if (selectedPreset !== null) {
      return { expiresInMinutes: selectedPreset };
    }
    if (!customDate || !customTime) {
      throw new Error('Select both a custom expiry date and time.');
    }
    const localDate = new Date(`${customDate}T${customTime}`);
    if (Number.isNaN(localDate.getTime())) {
      throw new Error('Invalid custom expiry date or time.');
    }
    return { expiresAt: localDate.toISOString() };
  };

  const handleGenerateLink = async () => {
    if (creatingLink) return;
    setLocalError('');
    setLatestGeneratedUrl('');
    try {
      const payload = buildLinkPayload();
      setCreatingLink(true);
      const res = await createInviteLink(groupId, payload);
      setInviteLinks((prev) => [res.link, ...prev]);
      setLatestGeneratedUrl(res.inviteUrl);
      onActionSuccess?.('Invitation link generated. Copy it now — it is shown once.');
    } catch (err) {
      const msg = err.message || 'Could not generate invitation link.';
      setLocalError(msg);
      onActionError?.(msg);
    } finally {
      setCreatingLink(false);
    }
  };

  const handleRevokeLink = async (linkId) => {
    setLocalError('');
    try {
      const res = await revokeInviteLink(groupId, linkId);
      setInviteLinks((prev) => prev.map((l) => (l.id === linkId ? res.link : l)));
      onActionSuccess?.('Invitation link revoked.');
    } catch (err) {
      const msg = err.message || 'Could not revoke invitation link.';
      setLocalError(msg);
    }
  };

  const handleRegenerateLink = async (linkId) => {
    setLocalError('');
    try {
      const res = await regenerateInviteLink(groupId, linkId, {
        expiresInMinutes: selectedPreset || 1440,
      });
      setInviteLinks((prev) => [
        res.link,
        ...prev.map((l) => (l.id === linkId ? { ...l, status: 'revoked' } : l)),
      ]);
      setLatestGeneratedUrl(res.inviteUrl);
      onActionSuccess?.('Replacement link generated. Old link was revoked.');
    } catch (err) {
      const msg = err.message || 'Could not regenerate invitation link.';
      setLocalError(msg);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(latestGeneratedUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setLocalError('Could not copy link to clipboard.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-invite-title"
    >
      <div
        className="fixed inset-0 bg-[#663B2B]/35 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[16px] border border-[#E8D2B5] bg-white p-6 shadow-xl space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share dialog"
          className="absolute right-4 top-4 rounded-[8px] p-1 text-[#663B2B]/60 hover:bg-[#FFF4E3] hover:text-[#663B2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div>
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-[#C96F43]" />
            <h2 id="share-invite-title" className="text-base font-bold text-[#663B2B]">
              Share {groupName}
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#663B2B]/75">
            Create a shareable invitation link with a custom expiration (default 24h, max 30 days). Timezone: {localTimeZone}.
          </p>
        </div>

        {/* Expiry Presets */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#663B2B]">Link expiration</p>
          <div className="flex flex-wrap gap-1.5">
            {EXPIRY_PRESETS.map((preset) => {
              const active = selectedPreset === preset.minutes;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSelectedPreset(preset.minutes)}
                  className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#663B2B] text-[#FFF4E3] border-[#663B2B]'
                      : 'bg-[#FFF8EC] text-[#663B2B] border-[#E8D2B5] hover:border-[#C96F43]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {selectedPreset === null && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Expiry date"
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
              />
              <Input
                label={`Expiry time (${localTimeZone})`}
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
              />
            </div>
          )}

          {localError && (
            <p
              role="alert"
              className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#991B1B]"
            >
              {localError}
            </p>
          )}

          <Button size="md" onClick={handleGenerateLink} disabled={creatingLink} className="w-full">
            <Link2 className="h-4 w-4" />
            <span>{creatingLink ? 'Generating link...' : 'Generate shareable link'}</span>
          </Button>
        </div>

        {/* One-time Generated Link Display */}
        {latestGeneratedUrl && (
          <div className="rounded-[12px] border border-[#C96F43]/70 bg-[#FFF4E3] p-3 space-y-2">
            <p className="text-xs font-bold text-[#663B2B]">
              Shareable link (shown once — copy now)
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="flex-1 break-all rounded-[8px] border border-[#E8D2B5] bg-white px-2.5 py-1.5 text-xs text-[#663B2B]">
                {latestGeneratedUrl}
              </code>
              <Button size="sm" variant="secondary" onClick={handleCopy}>
                {copiedUrl ? (
                  <Check className="h-3.5 w-3.5 text-green-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedUrl ? 'Copied' : 'Copy link'}</span>
              </Button>
            </div>
          </div>
        )}

        {/* Active / Past Links */}
        {!loadingLinks && inviteLinks.length > 0 && (
          <div className="space-y-2 pt-3 border-t border-[#E8D2B5]">
            <p className="text-xs font-semibold text-[#663B2B]">Recent links</p>
            <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {inviteLinks.map((l) => (
                <li
                  key={l.id}
                  className="flex flex-col gap-2 rounded-[10px] border border-[#E8D2B5] bg-[#FFF8EC] px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <span
                      className={`inline-flex rounded-[6px] px-2 py-0.5 font-semibold ${
                        l.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : l.status === 'expired'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {l.status}
                    </span>
                    <span className="ml-2 text-[#663B2B]/80">
                      Expires {new Date(l.expiresAt).toLocaleString()}
                    </span>
                  </div>
                  {l.status === 'active' && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleRegenerateLink(l.id)}
                      >
                        Replace
                      </Button>
                      <Button
                        size="sm"
                        variant="dangerGhost"
                        onClick={() => handleRevokeLink(l.id)}
                      >
                        Revoke
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
