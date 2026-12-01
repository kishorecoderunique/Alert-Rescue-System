
const mongoose = require('mongoose');

const rescuerRequestSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    userId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    passwordHash: {
      type: String,
      required: true
    },

    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'DECLINED'],
      default: 'PENDING'
    },

    requestedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: 'rescuer_requests'
  }
);

module.exports = mongoose.model(
  'RescuerRequest',
  rescuerRequestSchema
);
