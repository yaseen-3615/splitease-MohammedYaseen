import mongoose from 'mongoose';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { assertValidObjectId } from '../middleware/groupMiddleware.js';
import { Expense } from '../models/Expense.js';
import {
  generateSecureInviteCode,
  Group,
  MAX_GROUP_MEMBERS,
  MIN_READY_MEMBERS,
} from '../models/Group.js';

function serializeMember(membership) {
  const populated =
    membership.user && typeof membership.user === 'object' && membership.user.email;

  return {
    user: populated
      ? {
          id: String(membership.user._id),
          name: membership.user.name,
          email: membership.user.email,
        }
      : {
          id: String(membership.user),
        },
    role: membership.role,
    status: membership.status,
    joinedAt: membership.joinedAt,
  };
}

function serializeGroup(groupDoc, viewerUserId) {
  const members = Array.isArray(groupDoc.members) ? groupDoc.members : [];
  const viewerMembership = members.find((m) => {
    const uid =
      m.user && typeof m.user === 'object' && m.user._id ? m.user._id : m.user;
    return String(uid) === String(viewerUserId);
  });

  const myRole = viewerMembership?.role || null;
  const activeCount = members.filter((m) => m.status === 'active').length;

  const result = {
    id: String(groupDoc._id),
    name: groupDoc.name,
    createdBy: String(groupDoc.createdBy),
    members: members.map(serializeMember),
    myRole,
    isReadyForExpenses: activeCount >= MIN_READY_MEMBERS,
    createdAt: groupDoc.createdAt,
    updatedAt: groupDoc.updatedAt,
  };

  if (myRole === 'admin' && viewerMembership?.status === 'active') {
    result.inviteCode = groupDoc.inviteCode;
  }

  return result;
}

// POST /api/groups
export const createGroup = asyncHandler(async (req, res) => {
  const rawName = req.body?.name;
  const trimmedName = typeof rawName === 'string' ? rawName.trim() : '';

  if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 60) {
    throw new AppError(
      'Group name is required and must be between 2 and 60 characters.',
      400
    );
  }

  const group = await Group.create({
    name: trimmedName,
    createdBy: req.user._id,
    members: [
      {
        user: req.user._id,
        role: 'admin',
        status: 'active',
        joinedAt: new Date(),
      },
    ],
    inviteCode: generateSecureInviteCode(),
  });

  await group.populate('members.user', '_id name email');

  res.status(201).json({
    success: true,
    group: serializeGroup(group, req.user._id),
  });
});

