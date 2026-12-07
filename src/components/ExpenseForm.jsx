import { useState } from 'react';
import { Check, PlusCircle, Receipt, Users } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR, rupeesToPaise } from '../utils/calculations';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';

export function ExpenseForm() {
  const { group, addExpense } = useExpenses();
  const members = group?.members || [];
  const allMemberIds = members.map((m) => m.id);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(() => members[0]?.id || '');
  const [participants, setParticipants] = useState(() => allMemberIds);
  const [errors, setErrors] = useState({});

  const selectedPayerId = members.some((m) => m.id === paidBy)
    ? paidBy
    : members[0]?.id || '';

  const validParticipants = participants.filter((id) =>
    members.some((m) => m.id === id)
  );
  const allSelected =
    members.length > 0 && validParticipants.length === members.length;

  const toggleParticipant = (memberId) => {
    setParticipants((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
    if (errors.participants) {
      setErrors((prev) => ({ ...prev, participants: undefined }));
    }
  };

  const handleSelectAll = () => {
    setParticipants(allMemberIds);
    if (errors.participants) {
      setErrors((prev) => ({ ...prev, participants: undefined }));
    }
  };

  const previewAmountPaise = rupeesToPaise(amount);
  const perParticipantPreviewPaise =
    previewAmountPaise && validParticipants.length > 0
      ? Math.round(previewAmountPaise / validParticipants.length)
      : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      nextErrors.description = 'Please enter what this expense was for.';
    }

    const amountPaise = rupeesToPaise(amount);
    if (amountPaise === null) {
      nextErrors.amount = 'Enter a valid amount greater than ₹0 (up to 2 decimals).';
    }

    if (!selectedPayerId || !members.some((m) => m.id === selectedPayerId)) {
      nextErrors.paidBy = 'Please select who paid for this expense.';
    }

    if (validParticipants.length === 0) {
      nextErrors.participants = 'Select at least one member to split this expense.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    addExpense({
      description: trimmedDesc,
      amountPaise,
      paidBy: selectedPayerId,
      participants: validParticipants,
    });

    setDescription('');
    setAmount('');
    setParticipants(allMemberIds);
    setErrors({});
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
              Log daily purchases, coffee, trips, bills, or split with specific people.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <Input
                label="Description"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                placeholder="e.g., Groceries, Dinner, Electricity bill"
                error={errors.description}
                maxLength={80}
              />
            </div>

            <div className="sm:col-span-3">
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
                aria-invalid={Boolean(errors.paidBy)}
                className={`w-full h-10 rounded-xl border bg-white/75 backdrop-blur-sm px-3 text-sm text-stone-900 transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-offset-0 ${
                  errors.paidBy
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-stone-300/80 hover:border-orange-400 focus:border-blue-600 focus:ring-blue-600/20'
                }`}
              >
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
              {errors.paidBy && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {errors.paidBy}
                </p>
              )}
            </div>
          </div>

          {/* Participant Selection */}
          <div className="glass-subtle rounded-xl p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-orange-600" />
                <span className="text-xs font-semibold text-stone-800">
                  Shared By ({validParticipants.length} of {members.length})
                </span>
                {perParticipantPreviewPaise !== null && (
                  <span className="text-xs text-stone-500 tabular-nums">
                    • {formatINR(perParticipantPreviewPaise)} / person
                  </span>
                )}
              </div>

              {!allSelected && (
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1.5 py-0.5 cursor-pointer"
                >
                  Select all
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Select participants for this expense"
              className="flex flex-wrap gap-2"
            >
              {members.map((member) => {
                const isSelected = validParticipants.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleParticipant(member.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer ${
                      isSelected
                        ? 'border-orange-300 bg-white/95 text-stone-900 shadow-2xs'
                        : 'border-stone-300/60 bg-stone-100/50 text-stone-500 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <Avatar
                      name={member.name}
                      colorIndex={member.colorIndex}
                      size="sm"
                    />
                    <span>{member.name}</span>
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full ${
                        isSelected
                          ? 'bg-orange-600 text-white'
                          : 'border border-stone-300 bg-white/80'
                      }`}
                    >
                      {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {errors.participants && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {errors.participants}
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <Button type="submit" className="w-full sm:w-auto">
              <PlusCircle className="h-4 w-4" />
              <span>Add Expense</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
