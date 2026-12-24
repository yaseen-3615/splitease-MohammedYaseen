import mongoose from 'mongoose';

const groupJoinRequestSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      required: true,
    },
    invitedVia: {
      type: String,
      enum: ['code', 'link'],
      required: true,
    },
    inviteLinkId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GroupInviteLink',
      default: null,
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    decidedAt: {
      type: Date,
      default: null,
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

// Prevent duplicate pending requests atomically
groupJoinRequestSchema.index(
  { groupId: 1, user: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);
groupJoinRequestSchema.index({ groupId: 1, status: 1, createdAt: 1 });

export const GroupJoinRequest = mongoose.model('GroupJoinRequest', groupJoinRequestSchema);
