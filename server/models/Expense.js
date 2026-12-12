import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: [true, 'Expense description is required'],
      trim: true,
      maxlength: [100, 'Description cannot exceed 100 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      validate: {
        validator(val) {
          return typeof val === 'number' && Number.isFinite(val) && val > 0;
        },
        message: 'Amount must be a valid number greater than 0',
      },
    },
    paidBy: {
      type: String,
      required: [true, 'paidBy (person name) is required'],
      trim: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret.__v;
        return ret;
      },
    },
  }
);

expenseSchema.index({ date: -1, createdAt: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
