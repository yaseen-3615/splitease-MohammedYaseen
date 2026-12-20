import { ArrowRight, CheckCircle2, Handshake, Info } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR, formatSignedINR } from '../utils/calculations';
import { Avatar } from './ui/Avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';

export function BalanceView() {
  const { summary, settlements, totalSettledPaise, memberMap } = useExpenses();
  const members = summary?.members || [];
  const expenseCount = summary?.expenseCount ?? 0;

  return (
    <section
      id="balances-section"
      aria-label="Balances and suggested settlements"
      className="space-y-6"
    >
      <Card>
        <CardHeader className="border-b border-stone-200/60 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Individual Balances</CardTitle>
              <CardDescription>
                Server-verified contributions, assigned shares, and net balances (including former members with historical expenses).
              </CardDescription>
            </div>
            <span className="inline-flex items-center rounded-full bg-orange-100/90 px-2.5 py-1 text-xs font-semibold text-orange-700">
              {members.length} {members.length === 1 ? 'account' : 'accounts'}
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {members.length === 0 ? (
            <p className="text-sm text-stone-600">
              No active members in this group summary yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {members.map((entry, idx) => {
                const isFormer = entry.status === 'former';
                const isPositive = entry.balancePaise > 0;
                const isNegative = entry.balancePaise < 0;
                const colorIndex = memberMap.get(entry.userId)?.colorIndex ?? idx;

                const statusText = isPositive
                  ? `Owed ${formatINR(entry.balancePaise)}`
                  : isNegative
                  ? `Owes ${formatINR(Math.abs(entry.balancePaise))}`
                  : 'Settled';

                return (
                  <div
                    key={entry.userId}
                    className={`glass-subtle flex flex-col justify-between gap-4 rounded-2xl p-5 transition-all ${
                      isPositive
                        ? 'border-green-200/80'
                        : isNegative
                        ? 'border-red-200/80'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          name={entry.name}
                          colorIndex={colorIndex}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-stone-900">
                            {entry.name}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                isFormer
                                  ? 'bg-amber-100/90 text-amber-800'
                                  : 'bg-stone-200/80 text-stone-700'
                              }`}
                            >
                              {isFormer ? 'Former Member' : 'Active'}
                            </span>
                          </div>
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
                        {formatSignedINR(entry.balancePaise)}
                      </span>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 py-3 border-y border-stone-200/60 text-xs">
                      <div>
                        <dt className="text-stone-500">Paid</dt>
                        <dd className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                          {formatINR(entry.paidPaise)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-stone-500">Assigned Share</dt>
                        <dd className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                          {formatINR(entry.sharePaise)}
                        </dd>
                      </div>
                    </dl>

                    <p
                      className={`text-xs font-semibold ${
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
          )}
        </CardContent>
      </Card>

      {/* Suggested Settlements */}
      <Card>
        <CardHeader className="border-b border-stone-200/60 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600">
                <Handshake className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Suggested Settlements</CardTitle>
                <CardDescription>
                  Minimum transfers needed to settle all outstanding balances.
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {totalSettledPaise > 0 && (
                <span className="inline-flex items-center rounded-full bg-blue-600/10 px-2.5 py-1 text-xs font-bold tabular-nums text-blue-700">
                  Total: {formatINR(totalSettledPaise)}
                </span>
              )}
              <span className="inline-flex items-center rounded-full bg-orange-100/90 px-2.5 py-1 text-xs font-semibold text-orange-700">
                {settlements.length} {settlements.length === 1 ? 'transfer' : 'transfers'}
              </span>
            </div>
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
                  ? 'Add an expense to see suggested settlements.'
                  : 'All group members and historical balances are settled.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <ul className="space-y-2.5" aria-label="Suggested settlement transactions">
                {settlements.map((item, idx) => {
                  const fromColor = memberMap.get(item.from.userId)?.colorIndex ?? idx;
                  const toColor = memberMap.get(item.to.userId)?.colorIndex ?? idx + 1;
                  const fromIsFormer = !memberMap.has(item.from.userId);
                  const toIsFormer = !memberMap.has(item.to.userId);

                  return (
                    <li
                      key={`${item.from.userId}-${item.to.userId}`}
                      className="glass-subtle flex flex-col gap-3 rounded-xl px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between animate-fade-slide-up"
                    >
                      <div className="flex flex-wrap items-center gap-2.5 text-sm">
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={item.from.name}
                            colorIndex={fromColor}
                            size="sm"
                          />
                          <span className="font-bold text-stone-900">
                            {item.from.name}
                          </span>
                          {fromIsFormer && (
                            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Former
                            </span>
                          )}
                        </div>

                        <span className="text-xs font-medium text-stone-500">pays</span>

                        <ArrowRight className="h-3.5 w-3.5 text-orange-600 shrink-0" />

                        <div className="flex items-center gap-2">
                          <Avatar
                            name={item.to.name}
                            colorIndex={toColor}
                            size="sm"
                          />
                          <span className="font-bold text-stone-900">
                            {item.to.name}
                          </span>
                          {toIsFormer && (
                            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Former
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="inline-flex self-start sm:self-auto rounded-lg bg-blue-600/10 px-3 py-1 text-sm font-extrabold tabular-nums text-blue-700">
                        {formatINR(item.amountPaise)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <p className="flex items-start gap-2 rounded-xl bg-stone-100/70 px-3.5 py-2.5 text-xs text-stone-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600" />
                <span>
                  These are suggested transactions only — SplitEasy does not initiate
                  payments or modify balances automatically.
                </span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
