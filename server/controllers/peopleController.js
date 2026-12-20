import mongoose from 'mongoose';
import { AppError, asyncHandler } from '../middleware/errorMiddleware.js';
import { LegacyExpense as Expense } from '../models/LegacyExpense.js';
import { Person } from '../models/Person.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/people
export const getPeople = asyncHandler(async (_req, res) => {
  const people = await Person.find().sort({ createdAt: 1 });
  res.status(200).json(people);
});

// POST /api/people
export const addPerson = asyncHandler(async (req, res) => {
  const trimmedName = String(req.body?.name || '').trim();
  if (!trimmedName) {
    throw new AppError('Person name is required.', 400);
  }

  const existing = await Person.findOne({
    name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
  });
  if (existing) {
    throw new AppError(`Person "${trimmedName}" already exists.`, 400);
  }

  const person = await Person.create({ name: trimmedName });
  res.status(201).json(person);
});

// DELETE /api/people/:id
export const deletePerson = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid person ID format.', 400);
  }

  const person = await Person.findById(id);
  if (!person) {
    throw new AppError('Person not found.', 404);
  }

  // Delete all expenses paid by this person (case-insensitive name match)
  const deletedExpenses = await Expense.deleteMany({
    paidBy: { $regex: `^${escapeRegex(person.name)}$`, $options: 'i' },
  });

  await person.deleteOne();

  res.status(200).json({
    message: `Removed "${person.name}" and ${deletedExpenses.deletedCount} associated expense(s).`,
    deletedPerson: person,
    deletedExpensesCount: deletedExpenses.deletedCount,
  });
});

