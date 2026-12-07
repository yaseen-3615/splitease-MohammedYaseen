import { useState } from 'react';
import { Check, Copy, FolderKanban, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { BalanceView } from '../components/BalanceView';
import { ExpenseForm } from '../components/ExpenseForm';
import { ExpenseList } from '../components/ExpenseList';
import { GroupSetup } from '../components/GroupSetup';
import { Navbar } from '../components/Navbar';
import { SummaryCards } from '../components/SummaryCards';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Input } from '../components/ui/Input';
import { useExpenses } from '../hooks/useExpenses';
import { loadProfile } from '../utils/profileStorage';

export function Dashboard() {
  const {
    groups,
    group,
    switchGroup,
    startNewGroup,
    joinGroupByCode,
    deleteGroup,
  } = useExpenses();

  const [groupToDelete, setGroupToDelete] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinMemberName, setJoinMemberName] = useState(() => loadProfile().name || '');
  const [joinError, setJoinError] = useState('');

  const handleConfirmDeleteGroup = () => {
    if (groupToDelete) {
      deleteGroup(groupToDelete.id);
      setGroupToDelete(null);
    }
  };

  const handleCopyInviteCode = async () => {
    if (!group?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(group.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    setJoinError('');
    try {
      const profile = loadProfile();
      joinGroupByCode({
        inviteCode: joinCode,
        memberName: joinMemberName,
        username: profile.username,
        phone: profile.phone,
      });
      setJoinCode('');
      setShowJoinModal(false);
    } catch (err) {
      setJoinError(err.message || 'Could not join group.');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip bg-gradient-to-br from-[#F3E6D3] via-[#EAD4B4] to-[#E2C29B]">
      {/* Vibrant ambient orbs for high-contrast frosted-glass depth */}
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

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {!group ? (
          <GroupSetup />
        ) : (
          <div className="space-y-6 animate-fade-slide-up">
            {/* Seamless Multi-Group Switcher Bar */}
            <section
              aria-label="Switch expense groups"
              className="glass-surface flex flex-wrap items-center justify-between gap-2.5 rounded-2xl px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 mr-1">
                  <FolderKanban className="h-3.5 w-3.5 text-orange-600" />
                  Groups:
                </span>
                {groups.map((g) => {
                  const isActive = g.id === group.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => switchGroup(g.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer ${
                        isActive
                          ? 'bg-orange-600 text-white shadow-xs'
                          : 'border border-stone-300/70 bg-white/75 text-stone-700 hover:bg-white hover:border-orange-300'
                      }`}
                    >
                      <span>{g.name}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-stone-200/80 text-stone-600'
                        }`}
                      >
                        {g.members.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setJoinError('');
                    setShowJoinModal(true);
                  }}
                  title="Join another group using its invite code without leaving current groups"
                >
                  <UserPlus className="h-3.5 w-3.5 text-blue-600" />
                  <span>Join Group</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={startNewGroup}
                  title="Create a new group (keeps existing groups)"
                >
                  <Plus className="h-3.5 w-3.5 text-blue-600" />
                  <span>New Group</span>
                </Button>
                <Button
                  variant="dangerGhost"
                  size="icon"
                  onClick={() => setGroupToDelete(group)}
                  aria-label={`Delete group ${group.name}`}
                  title="Delete current group"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </section>

            <section className="glass-surface flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
                    Active Group
                  </p>
                  {group.inviteCode && (
                    <button
                      type="button"
                      onClick={handleCopyInviteCode}
                      title="Copy invite code"
                      className="inline-flex items-center gap-1 rounded-full bg-orange-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800 hover:bg-orange-200/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                    >
                      <span>Code: {group.inviteCode}</span>
                      {copiedCode ? (
                        <Check className="h-3 w-3 text-green-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>
                <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
                  {group.name}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {group.members.map((member) => (
                  <div
                    key={member.id}
                    className="glass-subtle inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-xs font-medium text-stone-700"
                  >
                    <Avatar
                      name={member.name}
                      colorIndex={member.colorIndex}
                      size="sm"
                    />
                    <span>{member.name}</span>
                  </div>
                ))}
              </div>
            </section>

            <SummaryCards />
            <BalanceView />
            <ExpenseForm />
            <ExpenseList />
          </div>
        )}
      </main>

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
              Join Another Group
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              Enter an invite code to join another expense group without leaving your
              existing groups.
            </p>

            <form onSubmit={handleJoinSubmit} noValidate className="mt-4 space-y-3.5">
              <Input
                label="Invite Code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g., A1B2C3"
                maxLength={12}
              />
              <Input
                label="Your Name in Group (optional)"
                value={joinMemberName}
                onChange={(e) => setJoinMemberName(e.target.value)}
                placeholder="Leave blank if already listed"
                maxLength={32}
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
                <Button type="submit" size="sm">
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Join Group</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(groupToDelete)}
        title="Delete this group?"
        message={
          groupToDelete
            ? `Are you sure you want to delete "${groupToDelete.name}" and all its expenses? Other groups will remain untouched.`
            : ''
        }
        confirmLabel="Delete Group"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDeleteGroup}
        onCancel={() => setGroupToDelete(null)}
      />
    </div>
  );
}
