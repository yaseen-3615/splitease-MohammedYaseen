import { Calendar, Trash2, Users } from 'lucide-react';
import { formatExpenseDate, formatINR } from '../utils/calculations';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';

export function ExpenseItem({ expense, payer, memberMap, totalMembers, onRequestDelete }) {
  const payerName = payer?.name || 'Unknown';
  const colorIndex = payer?.colorIndex ?? 0;

  const participantIds = Array.isArray(expense.participants)
    ? expense.participants.filter((id) => memberMap.has(id))
    : [];
  const isAllMembers =
    participantIds.length === 0 || participantIds.length === totalMembers;

  const sharedLabel = isAllMembers
    ? 'Shared by all'
    : `Shared by ${participantIds.map((id) => memberMap.get(id).name).join(', ')}`;

  return (
    <li className="glass-subtle group flex items-center justify-between gap-3 rounded-xl p-3.5 sm:px-4 sm:py-3.5 transition-all hover:bg-white/75 hover:border-orange-200/80 animate-fade-slide-up">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={payerName} colorIndex={colorIndex} size="md" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-stone-900">
            {expense.description}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500">
            <span>
              Paid by <strong className="font-medium text-stone-700">{payerName}</strong>
            </span>
            <span aria-hidden="true" className="text-stone-300">
              •
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3 text-orange-500/80" />
              {sharedLabel}
            </span>
            <span aria-hidden="true" className="text-stone-300">
              •
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 text-orange-500/80" />
              {formatExpenseDate(expense.createdAt)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span className="text-sm font-bold tabular-nums text-stone-900 sm:text-base">
          {formatINR(expense.amountPaise)}
        </span>
        <Button
          type="button"
          variant="dangerGhost"
          size="icon"
          onClick={() => onRequestDelete(expense)}
          aria-label={`Delete expense ${expense.description}`}
          title="Delete expense"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
}
