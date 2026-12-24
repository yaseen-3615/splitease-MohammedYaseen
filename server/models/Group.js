import mongoose from 'mongoose';
import {
  encryptInviteCode,
  generateNormalizedInviteCode,
  hmacSha256Hex,
  isOwnerRole,
} from '../utils/security.js';

export const MIN_GROUP_CAPACITY = 2;
export const DEFAULT_GROUP_CAPACITY = 6;
export const MAX_GROUP_MEMBERS = 12;
export const MIN_READY_MEMBERS = 2;

export function generateSecureInviteCode() {
  return generateNormalizedInviteCode();
}

export function buildInviteCodeFields(normalizedCode) {
  return {
    inviteCodeDigest: hmacSha256Hex(normalizedCode),
    inviteCodeEncrypted: encryptInviteCode(normalizedCode),
    inviteCodeStatus: 'active',
    inviteCodeUpdatedAt: new Date(),
  };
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
      enum: ['owner', 'admin', 'member'],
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

const auditEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    target: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    at: {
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
    maxMembers: {
      type: Number,
      default: DEFAULT_GROUP_CAPACITY,
      min: [MIN_GROUP_CAPACITY, `Group capacity must be at least ${MIN_GROUP_CAPACITY}.`],
      max: [MAX_GROUP_MEMBERS, `Group capacity cannot exceed ${MAX_GROUP_MEMBERS}.`],
      validate: {
        validator: Number.isInteger,
        message: 'Group capacity must be a whole number.',
      },
    },
    members: {
      type: [membershipSchema],
      required: true,
      validate: [
        {
          validator(arr) {
            const limit = this?.maxMembers || DEFAULT_GROUP_CAPACITY;
            return Array.isArray(arr) && arr.length >= 1 && arr.length <= Math.max(limit, MAX_GROUP_MEMBERS);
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
              arr.filter((m) => isOwnerRole(m.role) && m.status === 'active').length >= 1
            );
          },
          message: 'Every group must have one active Owner.',
        },
      ],
    },
    // Legacy plaintext field retained sparse for safe backward-compatible migration only
    inviteCode: {
      type: String,
      trim: true,
      sparse: true,
      select: false,
    },
    // New HMAC-SHA-256 digest of normalized 12-char alphanumeric code
    inviteCodeDigest: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
    // AES-256-GCM encrypted copy so Owner can view/copy active code without storing plaintext
    inviteCodeEncrypted: {
      type: String,
      default: null,
      select: false,
    },
    inviteCodeStatus: {
      type: String,
      enum: ['active', 'revoked'],
      default: 'active',
    },
    inviteCodeUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    // Separate Group Secret Access Key (Argon2id hash, never returned)
    secretKeyHash: {
      type: String,
      default: null,
      select: false,
    },
    secretKeyUpdatedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    acceptingJoinRequests: {
      type: Boolean,
      default: true,
    },
    auditLog: {
      type: [auditEntrySchema],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.inviteCode;
        delete ret.inviteCodeDigest;
        delete ret.inviteCodeEncrypted;
        delete ret.secretKeyHash;
        delete ret.auditLog;
        return ret;
      },
    },
  }
);

groupSchema.index({ 'members.user': 1, 'members.status': 1 });

export const Group = mongoose.model('Group', groupSchema);
