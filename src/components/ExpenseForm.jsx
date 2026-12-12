import { useState } from 'react';
import { PlusCircle, Receipt } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { rupeesToPaise } from '../utils/calculations';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';

export function ExpenseForm() {
  const { people, addExpense } = useExpenses();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(() => people[0]?.id || '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedPayerId = people.some((m) => m.id === paidBy)
    ? paidBy
    : people[0]?.id || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const nextErrors = {};

    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      nextErrors.description = 'Please enter what this expense was for.';
    }

    const amountPaise = rupeesToPaise(amount);
    if (amountPaise === null) {
      nextErrors.amount = 'Enter a valid amount greater than ₹0 (up to 2 decimals).';
    }

    if (!selectedPayerId || !people.some((m) => m.id === selectedPayerId)) {
      nextErrors.paidBy = 'Please add and select a person who paid.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await addExpense({
        description: trimmedDesc,
        amountPaise,
        paidBy: selectedPayerId,
        date: date || undefined,
      });

      setDescription('');
      setAmount('');
      setErrors({});
    } catch (err) {
      setSubmitError(err.message || 'Failed to save expense.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-stone-200/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <CardTitle>Record an Expense</CardTitle>
            <CardDescription>
              Expenses are saved to MongoDB Atlas and persist across refreshes.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <Input
                label="Description"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                placeholder="e.g., Dinner, Groceries, Coffee"
                error={errors.description}
                maxLength={100}
              />
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                prefix="₹"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount) {
                    setErrors((prev) => ({ ...prev, amount: undefined }));
                  }
                }}
                placeholder="0.00"
                error={errors.amount}
              />
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <label
                htmlFor="expense-paid-by"
                className="block text-sm font-medium text-stone-700"
              >
                Paid By
              </label>
              <select
                id="expense-paid-by"
                value={selectedPayerId}
                onChange={(e) => {
                  setPaidBy(e.target.value);
                  if (errors.paidBy) {
                    setErrors((prev) => ({ ...prev, paidBy: undefined }));
                  }
                }}
                disabled={people.length === 0}
                aria-invalid={Boolean(errors.paidBy)}
                className={`w-full h-10 rounded-xl border bg-white/75 backdrop-blur-sm px-3 text-sm text-stone-900 transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:opacity-60 ${
                  errors.paidBy
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-stone-300/80 hover:border-orange-400 focus:border-blue-600 focus:ring-blue-600/20'
                }`}
              >
                {people.length === 0 ? (
                  <option value="">Add a person first</option>
                ) : (
                  people.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))
                )}
              </select>
              {errors.paidBy && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {errors.paidBy}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {submitError}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={submitting || people.length === 0}
              className="w-full sm:w-auto"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{submitting ? 'Saving...' : 'Add Expense'}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
