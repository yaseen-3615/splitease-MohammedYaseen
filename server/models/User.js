import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { USERNAME_REGEX } from '../utils/security.js';

const BCRYPT_WORK_FACTOR = 12;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long.'],
      maxlength: [60, 'Name cannot exceed 60 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    username: {
      type: String,
      trim: true,
      default: null,
      validate: {
        validator(value) {
          if (value === null || value === undefined || value === '') return true;
          return USERNAME_REGEX.test(value);
        },
        message:
          'Username must be 3–20 characters (letters, numbers, underscores; no spaces or leading/trailing underscores).',
      },
    },
    normalizedUsername: {
      type: String,
      lowercase: true,
      trim: true,
      unique: true,
      sparse: true,
    },
    password: {
      type: String,
      required: [
        function isPasswordRequired() {
          return this.authProvider !== 'google';
        },
        'Password is required.',
      ],
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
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
        delete ret.password;
        delete ret.googleId;
        delete ret.tokenVersion;
        delete ret.normalizedUsername;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function hashPasswordIfModified() {
  if (this.isModified('username')) {
    if (this.username) {
      this.username = String(this.username).trim();
      this.normalizedUsername = this.username.toLowerCase();
    } else {
      this.username = null;
      this.normalizedUsername = undefined;
    }
  }
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(String(this.password), BCRYPT_WORK_FACTOR);
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(String(candidatePassword || ''), this.password);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    username: this.username || null,
    authProvider: this.authProvider || 'local',
  };
};

export const User = mongoose.model('User', userSchema);
