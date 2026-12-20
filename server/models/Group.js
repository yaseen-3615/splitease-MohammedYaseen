import crypto from 'node:crypto';
import mongoose from 'mongoose';

export const MAX_GROUP_MEMBERS = 6;
export const MIN_READY_MEMBERS = 2;

export function generateSecureInviteCode() {
  return crypto.randomBytes(12).toString('base64url');
}

const membershipSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Member user reference is required.'],
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'pending'],
      default: 'active',
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { _id: false }
);

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required.'],
      trim: true,
      minlength: [2, 'Group name must be at least 2 characters long.'],
      maxlength: [60, 'Group name cannot exceed 60 characters.'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Group creator is required.'],
      index: true,
    },
    members: {
      type: [membershipSchema],
      required: true,
      validate: [
        {
          validator(arr) {
            return Array.isArray(arr) && arr.length >= 1 && arr.length <= MAX_GROUP_MEMBERS;
          },
          message: `A group must have between 1 and ${MAX_GROUP_MEMBERS} members.`,
        },
        {
          validator(arr) {
            if (!Array.isArray(arr)) return false;
            const ids = arr.map((m) => String(m.user));
            return new Set(ids).size === ids.length;
          },
          message: 'A user cannot be added to the same group twice.',
        },
        {
          validator(arr) {
            return (
              Array.isArray(arr) &&
              arr.some((m) => m.role === 'admin' && m.status === 'active')
            );
          },
          message: 'Every group must have at least one active administrator.',
        },
      ],
    },
    inviteCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      default: generateSecureInviteCode,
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

groupSchema.index({ 'members.user': 1, 'members.status': 1 });

export const Group = mongoose.model('Group', groupSchema);
