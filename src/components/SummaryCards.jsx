import { Receipt, Scale, Users, Wallet } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR } from '../utils/calculations';
import { Card } from './ui/Card';

export function SummaryCards() {
  const { summary } = useExpenses();
  const {
    totalSpentPaise,
    memberCount,
    expenseCount,
    equalSharePaise,
    hasCustomSplit,
    hasUnevenRemainder,
  } = summary;

  const stats = [
    {
      label: 'Total Group Spending',
      value: formatINR(totalSpentPaise),
      icon: Wallet,
      iconBg: 'bg-orange-100/90 text-orange-600',
    },
    {
      label: 'Group Members',
      value: String(memberCount),
      icon: Users,
      iconBg: 'bg-amber-100/90 text-amber-700',
    },
    {
      label: hasCustomSplit ? 'Avg. Share Per Person' : 'Equal Share Per Person',
      value: `${hasUnevenRemainder ? '~' : ''}${formatINR(equalSharePaise)}`,
      icon: Scale,
      iconBg: 'bg-blue-100/90 text-blue-700',
    },
    {
      label: 'Total Number of Expenses',
      value: String(expenseCount),
      icon: Receipt,
      iconBg: 'bg-orange-100/70 text-orange-700',
    },
  ];

  return (
    <section aria-label="Household expense summary">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="p-4 sm:p-5 transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-stone-600 leading-snug">
                  {stat.label}
                </p>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-xl font-extrabold tracking-tight tabular-nums text-stone-900 sm:text-2xl">
                {stat.value}
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
