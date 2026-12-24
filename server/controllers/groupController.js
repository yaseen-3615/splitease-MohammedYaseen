import mongoose from 'mongoose';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { assertValidObjectId } from '../middleware/groupMiddleware.js';
import { Expense } from '../models/Expense.js';
import {
  buildInviteCodeFields,
  DEFAULT_GROUP_CAPACITY,
  generateSecureInviteCode,
  Group,
  MAX_GROUP_MEMBERS,
  MIN_GROUP_CAPACITY,
  MIN_READY_MEMBERS,
} from '../models/Group.js';
import { GroupInviteLink } from '../models/GroupInviteLink.js';
import { GroupJoinRequest } from '../models/GroupJoinRequest.js';
import {
  decryptInviteCode,
  DEFAULT_INVITE_LINK_HOURS,
  formatInviteCodeDisplay,
  generateInviteLinkToken,
  generateRandomSecretAccessKey,
  hashSecretAccessKey,
  hmacSha256Hex,
  isOwnerRole,
  isValidNormalizedInviteCode,
  MAX_INVITE_LINK_MS,
  normalizeInviteCode,
  SECRET_KEY_MIN_LENGTH,
  serializeRole,
  timingSafeEqualHex,
  verifySecretAccessKey,
} from '../utils/security.js';

const MAX_CODE_COLLISION_RETRIES = 8;

