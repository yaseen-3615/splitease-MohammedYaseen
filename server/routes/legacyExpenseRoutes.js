import { Router } from 'express';
import {
  addExpense,
  deleteExpense,
  getExpenses,
  updateExpense,
} from '../controllers/legacyExpenseController.js';

const router = Router();

router.get('/', getExpenses);
router.post('/', addExpense);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);

export default router;
