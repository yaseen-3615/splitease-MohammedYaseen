/**
 * Centralized server-side integer-paise calculation & settlement engine.
 * Mirrors src/utils/calculations.js so backend and frontend always agree.
 */

export const MIN_GROUP_MEMBERS = 2;

export function calculateTotalSpentPaise(expenses = []) {
  return expenses.reduce((sum, expense) => sum + (Number(expense.amountPaise) || 0), 0);
}

export function allocateEqualSharePaise(totalPaise, memberCount) {
  if (!memberCount || memberCount <= 0) {
    return { baseSharePaise: 0, remainderPaise: 0, sharesByIndex: [] };
  }
  const safeTotal = Math.max(0, Math.round(totalPaise));
  const baseSharePaise = Math.floor(safeTotal / memberCount);
  const remainderPaise = safeTotal % memberCount;
  const sharesByIndex = Array.from({ length: memberCount }, (_, idx) =>
    idx < remainderPaise ? baseSharePaise + 1 : baseSharePaise
  );

  return { baseSharePaise, remainderPaise, sharesByIndex };
}

export function calculateExpenseSummary(members = [], expenses = []) {
  const memberCount = members.length;
  const expenseCount = expenses.length;
  const totalSpentPaise = calculateTotalSpentPaise(expenses);

  const validMemberIds = new Set(members.map((m) => String(m.id || m._id)));
  const paidByMemberId = new Map();
  const shareByMemberId = new Map();

  for (const member of members) {
    const id = String(member.id || member._id);
    paidByMemberId.set(id, 0);
    shareByMemberId.set(id, 0);
  }

  let hasCustomSplit = false;
  let hasUnevenRemainder = false;

  for (const expense of expenses) {
    const amountPaise = Math.max(0, Math.round(Number(expense.amountPaise) || 0));
    const payerId = String(expense.paidBy);

    if (paidByMemberId.has(payerId)) {
      paidByMemberId.set(payerId, paidByMemberId.get(payerId) + amountPaise);
    }

    const rawParticipants = Array.isArray(expense.participants)
      ? expense.participants.map(String).filter((id) => validMemberIds.has(id))
      : [];

    const uniqueParticipantSet = new Set(rawParticipants);
    const activeParticipants =
      uniqueParticipantSet.size > 0
        ? members.filter((m) => uniqueParticipantSet.has(String(m.id || m._id)))
        : members;

    if (activeParticipants.length < memberCount) {
      hasCustomSplit = true;
    }

    const { remainderPaise, sharesByIndex } = allocateEqualSharePaise(
      amountPaise,
      activeParticipants.length
    );
    if (remainderPaise > 0) {
      hasUnevenRemainder = true;
    }

    activeParticipants.forEach((participant, idx) => {
      const pid = String(participant.id || participant._id);
      shareByMemberId.set(pid, shareByMemberId.get(pid) + sharesByIndex[idx]);
    });
  }

  const memberSummaries = members.map((member) => {
    const id = String(member.id || member._id);
    const paidPaise = paidByMemberId.get(id) || 0;
    const sharePaise = shareByMemberId.get(id) || 0;
    const balancePaise = paidPaise - sharePaise;

    return {
      member: {
        id,
        name: member.name,
        colorIndex: member.colorIndex ?? 0,
        userId: member.userId ? String(member.userId) : null,
      },
      paidPaise,
      sharePaise,
      balancePaise,
    };
  });

  const equalSharePaise =
    memberCount > 0 ? Math.round(totalSpentPaise / memberCount) : 0;

  return {
    totalSpentPaise,
    memberCount,
    expenseCount,
    equalSharePaise,
    hasCustomSplit,
    hasUnevenRemainder,
    memberSummaries,
  };
}

export function calculateSettlements(memberSummaries = []) {
  if (!memberSummaries.length) return [];

  const totalNetPaise = memberSummaries.reduce((sum, m) => sum + m.balancePaise, 0);
  if (totalNetPaise !== 0) {
    throw new Error(`Invalid balance state: sum of balances is ${totalNetPaise} paise.`);
  }

  const creditors = memberSummaries
    .filter((m) => m.balancePaise > 0)
    .map((m) => ({ member: m.member, remainingPaise: m.balancePaise }))
    .sort((a, b) => b.remainingPaise - a.remainingPaise);

  const debtors = memberSummaries
    .filter((m) => m.balancePaise < 0)
    .map((m) => ({ member: m.member, remainingPaise: Math.abs(m.balancePaise) }))
    .sort((a, b) => b.remainingPaise - a.remainingPaise);

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferPaise = Math.min(debtor.remainingPaise, creditor.remainingPaise);

    if (transferPaise > 0) {
      settlements.push({
        id: `${debtor.member.id}->${creditor.member.id}`,
        from: debtor.member,
        to: creditor.member,
        amountPaise: transferPaise,
      });
    }

    debtor.remainingPaise -= transferPaise;
    creditor.remainingPaise -= transferPaise;

    if (debtor.remainingPaise === 0) i += 1;
    if (creditor.remainingPaise === 0) j += 1;
  }

  return settlements;
}
