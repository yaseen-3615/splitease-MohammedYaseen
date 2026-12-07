import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { Expense } from '../models/Expense.js';
import { Group } from '../models/Group.js';
import { calculateExpenseSummary, calculateSettlements } from '../utils/calculations.js';
import { isGroupMember } from './groupController.js';

function parseAmountPaise(body) {
  if (body.amountPaise !== undefined) {
    const val = Number(body.amountPaise);
    if (!Number.isInteger(val) || val <= 0) {
      throw new AppError('amountPaise must be a positive integer.', 400);
    }
    return val;
  }

  if (body.amount !== undefined) {
    const num = Number(body.amount);
    if (!Number.isFinite(num) || num <= 0) {
      throw new AppError('Amount must be a valid number greater than zero.', 400);
    }
    return Math.round(num * 100);
  }

  throw new AppError('Expense amount is required.', 400);
}

async function computeGroupMetrics(group) {
  const expenses = await Expense.find({ groupId: group._id }).sort({ createdAt: -1 });
  const groupJson = group.toJSON();
  const expenseJson = expenses.map((e) => e.toJSON());
  const summary = calculateExpenseSummary(groupJson.members, expenseJson);
  const settlements = calculateSettlements(summary.memberSummaries);
  return { summary, settlements };
}

export const addExpense = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) {
    throw new AppError('Group not found.', 404);
  }
  if (!isGroupMember(group, req.user._id)) {
    throw new AppError('You do not have access to this group.', 403);
  }

  const { description, paidBy, participants } = req.body || {};
  const trimmedDesc = String(description || '').trim();
  if (!trimmedDesc) {
    throw new AppError('Expense description is required.', 400);
  }

  const amountPaise = parseAmountPaise(req.body || {});
  const validMemberIds = new Set(group.members.map((m) => String(m._id)));

  if (!paidBy || !validMemberIds.has(String(paidBy))) {
    throw new AppError('paidBy must reference a valid group member.', 400);
  }

  let resolvedParticipants = Array.from(validMemberIds);
  if (Array.isArray(participants) && participants.length > 0) {
    const unique = Array.from(new Set(participants.map(String)));
    const allValid = unique.every((id) => validMemberIds.has(id));
    if (!allValid) {
      throw new AppError('All participants must be members of the group.', 400);
    }
    resolvedParticipants = unique;
  }

  const expense = await Expense.create({
    groupId: group._id,
    description: trimmedDesc,
    amountPaise,
    paidBy: String(paidBy),
    participants: resolvedParticipants,
    createdBy: req.user._id,
  });

  const { summary, settlements } = await computeGroupMetrics(group);

  res.status(201).json({
    success: true,
    expense: expense.toJSON(),
    summary,
    settlements,
  });
});

export const getExpenses = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) {
    throw new AppError('Group not found.', 404);
  }
  if (!isGroupMember(group, req.user._id)) {
    throw new AppError('You do not have access to this group.', 403);
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [expenses, total] = await Promise.all([
    Expense.find({ groupId: group._id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Expense.countDocuments({ groupId: group._id }),
  ]);

  res.status(200).json({
    success: true,
    expenses: expenses.map((e) => e.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) {
    throw new AppError('Group not found.', 404);
  }
  if (!isGroupMember(group, req.user._id)) {
    throw new AppError('You do not have access to this group.', 403);
  }

  const expense = await Expense.findOne({
    _id: req.params.expenseId,
    groupId: group._id,
  });
  if (!expense) {
    throw new AppError('Expense not found.', 404);
  }

  const isAuthorized =
    String(expense.createdBy) === String(req.user._id) ||
    String(group.createdBy) === String(req.user._id);
  if (!isAuthorized) {
    throw new AppError('You are not authorized to modify this expense.', 403);
  }

  const { description, paidBy, participants } = req.body || {};
  const validMemberIds = new Set(group.members.map((m) => String(m._id)));

  if (description !== undefined) {
    const trimmed = String(description).trim();
    if (!trimmed) {
      throw new AppError('Expense description cannot be empty.', 400);
    }
    expense.description = trimmed;
  }

  if (req.body.amountPaise !== undefined || req.body.amount !== undefined) {
    expense.amountPaise = parseAmountPaise(req.body);
  }

  if (paidBy !== undefined) {
    if (!validMemberIds.has(String(paidBy))) {
      throw new AppError('paidBy must reference a valid group member.', 400);
    }
    expense.paidBy = String(paidBy);
  }

  if (participants !== undefined) {
    if (!Array.isArray(participants) || participants.length === 0) {
      throw new AppError('At least one participant is required.', 400);
    }
    const unique = Array.from(new Set(participants.map(String)));
    if (!unique.every((id) => validMemberIds.has(id))) {
      throw new AppError('All participants must be members of the group.', 400);
    }
    expense.participants = unique;
  }

  await expense.save();
  const { summary, settlements } = await computeGroupMetrics(group);

  res.status(200).json({
    success: true,
    expense: expense.toJSON(),
    summary,
    settlements,
  });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) {
    throw new AppError('Group not found.', 404);
  }
  if (!isGroupMember(group, req.user._id)) {
    throw new AppError('You do not have access to this group.', 403);
  }

  const expense = await Expense.findOne({
    _id: req.params.expenseId,
    groupId: group._id,
  });
  if (!expense) {
    throw new AppError('Expense not found.', 404);
  }

  const isAuthorized =
    String(expense.createdBy) === String(req.user._id) ||
    String(group.createdBy) === String(req.user._id);
  if (!isAuthorized) {
    throw new AppError('You are not authorized to delete this expense.', 403);
  }

  await expense.deleteOne();
  const { summary, settlements } = await computeGroupMetrics(group);

  res.status(200).json({
    success: true,
    message: 'Expense deleted.',
    summary,
    settlements,
  });
});
