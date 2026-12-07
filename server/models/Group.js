import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MIN_GROUP_MEMBERS } from '../utils/calculations.js';

const memberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Member name is required'],
      trim: true,
      maxlength: [32, 'Member name cannot exceed 32 characters'],
    },
    colorIndex: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
  },
  { _id: true }
);

function generateInviteCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Household name is required'],
      trim: true,
      default: 'Our Shared Home',
      maxlength: [40, 'Household name cannot exceed 40 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    members: {
      type: [memberSchema],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length >= MIN_GROUP_MEMBERS;
        },
        message: `A group must have at least ${MIN_GROUP_MEMBERS} members.`,
      },
    },
    inviteCode: {
      type: String,
      unique: true,
      uppercase: true,
      trim: true,
      default: generateInviteCode,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        if (Array.isArray(ret.members)) {
          ret.members = ret.members.map((m) => ({
            id: String(m._id),
            userId: m.userId ? String(m.userId) : null,
            name: m.name,
            colorIndex: m.colorIndex,
          }));
        }
        return ret;
      },
    },
  }
);

groupSchema.index({ 'members.userId': 1 });

export const Group = mongoose.model('Group', groupSchema);
