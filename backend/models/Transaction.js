import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  merchant: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['electronics', 'groceries', 'entertainment', 'travel', 'gas', 'utilities', 'other'],
    required: true
  },
  location: {
    latitude: Number,
    longitude: Number,
    country: String,
    city: String
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  deviceId: String,
  ipAddress: String,
  isFraud: {
    type: Boolean,
    default: false,
    index: true
  },
  fraudReason: String,
  fraudScore: {
    type: Number,
    min: 0,
    max: 1,
    default: 0
  },
  detectionMethod: {
    type: String,
    enum: ['collaborative_filtering', 'anomaly_detection', 'rule_based', 'user_flagged'],
    default: 'anomaly_detection'
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'review'],
    default: 'pending'
  }
}, { timestamps: true });

// Index for efficient querying
transactionSchema.index({ userId: 1, timestamp: -1 });
transactionSchema.index({ isFraud: 1, timestamp: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
