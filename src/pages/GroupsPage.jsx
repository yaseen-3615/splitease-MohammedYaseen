import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  FolderKanban,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarLayout } from '../components/SidebarLayout';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';

export function GroupsPage() {
  const { user } = useAuth();
  const {
    groups,
    groupsLoading,
    groupsError,
    loadGroups,
    createNewGroup,
    joinGroup,
    clearGroupWorkspace,
  } = useExpenses();
  const navigate = useNavigate();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    clearGroupWorkspace();
    loadGroups();
  }, [clearGroupWorkspace, loadGroups]);

  useEffect(() => {
    if (!showCreateModal && !showJoinModal) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
        setShowJoinModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreateModal, showJoinModal]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (creating) return;
    setCreateError('');

    const trimmed = groupName.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setCreateError('Group name must be between 2 and 60 characters.');
      return;
    }

    setCreating(true);
    try {
      const created = await createNewGroup(trimmed);
      setGroupName('');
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

    const trimmedCode = inviteCode.trim();
    if (!trimmedCode) {
      setJoinError('Please enter an invitation code.');
      return;
    }

    setJoining(true);
    try {
      const joined = await joinGroup(trimmedCode);
      setInviteCode('');
      setShowJoinModal(false);
      navigate(`/groups/${joined.id}`);
    } catch (err) {
      setJoinError(err.message || 'Could not join group.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <SidebarLayout
      title={`Welcome, ${user?.name || 'there'}`}
      subtitle="Manage your private expense groups, invitations, and balances."
      onRefresh={loadGroups}
      refreshing={groupsLoading}
    >
      <div className="space-y-6 animate-fade-slide-up">
        {/* Top Action Bar */}
        <section className="glass-surface flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Your Groups</h2>
            <p className="text-xs text-stone-600">
              Each group has isolated members, expenses, balances, and settlements.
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
              <UserPlus className="h-4 w-4 text-blue-600" />
              <span>Join Group</span>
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
              <span>Create Group</span>
            </Button>
          </div>
        </section>

        {/* Error Banner */}
        {groupsError && (
          <div
            role="alert"
            className="glass-surface flex flex-col gap-3 rounded-2xl border-red-300/80 bg-red-50/85 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-bold">Could not load your groups</p>
                <p className="text-xs text-red-700 mt-0.5">{groupsError}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={loadGroups}>
              <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
              <span>Retry</span>
            </Button>
          </div>
        )}

        {/* Groups List */}
        {groupsLoading && groups.length === 0 ? (
          <Card className="p-10 text-center">
            <div className="mx-auto flex flex-col items-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
              <p className="text-sm font-semibold text-stone-800">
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
                  <UserPlus className="h-3.5 w-3.5 text-blue-600" />
                  <span>Join Group</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowCreateModal(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Group</span>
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
              const isAdmin = g.myRole === 'admin';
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
                  className="p-5 flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
                        <Users className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-stone-900">
                          {g.name}
                        </h3>
                        <p className="text-xs text-stone-500">
                          {activeCount} {activeCount === 1 ? 'member' : 'members'} (max 6)
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isAdmin
                          ? 'bg-orange-100/90 text-orange-700'
                          : 'bg-stone-200/80 text-stone-700'
                      }`}
                    >
                      {isAdmin && <Shield className="h-3 w-3" />}
                      {isAdmin ? 'Admin' : 'Member'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-y border-stone-200/60 py-3 text-xs">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${
                        g.isReadyForExpenses
                          ? 'bg-green-100/90 text-green-700'
                          : 'bg-amber-100/90 text-amber-800'
                      }`}
                    >
                      {g.isReadyForExpenses ? 'Active' : 'Needs 2+ members'}
                    </span>
                    {createdStr && (
                      <span className="inline-flex items-center gap-1 text-stone-500">
                        <Calendar className="h-3 w-3 text-orange-500/80" />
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

                    <Link
                      to={`/groups/${g.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/25 hover:bg-blue-700 transition-colors"
                    >
                      <span>Open Group</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </Card>
              );
            })}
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
            className="fixed inset-0 bg-stone-900/35 backdrop-blur-xs"
            onClick={() => setShowCreateModal(false)}
            aria-hidden="true"
          />
          <div className="glass-surface relative z-10 w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-fade-slide-up">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-lg p-1 text-stone-400 hover:bg-[#EFE5D5]/70 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 id="create-group-title" className="text-base font-bold text-stone-900">
              Create New Group
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              You will be added as the group administrator and receive an invite code.
            </p>

            <form onSubmit={handleCreateSubmit} noValidate className="mt-4 space-y-3.5">
              <Input
                label="Group Name"
                value={groupName}
                onChange={(e) => {
                  setGroupName(e.target.value);
                  if (createError) setCreateError('');
                }}
                placeholder="Enter group name"
                maxLength={60}
              />

              {createError && (
                <p role="alert" className="text-xs font-medium text-red-600">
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
                  <span>{creating ? 'Creating...' : 'Create Group'}</span>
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
            className="fixed inset-0 bg-stone-900/35 backdrop-blur-xs"
            onClick={() => setShowJoinModal(false)}
            aria-hidden="true"
          />
          <div className="glass-surface relative z-10 w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-fade-slide-up">
            <button
              type="button"
              onClick={() => setShowJoinModal(false)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-lg p-1 text-stone-400 hover:bg-[#EFE5D5]/70 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 id="join-group-title" className="text-base font-bold text-stone-900">
              Join Group with Invite Code
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              Paste the invitation code shared by the group administrator.
            </p>

            <form onSubmit={handleJoinSubmit} noValidate className="mt-4 space-y-3.5">
              <Input
                label="Invitation Code"
                value={inviteCode}
                onChange={(e) => {
                  setInviteCode(e.target.value);
                  if (joinError) setJoinError('');
                }}
                placeholder="Paste invitation code"
                maxLength={64}
              />

              {joinError && (
                <p role="alert" className="text-xs font-medium text-red-600">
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
                  <span>{joining ? 'Joining...' : 'Join Group'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </SidebarLayout>
  );
}
