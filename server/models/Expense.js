import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Expense description is required'],
      trim: true,
      maxlength: [80, 'Description cannot exceed 80 characters'],
    },
    amountPaise: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [1, 'Amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'Amount must be stored in integer paise.',
      },
    },
    paidBy: {
      type: String,
      required: [true, 'Payer is required'],
    },
    participants: {
      type: [String],
      required: true,
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length >= 1;
        },
        message: 'At least one participant is required.',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.groupId = String(ret.groupId);
        ret.createdBy = String(ret.createdBy);
        ret.amount = ret.amountPaise / 100;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

expenseSchema.index({ groupId: 1, createdAt: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
