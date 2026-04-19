import express from 'express';
import Transaction from '../models/Transaction.js';
import { logger } from '../middleware/logger.js';

const router = express.Router();

/**
 * GET /api/analytics/fraud-rate
 * Get overall fraud rate and statistics
 */
router.get('/fraud-rate', async (req, res) => {
  try {
    const stats = await Transaction.aggregate([
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          fraudTransactions: { $sum: { $cond: ['$isFraud', 1, 0] } },
          avgFraudScore: { $avg: '$fraudScore' },
          totalVolume: { $sum: '$amount' }
        }
      }
    ]);

    const data = stats[0] || {
      totalTransactions: 0,
      fraudTransactions: 0,
      avgFraudScore: 0,
      totalVolume: 0
    };

    const fraudRate = data.totalTransactions > 0 
      ? (data.fraudTransactions / data.totalTransactions * 100).toFixed(2)
      : 0;

    res.status(200).json({
      success: true,
      data: {
        ...data,
        fraudRate: `${fraudRate}%`
      }
    });
  } catch (error) {
    logger.error('Get fraud rate error:', error);
    res.status(500).json({ success: false, message: 'Error fetching fraud rate' });
  }
});

/**
 * GET /api/analytics/risk-distribution
 * Get distribution of risk levels
 */
router.get('/risk-distribution', async (req, res) => {
  try {
    const distribution = await Transaction.aggregate([
      {
        $group: {
          _id: '$detectionMethod',
          count: { $sum: 1 },
          avgScore: { $avg: '$fraudScore' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: distribution
    });
  } catch (error) {
    logger.error('Get risk distribution error:', error);
    res.status(500).json({ success: false, message: 'Error fetching risk distribution' });
  }
});

/**
 * GET /api/analytics/top-merchants
 * Get merchants with most fraud
 */
router.get('/top-merchants', async (req, res) => {
  try {
    const topMerchants = await Transaction.aggregate([
      { $match: { isFraud: true } },
      {
        $group: {
          _id: '$merchant',
          fraudCount: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      },
      { $sort: { fraudCount: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      success: true,
      data: topMerchants
    });
  } catch (error) {
    logger.error('Get top merchants error:', error);
    res.status(500).json({ success: false, message: 'Error fetching top merchants' });
  }
});

export default router;
