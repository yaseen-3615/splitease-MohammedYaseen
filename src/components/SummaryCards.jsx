import { Handshake, Receipt, Users, Wallet } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR } from '../utils/calculations';
import { Card } from './ui/Card';

export function SummaryCards() {
  const { summary, totalSettledPaise } = useExpenses();

  const totalSpentPaise = summary?.totalSpentPaise ?? 0;
  const memberCount = summary?.memberCount ?? 0;
  const expenseCount = summary?.expenseCount ?? 0;

  const stats = [
    {
      label: 'Total Group Spending',
      value: formatINR(totalSpentPaise),
      helper: 'Recorded in integer paise',
      icon: Wallet,
      iconBg: 'bg-orange-100/90 text-orange-600',
    },
    {
      label: 'Active Members',
      value: String(memberCount),
      helper: 'Active group participants',
      icon: Users,
      iconBg: 'bg-amber-100/90 text-amber-700',
    },
    {
      label: 'Total Expenses',
      value: String(expenseCount),
      helper: 'Group entries logged',
      icon: Receipt,
      iconBg: 'bg-orange-100/70 text-orange-700',
    },
    {
      label: 'Suggested Settlements',
      value: formatINR(totalSettledPaise),
      helper: 'Total net amount to settle',
      icon: Handshake,
      iconBg: 'bg-blue-100/90 text-blue-700',
    },
  ];

  return (
    <section aria-label="Financial Overview">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="p-5 transition-transform duration-150 hover:-translate-y-0.5 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-stone-600">
                  {stat.label}
                </span>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-2xl font-extrabold tracking-tight tabular-nums text-stone-900">
                  {stat.value}
                </span>
                <span className="text-xs text-stone-500">{stat.helper}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
