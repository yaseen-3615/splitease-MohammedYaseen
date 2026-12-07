import { Router } from 'express';
import {
  createGroup,
  deleteGroup,
  getGroupById,
  getGroups,
  joinGroup,
  updateGroup,
} from '../controllers/groupController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import expenseRoutes from './expenseRoutes.js';

const router = Router();

router.use(requireAuth);

router.post('/', createGroup);
router.post('/join', joinGroup);
router.get('/', getGroups);
router.get('/:id', getGroupById);
router.patch('/:id', updateGroup);
router.post('/:id/join', joinGroup);
router.delete('/:id', deleteGroup);

router.use('/:id/expenses', expenseRoutes);

export default router;
