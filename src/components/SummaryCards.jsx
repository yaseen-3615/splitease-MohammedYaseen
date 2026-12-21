import { useExpenses } from '../hooks/useExpenses';
import { formatINR } from '../utils/calculations';
import { Card } from './ui/Card';

export function SummaryCards() {
  const { summary, totalSettledPaise } = useExpenses();

  const totalSpentPaise = summary?.totalSpentPaise ?? 0;
  const memberCount = summary?.memberCount ?? 0;
  const expenseCount = summary?.expenseCount ?? 0;
  const avgPerMemberPaise =
    memberCount > 0 ? Math.round(totalSpentPaise / memberCount) : 0;

  return (
    <section aria-label="Financial Overview">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium text-[#663B2B]/75">
              Total recorded in this group
            </p>
            <p className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-[#663B2B]">
              {formatINR(totalSpentPaise)}
            </p>
            <p className="mt-1 text-xs text-[#663B2B]/70">
              {expenseCount} {expenseCount === 1 ? 'expense' : 'expenses'} across {memberCount}{' '}
              active {memberCount === 1 ? 'member' : 'members'}.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 border-t border-[#E8D2B5] pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-8">
            <div>
              <p className="text-xs font-medium text-[#663B2B]/75">Equal share estimate</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[#663B2B]">
                {formatINR(avgPerMemberPaise)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#663B2B]/75">Left to settle</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-[#C96F43]">
                {formatINR(totalSettledPaise)}
              </p>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}
