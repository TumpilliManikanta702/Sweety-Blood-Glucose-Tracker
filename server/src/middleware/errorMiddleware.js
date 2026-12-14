const AppError = require('../utils/AppError');

function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';

  // PostgreSQL unique constraint violation
  if (err.code === '23505') {
    statusCode = 409;
    if (err.constraint === 'unique_user_date_slot') {
      message = 'You already have a reading for this slot on this date.';
    } else if (err.constraint && err.constraint.includes('email')) {
      message = 'An account with this email already exists.';
    } else {
      message = 'Duplicate record conflict.';
    }
  }

  // PostgreSQL check constraint or invalid input syntax
  if (err.code === '23514' || err.code === '22007' || err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid data value provided.';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired. Please log in again.';
  }

  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal server error.';
  }

  const response = {
    success: false,
    message,
  };

  if (process.env.NODE_ENV === 'development' && statusCode === 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
