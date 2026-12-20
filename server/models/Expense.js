import mongoose from 'mongoose';

const participantShareSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Participant user reference is required.'],
    },
    sharePaise: {
      type: Number,
      required: [true, 'Participant sharePaise is required.'],
      min: [0, 'Participant sharePaise cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'Participant sharePaise must be an integer.',
      },
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'groupId is required.'],
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Expense description is required.'],
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters.'],
    },
    amountPaise: {
      type: Number,
      required: [true, 'amountPaise is required.'],
      min: [1, 'Expense amount must be greater than zero.'],
      validate: {
        validator(val) {
          return typeof val === 'number' && Number.isInteger(val) && val > 0;
        },
        message: 'amountPaise must be a positive integer.',
      },
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'paidBy user reference is required.'],
      index: true,
    },
    participants: {
      type: [participantShareSchema],
      required: true,
      validate: [
        {
          validator(arr) {
            return Array.isArray(arr) && arr.length >= 1;
          },
          message: 'At least one participant is required.',
        },
        {
          validator(arr) {
            if (!Array.isArray(arr)) return false;
            const ids = arr.map((p) => String(p.user));
            return new Set(ids).size === ids.length;
          },
          message: 'Duplicate participants are not allowed.',
        },
        {
          validator(arr) {
            if (!Array.isArray(arr)) return false;
            const total = arr.reduce((sum, p) => sum + (p.sharePaise || 0), 0);
            return total === this.amountPaise;
          },
          message: 'Sum of participant shares must equal amountPaise.',
        },
      ],
    },
    date: {
      type: Date,
      required: [true, 'Expense date is required.'],
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'createdBy user reference is required.'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

expenseSchema.index({ groupId: 1, date: -1, _id: -1 });
expenseSchema.index({ groupId: 1, createdAt: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
