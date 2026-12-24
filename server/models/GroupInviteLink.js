import mongoose from 'mongoose';

const groupInviteLinkSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    tokenDigest: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'revoked', 'expired'],
      default: 'active',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.tokenDigest;
        return ret;
      },
    },
  }
);

groupInviteLinkSchema.index({ groupId: 1, status: 1, expiresAt: -1 });

export const GroupInviteLink = mongoose.model('GroupInviteLink', groupInviteLinkSchema);
