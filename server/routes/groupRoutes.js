import { Router } from 'express';
import {
  getGroupSettlements,
  getGroupSummary,
} from '../controllers/expenseController.js';
import {
  approveJoinRequest,
  clearGroupSecretKey,
  createGroup,
  createInviteLink,
  deleteGroup,
  getGroupDetails,
  getJoinRequestStatus,
  getMyGroups,
  getMyJoinRequests,
  joinGroupByInvite,
  leaveGroup,
  listGroupJoinRequests,
  listInviteLinks,
  regenerateGroupSecretKey,
  regenerateInviteCode,
  regenerateInviteLink,
  rejectJoinRequest,
  removeGroupMember,
  resolveInviteLinkPublic,
  revokeInviteCode,
  revokeInviteLink,
  setGroupSecretKey,
  transferOwnership,
  updateGroup,
} from '../controllers/groupController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  requireGroupMember,
  requireGroupOwner,
} from '../middleware/groupMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import expenseRoutes from './expenseRoutes.js';

const router = Router();

const inviteResolveLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 40,
  message: 'Too many invitation lookups. Please try again later.',
});

const joinAttemptLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many join attempts. Please try again in 15 minutes.',
});

// Public minimal invitation-link resolver (no sensitive group data exposed)
router.get('/invite-links/resolve/:token', inviteResolveLimiter, resolveInviteLinkPublic);

router.use(authMiddleware);

router.post('/', createGroup);
router.get('/', getMyGroups);
router.post('/join', joinAttemptLimiter, joinGroupByInvite);
router.get('/join-requests/mine', getMyJoinRequests);
router.get('/join-requests/:requestId', getJoinRequestStatus);

router.get('/:groupId', requireGroupMember, getGroupDetails);
router.put('/:groupId', requireGroupMember, requireGroupOwner, updateGroup);
router.delete('/:groupId', requireGroupMember, requireGroupOwner, deleteGroup);
router.delete(
  '/:groupId/members/:userId',
  requireGroupMember,
  requireGroupOwner,
  removeGroupMember
);
router.post('/:groupId/leave', requireGroupMember, leaveGroup);
router.post(
  '/:groupId/transfer-ownership',
  requireGroupMember,
  requireGroupOwner,
  transferOwnership
);

// Invitation code controls (Owner)
router.post(
  '/:groupId/invite-code/regenerate',
  requireGroupMember,
  requireGroupOwner,
  regenerateInviteCode
);
router.post(
  '/:groupId/invite-code/revoke',
  requireGroupMember,
  requireGroupOwner,
  revokeInviteCode
);

// Shareable invitation links with custom expiry (Owner)
router.get(
  '/:groupId/invite-links',
  requireGroupMember,
  requireGroupOwner,
  listInviteLinks
);
router.post(
  '/:groupId/invite-links',
  requireGroupMember,
  requireGroupOwner,
  createInviteLink
);
router.post(
  '/:groupId/invite-links/:linkId/revoke',
  requireGroupMember,
  requireGroupOwner,
  revokeInviteLink
);
router.post(
  '/:groupId/invite-links/:linkId/regenerate',
  requireGroupMember,
  requireGroupOwner,
  regenerateInviteLink
);

// Separate Group Secret Access Key controls (Owner)
router.put(
  '/:groupId/secret-key',
  requireGroupMember,
  requireGroupOwner,
  setGroupSecretKey
);
router.post(
  '/:groupId/secret-key/regenerate',
  requireGroupMember,
  requireGroupOwner,
  regenerateGroupSecretKey
);
router.delete(
  '/:groupId/secret-key',
  requireGroupMember,
  requireGroupOwner,
  clearGroupSecretKey
);

// Join request approval queue (Owner)
router.get(
  '/:groupId/join-requests',
  requireGroupMember,
  requireGroupOwner,
  listGroupJoinRequests
);
router.post(
  '/:groupId/join-requests/:requestId/approve',
  requireGroupMember,
  requireGroupOwner,
  approveJoinRequest
);
router.post(
  '/:groupId/join-requests/:requestId/reject',
  requireGroupMember,
  requireGroupOwner,
  rejectJoinRequest
);

router.use('/:groupId/expenses', requireGroupMember, expenseRoutes);
router.get('/:groupId/summary', requireGroupMember, getGroupSummary);
router.get('/:groupId/settlements', requireGroupMember, getGroupSettlements);

export default router;
