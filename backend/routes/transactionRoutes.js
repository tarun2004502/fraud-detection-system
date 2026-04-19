import express from 'express';
import { analyzeTransaction, getTransactionHistory, getUserFraudStatus, getAllTransactions } from '../controllers/transactionController.js';

const router = express.Router();

/**
 * POST /api/transactions/analyze
 * Analyze a transaction and detect fraud
 */
router.post('/analyze', analyzeTransaction);

/**
 * GET /api/transactions
 * Get all transactions
 */
router.get('/', getAllTransactions);

/**
 * GET /api/transactions/history/:userId
 * Get transaction history for a user
 */
router.get('/history/:userId', getTransactionHistory);

/**
 * GET /api/transactions/fraud-status/:userId
 * Get fraud statistics for a user
 */
router.get('/fraud-status/:userId', getUserFraudStatus);

export default router;
