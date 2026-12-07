import { ArrowRight, CheckCircle2, Handshake, Info } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR, formatSignedINR } from '../utils/calculations';
import { Avatar } from './ui/Avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';

export function BalanceView() {
  const { summary, settlements } = useExpenses();
  const { memberSummaries, hasCustomSplit, hasUnevenRemainder, expenseCount } = summary;

  return (
    <section aria-label="Balances and suggested settlements" className="space-y-6">
      {/* Individual Balance Cards */}
      <Card>
        <CardHeader className="border-b border-stone-200/60 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Individual Balances</CardTitle>
              <CardDescription>
                {hasCustomSplit
                  ? 'Transparent breakdown of what each member paid vs. their assigned share.'
                  : 'Transparent breakdown of what each member paid vs. their equal share.'}
              </CardDescription>
            </div>
            {hasUnevenRemainder && (
              <span className="text-[11px] font-medium text-stone-500">
                1 paise rounding adjusted deterministically
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {memberSummaries.map(({ member, paidPaise, sharePaise, balancePaise }) => {
              const isPositive = balancePaise > 0;
              const isNegative = balancePaise < 0;

              const statusText = isPositive
                ? `You are owed ${formatINR(balancePaise)}.`
                : isNegative
                ? `You owe ${formatINR(Math.abs(balancePaise))}.`
                : 'Settled.';

              return (
                <div
                  key={member.id}
                  className={`glass-subtle flex flex-col justify-between rounded-2xl p-4 transition-all ${
                    isPositive
                      ? 'border-green-200/80'
                      : isNegative
                      ? 'border-red-200/80'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar
                        name={member.name}
                        colorIndex={member.colorIndex}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-stone-900">
                          {member.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          {member.username ? `@${member.username}` : 'Member'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                        isPositive
                          ? 'bg-green-100/90 text-green-700'
                          : isNegative
                          ? 'bg-red-100/90 text-red-700'
                          : 'bg-stone-200/80 text-stone-700'
                      }`}
                    >
                      {formatSignedINR(balancePaise)}
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-stone-200/60 pt-3 text-xs">
                    <div>
                      <dt className="text-stone-500">Paid</dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-stone-900">
                        {formatINR(paidPaise)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-stone-500">
                        {hasCustomSplit ? 'Your Share' : 'Equal Share'}
                      </dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-stone-900">
                        {formatINR(sharePaise)}
                      </dd>
                    </div>
                  </dl>

                  <p
                    className={`mt-3 text-xs font-semibold ${
                      isPositive
                        ? 'text-green-600'
                        : isNegative
                        ? 'text-red-600'
                        : 'text-stone-600'
                    }`}
                  >
                    {statusText}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Suggested Settlements */}
      <Card>
        <CardHeader className="border-b border-stone-200/60 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
                <Handshake className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Suggested Settlements</CardTitle>
                <CardDescription>
                  Minimum transfers needed to settle all outstanding balances.
                </CardDescription>
              </div>
            </div>

            <span className="inline-flex items-center rounded-full bg-orange-100/90 px-2.5 py-1 text-xs font-semibold text-orange-700">
              {settlements.length} {settlements.length === 1 ? 'transfer' : 'transfers'}
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {settlements.length === 0 ? (
            <div className="glass-subtle flex flex-col items-center justify-center rounded-2xl border-dashed px-6 py-8 text-center">
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100/90 text-green-600">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-stone-900">
                {expenseCount === 0
                  ? 'No settlements needed yet'
                  : 'Everyone is settled up!'}
              </p>
              <p className="mt-1 max-w-sm text-xs text-stone-600">
                {expenseCount === 0
                  ? 'Add an expense below to see who owes whom.'
                  : 'All members have paid their exact share.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <ul className="space-y-2.5" aria-label="Suggested settlement transactions">
                {settlements.map((item) => (
                  <li
                    key={item.id}
                    className="glass-subtle flex flex-col gap-3 rounded-xl px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between animate-fade-slide-up"
                  >
                    <div className="flex flex-wrap items-center gap-2.5 text-sm">
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={item.from.name}
                          colorIndex={item.from.colorIndex}
                          size="sm"
                        />
                        <span className="font-bold text-stone-900">
                          {item.from.name}
                        </span>
                      </div>

                      <span className="text-xs font-medium text-stone-500">pays</span>

                      <ArrowRight className="h-3.5 w-3.5 text-orange-600 shrink-0" />

                      <div className="flex items-center gap-2">
                        <Avatar
                          name={item.to.name}
                          colorIndex={item.to.colorIndex}
                          size="sm"
                        />
                        <span className="font-bold text-stone-900">
                          {item.to.name}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 border-t border-stone-200/60 pt-2 sm:border-t-0 sm:pt-0">
                      <span className="text-xs text-stone-500 sm:hidden">
                        Suggested amount
                      </span>
                      <span className="rounded-lg bg-blue-600/10 px-3 py-1 text-sm font-extrabold tabular-nums text-blue-700">
                        {formatINR(item.amountPaise)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <p className="flex items-start gap-2 rounded-xl bg-stone-100/70 px-3.5 py-2.5 text-xs text-stone-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600" />
                <span>
                  These are suggested transactions to settle balances — no real
                  payments are processed here.
                </span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
