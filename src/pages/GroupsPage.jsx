import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  FolderKanban,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApprovalWaiting3D } from '../components/ApprovalWaiting3D';
import { SidebarLayout } from '../components/SidebarLayout';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useExpenses } from '../hooks/useExpenses';

const CAPACITY_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function GroupsPage() {
  const { user } = useAuth();
  useDocumentMeta(
    'My groups',
    'View, create, edit, delete, and join private shared expense groups on SplitEasy.'
  );
  const {
    groups,
    groupsLoading,
    groupsError,
    loadGroups,
    createNewGroup,
    editGroup,
    removeGroup,
    joinGroup,
    clearGroupWorkspace,
  } = useExpenses();
  const navigate = useNavigate();

  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  // Create group modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [createMaxMembers, setCreateMaxMembers] = useState(6);
  const [createSecretKey, setCreateSecretKey] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  // Join group modal
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joinSecretKey, setJoinSecretKey] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [pendingJoinRequest, setPendingJoinRequest] = useState(null);

  // Edit group modal
  const [editingGroup, setEditingGroup] = useState(null);
  const [editName, setEditName] = useState('');
  const [editMaxMembers, setEditMaxMembers] = useState(6);
  const [editSecretKey, setEditSecretKey] = useState('');
  const [editRemoveSecretKey, setEditRemoveSecretKey] = useState(false);
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete group confirmation
  const [groupToDelete, setGroupToDelete] = useState(null);
  const [deletingGroup, setDeletingGroup] = useState(false);

  useEffect(() => {
    clearGroupWorkspace();
    loadGroups();
  }, [clearGroupWorkspace, loadGroups]);

  useEffect(() => {
    if (!showCreateModal && !showJoinModal && !editingGroup) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
        setShowJoinModal(false);
        setEditingGroup(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreateModal, showJoinModal, editingGroup]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (creating) return;
    setCreateError('');
    setActionSuccess('');
    setActionError('');

    const trimmed = groupName.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setCreateError('Group name must be between 2 and 60 characters.');
      return;
    }
    if (createSecretKey && createSecretKey.length < 12) {
      setCreateError('Access key must be at least 12 characters, or leave it empty.');
      return;
    }

    setCreating(true);
    try {
      const created = await createNewGroup({
        name: trimmed,
        maxMembers: Number(createMaxMembers),
        ...(createSecretKey ? { secretAccessKey: createSecretKey } : {}),
      });
      setGroupName('');
      setCreateMaxMembers(6);
      setCreateSecretKey('');
      setShowCreateModal(false);
      navigate(`/groups/${created.id}`);
    } catch (err) {
      setCreateError(err.message || 'Could not create group.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (joining) return;
    setJoinError('');
    setActionSuccess('');
    setActionError('');

    const trimmedCode = inviteCode.trim();
    if (!trimmedCode) {
      setJoinError('Please enter an invitation code.');
      return;
    }

    setJoining(true);
    try {
      const res = await joinGroup({
        inviteCode: trimmedCode,
        ...(joinSecretKey ? { secretAccessKey: joinSecretKey } : {}),
      });
      setInviteCode('');
      setJoinSecretKey('');
      setShowJoinModal(false);
      if (res?.request) {
        setPendingJoinRequest(res.request);
      } else if (res?.group?.id) {
        navigate(`/groups/${res.group.id}`);
      }
    } catch (err) {
      setJoinError(err.message || 'Could not join group.');
    } finally {
      setJoining(false);
    }
  };

  const openEditModal = (group) => {
    setEditingGroup(group);
    setEditName(group.name || '');
    setEditMaxMembers(group.maxMembers || 6);
    setEditSecretKey('');
    setEditRemoveSecretKey(false);
    setEditError('');
    setActionSuccess('');
    setActionError('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingGroup || savingEdit) return;
    setEditError('');

    const trimmed = editName.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setEditError('Group name must be between 2 and 60 characters.');
      return;
    }

    const activeCount = (editingGroup.members || []).filter(
      (m) => m.status === 'active'
    ).length;
    const nextCapacity = Number(editMaxMembers);
    if (nextCapacity < activeCount) {
      setEditError(
        `Capacity cannot be less than current active members (${activeCount}).`
      );
      return;
    }

    if (!editRemoveSecretKey && editSecretKey && editSecretKey.length < 12) {
      setEditError('New access key must be at least 12 characters.');
      return;
    }

    const payload = {
      name: trimmed,
      maxMembers: nextCapacity,
    };
    if (editRemoveSecretKey) {
      payload.removeSecretKey = true;
    } else if (editSecretKey) {
      payload.secretAccessKey = editSecretKey;
    }

    setSavingEdit(true);
    try {
      await editGroup(editingGroup.id, payload);
      setActionSuccess(`Group "${trimmed}" updated.`);
      setEditingGroup(null);
      setEditName('');
      setEditSecretKey('');
      setEditRemoveSecretKey(false);
    } catch (err) {
      setEditError(err.message || 'Could not update group.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDeleteGroup = async () => {
    if (!groupToDelete || deletingGroup) return;
    const target = groupToDelete;
    setActionError('');
    setActionSuccess('');
    setDeletingGroup(true);
    try {
      await removeGroup(target.id);
      setActionSuccess(`Deleted group "${target.name}".`);
      setGroupToDelete(null);
    } catch (err) {
      setActionError(err.message || 'Could not delete group.');
      setGroupToDelete(null);
    } finally {
      setDeletingGroup(false);
    }
  };

  return (
    <SidebarLayout
      title={`Welcome, ${user?.name || 'there'}`}
      subtitle="Create, edit, join, or manage your private expense groups."
      onRefresh={loadGroups}
      refreshing={groupsLoading}
    >
      <div className="space-y-6 animate-fade-slide-up">
        {/* Top Action Bar */}
        <section className="flex flex-col gap-3 border-b border-[#E8D2B5] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#663B2B]">Your groups</h2>
            <p className="text-xs text-[#663B2B]/75">
              Each group has its own members, expenses, balances, and settlement list.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setJoinError('');
                setShowJoinModal(true);
              }}
            >
              <UserPlus className="h-4 w-4 text-[#663B2B]" />
              <span>Join group</span>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setCreateError('');
                setShowCreateModal(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Create group</span>
            </Button>
          </div>
        </section>

        {/* Pending Join Request Waiting Experience */}
        {pendingJoinRequest && (
          <ApprovalWaiting3D
            requestId={pendingJoinRequest.id}
            initialGroupName={pendingJoinRequest.groupName}
            onApproved={() => loadGroups()}
            onReset={() => setPendingJoinRequest(null)}
          />
        )}

        {/* Success Feedback */}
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
              className="font-semibold text-green-800/80 hover:text-green-900 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Error Banner */}
        {(groupsError || actionError) && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-[16px] border border-red-300 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-bold">
                  {groupsError ? 'Could not load your groups' : 'Action failed'}
                </p>
                <p className="text-xs text-red-700 mt-0.5">
                  {groupsError || actionError}
                </p>
              </div>
            </div>
            {groupsError && (
              <Button variant="secondary" size="sm" onClick={loadGroups}>
                <RefreshCw className="h-3.5 w-3.5 text-[#C96F43]" />
                <span>Retry</span>
              </Button>
            )}
          </div>
        )}

        {/* Groups List */}
        {groupsLoading && groups.length === 0 ? (
          <Card className="p-10 text-center">
            <div className="mx-auto flex flex-col items-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-[#C96F43]" />
              <p className="text-sm font-semibold text-[#663B2B]">
                Loading your groups...
              </p>
            </div>
          </Card>
        ) : groups.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No expense groups yet"
            description="Create a new group or join an existing one with an invitation code."
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowJoinModal(true)}
                >
                  <UserPlus className="h-3.5 w-3.5 text-[#663B2B]" />
                  <span>Join group</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowCreateModal(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create group</span>
                </Button>
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((g) => {
              const activeCount = (g.members || []).filter(
                (m) => m.status === 'active'
              ).length;
              const isOwner = g.myRole === 'owner' || g.myRole === 'admin';
              const createdStr = g.createdAt
                ? new Date(g.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : '';

              return (
                <Card
                  key={g.id}
                  className="p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-[#663B2B]">
                        {g.name}
                      </h3>
                      <p className="text-xs text-[#663B2B]/75 mt-0.5">
                        {activeCount} {activeCount === 1 ? 'member' : 'members'} · max {g.maxMembers || 6}
                      </p>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-[8px] px-2 py-0.5 text-xs font-medium ${
                        isOwner
                          ? 'bg-[#E8D2B5]/70 text-[#663B2B]'
                          : 'bg-[#FFF4E3] border border-[#E8D2B5] text-[#663B2B]/80'
                      }`}
                    >
                      {isOwner && <Shield className="h-3 w-3 text-[#C96F43]" />}
                      {isOwner ? 'Owner' : 'Member'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#E8D2B5] py-3 text-xs">
                    <span
                      className={`font-medium ${
                        g.isReadyForExpenses ? 'text-[#166534]' : 'text-[#92400E]'
                      }`}
                    >
                      {g.isReadyForExpenses ? 'Ready for expenses' : 'Add 1 more member'}
                    </span>
                    {createdStr && (
                      <span className="inline-flex items-center gap-1 text-[#663B2B]/70">
                        <Calendar className="h-3 w-3" />
                        {createdStr}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex -space-x-2 overflow-hidden">
                      {(g.members || []).slice(0, 5).map((m, idx) => (
                        <Avatar
                          key={m.user?.id || idx}
                          name={m.user?.name || 'Member'}
                          colorIndex={idx}
                          size="sm"
                          className="ring-2 ring-white"
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isOwner && (
                        <>
                          <Button
                            type="button"
                            variant="secondary"
                            size="icon"
                            onClick={() => openEditModal(g)}
                            aria-label={`Edit ${g.name}`}
                            title={`Edit ${g.name}`}
                            className="h-8 w-8"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#663B2B]" />
                          </Button>
                          <Button
                            type="button"
                            variant="dangerGhost"
                            size="icon"
                            onClick={() => {
                              setActionError('');
                              setGroupToDelete(g);
                            }}
                            aria-label={`Delete ${g.name}`}
                            title={`Delete ${g.name}`}
                            className="h-8 w-8"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}

                      <Link
                        to={`/groups/${g.id}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#663B2B] px-3 text-xs font-semibold text-[#FFF4E3] hover:bg-[#522E21] transition-colors"
                      >
                        <span>Open</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}

            {/* Add / Create Group Card */}
            <button
              type="button"
              onClick={() => {
                setCreateError('');
                setShowCreateModal(true);
              }}
              className="flex min-h-[168px] flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-[#C96F43]/70 bg-[#FFF8EC] p-5 text-center text-[#663B2B] transition-colors hover:border-[#663B2B] hover:bg-[#F5E8D5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] cursor-pointer"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E8D2B5] bg-white text-[#C96F43]">
                <Plus className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold">Create a new group</span>
              <span className="text-xs text-[#663B2B]/75 max-w-[220px]">
                Start a fresh ledger for roommates, a trip, or shared bills.
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-group-title"
        >
          <div
            className="fixed inset-0 bg-[#663B2B]/35 backdrop-blur-xs"
            onClick={() => setShowCreateModal(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-[16px] border border-[#E8D2B5] bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-[8px] p-1 text-[#663B2B]/60 hover:bg-[#FFF4E3] hover:text-[#663B2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 id="create-group-title" className="text-base font-bold text-[#663B2B]">
              Create new group
            </h2>
            <p className="mt-1 text-xs text-[#663B2B]/75">
              You will be added as the Group Owner and receive a 12-character invite code.
            </p>

            <form onSubmit={handleCreateSubmit} noValidate className="mt-4 space-y-3.5">
              <Input
                label="Group name"
                value={groupName}
                onChange={(e) => {
                  setGroupName(e.target.value);
                  if (createError) setCreateError('');
                }}
                maxLength={60}
              />

              <div>
                <label
                  htmlFor="create-group-capacity"
                  className="block text-sm font-medium text-[#663B2B] mb-1.5"
                >
                  Group capacity (members)
                </label>
                <select
                  id="create-group-capacity"
                  value={createMaxMembers}
                  onChange={(e) => setCreateMaxMembers(Number(e.target.value))}
                  className="w-full h-10 rounded-[8px] border border-[#E8D2B5] bg-white px-3 text-sm text-[#663B2B] focus:outline-none focus:ring-2 focus:ring-[#C96F43]"
                >
                  {CAPACITY_OPTIONS.map((num) => (
                    <option key={num} value={num}>
                      {num} members
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Access key (optional)"
                type="password"
                autoComplete="new-password"
                value={createSecretKey}
                onChange={(e) => {
                  setCreateSecretKey(e.target.value);
                  if (createError) setCreateError('');
                }}
                helperText="Min 12 characters. Leave empty if anyone with the invite can request to join."
              />

              {createError && (
                <p role="alert" className="text-xs font-medium text-[#991B1B]">
                  {createError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={creating}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>{creating ? 'Creating...' : 'Create group'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Group Modal */}
      {editingGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-group-title"
        >
          <div
            className="fixed inset-0 bg-[#663B2B]/35 backdrop-blur-xs"
            onClick={() => !savingEdit && setEditingGroup(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-[16px] border border-[#E8D2B5] bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => !savingEdit && setEditingGroup(null)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-[8px] p-1 text-[#663B2B]/60 hover:bg-[#FFF4E3] hover:text-[#663B2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 id="edit-group-title" className="text-base font-bold text-[#663B2B]">
              Edit group settings
            </h2>
            <p className="mt-1 text-xs text-[#663B2B]/75">
              Update the group name, member capacity, or secret access key.
            </p>

            <form onSubmit={handleEditSubmit} noValidate className="mt-4 space-y-3.5">
              <Input
                label="Group name"
                value={editName}
                onChange={(e) => {
                  setEditName(e.target.value);
                  if (editError) setEditError('');
                }}
                maxLength={60}
              />

              <div>
                <label
                  htmlFor="edit-group-capacity"
                  className="block text-sm font-medium text-[#663B2B] mb-1.5"
                >
                  Group capacity (members)
                </label>
                <select
                  id="edit-group-capacity"
                  value={editMaxMembers}
                  onChange={(e) => {
                    setEditMaxMembers(Number(e.target.value));
                    if (editError) setEditError('');
                  }}
                  className="w-full h-10 rounded-[8px] border border-[#E8D2B5] bg-white px-3 text-sm text-[#663B2B] focus:outline-none focus:ring-2 focus:ring-[#C96F43]"
                >
                  {CAPACITY_OPTIONS.map((num) => {
                    const activeCount = (editingGroup.members || []).filter(
                      (m) => m.status === 'active'
                    ).length;
                    return (
                      <option key={num} value={num} disabled={num < activeCount}>
                        {num} members{num < activeCount ? ' (below current count)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="rounded-[10px] border border-[#E8D2B5] bg-[#FFF8EC] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#663B2B]">
                    Secret access key
                  </span>
                  <span
                    className={`rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ${
                      editingGroup.secretKeyConfigured && !editRemoveSecretKey
                        ? 'bg-green-100 text-green-800'
                        : 'bg-[#E8D2B5]/70 text-[#663B2B]'
                    }`}
                  >
                    {editRemoveSecretKey
                      ? 'Will be removed'
                      : editingGroup.secretKeyConfigured
                        ? 'Configured'
                        : 'Not configured'}
                  </span>
                </div>

                {!editRemoveSecretKey && (
                  <Input
                    label={
                      editingGroup.secretKeyConfigured
                        ? 'New access key (leave blank to keep current)'
                        : 'Set access key (optional, min 12 chars)'
                    }
                    type="password"
                    autoComplete="new-password"
                    value={editSecretKey}
                    onChange={(e) => {
                      setEditSecretKey(e.target.value);
                      if (editError) setEditError('');
                    }}
                  />
                )}

                {editingGroup.secretKeyConfigured && (
                  <label className="flex items-center gap-2 text-xs text-[#663B2B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editRemoveSecretKey}
                      onChange={(e) => {
                        setEditRemoveSecretKey(e.target.checked);
                        if (e.target.checked) setEditSecretKey('');
                        if (editError) setEditError('');
                      }}
                      className="h-3.5 w-3.5 accent-[#991B1B]"
                    />
                    <span>Remove access key (allow anyone with invite to request)</span>
                  </label>
                )}
              </div>

              {editError && (
                <p role="alert" className="text-xs font-medium text-[#991B1B]">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={savingEdit}
                  onClick={() => setEditingGroup(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={savingEdit}>
                  <span>{savingEdit ? 'Saving...' : 'Save changes'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Group Modal */}
      {showJoinModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-group-title"
        >
          <div
            className="fixed inset-0 bg-[#663B2B]/35 backdrop-blur-xs"
            onClick={() => setShowJoinModal(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-[16px] border border-[#E8D2B5] bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setShowJoinModal(false)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-[8px] p-1 text-[#663B2B]/60 hover:bg-[#FFF4E3] hover:text-[#663B2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C96F43] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 id="join-group-title" className="text-base font-bold text-[#663B2B]">
              Join group with invite code
            </h2>
            <p className="mt-1 text-xs text-[#663B2B]/75">
              Enter the 12-character code shared by the Group Owner. Approval is required before access is granted.
            </p>

            <form onSubmit={handleJoinSubmit} noValidate className="mt-4 space-y-3.5">
              <Input
                label="Invitation code (XXXX-XXXX-XXXX)"
                value={inviteCode}
                onChange={(e) => {
                  setInviteCode(e.target.value);
                  if (joinError) setJoinError('');
                }}
                maxLength={64}
              />

              <Input
                label="Group secret access key (if required)"
                type="password"
                autoComplete="off"
                value={joinSecretKey}
                onChange={(e) => {
                  setJoinSecretKey(e.target.value);
                  if (joinError) setJoinError('');
                }}
                helperText="Shared separately by the Group Owner."
              />

              {joinError && (
                <p role="alert" className="text-xs font-medium text-[#991B1B]">
                  {joinError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowJoinModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={joining}>
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{joining ? 'Joining...' : 'Join group'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Group Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(groupToDelete)}
        title={`Delete "${groupToDelete?.name || 'group'}"?`}
        message={
          groupToDelete
            ? `This permanently deletes "${groupToDelete.name}" and all expenses recorded inside it for every member. This cannot be undone.`
            : ''
        }
        confirmLabel={deletingGroup ? 'Deleting...' : 'Delete group'}
        cancelLabel="Cancel"
        onConfirm={handleConfirmDeleteGroup}
        onCancel={() => !deletingGroup && setGroupToDelete(null)}
      />
    </SidebarLayout>
  );
}
