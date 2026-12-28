import mongoose from 'mongoose';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { assertValidObjectId } from '../middleware/groupMiddleware.js';
import { Expense } from '../models/Expense.js';
import {
  buildEqualParticipantShares,
  calculateGroupFinancialSummary,
  calculateGroupSettlements,
  MAX_EXPENSE_PAISE,
  parseRupeesToPaise,
} from '../utils/calculations.js';
import { isOwnerRole } from '../utils/security.js';

function getActiveMemberIdSet(group) {
  return new Set(
    (group.members || [])
      .filter((m) => m.status === 'active')
      .map((m) => String(m.user && m.user._id ? m.user._id : m.user))
  );
}

function parseExpenseDate(rawDate, { required = false } = {}) {
  if (rawDate === undefined || rawDate === null || rawDate === '') {
    if (required) {
      throw new AppError('Expense date is required.', 400);
    }
    return undefined;
  }

  if (typeof rawDate !== 'string' && !(rawDate instanceof Date)) {
    throw new AppError('Invalid expense date.', 400);
  }

  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Invalid expense date.', 400);
  }
  return parsed;
}

function resolveParticipants(rawParticipants, amountPaise, activeMemberIds) {
  if (!Array.isArray(rawParticipants) || rawParticipants.length === 0) {
    throw new AppError('At least one participant is required.', 400);
  }

  const isCustomShareObjects = rawParticipants.every(
    (item) => item && typeof item === 'object' && !Array.isArray(item)
  );
  const isUserIdStrings = rawParticipants.every((item) => typeof item === 'string');

  if (!isCustomShareObjects && !isUserIdStrings) {
    throw new AppError(
      'participants must be an array of user IDs or { user, sharePaise } objects.',
      400
    );
  }

  if (isUserIdStrings) {
    const seen = new Set();
    for (const id of rawParticipants) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new AppError('Invalid participant user ID.', 400);
      }
      if (!activeMemberIds.has(id)) {
        throw new AppError('All participants must be active members of the group.', 400);
      }
      if (seen.has(id)) {
        throw new AppError('Duplicate participants are not allowed.', 400);
      }
      seen.add(id);
    }
    return buildEqualParticipantShares(amountPaise, rawParticipants);
  }

  // Custom shares: [{ user, sharePaise }]
  const seen = new Set();
  const normalized = [];
  let sumPaise = 0;

  for (const entry of rawParticipants) {
    const userId = String(entry.user || '');
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new AppError('Invalid participant user ID.', 400);
    }
    if (!activeMemberIds.has(userId)) {
      throw new AppError('All participants must be active members of the group.', 400);
    }
    if (seen.has(userId)) {
      throw new AppError('Duplicate participants are not allowed.', 400);
    }
    seen.add(userId);

    const share = entry.sharePaise;
    if (typeof share !== 'number' || !Number.isInteger(share) || share < 0) {
      throw new AppError(
        'Each custom participant sharePaise must be a non-negative integer.',
        400
      );
    }

    sumPaise += share;
    normalized.push({ user: userId, sharePaise: share });
  }

  if (sumPaise !== amountPaise) {
    throw new AppError(
      `Sum of participant shares (${sumPaise} paise) must equal expense amount (${amountPaise} paise).`,
      400
    );
  }

  return normalized;
}

function serializePopulatedUser(userDoc) {
  if (!userDoc) return null;
  if (typeof userDoc === 'object' && userDoc._id) {
    return {
      id: String(userDoc._id),
      name: userDoc.name,
      email: userDoc.email,
    };
  }
  return { id: String(userDoc) };
}

