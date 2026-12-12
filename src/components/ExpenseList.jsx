import { useState } from 'react';
import { ReceiptText, Save, X } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR, rupeesToPaise } from '../utils/calculations';
import { ExpenseItem } from './ExpenseItem';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import { Input } from './ui/Input';

export function ExpenseList() {
  const { people, expenses, memberMap, updateExpense, deleteExpense } = useExpenses();
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [expenseToEdit, setExpenseToEdit] = useState(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editPaidBy, setEditPaidBy] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const openEditModal = (expense) => {
    setExpenseToEdit(expense);
    setEditDesc(expense.description);
    setEditAmount(String(expense.amount ?? expense.amountPaise / 100));
    setEditPaidBy(expense.paidByName || memberMap.get(expense.paidBy)?.name || '');
    const d = new Date(expense.date || expense.createdAt);
    setEditDate(!Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : '');
    setEditError('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!expenseToEdit) return;
    setEditError('');

    const trimmedDesc = editDesc.trim();
    if (!trimmedDesc) {
      setEditError('Description cannot be empty.');
      return;
    }

    const amountPaise = rupeesToPaise(editAmount);
    if (amountPaise === null) {
      setEditError('Enter a valid amount greater than ₹0.');
      return;
    }

    setSavingEdit(true);
    try {
      await updateExpense(expenseToEdit.id, {
        description: trimmedDesc,
        amount: amountPaise / 100,
        paidBy: editPaidBy,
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
    setDeleteError('');
    try {
      await deleteExpense(expenseToDelete.id);
      setExpenseToDelete(null);
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete expense.');
      setExpenseToDelete(null);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="border-b border-stone-200/60 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Recorded Expenses</CardTitle>
              <CardDescription>
                Sorted newest first by date. Edit or delete entries anytime.
              </CardDescription>
            </div>
            <span className="inline-flex items-center rounded-full bg-orange-100/90 px-2.5 py-1 text-xs font-semibold text-orange-700">
              {expenses.length} {expenses.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {deleteError && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {deleteError}
            </div>
          )}

          {expenses.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No expenses recorded yet"
              description="Add your first shared or daily expense above and it will be saved in MongoDB Atlas."
            />
          ) : (
            <ul className="space-y-2.5" aria-label="Recorded expenses">
              {expenses.map((expense) => (
                <ExpenseItem
                  key={expense.id}
                  expense={expense}
                  payer={memberMap.get(expense.paidBy)}
                  onRequestEdit={openEditModal}
                  onRequestDelete={setExpenseToDelete}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Edit Expense Modal (PUT /api/expenses/:id) */}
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
              Updates are saved directly via <code>PUT /api/expenses/:id</code>.
            </p>

            <form onSubmit={handleSaveEdit} noValidate className="mt-4 space-y-3.5">
              <Input
                label="Description"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                maxLength={100}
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
                  {people.map((member) => (
                    <option key={member.id} value={member.name}>
                      {member.name}
                    </option>
                  ))}
                </select>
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
    </>
  );
}
