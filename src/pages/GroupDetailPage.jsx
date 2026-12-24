import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Handshake,
  LayoutDashboard,
  Loader2,
  LogOut,
  ReceiptText,
  RefreshCw,
  Share2,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BalanceView } from '../components/BalanceView';
import { ExpenseForm } from '../components/ExpenseForm';
import { ExpenseList } from '../components/ExpenseList';
import { GroupOwnerPanel } from '../components/GroupOwnerPanel';
import { ShareInviteModal } from '../components/ShareInviteModal';
import { SidebarLayout } from '../components/SidebarLayout';
import { SummaryCards } from '../components/SummaryCards';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../hooks/useAuth';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useExpenses } from '../hooks/useExpenses';

export function GroupDetailPage() {
  const { groupId } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    selectedGroup,
    activeMembers,
    groupLoading,
    groupError,
    loadGroupWorkspace,
    removeMember,
    leaveCurrentGroup,
    regenerateCode,
    revokeCode,
    transferOwnership,
  } = useExpenses();

  const [copiedCode, setCopiedCode] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [confirmRevokeCode, setConfirmRevokeCode] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    loadGroupWorkspace(groupId, { page: 1 });
  }, [groupId, loadGroupWorkspace]);

  const isExpensesTab = pathname.endsWith('/expenses');
  const isSummaryTab = pathname.endsWith('/summary');
  const isOverviewTab = !isExpensesTab && !isSummaryTab;

  const pageLabel = isExpensesTab
    ? 'Expenses'
    : isSummaryTab
      ? 'Summary & Settlements'
      : 'Overview';
  useDocumentMeta(
    selectedGroup?.name ? `${selectedGroup.name} · ${pageLabel}` : 'Group workspace',
    `Track shared expenses, member balances, and settlements for ${selectedGroup?.name || 'your SplitEasy group'}.`
  );

  const isOwner =
    selectedGroup?.myRole === 'owner' || selectedGroup?.myRole === 'admin';
  const isCreator = selectedGroup?.createdBy === user?.id;

  const handleCopyInvite = async () => {
    if (!selectedGroup?.inviteCode) return;
    setActionError('');
    try {
      await navigator.clipboard.writeText(selectedGroup.inviteCode);
      setCopiedCode(true);
      setActionSuccess('Invitation code copied to clipboard.');
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setActionError('Could not copy invitation code. Please copy it manually.');
    }
  };

  const handleConfirmRegen = async () => {
    setActionError('');
    setActionSuccess('');
    setConfirmRegen(false);
    try {
      await regenerateCode(groupId);
      setActionSuccess('Invitation code regenerated. Share the new code with new members.');
    } catch (err) {
      setActionError(err.message || 'Could not regenerate invitation code.');
    }
  };

  const handleConfirmRevokeCode = async () => {
    setActionError('');
    setActionSuccess('');
    setConfirmRevokeCode(false);
    try {
      await revokeCode(groupId);
      setActionSuccess('Invitation code revoked. Existing members stay in the group.');
    } catch (err) {
      setActionError(err.message || 'Could not revoke invitation code.');
    }
  };

  const handleTransferOwnership = async (newOwnerUserId) => {
    setActionError('');
    setActionSuccess('');
    await transferOwnership(groupId, newOwnerUserId);
    setActionSuccess('Group ownership transferred successfully.');
  };

  const handleConfirmRemoveMember = async () => {
    if (!memberToRemove) return;
    setActionError('');
    setActionSuccess('');
    const targetId = memberToRemove.id;
    const targetName = memberToRemove.name;
    setMemberToRemove(null);
    try {
      await removeMember(groupId, targetId);
      setActionSuccess(`${targetName} was removed from the group.`);
    } catch (err) {
      setActionError(err.message || 'Could not remove member.');
    }
  };

  const handleConfirmLeave = async () => {
    setActionError('');
    setConfirmLeave(false);
    try {
      await leaveCurrentGroup(groupId);
      navigate('/groups', { replace: true });
    } catch (err) {
      setActionError(err.message || 'Could not leave group.');
    }
  };

  return (
    <SidebarLayout
      title={selectedGroup?.name || 'Group Workspace'}
      subtitle="Group-scoped expenses, balances, and suggested settlements."
      onRefresh={() => loadGroupWorkspace(groupId)}
      refreshing={groupLoading}
    >
      <div className="space-y-6 animate-fade-slide-up">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/groups"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-blue-600" />
            <span>Back to My Groups</span>
          </Link>

          {selectedGroup && (
            <div className="bg-[#FFF8EC] border border-[#E8D2B5] inline-flex flex-wrap rounded-[12px] p-1 gap-1 max-w-full">
              <Link
                to={`/groups/${groupId}`}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isOverviewTab
                    ? 'bg-[#663B2B] text-[#FFF4E3]'
                    : 'text-[#663B2B] hover:bg-[#E8D2B5]/50'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Overview</span>
              </Link>
              <Link
                to={`/groups/${groupId}/expenses`}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isExpensesTab
                    ? 'bg-[#663B2B] text-[#FFF4E3]'
                    : 'text-[#663B2B] hover:bg-[#E8D2B5]/50'
                }`}
              >
                <ReceiptText className="h-3.5 w-3.5" />
                <span>Expenses</span>
              </Link>
              <Link
                to={`/groups/${groupId}/summary`}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isSummaryTab
                    ? 'bg-[#663B2B] text-[#FFF4E3]'
                    : 'text-[#663B2B] hover:bg-[#E8D2B5]/50'
                }`}
              >
                <Handshake className="h-3.5 w-3.5" />
                <span>Summary & Settlements</span>
              </Link>
            </div>
          )}
        </div>

        {actionSuccess && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-[12px] border border-green-300 bg-green-50 px-4 py-3 text-xs font-medium text-green-800"
          >
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0 text-green-700" />
              <span>{actionSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionSuccess('')}
              className="text-green-800/80 hover:text-green-900 font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {(groupError || actionError) && (
          <div
            role="alert"
            className="glass-surface flex flex-col gap-3 rounded-2xl border-red-300/80 bg-red-50/85 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-bold">
                  {groupError ? 'Group unavailable' : 'Action failed'}
                </p>
                <p className="text-xs text-red-700 mt-0.5">
                  {groupError || actionError}
                </p>
              </div>
            </div>
            <Link to="/groups">
              <Button variant="secondary" size="sm">
                Return to Groups
              </Button>
            </Link>
          </div>
        )}

        {groupLoading && !selectedGroup ? (
          <Card className="p-10 text-center">
            <div className="mx-auto flex flex-col items-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
              <p className="text-sm font-semibold text-stone-800">
                Loading group details, expenses, and balances...
              </p>
            </div>
          </Card>
        ) : (
          selectedGroup && (
            <>
              {/* Group Header & Admin/Member Controls */}
              <Card>
                <CardHeader className="border-b border-stone-200/60 pb-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle>{selectedGroup.name}</CardTitle>
                        <span
                          className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-0.5 text-xs font-semibold ${
                            isOwner
                              ? 'bg-[#E8D2B5]/80 text-[#663B2B]'
                              : 'bg-[#FFF8EC] border border-[#E8D2B5] text-[#663B2B]/80'
                          }`}
                        >
                          {isOwner && <Shield className="h-3 w-3 text-[#C96F43]" />}
                          {isOwner ? 'Owner' : 'Member'}
                        </span>
                        {!selectedGroup.isReadyForExpenses && (
                          <span className="rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            Invite 1+ member to split costs
                          </span>
                        )}
                      </div>
                      <CardDescription>
                        {activeMembers.length} of {selectedGroup.maxMembers || 6} active members
                      </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isOwner && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-[8px] px-2 py-1 text-xs font-semibold ${
                              selectedGroup.inviteCodeStatus === 'revoked'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {selectedGroup.inviteCodeStatus === 'revoked'
                              ? 'Code revoked'
                              : 'Code active'}
                          </span>
                          {selectedGroup.inviteCode && (
                            <button
                              type="button"
                              onClick={handleCopyInvite}
                              title="Copy invitation code"
                              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8D2B5] bg-[#FFF8EC] px-3 py-1.5 text-xs font-semibold font-mono text-[#663B2B] hover:border-[#C96F43] transition-colors cursor-pointer break-all"
                            >
                              <span>Invite: {selectedGroup.inviteCode}</span>
                              {copiedCode ? (
                                <Check className="h-3.5 w-3.5 text-green-700" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setShowShareModal(true)}
                            title="Create and share an invitation link with custom expiry"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            <span>Share</span>
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirmRegen(true)}
                            title="Invalidate old code and generate a new 12-character invitation code"
                          >
                            <RefreshCw className="h-3.5 w-3.5 text-[#C96F43]" />
                            <span className="hidden sm:inline">Regenerate</span>
                          </Button>
                          {selectedGroup.inviteCodeStatus !== 'revoked' && (
                            <Button
                              variant="dangerGhost"
                              size="sm"
                              onClick={() => setConfirmRevokeCode(true)}
                              title="Revoke current invitation code"
                            >
                              <span>Revoke</span>
                            </Button>
                          )}
                        </div>
                      )}

                      {!isOwner && !isCreator && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setConfirmLeave(true)}
                          className="text-red-700 hover:border-red-300"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Leave Group</span>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-2.5 text-xs font-semibold text-stone-600">
                    <Users className="h-3.5 w-3.5 text-orange-600" />
                    <span>Active Members</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeMembers.map((member) => {
                      const isSelf = member.id === user?.id;
                      const isMemberCreator = member.id === selectedGroup.createdBy;
                      const memberIsOwner =
                        member.role === 'owner' || member.role === 'admin';
                      const canRemove = isOwner && !isSelf && !isMemberCreator && !memberIsOwner;

                      return (
                        <div
                          key={member.id}
                          className="frost-subtle inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-xs font-semibold text-[#663B2B]"
                        >
                          <Avatar
                            name={member.name}
                            colorIndex={member.colorIndex}
                            size="sm"
                          />
                          <span>
                            {member.name}
                            {isSelf ? ' (You)' : ''}
                          </span>
                          {memberIsOwner && (
                            <span className="rounded-[6px] bg-[#E8D2B5]/80 px-1.5 py-0.5 text-[11px] font-bold text-[#663B2B]">
                              Owner
                            </span>
                          )}
                          {canRemove && (
                            <button
                              type="button"
                              onClick={() => setMemberToRemove(member)}
                              aria-label={`Remove ${member.name}`}
                              title={`Remove ${member.name} from group`}
                              className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-[#991B1B]/85 hover:bg-red-100/80 hover:text-[#991B1B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span className="hidden sm:inline">Remove</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {(isOverviewTab || isSummaryTab) && <SummaryCards />}
              {(isOverviewTab || isSummaryTab) && <BalanceView />}
              {(isOverviewTab || isExpensesTab) && <ExpenseForm groupId={groupId} />}
              {(isOverviewTab || isExpensesTab) && <ExpenseList groupId={groupId} />}
              {isOwner && isOverviewTab && (
                <GroupOwnerPanel
                  group={selectedGroup}
                  activeMembers={activeMembers}
                  currentUserId={user?.id}
                  onGroupUpdated={() => loadGroupWorkspace(groupId)}
                  onRemoveMember={(member) => setMemberToRemove(member)}
                  onTransferOwnership={handleTransferOwnership}
                  onActionSuccess={(msg) => {
                    setActionError('');
                    setActionSuccess(msg);
                  }}
                  onActionError={(msg) => {
                    setActionSuccess('');
                    setActionError(msg);
                  }}
                />
              )}
            </>
          )
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        title={`Remove ${memberToRemove?.name || 'member'}?`}
        message={
          memberToRemove
            ? `Removing "${memberToRemove.name}" revokes their access to this group. Historical expenses and balances remain preserved.`
            : ''
        }
        confirmLabel="Remove Member"
        cancelLabel="Cancel"
        onConfirm={handleConfirmRemoveMember}
        onCancel={() => setMemberToRemove(null)}
      />

      <ConfirmDialog
        isOpen={confirmRegen}
        title="Regenerate invitation code?"
        message="The current invitation code will immediately stop working. Anyone who hasn't joined yet will need the new 12-character code."
        confirmLabel="Regenerate"
        cancelLabel="Cancel"
        variant="primary"
        onConfirm={handleConfirmRegen}
        onCancel={() => setConfirmRegen(false)}
      />

      <ConfirmDialog
        isOpen={confirmRevokeCode}
        title="Revoke invitation code?"
        message="Revoking the invitation code blocks new join requests using this code immediately. Existing members stay in the group."
        confirmLabel="Revoke code"
        cancelLabel="Cancel"
        onConfirm={handleConfirmRevokeCode}
        onCancel={() => setConfirmRevokeCode(false)}
      />

      <ShareInviteModal
        isOpen={showShareModal}
        groupId={groupId}
        groupName={selectedGroup?.name || 'group'}
        onClose={() => setShowShareModal(false)}
        onActionSuccess={(msg) => {
          setActionError('');
          setActionSuccess(msg);
        }}
        onActionError={(msg) => {
          setActionSuccess('');
          setActionError(msg);
        }}
      />

      <ConfirmDialog
        isOpen={confirmLeave}
        title="Leave this group?"
        message="You will lose access to this group's expenses and summaries, though historical balances remain recorded."
        confirmLabel="Leave Group"
        cancelLabel="Cancel"
        onConfirm={handleConfirmLeave}
        onCancel={() => setConfirmLeave(false)}
      />
    </SidebarLayout>
  );
}
