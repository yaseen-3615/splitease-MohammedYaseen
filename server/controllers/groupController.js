import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { Expense } from '../models/Expense.js';
import { Group } from '../models/Group.js';
import {
  calculateExpenseSummary,
  calculateSettlements,
  MIN_GROUP_MEMBERS,
} from '../utils/calculations.js';

export function isGroupMember(group, userId) {
  const uid = String(userId);
  if (String(group.createdBy) === uid) return true;
  return group.members.some((m) => m.userId && String(m.userId) === uid);
}

function normalizeMemberNames(memberNames, creatorUser) {
  if (!Array.isArray(memberNames)) {
    throw new AppError('memberNames must be an array.', 400);
  }

  const trimmed = memberNames.map((n) => String(n || '').trim()).filter(Boolean);
  if (trimmed.length < MIN_GROUP_MEMBERS) {
    throw new AppError(
      `A group must have at least ${MIN_GROUP_MEMBERS} members.`,
      400
    );
  }

  const seen = new Set();
  for (const name of trimmed) {
    const key = name.toLowerCase();
    if (seen.has(key)) {
      throw new AppError(`Duplicate member name "${name}" is not allowed.`, 400);
    }
    seen.add(key);
  }

  return trimmed.map((name, index) => ({
    userId: index === 0 ? creatorUser._id : null,
    name,
    colorIndex: index,
  }));
}

export const createGroup = asyncHandler(async (req, res) => {
  const { name, memberNames } = req.body || {};
  const members = normalizeMemberNames(memberNames, req.user);

  const group = await Group.create({
    name: String(name || '').trim() || 'Our Shared Home',
    createdBy: req.user._id,
    members,
  });

  res.status(201).json({
    success: true,
    group: group.toJSON(),
  });
});

export const getGroups = asyncHandler(async (req, res) => {
  const groups = await Group.find({
    $or: [{ createdBy: req.user._id }, { 'members.userId': req.user._id }],
  }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    groups: groups.map((g) => g.toJSON()),
  });
});

export const getGroupById = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) {
    throw new AppError('Group not found.', 404);
  }

  if (!isGroupMember(group, req.user._id)) {
    throw new AppError('You do not have access to this group.', 403);
  }

  const expenses = await Expense.find({ groupId: group._id }).sort({ createdAt: -1 });
  const groupJson = group.toJSON();
  const expenseJson = expenses.map((e) => e.toJSON());

  const summary = calculateExpenseSummary(groupJson.members, expenseJson);
  const settlements = calculateSettlements(summary.memberSummaries);

  res.status(200).json({
    success: true,
    group: groupJson,
    expenses: expenseJson,
    summary,
    settlements,
  });
});

export const updateGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) {
    throw new AppError('Group not found.', 404);
  }

  if (!isGroupMember(group, req.user._id)) {
    throw new AppError('You do not have access to modify this group.', 403);
  }

  const { name } = req.body || {};
  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (!trimmed) {
      throw new AppError('Group name cannot be empty.', 400);
    }
    group.name = trimmed;
  }

  await group.save();

  res.status(200).json({
    success: true,
    group: group.toJSON(),
  });
});

export const joinGroup = asyncHandler(async (req, res) => {
  const { inviteCode } = req.body || {};
  const normalizedCode = String(inviteCode || '').trim().toUpperCase();
  if (!normalizedCode) {
    throw new AppError('Group invitation code is required.', 400);
  }

  const group = req.params.id
    ? await Group.findById(req.params.id)
    : await Group.findOne({ inviteCode: normalizedCode });

  if (!group) {
    throw new AppError('Group not found.', 404);
  }

  if (normalizedCode !== group.inviteCode) {
    throw new AppError('Invalid group invitation code.', 403);
  }

  if (isGroupMember(group, req.user._id)) {
    return res.status(200).json({
      success: true,
      group: group.toJSON(),
      message: 'You are already a member of this group.',
    });
  }

  const duplicateName = group.members.some(
    (m) => m.name.toLowerCase() === req.user.name.toLowerCase()
  );
  const memberName = duplicateName
    ? `${req.user.name} (${group.members.length + 1})`
    : req.user.name;

  group.members.push({
    userId: req.user._id,
    name: memberName,
    colorIndex: group.members.length,
  });

  await group.save();

  res.status(200).json({
    success: true,
    group: group.toJSON(),
  });
});

export const deleteGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) {
    throw new AppError('Group not found.', 404);
  }

  if (String(group.createdBy) !== String(req.user._id)) {
    throw new AppError('Only the group creator can delete this group.', 403);
  }

  await Expense.deleteMany({ groupId: group._id });
  await group.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Group and all associated expenses deleted.',
  });
});
