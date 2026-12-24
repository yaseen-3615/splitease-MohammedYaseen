import mongoose from 'mongoose';
import { Group } from '../models/Group.js';
import { isOwnerRole } from '../utils/security.js';
import { AppError, asyncHandler } from './errorMiddleware.js';

export function assertValidObjectId(value, label = 'identifier') {
  if (!value || !mongoose.Types.ObjectId.isValid(value)) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
}

export const requireGroupMember = asyncHandler(async (req, _res, next) => {
  const { groupId } = req.params;
  assertValidObjectId(groupId, 'group ID');

  const group = await Group.findOne({
    _id: groupId,
    members: {
      $elemMatch: {
        user: req.user._id,
        status: 'active',
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found.', 404);
  }

  const membership = group.members.find(
    (m) => String(m.user) === String(req.user._id) && m.status === 'active'
  );

  if (!membership) {
    throw new AppError('Group not found.', 404);
  }

  req.group = group;
  req.groupMembership = membership;
  next();
});

export function requireGroupOwner(req, _res, next) {
  if (
    !req.groupMembership ||
    !isOwnerRole(req.groupMembership.role) ||
    req.groupMembership.status !== 'active'
  ) {
    return next(new AppError('Group Owner permission required.', 403));
  }
  return next();
}

// Backward-compatible alias
export const requireGroupAdmin = requireGroupOwner;
