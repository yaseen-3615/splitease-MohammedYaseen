import { Router } from 'express';
import {
  getGroupSettlements,
  getGroupSummary,
} from '../controllers/expenseController.js';
import {
  createGroup,
  deleteGroup,
  getGroupDetails,
  getMyGroups,
  joinGroupByInvite,
  leaveGroup,
  regenerateInviteCode,
  removeGroupMember,
  updateGroup,
} from '../controllers/groupController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  requireGroupAdmin,
  requireGroupMember,
} from '../middleware/groupMiddleware.js';
import expenseRoutes from './expenseRoutes.js';

const router = Router();

router.use(authMiddleware);

router.post('/', createGroup);
router.get('/', getMyGroups);
router.post('/join', joinGroupByInvite);

router.get('/:groupId', requireGroupMember, getGroupDetails);
router.put('/:groupId', requireGroupMember, requireGroupAdmin, updateGroup);
router.delete('/:groupId', requireGroupMember, requireGroupAdmin, deleteGroup);
router.delete(
  '/:groupId/members/:userId',
  requireGroupMember,
  requireGroupAdmin,
  removeGroupMember
);
router.post('/:groupId/leave', requireGroupMember, leaveGroup);
router.post(
  '/:groupId/invite-code/regenerate',
  requireGroupMember,
  requireGroupAdmin,
  regenerateInviteCode
);

router.use('/:groupId/expenses', requireGroupMember, expenseRoutes);
router.get('/:groupId/summary', requireGroupMember, getGroupSummary);
router.get('/:groupId/settlements', requireGroupMember, getGroupSettlements);

export default router;
