import mongoose from 'mongoose';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { Expense } from '../models/Expense.js';
import { Person } from '../models/Person.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateAmount(rawAmount) {
  if (rawAmount === undefined || rawAmount === null || rawAmount === '') {
    throw new AppError('Amount is required and must be greater than 0.', 400);
  }
  const parsed = Number(rawAmount);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new AppError('Amount must be a valid number greater than 0.', 400);
  }
  return Math.round(parsed * 100) / 100;
}

async function resolveKnownPerson(rawPaidBy) {
  const name = String(rawPaidBy || '').trim();
  if (!name) {
    throw new AppError('paidBy (person name) is required.', 400);
  }

  const person = await Person.findOne({
    name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
  });
  if (!person) {
    throw new AppError(
      `Unknown person "${name}". Please add them via POST /api/people first.`,
      400
    );
  }

  return person.name;
}

function parseOptionalDate(rawDate) {
  if (rawDate === undefined || rawDate === null || rawDate === '') {
    return undefined;
  }
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) {
    throw new AppError('Invalid date value.', 400);
  }
  return date;
}

// GET /api/expenses (newest first)
export const getExpenses = asyncHandler(async (_req, res) => {
  const expenses = await Expense.find().sort({ date: -1, createdAt: -1 });
  res.status(200).json(expenses);
});

// POST /api/expenses
export const addExpense = asyncHandler(async (req, res) => {
  const { description, amount, paidBy, date } = req.body || {};

  const trimmedDescription = String(description || '').trim();
  if (!trimmedDescription) {
    throw new AppError('Expense description is required.', 400);
  }

  const validAmount = validateAmount(amount);
  const canonicalPaidBy = await resolveKnownPerson(paidBy);
  const parsedDate = parseOptionalDate(date);

  const expense = await Expense.create({
    description: trimmedDescription,
    amount: validAmount,
    paidBy: canonicalPaidBy,
    ...(parsedDate ? { date: parsedDate } : {}),
  });

  res.status(201).json(expense);
});

// PUT /api/expenses/:id
export const updateExpense = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid expense ID format.', 400);
  }

  const expense = await Expense.findById(id);
  if (!expense) {
    throw new AppError('Expense not found.', 404);
  }

  const { description, amount, paidBy, date } = req.body || {};

  if (description !== undefined) {
    const trimmed = String(description).trim();
    if (!trimmed) {
      throw new AppError('Expense description cannot be empty.', 400);
    }
    expense.description = trimmed;
  }

  if (amount !== undefined) {
    expense.amount = validateAmount(amount);
  }

  if (paidBy !== undefined) {
    expense.paidBy = await resolveKnownPerson(paidBy);
  }

  if (date !== undefined) {
    const parsedDate = parseOptionalDate(date);
    if (parsedDate) {
      expense.date = parsedDate;
    }
  }

  await expense.save();
  res.status(200).json(expense);
});

// DELETE /api/expenses/:id
export const deleteExpense = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid expense ID format.', 400);
  }

  const expense = await Expense.findById(id);
  if (!expense) {
    throw new AppError('Expense not found.', 404);
  }

  await expense.deleteOne();
  res.status(200).json({
    message: 'Expense deleted successfully.',
    deletedExpense: expense,
  });
});
