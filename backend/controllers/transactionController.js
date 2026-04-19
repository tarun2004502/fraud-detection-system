import Transaction from '../models/Transaction.js';
import UserProfile from '../models/UserProfile.js';
import { detectFraud } from '../services/fraudDetection.js';
import { logger } from '../middleware/logger.js';

export const analyzeTransaction = async (req, res) => {
  try {
    const { userId, amount, merchant, category, location, deviceId, ipAddress } = req.body;

    // Validate input
    if (!userId || !amount || !merchant || !category) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: userId, amount, merchant, category'
      });
    }

    // Get user profile for collaborative filtering
    const userProfile = await UserProfile.findOne({ userId });
    
    // Run fraud detection
    const fraudAnalysis = await detectFraud({
      userId,
      amount,
      merchant,
      category,
      location,
      deviceId,
      ipAddress,
      userProfile,
      timestamp: new Date()
    });

    // Create transaction record
    const transaction = new Transaction({
      userId,
      amount,
      merchant,
      category,
      location,
      deviceId,
      ipAddress,
      isFraud: fraudAnalysis.isFraud,
      fraudScore: fraudAnalysis.fraudScore,
      fraudReason: fraudAnalysis.reasons.join(', '),
      detectionMethod: fraudAnalysis.method,
      status: fraudAnalysis.isFraud ? 'review' : 'approved'
    });

    await transaction.save();

    res.status(200).json({
      success: true,
      data: {
        transactionId: transaction._id,
        isFraud: fraudAnalysis.isFraud,
        fraudScore: fraudAnalysis.fraudScore,
        riskLevel: fraudAnalysis.riskLevel,
        reasons: fraudAnalysis.reasons,
        recommendations: fraudAnalysis.recommendations
      }
    });

  } catch (error) {
    logger.error('Transaction analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Error analyzing transaction'
    });
  }
};

export const getTransactionHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const transactions = await Transaction.find({ userId })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .lean();

    const total = await Transaction.countDocuments({ userId });

    res.status(200).json({
      success: true,
      data: {
        transactions,
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
  } catch (error) {
    logger.error('Get transaction history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching transaction history'
    });
  }
};

export const getUserFraudStatus = async (req, res) => {
  try {
    const { userId } = req.params;

    const fraudStats = await Transaction.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$userId',
          totalTransactions: { $sum: 1 },
          fraudCount: { $sum: { $cond: ['$isFraud', 1, 0] } },
          avgFraudScore: { $avg: '$fraudScore' },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: fraudStats[0] || {
        userId,
        totalTransactions: 0,
        fraudCount: 0,
        avgFraudScore: 0,
        totalAmount: 0
      }
    });
  } catch (error) {
    logger.error('Get fraud status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching fraud status'
    });
  }
};

export const getAllTransactions = async (req, res) => {
  try {
    const { limit = 100, skip = 0 } = req.query;

    const transactions = await Transaction.find()
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .lean();

    const total = await Transaction.countDocuments();

    res.status(200).json({
      success: true,
      data: transactions,
      total,
      limit: parseInt(limit),
      skip: parseInt(skip)
    });
  } catch (error) {
    logger.error('Get all transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching transactions'
    });
  }
};
