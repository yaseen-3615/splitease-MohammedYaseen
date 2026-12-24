import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Link2,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  approveGroupJoinRequest,
  clearGroupSecretKey,
  createInviteLink,
  fetchGroupJoinRequests,
  fetchInviteLinks,
  regenerateGroupSecretKey,
  regenerateInviteLink,
  rejectGroupJoinRequest,
  revokeInviteLink,
  setGroupSecretKey,
} from '../services/groupService';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { Input } from './ui/Input';

const EXPIRY_PRESETS = [
  { label: '15 min', minutes: 15 },
  { label: '1 hour', minutes: 60 },
  { label: '6 hours', minutes: 360 },
  { label: '24 hours', minutes: 1440 },
  { label: '7 days', minutes: 10080 },
  { label: 'Custom', minutes: null },
];

export function GroupOwnerPanel({
  group,
  activeMembers,
  currentUserId,
  onGroupUpdated,
  onTransferOwnership,
  onActionSuccess,
  onActionError,
}) {
  const groupId = group.id;
  const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';

  // Pending join requests
  const [joinRequests, setJoinRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Shareable invitation links
  const [inviteLinks, setInviteLinks] = useState([]);
  const [selectedPreset, setSelectedPreset] = useState(1440);
  const [customDate, setCustomDate] = useState('');
  const [customTime, setCustomTime] = useState('23:59');
  const [creatingLink, setCreatingLink] = useState(false);
  const [latestGeneratedUrl, setLatestGeneratedUrl] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Group secret access key
  const [secretKeyInput, setSecretKeyInput] = useState('');
  const [savingSecretKey, setSavingSecretKey] = useState(false);
  const [generatedSecretKey, setGeneratedSecretKey] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [confirmRegenKey, setConfirmRegenKey] = useState(false);
  const [confirmClearKey, setConfirmClearKey] = useState(false);

  // Transfer ownership
  const [transferTargetId, setTransferTargetId] = useState('');
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [transferring, setTransferring] = useState(false);

  const eligibleMembers = activeMembers.filter((m) => m.id !== currentUserId);

  const loadOwnerData = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const [reqRes, linkRes] = await Promise.all([
        fetchGroupJoinRequests(groupId),
        fetchInviteLinks(groupId),
      ]);
      setJoinRequests(reqRes.requests || []);
      setInviteLinks(linkRes.links || []);
    } catch {
      // Fail gracefully
    } finally {
      setLoadingRequests(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadOwnerData();
  }, [loadOwnerData]);

  const handleApprove = async (requestId) => {
    try {
      await approveGroupJoinRequest(groupId, requestId);
      setJoinRequests((prev) => prev.filter((r) => r.id !== requestId));
      onActionSuccess('Join request approved. Member added to group.');
      onGroupUpdated();
    } catch (err) {
      onActionError(err.message || 'Could not approve join request.');
    }
  };

  const handleReject = async (requestId) => {
    try {
      await rejectGroupJoinRequest(groupId, requestId);
      setJoinRequests((prev) => prev.filter((r) => r.id !== requestId));
      onActionSuccess('Join request rejected.');
    } catch (err) {
      onActionError(err.message || 'Could not reject join request.');
    }
  };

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
    setLatestGeneratedUrl('');
    try {
      const payload = buildLinkPayload();
      setCreatingLink(true);
      const res = await createInviteLink(groupId, payload);
      setInviteLinks((prev) => [res.link, ...prev]);
      setLatestGeneratedUrl(res.inviteUrl);
      onActionSuccess('Invitation link generated. Copy it now — it is shown once.');
    } catch (err) {
      onActionError(err.message || 'Could not generate invitation link.');
    } finally {
      setCreatingLink(false);
    }
  };

  const handleRevokeLink = async (linkId) => {
    try {
      const res = await revokeInviteLink(groupId, linkId);
      setInviteLinks((prev) => prev.map((l) => (l.id === linkId ? res.link : l)));
      onActionSuccess('Invitation link revoked.');
    } catch (err) {
      onActionError(err.message || 'Could not revoke invitation link.');
    }
  };

  const handleRegenerateLink = async (linkId) => {
    try {
      const res = await regenerateInviteLink(groupId, linkId, {
        expiresInMinutes: selectedPreset || 1440,
      });
      setInviteLinks((prev) => [
        res.link,
        ...prev.map((l) => (l.id === linkId ? { ...l, status: 'revoked' } : l)),
      ]);
      setLatestGeneratedUrl(res.inviteUrl);
      onActionSuccess('Replacement link generated. Old link was revoked.');
    } catch (err) {
      onActionError(err.message || 'Could not regenerate invitation link.');
    }
  };

  const handleSaveSecretKey = async (e) => {
    e.preventDefault();
    if (savingSecretKey) return;
    if (secretKeyInput.length < 12) {
      onActionError('Group secret access key must be at least 12 characters.');
      return;
    }
    setSavingSecretKey(true);
    setGeneratedSecretKey('');
    try {
      const res = await setGroupSecretKey(groupId, secretKeyInput);
      setSecretKeyInput('');
      onActionSuccess(res.message || 'Secret access key saved.');
      onGroupUpdated();
    } catch (err) {
      onActionError(err.message || 'Could not update secret access key.');
    } finally {
      setSavingSecretKey(false);
    }
  };

  const handleRegenerateSecretKey = async () => {
    setConfirmRegenKey(false);
    setSavingSecretKey(true);
    try {
      const res = await regenerateGroupSecretKey(groupId);
      setGeneratedSecretKey(res.secretAccessKey);
      onActionSuccess(res.message || 'New secret access key generated.');
      onGroupUpdated();
    } catch (err) {
      onActionError(err.message || 'Could not regenerate secret access key.');
    } finally {
      setSavingSecretKey(false);
    }
  };

  const handleClearSecretKey = async () => {
    setConfirmClearKey(false);
    setSavingSecretKey(true);
    setGeneratedSecretKey('');
    try {
      const res = await clearGroupSecretKey(groupId);
      onActionSuccess(res.message || 'Access key removed.');
      onGroupUpdated();
    } catch (err) {
      onActionError(err.message || 'Could not remove access key.');
    } finally {
      setSavingSecretKey(false);
    }
  };

  const handleTransferConfirm = async () => {
    if (!transferTargetId || transferring) return;
    setTransferring(true);
    setConfirmTransfer(false);
    try {
      await onTransferOwnership(transferTargetId);
      setTransferTargetId('');
    } catch (err) {
      onActionError(err.message || 'Could not transfer ownership.');
    } finally {
      setTransferring(false);
    }
  };

  const copyText = async (text, onDone) => {
    try {
      await navigator.clipboard.writeText(text);
      onDone(true);
      setTimeout(() => onDone(false), 1800);
    } catch {
      onActionError('Could not copy to clipboard.');
    }
  };

  const targetMemberName =
    eligibleMembers.find((m) => m.id === transferTargetId)?.name || 'selected member';

  return (
    <div className="space-y-6">
      {/* Pending Join Requests Queue */}
      <Card>
        <CardHeader className="border-b border-[#E8D2B5] pb-3.5 flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Pending join requests</CardTitle>
            <CardDescription>
              Approve or reject users waiting to join this group.
            </CardDescription>
          </div>
          <Button variant="secondary" size="sm" onClick={loadOwnerData} disabled={loadingRequests}>
            <RefreshCw className={`h-3.5 w-3.5 text-[#C96F43] ${loadingRequests ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </CardHeader>
        <CardContent className="pt-4">
          {joinRequests.length === 0 ? (
            <p className="text-xs text-[#663B2B]/75">
              No pending join requests right now.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {joinRequests.map((req) => (
                <li
                  key={req.id}
                  className="flex flex-col gap-3 rounded-[12px] border border-[#E8D2B5] bg-[#FFF8EC] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#663B2B] truncate">
                      {req.user?.name || 'User'}
                      {req.user?.username && (
                        <span className="ml-1.5 text-xs font-medium text-[#C96F43]">
                          @{req.user.username}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#663B2B]/70 truncate">
                      {req.user?.email} · via invite {req.invitedVia}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button size="sm" variant="primary" onClick={() => handleApprove(req.id)}>
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleReject(req.id)}>
                      <UserX className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Shareable Invitation Links with Custom Expiry */}
      <Card>
        <CardHeader className="border-b border-[#E8D2B5] pb-3.5">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#C96F43]" />
            <CardTitle>Shareable invitation links</CardTitle>
          </div>
          <CardDescription>
            Each link has an independent expiry (default 24h, max 30 days) and can be revoked individually. Timezone: {localTimeZone}.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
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

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={handleGenerateLink} disabled={creatingLink}>
              <Link2 className="h-3.5 w-3.5" />
              <span>{creatingLink ? 'Generating...' : 'Generate link'}</span>
            </Button>
          </div>

          {latestGeneratedUrl && (
            <div className="rounded-[12px] border border-[#C96F43]/60 bg-[#FFF4E3] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#663B2B]">
                  New link (shown once — copy now)
                </p>
                <button
                  type="button"
                  onClick={() => setLatestGeneratedUrl('')}
                  aria-label="Dismiss generated link"
                  className="text-[#663B2B]/60 hover:text-[#663B2B] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <code className="flex-1 break-all rounded-[8px] border border-[#E8D2B5] bg-white px-2.5 py-1.5 text-xs text-[#663B2B]">
                  {latestGeneratedUrl}
                </code>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => copyText(latestGeneratedUrl, setCopiedUrl)}
                >
                  {copiedUrl ? (
                    <Check className="h-3.5 w-3.5 text-green-700" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                </Button>
              </div>
            </div>
          )}

          {inviteLinks.length > 0 && (
            <ul className="space-y-2 pt-2 border-t border-[#E8D2B5]">
              {inviteLinks.map((l) => (
                <li
                  key={l.id}
                  className="flex flex-col gap-2 rounded-[10px] border border-[#E8D2B5] bg-[#FFF8EC] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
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
          )}
        </CardContent>
      </Card>

      {/* Separate Group Secret Access Key */}
      <Card>
        <CardHeader className="border-b border-[#E8D2B5] pb-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#C96F43]" />
              <CardTitle>Group secret access key</CardTitle>
            </div>
            <span
              className={`rounded-[8px] px-2.5 py-0.5 text-xs font-semibold ${
                group.secretKeyConfigured
                  ? 'bg-green-100 text-green-800'
                  : 'bg-[#E8D2B5]/70 text-[#663B2B]'
              }`}
            >
              {group.secretKeyConfigured ? 'Configured' : 'Not configured'}
            </span>
          </div>
          <CardDescription>
            Required alongside an invite code or link to submit a join request. Stored as an Argon2id hash and never shown again.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <form onSubmit={handleSaveSecretKey} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label={group.secretKeyConfigured ? 'New secret access key (min 12 chars)' : 'Create secret access key (min 12 chars)'}
                type="password"
                autoComplete="new-password"
                value={secretKeyInput}
                onChange={(e) => setSecretKeyInput(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="md" disabled={savingSecretKey}>
                <span>{savingSecretKey ? 'Saving...' : 'Save key'}</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={savingSecretKey}
                onClick={() => setConfirmRegenKey(true)}
              >
                Regenerate
              </Button>
              {group.secretKeyConfigured && (
                <Button
                  type="button"
                  variant="dangerGhost"
                  size="md"
                  disabled={savingSecretKey}
                  onClick={() => setConfirmClearKey(true)}
                >
                  Remove key
                </Button>
              )}
            </div>
          </form>

          {generatedSecretKey && (
            <div className="rounded-[12px] border border-[#C96F43]/60 bg-[#FFF4E3] p-3 space-y-2">
              <p className="text-xs font-bold text-[#663B2B]">
                Generated secret access key (shown once — save now)
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <code className="flex-1 break-all rounded-[8px] border border-[#E8D2B5] bg-white px-2.5 py-1.5 text-xs font-mono text-[#663B2B]">
                  {generatedSecretKey}
                </code>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => copyText(generatedSecretKey, setCopiedKey)}
                >
                  {copiedKey ? (
                    <Check className="h-3.5 w-3.5 text-green-700" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ownership Transfer */}
      <Card>
        <CardHeader className="border-b border-[#E8D2B5] pb-3.5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#C96F43]" />
            <CardTitle>Transfer ownership</CardTitle>
          </div>
          <CardDescription>
            Hand Owner permissions to another active member. You will become a regular member immediately.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {eligibleMembers.length === 0 ? (
            <p className="text-xs text-[#663B2B]/75">
              Invite and approve at least one more active member before transferring ownership.
            </p>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="transfer-owner-select"
                  className="block text-xs font-semibold text-[#663B2B] mb-1.5"
                >
                  Select new Owner
                </label>
                <select
                  id="transfer-owner-select"
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  className="w-full h-10 rounded-[8px] border border-[#E8D2B5] bg-white px-3 text-sm text-[#663B2B] focus:outline-none focus:ring-2 focus:ring-[#C96F43]"
                >
                  <option value="">Choose an active member</option>
                  {eligibleMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.email})
                    </option>
                  ))}
                </select>
              </div>
              <Button
                variant="danger"
                size="md"
                disabled={!transferTargetId || transferring}
                onClick={() => setConfirmTransfer(true)}
              >
                {transferring ? 'Transferring...' : 'Transfer ownership'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        isOpen={confirmRegenKey}
        title="Regenerate group secret access key?"
        message="The previous secret key will stop working immediately for new join requests. Existing members stay in the group."
        confirmLabel="Regenerate key"
        cancelLabel="Cancel"
        variant="primary"
        onConfirm={handleRegenerateSecretKey}
        onCancel={() => setConfirmRegenKey(false)}
      />

      <ConfirmDialog
        isOpen={confirmClearKey}
        title="Remove group access key?"
        message="Once removed, anyone with a valid invite code or link can submit a join request without an access key. Owner approval is still required."
        confirmLabel="Remove key"
        cancelLabel="Cancel"
        onConfirm={handleClearSecretKey}
        onCancel={() => setConfirmClearKey(false)}
      />

      <ConfirmDialog
        isOpen={confirmTransfer}
        title={`Transfer ownership to ${targetMemberName}?`}
        message={`${targetMemberName} will become the sole Group Owner with full control over invitations, join requests, and group deletion. You will become a regular member.`}
        confirmLabel="Confirm transfer"
        cancelLabel="Cancel"
        onConfirm={handleTransferConfirm}
        onCancel={() => setConfirmTransfer(false)}
      />
    </div>
  );
}
