import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, UserCheck, UserMinus, UserX } from 'lucide-react';
import {
  approveGroupJoinRequest,
  fetchGroupJoinRequests,
  rejectGroupJoinRequest,
} from '../services/groupService';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { ConfirmDialog } from './ui/ConfirmDialog';

export function GroupOwnerPanel({
  group,
  activeMembers,
  currentUserId,
  onGroupUpdated,
  onRemoveMember,
  onTransferOwnership,
  onActionSuccess,
  onActionError,
}) {
  const groupId = group.id;

  // Pending join requests
  const [joinRequests, setJoinRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // Transfer ownership
  const [transferTargetId, setTransferTargetId] = useState('');
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [transferring, setTransferring] = useState(false);

  const eligibleMembers = activeMembers.filter((m) => m.id !== currentUserId);

  const loadJoinRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const reqRes = await fetchGroupJoinRequests(groupId);
      setJoinRequests(reqRes.requests || []);
    } catch {
      // Fail gracefully
    } finally {
      setLoadingRequests(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadJoinRequests();
  }, [loadJoinRequests]);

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
          <Button variant="secondary" size="sm" onClick={loadJoinRequests} disabled={loadingRequests}>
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
                  className="frost-subtle flex flex-col gap-3 rounded-[12px] p-3.5 sm:flex-row sm:items-center sm:justify-between"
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

      {/* Manage Active Members (Owner Removal Control) */}
      <Card>
        <CardHeader className="border-b border-[#E8D2B5] pb-3.5">
          <div className="flex items-center gap-2">
            <UserMinus className="h-4 w-4 text-[#C96F43]" />
            <CardTitle>Manage members</CardTitle>
          </div>
          <CardDescription>
            Remove a member from this group. Their historical expenses and balances stay preserved.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {eligibleMembers.length === 0 ? (
            <p className="text-xs text-[#663B2B]/75">
              No other active members to manage yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {eligibleMembers.map((member) => (
                <li
                  key={member.id}
                  className="frost-subtle flex flex-col gap-3 rounded-[12px] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#663B2B] truncate">
                      {member.name}
                      {member.username && (
                        <span className="ml-1.5 text-xs font-medium text-[#C96F43]">
                          @{member.username}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#663B2B]/70 truncate">
                      {member.email}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="dangerGhost"
                    onClick={() => onRemoveMember?.(member)}
                    aria-label={`Remove ${member.name} from group`}
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </Button>
                </li>
              ))}
            </ul>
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
                  className="frost-control w-full h-10 rounded-[8px] px-3 text-sm text-[#663B2B] focus:outline-none focus:ring-2 focus:ring-[#C96F43]"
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
