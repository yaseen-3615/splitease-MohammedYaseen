/**
 * Centralized server-side integer-paise calculation & settlement engine.
 * Mirrors src/utils/calculations.js so backend and frontend always agree.
 */

export const MIN_GROUP_MEMBERS = 2;
export const MAX_EXPENSE_PAISE = 1_000_000_000; // ₹1,00,00,000 (10 million INR)

/**
 * Strictly parses a rupee amount (e.g. 125.50 or "125.50") into integer paise
 * without floating-point multiplication.
 * Rejects scientific notation, >2 decimals, <= 0, NaN, Infinity, and values > MAX_EXPENSE_PAISE.
 */
export function parseRupeesToPaise(rawAmount) {
  if (rawAmount === undefined || rawAmount === null || rawAmount === '') {
    return null;
  }
  if (typeof rawAmount === 'boolean' || typeof rawAmount === 'object') {
    return null;
  }
  if (typeof rawAmount === 'number') {
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return null;
    }
  }

  const str = String(rawAmount).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(str)) {
    return null;
  }

  const [wholePart, fracPart = ''] = str.split('.');
  const wholePaise = Number(wholePart) * 100;
  const fracPaise = Number(fracPart.padEnd(2, '0'));
  const totalPaise = wholePaise + fracPaise;

  if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0 || totalPaise > MAX_EXPENSE_PAISE) {
    return null;
  }

  return totalPaise;
}

/**
 * Deterministically distributes amountPaise across participantIds sorted lexicographically.
 * Reuses allocateEqualSharePaise so remainder distribution matches across client and server.
 */
export function buildEqualParticipantShares(amountPaise, participantIds = []) {
  const sortedIds = [...participantIds].map(String).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const { sharesByIndex } = allocateEqualSharePaise(amountPaise, sortedIds.length);
  return sortedIds.map((userId, idx) => ({
    user: userId,
    sharePaise: sharesByIndex[idx],
  }));
}

/**
 * Computes group-scoped financial summary for active group members and any former
 * members with historical expense transactions, using integer paise.
 */
export function calculateGroupFinancialSummary(activeMembers = [], expenses = []) {
  const paidByUser = new Map();
  const shareByUser = new Map();
  const nameByUser = new Map();
  const statusByUser = new Map();

  for (const m of activeMembers) {
    const userObj = m.user && typeof m.user === 'object' && m.user._id ? m.user : null;
    const uid = String(userObj ? userObj._id : m.user);
    paidByUser.set(uid, 0);
    shareByUser.set(uid, 0);
    nameByUser.set(uid, userObj?.name || 'Member');
    statusByUser.set(uid, 'active');
  }

  function ensureParticipantRecord(userRef) {
    const userObj = userRef && typeof userRef === 'object' && userRef._id ? userRef : null;
    const uid = String(userObj ? userObj._id : userRef);
    if (!paidByUser.has(uid)) {
      paidByUser.set(uid, 0);
      shareByUser.set(uid, 0);
      nameByUser.set(uid, userObj?.name || 'Former Member');
      statusByUser.set(uid, 'former');
    }
    return uid;
  }

  let totalSpentPaise = 0;

  for (const expense of expenses) {
    const amountPaise = Number(expense.amountPaise) || 0;
    totalSpentPaise += amountPaise;

    const payerId = ensureParticipantRecord(expense.paidBy);
    paidByUser.set(payerId, paidByUser.get(payerId) + amountPaise);

    for (const p of expense.participants || []) {
      const pid = ensureParticipantRecord(p.user);
      shareByUser.set(pid, shareByUser.get(pid) + (Number(p.sharePaise) || 0));
    }
  }

  const members = Array.from(paidByUser.keys()).map((userId) => {
    const paidPaise = paidByUser.get(userId) || 0;
    const sharePaise = shareByUser.get(userId) || 0;
    return {
      userId,
      name: nameByUser.get(userId) || 'Member',
      status: statusByUser.get(userId) || 'active',
      paidPaise,
      sharePaise,
      balancePaise: paidPaise - sharePaise,
    };
  });

  const balanceSum = members.reduce((sum, m) => sum + m.balancePaise, 0);
  if (balanceSum !== 0) {
    throw new Error(`Financial integrity error: group balance sum is ${balanceSum} paise.`);
  }

  return {
    totalSpentPaise,
    memberCount: activeMembers.length,
    expenseCount: expenses.length,
    members,
  };
}

/**
 * Computes minimum-transfer settlements from group summary members, reusing calculateSettlements.
 */
export function calculateGroupSettlements(summaryMembers = []) {
  const adapted = summaryMembers.map((m) => ({
    member: { id: m.userId, name: m.name },
    balancePaise: m.balancePaise,
  }));

  const rawSettlements = calculateSettlements(adapted);
  const settlements = rawSettlements.map((s) => ({
    from: { userId: s.from.id, name: s.from.name },
    to: { userId: s.to.id, name: s.to.name },
    amountPaise: s.amountPaise,
  }));

  const totalSettledPaise = settlements.reduce((sum, s) => sum + s.amountPaise, 0);
  return { settlements, totalSettledPaise };
}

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
    .sort((a, b) =>
      b.remainingPaise !== a.remainingPaise
        ? b.remainingPaise - a.remainingPaise
        : String(a.member.id).localeCompare(String(b.member.id))
    );

  const debtors = memberSummaries
    .filter((m) => m.balancePaise < 0)
    .map((m) => ({ member: m.member, remainingPaise: Math.abs(m.balancePaise) }))
    .sort((a, b) =>
      b.remainingPaise !== a.remainingPaise
        ? b.remainingPaise - a.remainingPaise
        : String(a.member.id).localeCompare(String(b.member.id))
    );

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
