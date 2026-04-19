import mongoose from 'mongoose';

const userProfileSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  averageTransactionAmount: Number,
  usualLocations: [{
    latitude: Number,
    longitude: Number,
    country: String,
    frequency: Number
  }],
  preferredMerchants: [String],
  preferredCategories: [String],
  usualTransactionTime: {
    dayOfWeek: [Number], // 0-6
    hourRange: {
      start: Number,
      end: Number
    }
  },
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  fraudHistory: {
    totalFraudCases: {
      type: Number,
      default: 0
    },
    lastFraudDate: Date
  },
  deviceFingerprints: [String],
  trustedDevices: [String],
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

const UserProfile = mongoose.model('UserProfile', userProfileSchema);

export default UserProfile;