// GET /api/groups
export const getMyGroups = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = {
    members: {
      $elemMatch: {
        user: req.user._id,
        status: 'active',
      },
    },
  };

  const [groups, total] = await Promise.all([
    Group.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('members.user', '_id name email'),
    Group.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    groups: groups.map((g) => serializeGroup(g, req.user._id)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

// GET /api/groups/:groupId
export const getGroupDetails = asyncHandler(async (req, res) => {
  await req.group.populate('members.user', '_id name email');

  res.status(200).json({
    success: true,
    group: serializeGroup(req.group, req.user._id),
  });
});

// POST /api/groups/join
export const joinGroupByInvite = asyncHandler(async (req, res) => {
  const rawCode = req.body?.inviteCode;
  const trimmedCode = typeof rawCode === 'string' ? rawCode.trim() : '';

  if (!trimmedCode) {
    throw new AppError('Invitation code is required.', 400);
  }

  // Atomic conditional update prevents concurrent capacity overflow & duplicates
  const updatedGroup = await Group.findOneAndUpdate(
    {
      inviteCode: trimmedCode,
      'members.user': { $ne: req.user._id },
      [`members.${MAX_GROUP_MEMBERS - 1}`]: { $exists: false },
    },
    {
      $push: {
        members: {
          user: req.user._id,
          role: 'member',
          status: 'active',
          joinedAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' }
  ).populate('members.user', '_id name email');

  if (!updatedGroup) {
    const existing = await Group.findOne({ inviteCode: trimmedCode }).select('members');
    if (!existing) {
      throw new AppError('Invalid or expired invitation code.', 404);
    }

    const alreadyMember = existing.members.some(
      (m) => String(m.user) === String(req.user._id)
    );
    if (alreadyMember) {
      throw new AppError('You are already a member of this group.', 409);
    }

    if (existing.members.length >= MAX_GROUP_MEMBERS) {
      throw new AppError(
        `Group has reached its maximum capacity of ${MAX_GROUP_MEMBERS} members.`,
        409
      );
    }

    throw new AppError('Unable to join group due to a concurrent update. Please retry.', 409);
  }

  res.status(200).json({
    success: true,
    group: serializeGroup(updatedGroup, req.user._id),
  });
});

async function atomicRemoveMember(groupId, targetUserId, isTargetAdmin) {
  const targetObjectId = new mongoose.Types.ObjectId(targetUserId);

  if (!isTargetAdmin) {
    return Group.findOneAndUpdate(
      {
        _id: groupId,
        'members.user': targetObjectId,
      },
      {
        $pull: { members: { user: targetObjectId } },
      },
      { returnDocument: 'after' }
    );
  }

  // Require at least 2 active admins before atomically removing an admin
  return Group.findOneAndUpdate(
    {
      _id: groupId,
      members: {
        $elemMatch: {
          user: targetObjectId,
          role: 'admin',
          status: 'active',
        },
      },
      $expr: {
        $gt: [
          {
            $size: {
              $filter: {
                input: '$members',
                as: 'm',
                cond: {
                  $and: [
                    { $eq: ['$$m.role', 'admin'] },
                    { $eq: ['$$m.status', 'active'] },
                  ],
                },
              },
            },
          },
          1,
        ],
      },
    },
    {
      $pull: { members: { user: targetObjectId } },
    },
    { returnDocument: 'after' }
  );
}

// DELETE /api/groups/:groupId/members/:userId
export const removeGroupMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  assertValidObjectId(userId, 'user ID');

  if (String(req.group.createdBy) === String(userId)) {
    throw new AppError(
      'Group creator cannot be removed without transferring ownership.',
      400
    );
  }

  const targetMembership = req.group.members.find(
    (m) => String(m.user) === String(userId)
  );
  if (!targetMembership) {
    throw new AppError('Member not found in this group.', 404);
  }

  const isTargetAdmin =
    targetMembership.role === 'admin' && targetMembership.status === 'active';

  const updated = await atomicRemoveMember(req.group._id, userId, isTargetAdmin);
  if (!updated) {
    if (isTargetAdmin) {
      throw new AppError('Cannot remove the last active administrator.', 400);
    }
    throw new AppError('Member not found in this group.', 404);
  }

  await updated.populate('members.user', '_id name email');

  res.status(200).json({
    success: true,
    message: 'Member removed from group.',
    group: serializeGroup(updated, req.user._id),
  });
});

// POST /api/groups/:groupId/leave
export const leaveGroup = asyncHandler(async (req, res) => {
  if (String(req.group.createdBy) === String(req.user._id)) {
    throw new AppError(
      'Group creator cannot leave without transferring ownership.',
      400
    );
  }

  const isLeavingAdmin =
    req.groupMembership.role === 'admin' && req.groupMembership.status === 'active';

  const updated = await atomicRemoveMember(
    req.group._id,
    req.user._id,
    isLeavingAdmin
  );
  if (!updated) {
    if (isLeavingAdmin) {
      throw new AppError('Last active administrator cannot leave the group.', 400);
    }
    throw new AppError('Group not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: 'You have left the group.',
  });
});

// POST /api/groups/:groupId/invite-code/regenerate
export const regenerateInviteCode = asyncHandler(async (req, res) => {
  const nextCode = generateSecureInviteCode();

  const updated = await Group.findByIdAndUpdate(
    req.group._id,
    { inviteCode: nextCode },
    { returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError('Group not found.', 404);
  }

  res.status(200).json({
    success: true,
    inviteCode: updated.inviteCode,
  });
});

// PUT /api/groups/:groupId
export const updateGroup = asyncHandler(async (req, res) => {
  const rawName = req.body?.name;
  const trimmedName = typeof rawName === 'string' ? rawName.trim() : '';

  if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 60) {
    throw new AppError(
      'Group name is required and must be between 2 and 60 characters.',
      400
    );
  }

  const updated = await Group.findByIdAndUpdate(
    req.group._id,
    { name: trimmedName },
    { returnDocument: 'after', runValidators: true }
  ).populate('members.user', '_id name email');

  if (!updated) {
    throw new AppError('Group not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Group updated successfully.',
    group: serializeGroup(updated, req.user._id),
  });
});

// DELETE /api/groups/:groupId
export const deleteGroup = asyncHandler(async (req, res) => {
  const groupId = req.group._id;
  await Expense.deleteMany({ groupId });
  const deleted = await Group.deleteOne({ _id: groupId });

  if (!deleted.deletedCount) {
    throw new AppError('Group not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Group and its expenses deleted successfully.',
  });
});