function serializeExpense(doc) {
  return {
    id: String(doc._id),
    groupId: String(doc.groupId),
    description: doc.description,
    amountPaise: doc.amountPaise,
    amountRupees: Number((doc.amountPaise / 100).toFixed(2)),
    paidBy: serializePopulatedUser(doc.paidBy),
    participants: (doc.participants || []).map((p) => ({
      user: serializePopulatedUser(p.user),
      sharePaise: p.sharePaise,
    })),
    date: doc.date,
    createdBy: serializePopulatedUser(doc.createdBy),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function canModifyExpense(expense, req) {
  const isCreator =
    String(expense.createdBy?._id || expense.createdBy) === String(req.user._id);
  const isGroupOwner =
    isOwnerRole(req.groupMembership?.role) && req.groupMembership?.status === 'active';
  return isCreator || isGroupOwner;
}

// POST /api/groups/:groupId/expenses
export const createGroupExpense = asyncHandler(async (req, res) => {
  const { description, amount, paidBy, participants, date } = req.body || {};

  const trimmedDescription = typeof description === 'string' ? description.trim() : '';
  if (!trimmedDescription || trimmedDescription.length > 200) {
    throw new AppError(
      'Expense description is required and must be at most 200 characters.',
      400
    );
  }

  const amountPaise = parseRupeesToPaise(amount);
  if (amountPaise === null) {
    throw new AppError(
      `Amount must be a valid positive number (up to 2 decimal places, max ${MAX_EXPENSE_PAISE / 100} INR).`,
      400
    );
  }

  const activeMemberIds = getActiveMemberIdSet(req.group);
  const payerId = String(paidBy || '');
  if (!mongoose.Types.ObjectId.isValid(payerId)) {
    throw new AppError('paidBy must be a valid user ID.', 400);
  }
  if (!activeMemberIds.has(payerId)) {
    throw new AppError('paidBy must be an active member of this group.', 400);
  }

  const resolvedParticipants = resolveParticipants(
    participants,
    amountPaise,
    activeMemberIds
  );
  const parsedDate = parseExpenseDate(date) || new Date();

  const expense = await Expense.create({
    groupId: req.group._id,
    description: trimmedDescription,
    amountPaise,
    paidBy: payerId,
    participants: resolvedParticipants,
    date: parsedDate,
    createdBy: req.user._id,
  });

  await expense.populate([
    { path: 'paidBy', select: '_id name email' },
    { path: 'createdBy', select: '_id name email' },
    { path: 'participants.user', select: '_id name email' },
  ]);

  res.status(201).json({
    success: true,
    expense: serializeExpense(expense),
  });
});

// GET /api/groups/:groupId/expenses
export const getGroupExpenses = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = { groupId: req.group._id };

  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .sort({ date: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('paidBy', '_id name email')
      .populate('createdBy', '_id name email')
      .populate('participants.user', '_id name email'),
    Expense.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    expenses: expenses.map(serializeExpense),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/groups/:groupId/expenses/:expenseId
export const getGroupExpenseById = asyncHandler(async (req, res) => {
  const { expenseId } = req.params;
  assertValidObjectId(expenseId, 'expense ID');

  const expense = await Expense.findOne({
    _id: expenseId,
    groupId: req.group._id,
  })
    .populate('paidBy', '_id name email')
    .populate('createdBy', '_id name email')
    .populate('participants.user', '_id name email');

  if (!expense) {
    throw new AppError('Expense not found.', 404);
  }

  res.status(200).json({
    success: true,
    expense: serializeExpense(expense),
  });
});

// PUT /api/groups/:groupId/expenses/:expenseId
export const updateGroupExpense = asyncHandler(async (req, res) => {
  const { expenseId } = req.params;
  assertValidObjectId(expenseId, 'expense ID');

  const expense = await Expense.findOne({
    _id: expenseId,
    groupId: req.group._id,
  });

  if (!expense) {
    throw new AppError('Expense not found.', 404);
  }

  if (!canModifyExpense(expense, req)) {
    throw new AppError(
      'Only the expense creator or the Group Owner can edit this expense.',
      403
    );
  }

  const { description, amount, paidBy, participants, date } = req.body || {};
  const activeMemberIds = getActiveMemberIdSet(req.group);

  if (description !== undefined) {
    const trimmed = typeof description === 'string' ? description.trim() : '';
    if (!trimmed || trimmed.length > 200) {
      throw new AppError(
        'Expense description cannot be empty and must be at most 200 characters.',
        400
      );
    }
    expense.description = trimmed;
  }

  let nextAmountPaise = expense.amountPaise;
  const amountChanged = amount !== undefined;
  if (amountChanged) {
    const parsed = parseRupeesToPaise(amount);
    if (parsed === null) {
      throw new AppError(
        `Amount must be a valid positive number (up to 2 decimal places, max ${MAX_EXPENSE_PAISE / 100} INR).`,
        400
      );
    }
    nextAmountPaise = parsed;
    expense.amountPaise = parsed;
  }

  if (paidBy !== undefined) {
    const payerId = String(paidBy || '');
    if (!mongoose.Types.ObjectId.isValid(payerId)) {
      throw new AppError('paidBy must be a valid user ID.', 400);
    }
    if (!activeMemberIds.has(payerId)) {
      throw new AppError('paidBy must be an active member of this group.', 400);
    }
    expense.paidBy = payerId;
  }

  if (participants !== undefined) {
    expense.participants = resolveParticipants(
      participants,
      nextAmountPaise,
      activeMemberIds
    );
  } else if (amountChanged) {
    const existingIds = (expense.participants || []).map((p) => String(p.user));
    expense.participants = buildEqualParticipantShares(nextAmountPaise, existingIds);
  }

  if (date !== undefined) {
    expense.date = parseExpenseDate(date, { required: true });
  }

  await expense.save();

  await expense.populate([
    { path: 'paidBy', select: '_id name email' },
    { path: 'createdBy', select: '_id name email' },
    { path: 'participants.user', select: '_id name email' },
  ]);

  res.status(200).json({
    success: true,
    expense: serializeExpense(expense),
  });
});

// DELETE /api/groups/:groupId/expenses/:expenseId
export const deleteGroupExpense = asyncHandler(async (req, res) => {
  const { expenseId } = req.params;
  assertValidObjectId(expenseId, 'expense ID');

  const expense = await Expense.findOne({
    _id: expenseId,
    groupId: req.group._id,
  });

  if (!expense) {
    throw new AppError('Expense not found.', 404);
  }

  if (!canModifyExpense(expense, req)) {
    throw new AppError(
      'Only the expense creator or the Group Owner can delete this expense.',
      403
    );
  }

  await expense.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Expense deleted successfully.',
  });
});

// GET /api/groups/:groupId/summary
export const getGroupSummary = asyncHandler(async (req, res) => {
  await req.group.populate('members.user', '_id name email');
  const activeMembers = (req.group.members || []).filter((m) => m.status === 'active');

  const expenses = await Expense.find({ groupId: req.group._id })
    .select('amountPaise paidBy participants')
    .populate('paidBy', '_id name')
    .populate('participants.user', '_id name');

  const summary = calculateGroupFinancialSummary(activeMembers, expenses);

  res.status(200).json({
    success: true,
    summary: {
      groupId: String(req.group._id),
      ...summary,
    },
  });
});

// GET /api/groups/:groupId/settlements
export const getGroupSettlements = asyncHandler(async (req, res) => {
  await req.group.populate('members.user', '_id name email upiId upiQrDataUrl');
  const activeMembers = (req.group.members || []).filter((m) => m.status === 'active');

  const expenses = await Expense.find({ groupId: req.group._id })
    .select('amountPaise paidBy participants')
    .populate('paidBy', '_id name upiId upiQrDataUrl')
    .populate('participants.user', '_id name upiId upiQrDataUrl');

  const summary = calculateGroupFinancialSummary(activeMembers, expenses);
  const { settlements, totalSettledPaise } = calculateGroupSettlements(summary.members);
  const equalSharePaise =
    summary.memberCount > 0
      ? Math.round(summary.totalSpentPaise / summary.memberCount)
      : 0;

  // Build payment details map for recipients (active + former members with historical expenses)
  const paymentDirectory = {};
  const recordPaymentInfo = (userDoc) => {
    if (!userDoc || typeof userDoc !== 'object' || !userDoc._id) return;
    const id = String(userDoc._id);
    if (!paymentDirectory[id]) {
      paymentDirectory[id] = {
        upiId: userDoc.upiId || null,
        upiQrDataUrl: userDoc.upiQrDataUrl || null,
      };
    }
  };
  for (const member of activeMembers) {
    recordPaymentInfo(member.user);
  }
  for (const expense of expenses) {
    recordPaymentInfo(expense.paidBy);
    for (const p of expense.participants || []) {
      recordPaymentInfo(p.user);
    }
  }

  const recipientPayments = {};
  for (const s of settlements) {
    const toId = s.to?.userId;
    if (toId && !recipientPayments[toId]) {
      recipientPayments[toId] = paymentDirectory[toId] || {
        upiId: null,
        upiQrDataUrl: null,
      };
    }
  }

  res.status(200).json({
    success: true,
    summary: {
      groupId: String(req.group._id),
      ...summary,
      equalSharePaise,
    },
    settlements,
    totalSettledPaise,
    recipientPayments,
  });
});
