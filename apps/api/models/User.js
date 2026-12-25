const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    password: {
      type: String,
      minlength: 6,
      select: false,
      required() {
        if (Array.isArray(this.providers) && this.providers.length > 0) {
          return this.providers.includes('local');
        }
        return this.authProvider !== 'google';
      },
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },

    providers: {
      type: [String],
      enum: ['local', 'google'],
      default() {
        return [this.authProvider === 'google' ? 'google' : 'local'];
      },
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    paused: {
      type: Boolean,
      default: false,
    },

    lastSent: {
      leetcode: {
        type: Date,
        default: null,
      },
      gfg: {
        type: Date,
        default: null,
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
