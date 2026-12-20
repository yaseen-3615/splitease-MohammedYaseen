import { useEffect, useState } from 'react';
import { Check, PlusCircle, Receipt, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR, rupeesToPaise } from '../utils/calculations';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';

export function ExpenseForm({ groupId }) {
  const { user } = useAuth();
  const { activeMembers, addExpense } = useExpenses();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(() => user?.id || activeMembers[0]?.id || '');
  const [participants, setParticipants] = useState(() =>
    activeMembers.map((m) => m.id)
  );
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync default payer & participants when switching groups or when activeMembers loads
  useEffect(() => {
    const memberIds = activeMembers.map((m) => m.id);
    setParticipants(memberIds);
    setPaidBy((prev) => {
      if (memberIds.includes(prev)) return prev;
      if (user?.id && memberIds.includes(user.id)) return user.id;
      return memberIds[0] || '';
    });
  }, [groupId, activeMembers, user?.id]);

  const selectedPayerId = activeMembers.some((m) => m.id === paidBy)
    ? paidBy
    : activeMembers[0]?.id || '';

  const validParticipants = participants.filter((id) =>
    activeMembers.some((m) => m.id === id)
  );
  const allSelected =
    activeMembers.length > 0 && validParticipants.length === activeMembers.length;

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
    setParticipants(activeMembers.map((m) => m.id));
    if (errors.participants) {
      setErrors((prev) => ({ ...prev, participants: undefined }));
    }
  };

  const previewAmountPaise = rupeesToPaise(amount);
  const perParticipantPreviewPaise =
    previewAmountPaise && validParticipants.length > 0
      ? Math.floor(previewAmountPaise / validParticipants.length)
      : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError('');
    const nextErrors = {};

    const trimmedDesc = description.trim();
    if (!trimmedDesc || trimmedDesc.length > 200) {
      nextErrors.description = 'Enter a description (1–200 characters).';
    }

    const amountPaise = rupeesToPaise(amount);
    if (amountPaise === null) {
      nextErrors.amount = 'Enter a valid amount greater than ₹0 (up to 2 decimals).';
    }

    if (!selectedPayerId || !activeMembers.some((m) => m.id === selectedPayerId)) {
      nextErrors.paidBy = 'Please select an active group member who paid.';
    }

    if (validParticipants.length === 0) {
      nextErrors.participants = 'Select at least one active member to share this expense.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await addExpense(groupId, {
        description: trimmedDesc,
        amount: amount.trim(),
        paidBy: selectedPayerId,
        participants: validParticipants,
        date: date || undefined,
      });

      setDescription('');
      setAmount('');
      setParticipants(activeMembers.map((m) => m.id));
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
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <CardTitle>Record an Expense</CardTitle>
            <CardDescription>
              Add a group expense in INR and choose which active members share it.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
                placeholder="Enter description"
                error={errors.description}
                maxLength={200}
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
                placeholder="Enter amount"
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
                disabled={activeMembers.length === 0}
                aria-invalid={Boolean(errors.paidBy)}
                className={`w-full h-10 rounded-xl border bg-white/75 backdrop-blur-sm px-3 text-sm text-stone-900 transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:opacity-60 ${
                  errors.paidBy
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-stone-300/80 hover:border-orange-400 focus:border-blue-600 focus:ring-blue-600/20'
                }`}
              >
                {activeMembers.map((member) => (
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

            <div className="sm:col-span-2">
              <Input
                label="Date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          {/* Participant Selection */}
          <div className="glass-subtle rounded-xl p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-orange-600" />
                <span className="text-xs font-semibold text-stone-800">
                  Shared By ({validParticipants.length} of {activeMembers.length})
                </span>
                {perParticipantPreviewPaise !== null && (
                  <span className="text-xs text-stone-500 tabular-nums">
                    • ~{formatINR(perParticipantPreviewPaise)} / person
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
              {activeMembers.map((member) => {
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
              disabled={submitting || activeMembers.length === 0}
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
