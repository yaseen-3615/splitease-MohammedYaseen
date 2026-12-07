import { Router } from 'express';
import {
  addExpense,
  deleteExpense,
  getExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.post('/', addExpense);
router.get('/', getExpenses);
router.patch('/:expenseId', updateExpense);
router.delete('/:expenseId', deleteExpense);

export default router;