function getClientOrigin() {
  const raw = (process.env.CLIENT_ORIGIN || process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');
  return raw || 'http://localhost:5173';
}

function serializeMember(membership) {
  const populated =
    membership.user && typeof membership.user === 'object' && membership.user.email;

  return {
    user: populated
      ? {
          id: String(membership.user._id),
          name: membership.user.name,
          email: membership.user.email,
          username: membership.user.username || null,
        }
      : {
          id: String(membership.user),
        },
    role: serializeRole(membership.role),
    status: membership.status,
    joinedAt: membership.joinedAt,
  };
}

function serializeGroup(groupDoc, viewerUserId, extra = {}) {
  const members = Array.isArray(groupDoc.members) ? groupDoc.members : [];
  const viewerMembership = members.find((m) => {
    const uid =
      m.user && typeof m.user === 'object' && m.user._id ? m.user._id : m.user;
    return String(uid) === String(viewerUserId);
  });

  const viewerIsOwner =
    viewerMembership &&
    isOwnerRole(viewerMembership.role) &&
    viewerMembership.status === 'active';
  const myRole = viewerMembership ? serializeRole(viewerMembership.role) : null;
  const activeCount = members.filter((m) => m.status === 'active').length;

  const result = {
    id: String(groupDoc._id),
    name: groupDoc.name,
    createdBy: String(groupDoc.createdBy),
    maxMembers: groupDoc.maxMembers || DEFAULT_GROUP_CAPACITY,
    members: members.map(serializeMember),
    myRole,
    isReadyForExpenses: activeCount >= MIN_READY_MEMBERS,
    isActive: groupDoc.isActive !== false,
    acceptingJoinRequests: groupDoc.acceptingJoinRequests !== false,
    createdAt: groupDoc.createdAt,
    updatedAt: groupDoc.updatedAt,
  };

  if (viewerIsOwner) {
    const codeStatus = groupDoc.inviteCodeStatus || 'active';
    result.inviteCodeStatus = codeStatus;
    result.inviteCodeUpdatedAt = groupDoc.inviteCodeUpdatedAt || groupDoc.updatedAt;
    result.secretKeyConfigured = Boolean(groupDoc.secretKeyHash);
    result.secretKeyUpdatedAt = groupDoc.secretKeyUpdatedAt || null;

    if (codeStatus === 'active' && groupDoc.inviteCodeEncrypted) {
      const decrypted = decryptInviteCode(groupDoc.inviteCodeEncrypted);
      if (decrypted) {
        result.inviteCode = formatInviteCodeDisplay(decrypted);
      }
    } else if (codeStatus === 'active' && groupDoc.inviteCode) {
      // Legacy fallback before group code is regenerated
      result.inviteCode = groupDoc.inviteCode;
    }

    if (typeof extra.pendingRequestCount === 'number') {
      result.pendingRequestCount = extra.pendingRequestCount;
    }
  }

  return result;
}

async function generateUniqueInviteFields() {
  for (let attempt = 0; attempt < MAX_CODE_COLLISION_RETRIES; attempt += 1) {
    const normalized = generateSecureInviteCode();
    const fields = buildInviteCodeFields(normalized);
    const conflict = await Group.findOne({
      inviteCodeDigest: fields.inviteCodeDigest,
    })
      .select('_id')
      .lean();
    if (!conflict) {
      return { normalized, display: formatInviteCodeDisplay(normalized), fields };
    }
  }
  throw new AppError('Could not generate a unique invitation code. Please retry.', 503);
}

function appendAudit(groupId, action, actorId, targetId = null) {
  return Group.updateOne(
    { _id: groupId },
    {
      $push: {
        auditLog: {
          $each: [{ action, actor: actorId, target: targetId, at: new Date() }],
          $slice: -100,
        },
      },
    }
  );
}

function resolveExpiryDate(body = {}) {
  const nowMs = Date.now();
  const { expiresAt, expiresInMinutes } = body;

  if (expiresAt !== undefined && expiresAt !== null && String(expiresAt).trim() !== '') {
    const parsed = new Date(expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Invalid expiration date and time.', 400);
    }
    const diffMs = parsed.getTime() - nowMs;
    if (diffMs <= 0) {
      throw new AppError('Expiration date and time must be in the future.', 400);
    }
    if (diffMs > MAX_INVITE_LINK_MS) {
      throw new AppError('Invitation link expiry cannot exceed 30 days.', 400);
    }
    return parsed;
  }

  if (expiresInMinutes !== undefined && expiresInMinutes !== null && expiresInMinutes !== '') {
    const minutes = Number(expiresInMinutes);
    if (!Number.isFinite(minutes) || minutes < 1) {
      throw new AppError('Expiration duration must be at least 1 minute.', 400);
    }
    const diffMs = Math.round(minutes * 60 * 1000);
    if (diffMs > MAX_INVITE_LINK_MS) {
      throw new AppError('Invitation link expiry cannot exceed 30 days.', 400);
    }
    return new Date(nowMs + diffMs);
  }

  return new Date(nowMs + DEFAULT_INVITE_LINK_HOURS * 60 * 60 * 1000);
}

function computeLinkStatus(linkDoc, nowMs = Date.now()) {
  if (linkDoc.revokedAt || linkDoc.status === 'revoked') return 'revoked';
  if (new Date(linkDoc.expiresAt).getTime() <= nowMs) return 'expired';
  return 'active';
}

function serializeInviteLink(linkDoc) {
  return {
    id: String(linkDoc._id),
    groupId: String(linkDoc.groupId),
    status: computeLinkStatus(linkDoc),
    createdAt: linkDoc.createdAt,
    expiresAt: linkDoc.expiresAt,
    revokedAt: linkDoc.revokedAt || null,
  };
}

function parseMaxMembers(rawValue, { fallback = DEFAULT_GROUP_CAPACITY } = {}) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return fallback;
  }
  const num = Number(rawValue);
  if (
    !Number.isInteger(num) ||
    num < MIN_GROUP_CAPACITY ||
    num > MAX_GROUP_MEMBERS
  ) {
    throw new AppError(
      `Group capacity must be a whole number between ${MIN_GROUP_CAPACITY} and ${MAX_GROUP_MEMBERS}.`,
      400
    );
  }
  return num;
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

  const maxMembers = parseMaxMembers(req.body?.maxMembers);
  const { fields } = await generateUniqueInviteFields();

  let secretKeyHash = null;
  let secretKeyUpdatedAt = null;
  if (req.body?.secretAccessKey !== undefined && req.body?.secretAccessKey !== '') {
    const rawKey = String(req.body.secretAccessKey);
    if (rawKey.length < SECRET_KEY_MIN_LENGTH) {
      throw new AppError(
        `Group secret access key must be at least ${SECRET_KEY_MIN_LENGTH} characters.`,
        400
      );
    }
    secretKeyHash = await hashSecretAccessKey(rawKey);
    secretKeyUpdatedAt = new Date();
  }

  const group = await Group.create({
    name: trimmedName,
    createdBy: req.user._id,
    maxMembers,
    members: [
      {
        user: req.user._id,
        role: 'owner',
        status: 'active',
        joinedAt: new Date(),
      },
    ],
    ...fields,
    secretKeyHash,
    secretKeyUpdatedAt,
    auditLog: [{ action: 'group_created', actor: req.user._id, at: new Date() }],
  });

  const hydrated = await Group.findById(group._id)
    .select('+inviteCodeEncrypted +secretKeyHash')
    .populate('members.user', '_id name email username');

  res.status(201).json({
    success: true,
    group: serializeGroup(hydrated, req.user._id, { pendingRequestCount: 0 }),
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
      .select('+inviteCodeEncrypted +inviteCode +secretKeyHash')
      .populate('members.user', '_id name email username'),
    Group.countDocuments(filter),
  ]);

  const ownerGroupIds = groups
    .filter((g) =>
      g.members.some(
        (m) =>
          String(m.user?._id || m.user) === String(req.user._id) &&
          isOwnerRole(m.role) &&
          m.status === 'active'
      )
    )
    .map((g) => g._id);

  const pendingCounts =
    ownerGroupIds.length > 0
      ? await GroupJoinRequest.aggregate([
          { $match: { groupId: { $in: ownerGroupIds }, status: 'pending' } },
          { $group: { _id: '$groupId', count: { $sum: 1 } } },
        ])
      : [];

  const countMap = new Map(pendingCounts.map((c) => [String(c._id), c.count]));

  res.status(200).json({
    success: true,
    groups: groups.map((g) =>
      serializeGroup(g, req.user._id, {
        pendingRequestCount: countMap.get(String(g._id)) || 0,
      })
    ),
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
  const hydrated = await Group.findById(req.group._id)
    .select('+inviteCodeEncrypted +inviteCode +secretKeyHash')
    .populate('members.user', '_id name email username');

  if (!hydrated) {
    throw new AppError('Group not found.', 404);
  }

  const pendingRequestCount = isOwnerRole(req.groupMembership.role)
    ? await GroupJoinRequest.countDocuments({
        groupId: hydrated._id,
        status: 'pending',
      })
    : 0;

  res.status(200).json({
    success: true,
    group: serializeGroup(hydrated, req.user._id, { pendingRequestCount }),
  });
});

