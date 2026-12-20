import { Router } from 'express';
import {
  createGroupExpense,
  deleteGroupExpense,
  getGroupExpenseById,
  getGroupExpenses,
  updateGroupExpense,
} from '../controllers/expenseController.js';

const router = Router({ mergeParams: true });

router.post('/', createGroupExpense);
router.get('/', getGroupExpenses);
router.get('/:expenseId', getGroupExpenseById);
router.put('/:expenseId', updateGroupExpense);
router.delete('/:expenseId', deleteGroupExpense);

export default router;
