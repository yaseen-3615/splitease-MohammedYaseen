import { useState } from 'react';
import { ReceiptText } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR } from '../utils/calculations';
import { ExpenseItem } from './ExpenseItem';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';

export function ExpenseList() {
  const { group, expenses, memberMap, deleteExpense } = useExpenses();
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const totalMembers = group?.members?.length || 0;

  const handleConfirmDelete = () => {
    if (expenseToDelete) {
      deleteExpense(expenseToDelete.id);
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
                Most recent shared and daily expenses appear at the top.
              </CardDescription>
            </div>
            <span className="inline-flex items-center rounded-full bg-orange-100/90 px-2.5 py-1 text-xs font-semibold text-orange-700">
              {expenses.length} {expenses.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {expenses.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No expenses recorded yet"
              description="Add your first shared expense above — groceries, electricity, internet, or rent — and it will appear here."
            />
          ) : (
            <ul className="space-y-2.5" aria-label="Recorded expenses">
              {expenses.map((expense) => (
                <ExpenseItem
                  key={expense.id}
                  expense={expense}
                  payer={memberMap.get(expense.paidBy)}
                  memberMap={memberMap}
                  totalMembers={totalMembers}
                  onRequestDelete={setExpenseToDelete}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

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
