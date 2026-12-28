import { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, QrCode, RefreshCw } from 'lucide-react';
import { useExpenses } from '../hooks/useExpenses';
import { formatINR, formatSignedINR } from '../utils/calculations';
import { PaySettlementModal } from './PaySettlementModal';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';

function formatExactINR(paise = 0) {
  const safePaise = Number.isFinite(Number(paise)) ? Number(paise) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safePaise / 100);
}

export function BalanceView() {
  const {
    summary,
    settlements,
    totalSettledPaise,
    recipientPayments,
    memberMap,
    selectedGroupId,
    groupLoading,
    groupError,
    loadGroupWorkspace,
  } = useExpenses();
  const [selectedSettlement, setSelectedSettlement] = useState(null);
  const members = summary?.members || [];
  const expenseCount = summary?.expenseCount ?? 0;

  if (groupLoading && !summary) {
    return (
      <section aria-label="Balances and suggested settlements">
        <Card className="p-8 text-center">
          <div className="mx-auto flex flex-col items-center gap-2.5">
            <Loader2 className="h-6 w-6 animate-spin text-[#C96F43]" />
            <p className="text-sm font-medium text-[#663B2B]">
              Loading balances and settlements...
            </p>
          </div>
        </Card>
      </section>
    );
  }

  if (groupError && !summary) {
    return (
      <section aria-label="Balances and suggested settlements">
        <Card className="border-red-300 bg-red-50 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              <div>
                <p className="font-bold">Could not load settlements</p>
                <p className="mt-0.5 text-xs text-red-800">{groupError}</p>
              </div>
            </div>
            {selectedGroupId && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadGroupWorkspace(selectedGroupId)}
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#C96F43]" />
                <span>Retry</span>
              </Button>
            )}
          </div>
        </Card>
      </section>
    );
  }

  return (
    <section
      id="balances-section"
      aria-label="Balances and suggested settlements"
      className="space-y-6"
    >
      <Card>
        <CardHeader className="border-b border-[#E8D2B5] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Individual balances</CardTitle>
              <CardDescription>
                Server-calculated contributions, shares, and net balances (including former members with historical expenses).
              </CardDescription>
            </div>
            <span className="inline-flex items-center rounded-[8px] border border-[#E8D2B5] bg-[#FFF8EC] px-2.5 py-1 text-xs font-medium text-[#663B2B]">
              {members.length} {members.length === 1 ? 'account' : 'accounts'}
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {members.length === 0 ? (
            <p className="text-sm text-[#663B2B]/75">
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
                    className={`flex flex-col justify-between gap-4 rounded-[12px] border p-4 bg-[#FFF8EC] ${
                      isPositive
                        ? 'border-green-300'
                        : isNegative
                          ? 'border-red-300'
                          : 'border-[#E8D2B5]'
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
                          <p className="truncate text-sm font-bold text-[#663B2B]">
                            {entry.name}
                          </p>
                          <span
                            className={`mt-0.5 inline-flex items-center rounded-[8px] px-2 py-0.5 text-xs font-medium ${
                              isFormer
                                ? 'bg-[#D9A044]/25 text-[#663B2B]'
                                : 'frost-control text-[#663B2B]/80'
                            }`}
                          >
                            {isFormer ? 'Former member' : 'Active'}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-[8px] px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                          isPositive
                            ? 'bg-green-100 text-green-800'
                            : isNegative
                              ? 'bg-red-100 text-red-800'
                              : 'bg-[#E8D2B5]/60 text-[#663B2B]'
                        }`}
                      >
                        {formatSignedINR(entry.balancePaise)}
                      </span>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 py-3 border-y border-[#E8D2B5] text-xs">
                      <div>
                        <dt className="text-[#663B2B]/70">Paid</dt>
                        <dd className="mt-0.5 text-sm font-bold tabular-nums text-[#663B2B]">
                          {formatINR(entry.paidPaise)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#663B2B]/70">Assigned share</dt>
                        <dd className="mt-0.5 text-sm font-bold tabular-nums text-[#663B2B]">
                          {formatINR(entry.sharePaise)}
                        </dd>
                      </div>
                    </dl>

                    <p
                      className={`text-xs font-semibold ${
                        isPositive
                          ? 'text-green-800'
                          : isNegative
                            ? 'text-red-800'
                            : 'text-[#663B2B]/75'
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

      {/* Settle Up / Recommended Payments */}
      <Card>
        <CardHeader className="border-b border-[#E8D2B5] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Settle up</CardTitle>
              <CardDescription>
                Minimum transfers needed to bring every member balance to zero.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {totalSettledPaise > 0 && (
                <span className="inline-flex items-center rounded-[8px] border border-[#E8D2B5] bg-[#FFF8EC] px-2.5 py-1 text-xs font-bold tabular-nums text-[#C96F43]">
                  Total: {formatExactINR(totalSettledPaise)}
                </span>
              )}
              <span className="inline-flex items-center rounded-[8px] border border-[#E8D2B5] bg-[#FFF8EC] px-2.5 py-1 text-xs font-medium text-[#663B2B]">
                {settlements.length} {settlements.length === 1 ? 'payment' : 'payments'}
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {settlements.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#E8D2B5] bg-[#FFF8EC] px-6 py-8 text-center">
              <CheckCircle2 className="mb-2.5 h-6 w-6 text-green-700" />
              <p className="text-sm font-bold text-[#663B2B]">
                All settled! Everyone is even.
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#663B2B]/75">
                {expenseCount === 0
                  ? 'Add an expense above to calculate recommended payments.'
                  : 'All group members and historical balances sum to zero.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <ul className="space-y-2.5" aria-label="Recommended settlement payments">
                {settlements.map((item, idx) => {
                  const fromColor = memberMap.get(item.from.userId)?.colorIndex ?? idx;
                  const toColor = memberMap.get(item.to.userId)?.colorIndex ?? idx + 1;
                  const fromIsFormer = !memberMap.has(item.from.userId);
                  const toIsFormer = !memberMap.has(item.to.userId);

                  return (
                    <li
                      key={`${item.from.userId}-${item.to.userId}`}
                      className="flex flex-col gap-3 rounded-[12px] border border-[#E8D2B5] bg-[#FFF8EC] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm text-[#663B2B]">
                        <Avatar
                          name={item.from.name}
                          colorIndex={fromColor}
                          size="sm"
                        />
                        <span className="font-bold">{item.from.name}</span>
                        {fromIsFormer && (
                          <span className="rounded-[8px] bg-[#D9A044]/25 px-1.5 py-0.5 text-xs font-medium text-[#663B2B]">
                            Former
                          </span>
                        )}
                        <span className="text-[#663B2B]/75">pays</span>
                        <Avatar
                          name={item.to.name}
                          colorIndex={toColor}
                          size="sm"
                        />
                        <span className="font-bold">{item.to.name}</span>
                        {toIsFormer && (
                          <span className="rounded-[8px] bg-[#D9A044]/25 px-1.5 py-0.5 text-xs font-medium text-[#663B2B]">
                            Former
                          </span>
                        )}
                        <span className="font-bold tabular-nums text-[#C96F43]">
                          {formatExactINR(item.amountPaise)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                        <span className="frost-control inline-flex rounded-[8px] px-3 py-1 text-sm font-bold tabular-nums text-[#663B2B]">
                          {formatExactINR(item.amountPaise)}
                        </span>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => setSelectedSettlement({ item, toColor })}
                          aria-label={`Pay ${item.to.name} ${formatExactINR(item.amountPaise)}`}
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          <span>Pay</span>
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <p className="flex items-start gap-2 rounded-[12px] border border-[#E8D2B5] bg-[#FFF8EC] px-3.5 py-2.5 text-xs text-[#663B2B]/80">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C96F43]" />
                <span>
                  These are suggested payments only. SplitEasy does not initiate bank transfers or modify balances automatically.
                </span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
      <PaySettlementModal
        settlement={selectedSettlement?.item || null}
        paymentInfo={
          selectedSettlement?.item?.to?.userId
            ? recipientPayments?.[selectedSettlement.item.to.userId] || null
            : null
        }
        recipientColorIndex={selectedSettlement?.toColor ?? 0}
        onClose={() => setSelectedSettlement(null)}
      />
    </section>
  );
}
