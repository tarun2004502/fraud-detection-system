import Transaction from '../models/Transaction.js';
import { logger } from '../middleware/logger.js';

/**
 * Collaborative Filtering: Find similar transactions to identify anomalies
 */
const collaborativeFiltering = async (transaction) => {
  const { userId, amount, merchant, category, location } = transaction;
  
  // Find similar transactions by the same user
  const recentTransactions = await Transaction.find({
    userId,
    timestamp: {
      $gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) // Last 90 days
    }
  }).limit(100);

  if (recentTransactions.length === 0) {
    return { score: 0, reasons: [] };
  }

  const reasons = [];
  let anomalyScore = 0;

  // Check if amount is unusual compared to user's pattern
  const amounts = recentTransactions.map(t => t.amount);
  const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
  const stdDev = Math.sqrt(
    amounts.reduce((sq, n) => sq + Math.pow(n - avgAmount, 2), 0) / amounts.length
  );

  if (amount > avgAmount + 2 * stdDev) {  // Changed back to 2 standard deviations for better detection
    anomalyScore += 0.4;  // Increased weight
    reasons.push(`Unusual amount: $${amount} (avg: $${avgAmount.toFixed(2)})`);
  }

  // Check if merchant is new/unusual
  const usualMerchants = recentTransactions.map(t => t.merchant);
  if (!usualMerchants.includes(merchant)) {
    anomalyScore += 0.2;
    reasons.push('New merchant for this user');
  }

  // Check if category is unusual
  const usualCategories = recentTransactions.map(t => t.category);
  if (!usualCategories.includes(category)) {
    anomalyScore += 0.15;
    reasons.push('Unusual category for this user');
  }

  return { score: Math.min(anomalyScore, 1), reasons };
};

/**
 * Rule-Based Detection: Apply business rules
 */
const ruleBasedDetection = (transaction) => {
  const { amount, location, timestamp } = transaction;
  const reasons = [];
  let ruleScore = 0;

  // Rule 1: Very high transactions (increased weight)
  if (amount > 10000) {
    ruleScore += 0.4;  // Increased from 0.25 to 0.4
    reasons.push('Very high transaction amount');
  }

  // Rule 2: Transactions at unusual hours
  const hour = new Date(timestamp).getHours();
  if (hour >= 2 && hour <= 5) {
    ruleScore += 0.15;
    reasons.push('Transaction at unusual hour');
  }

  // Rule 3: Multiple transactions in short time (detected later)
  
  return { score: Math.min(ruleScore, 1), reasons };
};

/**
 * Velocity Checking: Multiple transactions in short time
 */
const velocityCheck = async (transaction) => {
  const { userId, timestamp } = transaction;
  const reasons = [];
  let velocityScore = 0;

  // Check transactions in last 1 hour
  const oneHourAgo = new Date(timestamp.getTime() - 60 * 60 * 1000);
  const recentTransactions = await Transaction.countDocuments({
    userId,
    timestamp: { $gte: oneHourAgo }
  });

  if (recentTransactions > 5) {
    velocityScore += 0.25;
    reasons.push(`${recentTransactions} transactions in last hour`);
  }

  return { score: Math.min(velocityScore, 1), reasons };
};

/**
 * Combined Fraud Detection
 */
export const detectFraud = async (transaction) => {
  try {
    // Run all detection methods
    const collaborativeResult = await collaborativeFiltering(transaction);
    const ruleBasedResult = ruleBasedDetection(transaction);
    const velocityResult = await velocityCheck(transaction);

    // Combine scores (weighted average)
    const weights = {
      collaborative: 0.4,
      ruleBased: 0.35,
      velocity: 0.25
    };

    const combinedScore =
      (collaborativeResult.score * weights.collaborative) +
      (ruleBasedResult.score * weights.ruleBased) +
      (velocityResult.score * weights.velocity);

    const allReasons = [
      ...collaborativeResult.reasons,
      ...ruleBasedResult.reasons,
      ...velocityResult.reasons
    ];

    // Determine fraud status (more sensitive threshold)
    const isFraud = combinedScore > 0.4;  // Changed from 0.6 to 0.4
    const riskLevel = combinedScore > 0.7 ? 'high' : combinedScore > 0.4 ? 'medium' : 'low';

    return {
      isFraud,
      fraudScore: combinedScore,
      riskLevel,
      reasons: allReasons.length > 0 ? allReasons : ['No red flags detected'],
      method: 'collaborative_filtering',
      recommendations: isFraud
        ? ['Please verify this transaction', 'Consider additional authentication']
        : ['Transaction approved']
    };

  } catch (error) {
    logger.error('Fraud detection error:', error);
    return {
      isFraud: false,
      fraudScore: 0,
      riskLevel: 'low',
      reasons: ['Error in detection, transaction allowed'],
      method: 'anomaly_detection',
      recommendations: []
    };
  }
};