// POST /api/groups/:groupId/invite-code/regenerate
export const regenerateInviteCode = asyncHandler(async (req, res) => {
  const { display, fields } = await generateUniqueInviteFields();

  const updated = await Group.findByIdAndUpdate(
    req.group._id,
    { ...fields, $unset: { inviteCode: 1 } },
    { returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError('Group not found.', 404);
  }

  await appendAudit(req.group._id, 'invite_code_regenerated', req.user._id);

  res.status(200).json({
    success: true,
    inviteCode: display,
    inviteCodeStatus: 'active',
    inviteCodeUpdatedAt: fields.inviteCodeUpdatedAt,
  });
});

// POST /api/groups/:groupId/invite-code/revoke
export const revokeInviteCode = asyncHandler(async (req, res) => {
  const updatedAt = new Date();
  const updated = await Group.findByIdAndUpdate(
    req.group._id,
    {
      inviteCodeStatus: 'revoked',
      inviteCodeEncrypted: null,
      inviteCodeUpdatedAt: updatedAt,
      $unset: { inviteCodeDigest: 1, inviteCode: 1 },
    },
    { returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError('Group not found.', 404);
  }

  await appendAudit(req.group._id, 'invite_code_revoked', req.user._id);

  res.status(200).json({
    success: true,
    inviteCodeStatus: 'revoked',
    inviteCodeUpdatedAt: updatedAt,
    message: 'Invitation code revoked. Existing members remain in the group.',
  });
});

// GET /api/groups/:groupId/invite-links
export const listInviteLinks = asyncHandler(async (req, res) => {
  const links = await GroupInviteLink.find({ groupId: req.group._id })
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({
    success: true,
    links: links.map(serializeInviteLink),
  });
});

// POST /api/groups/:groupId/invite-links
export const createInviteLink = asyncHandler(async (req, res) => {
  const expiresAt = resolveExpiryDate(req.body || {});
  const rawToken = generateInviteLinkToken();
  const tokenDigest = hmacSha256Hex(rawToken);

  const link = await GroupInviteLink.create({
    groupId: req.group._id,
    tokenDigest,
    createdBy: req.user._id,
    expiresAt,
    status: 'active',
  });

  await appendAudit(req.group._id, 'invite_link_created', req.user._id);

  const inviteUrl = `${getClientOrigin()}/join/${rawToken}`;

  res.status(201).json({
    success: true,
    link: serializeInviteLink(link),
    inviteUrl,
  });
});

// POST /api/groups/:groupId/invite-links/:linkId/revoke
export const revokeInviteLink = asyncHandler(async (req, res) => {
  const { linkId } = req.params;
  assertValidObjectId(linkId, 'invitation link ID');

  const updated = await GroupInviteLink.findOneAndUpdate(
    { _id: linkId, groupId: req.group._id },
    { status: 'revoked', revokedAt: new Date() },
    { returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError('Invitation link not found.', 404);
  }

  await appendAudit(req.group._id, 'invite_link_revoked', req.user._id);

  res.status(200).json({
    success: true,
    link: serializeInviteLink(updated),
  });
});

// POST /api/groups/:groupId/invite-links/:linkId/regenerate
export const regenerateInviteLink = asyncHandler(async (req, res) => {
  const { linkId } = req.params;
  assertValidObjectId(linkId, 'invitation link ID');

  const existing = await GroupInviteLink.findOneAndUpdate(
    { _id: linkId, groupId: req.group._id },
    { status: 'revoked', revokedAt: new Date() },
    { returnDocument: 'after' }
  );

  if (!existing) {
    throw new AppError('Invitation link not found.', 404);
  }

  const expiresAt = resolveExpiryDate(req.body || {});
  const rawToken = generateInviteLinkToken();
  const tokenDigest = hmacSha256Hex(rawToken);

  const nextLink = await GroupInviteLink.create({
    groupId: req.group._id,
    tokenDigest,
    createdBy: req.user._id,
    expiresAt,
    status: 'active',
  });

  await appendAudit(req.group._id, 'invite_link_regenerated', req.user._id);

  res.status(201).json({
    success: true,
    revokedLinkId: String(existing._id),
    link: serializeInviteLink(nextLink),
    inviteUrl: `${getClientOrigin()}/join/${rawToken}`,
  });
});

// GET /api/groups/invite-links/resolve/:token (public, returns minimal non-sensitive info)
export const resolveInviteLinkPublic = asyncHandler(async (req, res) => {
  const rawToken = String(req.params.token || '').trim();
  if (!rawToken || rawToken.length < 20) {
    throw new AppError('This invitation link is invalid or unavailable.', 404);
  }

  const tokenDigest = hmacSha256Hex(rawToken);
  const link = await GroupInviteLink.findOne({ tokenDigest }).select('+tokenDigest');
  if (!link || !timingSafeEqualHex(link.tokenDigest, tokenDigest)) {
    throw new AppError('This invitation link is invalid or unavailable.', 404);
  }

  const computedStatus = computeLinkStatus(link);
  if (computedStatus !== 'active') {
    throw new AppError(
      computedStatus === 'expired'
        ? 'This invitation link has expired.'
        : 'This invitation link has been revoked.',
      410
    );
  }

  const group = await Group.findById(link.groupId).select(
    'name isActive acceptingJoinRequests +secretKeyHash'
  );
  if (!group || group.isActive === false || group.acceptingJoinRequests === false) {
    throw new AppError('This invitation link is invalid or unavailable.', 404);
  }

  res.status(200).json({
    success: true,
    invitation: {
      valid: true,
      status: 'active',
      expiresAt: link.expiresAt,
      groupName: group.name,
      secretKeyRequired: Boolean(group.secretKeyHash),
    },
  });
});

// PUT /api/groups/:groupId/secret-key (Owner)
export const setGroupSecretKey = asyncHandler(async (req, res) => {
  const rawKey = typeof req.body?.secretAccessKey === 'string'
    ? req.body.secretAccessKey
    : '';

  if (rawKey.length < SECRET_KEY_MIN_LENGTH) {
    throw new AppError(
      `Group secret access key must be at least ${SECRET_KEY_MIN_LENGTH} characters.`,
      400
    );
  }

  const secretKeyHash = await hashSecretAccessKey(rawKey);
  const updatedAt = new Date();

  await Group.updateOne(
    { _id: req.group._id },
    { secretKeyHash, secretKeyUpdatedAt: updatedAt }
  );

  await appendAudit(req.group._id, 'secret_key_updated', req.user._id);

  res.status(200).json({
    success: true,
    secretKeyConfigured: true,
    secretKeyUpdatedAt: updatedAt,
    message: 'Group secret access key saved. The previous key is no longer valid.',
  });
});

// POST /api/groups/:groupId/secret-key/regenerate (Owner)
export const regenerateGroupSecretKey = asyncHandler(async (req, res) => {
  const newPlaintextKey = generateRandomSecretAccessKey(16);
  const secretKeyHash = await hashSecretAccessKey(newPlaintextKey);
  const updatedAt = new Date();

  await Group.updateOne(
    { _id: req.group._id },
    { secretKeyHash, secretKeyUpdatedAt: updatedAt }
  );

  await appendAudit(req.group._id, 'secret_key_regenerated', req.user._id);

  res.status(200).json({
    success: true,
    secretKeyConfigured: true,
    secretKeyUpdatedAt: updatedAt,
    // Shown once only upon generation
    secretAccessKey: newPlaintextKey,
    message: 'New secret access key generated. Save it now — it will not be shown again.',
  });
});

// DELETE /api/groups/:groupId/secret-key (Owner — clear key so anyone with invite can request to join)
export const clearGroupSecretKey = asyncHandler(async (req, res) => {
  const updatedAt = new Date();

  await Group.updateOne(
    { _id: req.group._id },
    { secretKeyHash: null, secretKeyUpdatedAt: updatedAt }
  );

  await appendAudit(req.group._id, 'secret_key_removed', req.user._id);

  res.status(200).json({
    success: true,
    secretKeyConfigured: false,
    secretKeyUpdatedAt: updatedAt,
    message: 'Access key removed. Anyone with a valid invite code or link can now request to join.',
  });
});

// POST /api/groups/join (authenticated — creates pending join request awaiting Owner approval)
export const joinGroupByInvite = asyncHandler(async (req, res) => {
  const { inviteCode, inviteToken, secretAccessKey } = req.body || {};

  let group = null;
  let invitedVia = 'code';
  let inviteLinkId = null;

  if (typeof inviteToken === 'string' && inviteToken.trim()) {
    invitedVia = 'link';
    const rawToken = inviteToken.trim();
    const tokenDigest = hmacSha256Hex(rawToken);
    const link = await GroupInviteLink.findOne({ tokenDigest }).select('+tokenDigest');

    if (!link || !timingSafeEqualHex(link.tokenDigest, tokenDigest)) {
      throw new AppError('Invalid or unavailable invitation.', 404);
    }

    const linkStatus = computeLinkStatus(link);
    if (linkStatus !== 'active') {
      throw new AppError(
        linkStatus === 'expired'
          ? 'This invitation link has expired.'
          : 'This invitation link has been revoked.',
        410
      );
    }

    group = await Group.findById(link.groupId).select('+secretKeyHash');
    inviteLinkId = link._id;
  } else if (typeof inviteCode === 'string' && inviteCode.trim()) {
    const normalized = normalizeInviteCode(inviteCode);

    if (isValidNormalizedInviteCode(normalized)) {
      const digest = hmacSha256Hex(normalized);
      group = await Group.findOne({
        inviteCodeDigest: digest,
        inviteCodeStatus: 'active',
      }).select('+inviteCodeDigest +secretKeyHash');

      if (group && !timingSafeEqualHex(group.inviteCodeDigest, digest)) {
        group = null;
      }
    }

    // Legacy plaintext fallback for pre-migration groups
    if (!group) {
      group = await Group.findOne({
        inviteCode: inviteCode.trim(),
        inviteCodeStatus: { $ne: 'revoked' },
      }).select('+inviteCode +secretKeyHash');
    }
  } else {
    throw new AppError('An invitation code or link token is required.', 400);
  }

  if (!group || group.isActive === false || group.acceptingJoinRequests === false) {
    throw new AppError('Invalid or unavailable invitation.', 404);
  }

  // Verify independent Group Secret Access Key if configured
  if (group.secretKeyHash) {
    const submittedKey = typeof secretAccessKey === 'string' ? secretAccessKey : '';
    const keyValid = await verifySecretAccessKey(group.secretKeyHash, submittedKey);
    if (!keyValid) {
      throw new AppError('Invalid invitation credentials.', 403);
    }
  }

  const alreadyMember = group.members.some(
    (m) => String(m.user) === String(req.user._id) && m.status === 'active'
  );
  if (alreadyMember) {
    throw new AppError('You are already a member of this group.', 409);
  }

  const existingPending = await GroupJoinRequest.findOne({
    groupId: group._id,
    user: req.user._id,
    status: 'pending',
  });
  if (existingPending) {
    return res.status(200).json({
      success: true,
      request: {
        id: String(existingPending._id),
        status: 'pending',
        groupName: group.name,
        invitedVia: existingPending.invitedVia,
        createdAt: existingPending.createdAt,
      },
      message: 'Your join request is already pending Owner approval.',
    });
  }

  const groupCapacity = group.maxMembers || DEFAULT_GROUP_CAPACITY;
  const activeCount = group.members.filter((m) => m.status === 'active').length;
  const pendingCount = await GroupJoinRequest.countDocuments({
    groupId: group._id,
    status: 'pending',
  });
  if (activeCount + pendingCount >= groupCapacity) {
    throw new AppError(
      `Group has reached its maximum capacity of ${groupCapacity} members.`,
      409
    );
  }

  let joinRequest;
  try {
    joinRequest = await GroupJoinRequest.create({
      groupId: group._id,
      user: req.user._id,
      status: 'pending',
      invitedVia,
      inviteLinkId,
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError('You already have a pending join request for this group.', 409);
    }
    throw err;
  }

  await appendAudit(group._id, 'join_request_submitted', req.user._id);

  res.status(202).json({
    success: true,
    message: 'Join request submitted. Waiting for Owner approval.',
    request: {
      id: String(joinRequest._id),
      status: 'pending',
      groupName: group.name,
      invitedVia,
      createdAt: joinRequest.createdAt,
    },
  });
});

// GET /api/groups/join-requests/mine
export const getMyJoinRequests = asyncHandler(async (req, res) => {
  const requests = await GroupJoinRequest.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('groupId', '_id name');

  res.status(200).json({
    success: true,
    requests: requests.map((r) => ({
      id: String(r._id),
      status: r.status,
      invitedVia: r.invitedVia,
      groupId: r.status === 'approved' && r.groupId ? String(r.groupId._id) : null,
      groupName: r.groupId?.name || 'Group',
      createdAt: r.createdAt,
      decidedAt: r.decidedAt || null,
    })),
  });
});

// GET /api/groups/join-requests/:requestId (requester-only status polling)
export const getJoinRequestStatus = asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  assertValidObjectId(requestId, 'join request ID');

  const joinReq = await GroupJoinRequest.findOne({
    _id: requestId,
    user: req.user._id,
  }).populate('groupId', '_id name');

  if (!joinReq) {
    throw new AppError('Join request not found.', 404);
  }

  res.status(200).json({
    success: true,
    request: {
      id: String(joinReq._id),
      status: joinReq.status,
      invitedVia: joinReq.invitedVia,
      groupId:
        joinReq.status === 'approved' && joinReq.groupId
          ? String(joinReq.groupId._id)
          : null,
      groupName: joinReq.groupId?.name || 'Group',
      createdAt: joinReq.createdAt,
      decidedAt: joinReq.decidedAt || null,
    },
  });
});

// GET /api/groups/:groupId/join-requests (Owner)
export const listGroupJoinRequests = asyncHandler(async (req, res) => {
  const requests = await GroupJoinRequest.find({
    groupId: req.group._id,
    status: 'pending',
  })
    .sort({ createdAt: 1 })
    .populate('user', '_id name email username');

  res.status(200).json({
    success: true,
    requests: requests.map((r) => ({
      id: String(r._id),
      status: r.status,
      invitedVia: r.invitedVia,
      createdAt: r.createdAt,
      user: r.user
        ? {
            id: String(r.user._id),
            name: r.user.name,
            email: r.user.email,
            username: r.user.username || null,
          }
        : null,
    })),
  });
});

// POST /api/groups/:groupId/join-requests/:requestId/approve (Owner)
export const approveJoinRequest = asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  assertValidObjectId(requestId, 'join request ID');

  const joinReq = await GroupJoinRequest.findOne({
    _id: requestId,
    groupId: req.group._id,
    status: 'pending',
  });

  if (!joinReq) {
    throw new AppError('Pending join request not found.', 404);
  }

  const groupCapacity = req.group.maxMembers || DEFAULT_GROUP_CAPACITY;

  // Atomic membership push guarding capacity and duplicate membership
  const updatedGroup = await Group.findOneAndUpdate(
    {
      _id: req.group._id,
      'members.user': { $ne: joinReq.user },
      [`members.${groupCapacity - 1}`]: { $exists: false },
    },
    {
      $push: {
        members: {
          user: joinReq.user,
          role: 'member',
          status: 'active',
          joinedAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' }
  )
    .select('+inviteCodeEncrypted +inviteCode +secretKeyHash')
    .populate('members.user', '_id name email username');

  if (!updatedGroup) {
    const check = await Group.findById(req.group._id).select('members');
    const already = check?.members.some((m) => String(m.user) === String(joinReq.user));
    if (already) {
      joinReq.status = 'approved';
      joinReq.decidedBy = req.user._id;
      joinReq.decidedAt = new Date();
      await joinReq.save();
      throw new AppError('User is already an active member of this group.', 409);
    }
    throw new AppError(
      `Group has reached its maximum capacity of ${MAX_GROUP_MEMBERS} members.`,
      409
    );
  }

  joinReq.status = 'approved';
  joinReq.decidedBy = req.user._id;
  joinReq.decidedAt = new Date();
  await joinReq.save();

  await appendAudit(req.group._id, 'join_request_approved', req.user._id, joinReq.user);

  const pendingRequestCount = await GroupJoinRequest.countDocuments({
    groupId: req.group._id,
    status: 'pending',
  });

  res.status(200).json({
    success: true,
    message: 'Join request approved.',
    group: serializeGroup(updatedGroup, req.user._id, { pendingRequestCount }),
  });
});

// POST /api/groups/:groupId/join-requests/:requestId/reject (Owner)
export const rejectJoinRequest = asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  assertValidObjectId(requestId, 'join request ID');

  const joinReq = await GroupJoinRequest.findOneAndUpdate(
    {
      _id: requestId,
      groupId: req.group._id,
      status: 'pending',
    },
    {
      status: 'rejected',
      decidedBy: req.user._id,
      decidedAt: new Date(),
    },
    { returnDocument: 'after' }
  );

  if (!joinReq) {
    throw new AppError('Pending join request not found.', 404);
  }

  await appendAudit(req.group._id, 'join_request_rejected', req.user._id, joinReq.user);

  res.status(200).json({
    success: true,
    message: 'Join request rejected.',
    requestId: String(joinReq._id),
  });
});

// POST /api/groups/:groupId/transfer-ownership (Owner only, atomic)
export const transferOwnership = asyncHandler(async (req, res) => {
  const targetUserId = String(req.body?.newOwnerUserId || '');
  assertValidObjectId(targetUserId, 'new Owner user ID');

  if (targetUserId === String(req.user._id)) {
    throw new AppError('You are already the Owner of this group.', 400);
  }

  const targetObjectId = new mongoose.Types.ObjectId(targetUserId);
  const currentOwnerObjectId = new mongoose.Types.ObjectId(req.user._id);

  // Atomic role swap guarantees exactly one active Owner at all times
  const updatedGroup = await Group.findOneAndUpdate(
    {
      _id: req.group._id,
      members: {
        $all: [
          {
            $elemMatch: {
              user: currentOwnerObjectId,
              role: { $in: ['owner', 'admin'] },
              status: 'active',
            },
          },
          {
            $elemMatch: {
              user: targetObjectId,
              status: 'active',
            },
          },
        ],
      },
    },
    {
      $set: {
        createdBy: targetObjectId,
        'members.$[prev].role': 'member',
        'members.$[next].role': 'owner',
      },
    },
    {
      returnDocument: 'after',
      arrayFilters: [
        { 'prev.user': currentOwnerObjectId },
        { 'next.user': targetObjectId },
      ],
    }
  ).populate('members.user', '_id name email username');

  if (!updatedGroup) {
    throw new AppError(
      'Target user must be an active member of this group and you must be the current Owner.',
      400
    );
  }

  await appendAudit(req.group._id, 'ownership_transferred', req.user._id, targetObjectId);

  res.status(200).json({
    success: true,
    message: 'Group ownership transferred successfully.',
    group: serializeGroup(updatedGroup, req.user._id),
  });
});

// DELETE /api/groups/:groupId/members/:userId
export const removeGroupMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  assertValidObjectId(userId, 'user ID');

  if (String(req.group.createdBy) === String(userId)) {
    throw new AppError(
      'The Group Owner cannot be removed without transferring ownership first.',
      400
    );
  }

  const targetMembership = req.group.members.find(
    (m) => String(m.user) === String(userId)
  );
  if (!targetMembership) {
    throw new AppError('Member not found in this group.', 404);
  }

  if (isOwnerRole(targetMembership.role) && targetMembership.status === 'active') {
    throw new AppError(
      'The Group Owner cannot be removed without transferring ownership first.',
      400
    );
  }

  const targetObjectId = new mongoose.Types.ObjectId(userId);
  const updated = await Group.findOneAndUpdate(
    {
      _id: req.group._id,
      'members.user': targetObjectId,
    },
    {
      $pull: { members: { user: targetObjectId } },
    },
    { returnDocument: 'after' }
  )
    .select('+inviteCodeEncrypted +inviteCode +secretKeyHash')
    .populate('members.user', '_id name email username');

  if (!updated) {
    throw new AppError('Member not found in this group.', 404);
  }

  await appendAudit(req.group._id, 'member_removed', req.user._id, targetObjectId);

  res.status(200).json({
    success: true,
    message: 'Member removed from group.',
    group: serializeGroup(updated, req.user._id),
  });
});

