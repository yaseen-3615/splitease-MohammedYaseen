import { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ReceiptText, Save, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR, rupeesToPaise } from '../utils/calculations';
import { ExpenseItem } from './ExpenseItem';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import { Input } from './ui/Input';

export function ExpenseList({ groupId }) {
  const { user } = useAuth();
  const {
    selectedGroup,
    activeMembers,
    memberMap,
    expenses,
    expensesPagination,
    loadGroupWorkspace,
    editExpense,
    removeExpense,
  } = useExpenses();

  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [expenseToEdit, setExpenseToEdit] = useState(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editPaidBy, setEditPaidBy] = useState('');
  const [editParticipants, setEditParticipants] = useState([]);
  const [editDate, setEditDate] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [actionError, setActionError] = useState('');

  const isGroupAdmin = selectedGroup?.myRole === 'admin';

  useEffect(() => {
    if (!expenseToEdit) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setExpenseToEdit(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expenseToEdit]);

  const openEditModal = (expense) => {
    setExpenseToEdit(expense);
    setEditDesc(expense.description);
    setEditAmount(String((expense.amountPaise / 100).toFixed(2)));
    setEditPaidBy(expense.paidBy?.id || activeMembers[0]?.id || '');
    const activeIds = new Set(activeMembers.map((m) => m.id));
    const currentParticipantIds = (expense.participants || [])
      .map((p) => p.user?.id)
      .filter((id) => id && activeIds.has(id));
    setEditParticipants(
      currentParticipantIds.length > 0
        ? currentParticipantIds
        : activeMembers.map((m) => m.id)
    );
    const d = new Date(expense.date || expense.createdAt);
    setEditDate(!Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : '');
    setEditError('');
  };

  const toggleEditParticipant = (id) => {
    setEditParticipants((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!expenseToEdit || savingEdit) return;
    setEditError('');

    const trimmedDesc = editDesc.trim();
    if (!trimmedDesc || trimmedDesc.length > 200) {
      setEditError('Description must be 1–200 characters.');
      return;
    }

    const amountPaise = rupeesToPaise(editAmount);
    if (amountPaise === null) {
      setEditError('Enter a valid amount greater than ₹0 (up to 2 decimals).');
      return;
    }

    if (editParticipants.length === 0) {
      setEditError('Select at least one active member.');
      return;
    }

    setSavingEdit(true);
    try {
      await editExpense(groupId, expenseToEdit.id, {
        description: trimmedDesc,
        amount: editAmount.trim(),
        paidBy: editPaidBy,
        participants: editParticipants,
        date: editDate || undefined,
      });
      setExpenseToEdit(null);
    } catch (err) {
      setEditError(err.message || 'Could not update expense.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;
    setActionError('');
    try {
      await removeExpense(groupId, expenseToDelete.id);
      setExpenseToDelete(null);
    } catch (err) {
      setActionError(err.message || 'Failed to delete expense.');
      setExpenseToDelete(null);
    }
  };

  const { page = 1, total = expenses.length, totalPages = 1 } = expensesPagination || {};

  return (
    <section id="expenses-section">
      <Card>
        <CardHeader className="border-b border-stone-200/60 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Group Expenses</CardTitle>
              <CardDescription>
                Sorted newest first by date. Creators and admins can edit or delete entries.
              </CardDescription>
            </div>
            <span className="inline-flex items-center rounded-full bg-orange-100/90 px-2.5 py-1 text-xs font-semibold text-orange-700">
              {total} {total === 1 ? 'entry' : 'entries'}
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-4">
          {actionError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {actionError}
            </div>
          )}

          {expenses.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No expenses recorded in this group yet"
              description="Add the first shared expense above to start tracking group balances."
            />
          ) : (
            <>
              <ul className="space-y-2.5" aria-label="Group expenses">
                {expenses.map((expense) => {
                  const isCreator = expense.createdBy?.id === user?.id;
                  const canModify = isCreator || isGroupAdmin;

                  return (
                    <ExpenseItem
                      key={expense.id}
                      expense={expense}
                      memberMap={memberMap}
                      canModify={canModify}
                      onRequestEdit={openEditModal}
                      onRequestDelete={setExpenseToDelete}
                    />
                  );
                })}
              </ul>

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 border-t border-stone-200/60">
                  <span className="text-xs text-stone-600">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => loadGroupWorkspace(groupId, { page: page - 1 })}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Previous</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => loadGroupWorkspace(groupId, { page: page + 1 })}
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Edit Expense Modal */}
      {expenseToEdit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-expense-title"
        >
          <div
            className="fixed inset-0 bg-stone-900/35 backdrop-blur-xs"
            onClick={() => setExpenseToEdit(null)}
            aria-hidden="true"
          />
          <div className="glass-surface relative z-10 w-full max-w-md rounded-2xl p-6 shadow-2xl animate-fade-slide-up">
            <button
              type="button"
              onClick={() => setExpenseToEdit(null)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-lg p-1 text-stone-400 hover:bg-[#EFE5D5]/70 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 id="edit-expense-title" className="text-base font-bold text-stone-900">
              Edit Expense
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              Update description, amount, payer, or participants.
            </p>

            <form onSubmit={handleSaveEdit} noValidate className="mt-4 space-y-3.5">
              <Input
                label="Description"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                maxLength={200}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  prefix="₹"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                />
                <Input
                  label="Date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-paid-by"
                  className="block text-sm font-medium text-stone-700"
                >
                  Paid By
                </label>
                <select
                  id="edit-paid-by"
                  value={editPaidBy}
                  onChange={(e) => setEditPaidBy(e.target.value)}
                  className="w-full h-10 rounded-xl border border-stone-300/80 bg-white/75 px-3 text-sm text-stone-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {activeMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-stone-700">
                  Participants
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeMembers.map((member) => {
                    const selected = editParticipants.includes(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => toggleEditParticipant(member.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          selected
                            ? 'border-orange-300 bg-white text-stone-900'
                            : 'border-stone-300/60 bg-stone-100/60 text-stone-500'
                        }`}
                      >
                        <span>{member.name}</span>
                        {selected && <Check className="h-3 w-3 text-orange-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {editError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setExpenseToEdit(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={savingEdit}>
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(expenseToDelete)}
        title="Delete expense?"
        message={
          expenseToDelete
            ? `Are you sure you want to remove "${expenseToDelete.description}" (${formatINR(
                expenseToDelete.amountPaise
              )})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Keep it"
        onConfirm={handleConfirmDelete}
        onCancel={() => setExpenseToDelete(null)}
      />
    </section>
  );
}
