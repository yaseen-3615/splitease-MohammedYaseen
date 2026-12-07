/**
 * Centralized currency, formatting, and calculation utilities for SplitEasy.
 *
 * Financial Accuracy Rule:
 * All monetary amounts are stored and calculated internally in integer minor
 * units (paise, where ₹1 = 100 paise) to prevent floating-point drift.
 */

export const MIN_GROUP_MEMBERS = 2;

const AVATAR_PALETTES = [
  { bg: 'bg-orange-100/90', text: 'text-orange-700', ring: 'ring-orange-200/80' },
  { bg: 'bg-teal-100/90', text: 'text-teal-700', ring: 'ring-teal-200/80' },
  { bg: 'bg-amber-100/90', text: 'text-amber-800', ring: 'ring-amber-200/80' },
  { bg: 'bg-rose-100/90', text: 'text-rose-700', ring: 'ring-rose-200/80' },
  { bg: 'bg-emerald-100/90', text: 'text-emerald-700', ring: 'ring-emerald-200/80' },
  { bg: 'bg-stone-200/90', text: 'text-stone-700', ring: 'ring-stone-300/80' },
];

/**
 * Generates a unique identifier for members and expenses.
 */
export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Converts a user-entered INR amount (string or number) into integer paise.
 * Returns null if the input is not a valid positive number.
 */
export function rupeesToPaise(input) {
  if (input === null || input === undefined) return null;
  const trimmed = String(input).trim();
  if (!trimmed || !/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return Math.round(parsed * 100);
}

/**
 * Formats integer paise into an Indian Rupee string (e.g. ₹1,800 or ₹1,800.50).
 */
export function formatINR(paise) {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const rupees = safePaise / 100;
  const hasFraction = safePaise % 100 !== 0;

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(rupees);
}

/**
 * Formats a signed integer paise balance (e.g. +₹300, -₹300, ₹0).
 */
export function formatSignedINR(paise) {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  if (safePaise > 0) {
    return `+${formatINR(safePaise)}`;
  }
  if (safePaise < 0) {
    return `-${formatINR(Math.abs(safePaise))}`;
  }
  return formatINR(0);
}

/**
 * Sums all recorded expenses in integer paise.
 */
export function calculateTotalSpentPaise(expenses = []) {
  return expenses.reduce((sum, expense) => sum + (Number(expense.amountPaise) || 0), 0);
}

/**
 * Deterministically splits totalPaise among memberCount members in integer paise
 * so the sum of allocated shares equals totalPaise exactly.
 */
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

/**
 * Computes household totals, per-expense participant shares, individual contributions,
 * and net balances. All arithmetic is performed in integer paise.
 *
 * When an expense specifies `participants` (non-empty array of member IDs),
 * its amount is divided deterministically among those participants.
 * Otherwise, it defaults to all group members (equal-split).
 */
export function calculateExpenseSummary(members = [], expenses = []) {
  const memberCount = members.length;
  const expenseCount = expenses.length;
  const totalSpentPaise = calculateTotalSpentPaise(expenses);

  const validMemberIds = new Set(members.map((m) => m.id));
  const paidByMemberId = new Map();
  const shareByMemberId = new Map();

  for (const member of members) {
    paidByMemberId.set(member.id, 0);
    shareByMemberId.set(member.id, 0);
  }

  let hasCustomSplit = false;
  let hasUnevenRemainder = false;

  for (const expense of expenses) {
    const amountPaise = Math.max(0, Math.round(Number(expense.amountPaise) || 0));

    if (paidByMemberId.has(expense.paidBy)) {
      paidByMemberId.set(expense.paidBy, paidByMemberId.get(expense.paidBy) + amountPaise);
    }

    const rawParticipants = Array.isArray(expense.participants)
      ? expense.participants.filter((id) => validMemberIds.has(id))
      : [];

    // Deduplicate while preserving member order
    const uniqueParticipantSet = new Set(rawParticipants);
    const activeParticipants =
      uniqueParticipantSet.size > 0
        ? members.filter((m) => uniqueParticipantSet.has(m.id))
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
      shareByMemberId.set(
        participant.id,
        shareByMemberId.get(participant.id) + sharesByIndex[idx]
      );
    });
  }

  const memberSummaries = members.map((member) => {
    const paidPaise = paidByMemberId.get(member.id) || 0;
    const sharePaise = shareByMemberId.get(member.id) || 0;
    const balancePaise = paidPaise - sharePaise;

    return {
      member,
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

/**
 * Calculates the minimum practical set of settlement transactions between
 * original debtors (balancePaise < 0) and creditors (balancePaise > 0)
 * using integer paise arithmetic.
 *
 * Settled members (balancePaise === 0) are never included.
 */
export function calculateSettlements(memberSummaries = []) {
  if (!memberSummaries.length) return [];

  const totalNetPaise = memberSummaries.reduce((sum, m) => sum + m.balancePaise, 0);
  if (totalNetPaise !== 0) {
    throw new Error(`Invalid balance state: sum of balances is ${totalNetPaise} paise, expected 0.`);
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

/**
 * Extracts up to 2 uppercase initials from a person's name.
 */
export function getInitials(name) {
  const cleaned = String(name || '').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Returns a deterministic Tailwind color palette for a member avatar.
 */
export function getAvatarPalette(index) {
  const safeIndex = Math.abs(Number(index) || 0) % AVATAR_PALETTES.length;
  return AVATAR_PALETTES[safeIndex];
}

/**
 * Formats an ISO date string into a readable relative/short date for expense entries.
 */
export function formatExpenseDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timePart = date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (isSameDay) {
    return `Today, ${timePart}`;
  }

  const datePart = date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });

  return `${datePart}, ${timePart}`;
}