// POST /api/groups/:groupId/leave
export const leaveGroup = asyncHandler(async (req, res) => {
  if (
    String(req.group.createdBy) === String(req.user._id) ||
    (isOwnerRole(req.groupMembership.role) && req.groupMembership.status === 'active')
  ) {
    throw new AppError(
      'The Group Owner cannot leave without transferring ownership first.',
      400
    );
  }

  const currentObjectId = new mongoose.Types.ObjectId(req.user._id);
  const updated = await Group.findOneAndUpdate(
    {
      _id: req.group._id,
      'members.user': currentObjectId,
    },
    {
      $pull: { members: { user: currentObjectId } },
    },
    { returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError('Group not found.', 404);
  }

  await appendAudit(req.group._id, 'member_left', req.user._id);

  res.status(200).json({
    success: true,
    message: 'You have left the group.',
  });
});

// PUT /api/groups/:groupId
export const updateGroup = asyncHandler(async (req, res) => {
  const { name, maxMembers, secretAccessKey, removeSecretKey } = req.body || {};
  const updateFields = {};

  if (name !== undefined) {
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 60) {
      throw new AppError(
        'Group name is required and must be between 2 and 60 characters.',
        400
      );
    }
    updateFields.name = trimmedName;
  }

  if (maxMembers !== undefined && maxMembers !== null && maxMembers !== '') {
    const nextCapacity = parseMaxMembers(maxMembers);
    const activeCount = req.group.members.filter((m) => m.status === 'active').length;
    if (nextCapacity < activeCount) {
      throw new AppError(
        `Group capacity cannot be less than the current active member count (${activeCount}).`,
        400
      );
    }
    updateFields.maxMembers = nextCapacity;
  }

  if (removeSecretKey === true) {
    updateFields.secretKeyHash = null;
    updateFields.secretKeyUpdatedAt = new Date();
  } else if (secretAccessKey !== undefined && secretAccessKey !== '') {
    const rawKey = String(secretAccessKey);
    if (rawKey.length < SECRET_KEY_MIN_LENGTH) {
      throw new AppError(
        `Group secret access key must be at least ${SECRET_KEY_MIN_LENGTH} characters.`,
        400
      );
    }
    updateFields.secretKeyHash = await hashSecretAccessKey(rawKey);
    updateFields.secretKeyUpdatedAt = new Date();
  }

  if (Object.keys(updateFields).length === 0) {
    throw new AppError('No group changes provided.', 400);
  }

  const updated = await Group.findByIdAndUpdate(
    req.group._id,
    updateFields,
    { returnDocument: 'after', runValidators: true }
  )
    .select('+inviteCodeEncrypted +inviteCode +secretKeyHash')
    .populate('members.user', '_id name email username');

  if (!updated) {
    throw new AppError('Group not found.', 404);
  }

  await appendAudit(req.group._id, 'group_updated', req.user._id);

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
  await GroupInviteLink.deleteMany({ groupId });
  await GroupJoinRequest.deleteMany({ groupId });
  const deleted = await Group.deleteOne({ _id: groupId });

  if (!deleted.deletedCount) {
    throw new AppError('Group not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Group and its expenses deleted successfully.',
  });
});
