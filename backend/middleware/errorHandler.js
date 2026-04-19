import { logger } from './logger.js';

export const errorHandler = (err, req, res, next) => {
  logger.error('Error caught by handler:', err);

  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';

  res.status(status).json({
    success: false,
    status,
    message,
    timestamp: new Date().toISOString()
  });
};

export class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}
