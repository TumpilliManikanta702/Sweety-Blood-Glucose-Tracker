const { body, param, query } = require('express-validator');
const {
  ALLOWED_TIME_SLOTS,
  GLUCOSE_MIN,
  GLUCOSE_MAX,
} = require('../utils/constants');

function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const readingBodyValidation = [
  body('reading_date')
    .notEmpty()
    .withMessage('Please select a reading date.')
    .custom((value) => {
      if (!isValidDateString(value)) {
        throw new Error('Please enter a valid date in YYYY-MM-DD format.');
      }
      if (value > getTodayDateString()) {
        throw new Error('Date cannot be in the future.');
      }
      return true;
    }),
  body('time_slot')
    .notEmpty()
    .withMessage('Please select a time slot.')
    .isIn(ALLOWED_TIME_SLOTS)
    .withMessage(
      `Time slot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}.`
    ),
  body('glucose_value')
    .custom((value) => {
      if (value === undefined || value === null || String(value).trim() === '') {
        throw new Error('Please enter a glucose value.');
      }
      if (typeof value === 'boolean') {
        throw new Error('Value must be between 40 and 600 mg/dl.');
      }
      const num = Number(value);
      if (
        !Number.isInteger(num) ||
        num < GLUCOSE_MIN ||
        num > GLUCOSE_MAX
      ) {
        throw new Error('Value must be between 40 and 600 mg/dl.');
      }
      return true;
    }),
];

const readingIdValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Invalid reading ID.'),
];

const readingsQueryValidation = [
  query('date')
    .optional({ values: 'falsy' })
    .custom((value) => {
      if (!isValidDateString(value)) {
        throw new Error('Invalid date filter. Use YYYY-MM-DD format.');
      }
      return true;
    }),
  query('startDate')
    .optional({ values: 'falsy' })
    .custom((value) => {
      if (!isValidDateString(value)) {
        throw new Error('Invalid startDate filter. Use YYYY-MM-DD format.');
      }
      return true;
    }),
  query('endDate')
    .optional({ values: 'falsy' })
    .custom((value) => {
      if (!isValidDateString(value)) {
        throw new Error('Invalid endDate filter. Use YYYY-MM-DD format.');
      }
      return true;
    }),
  query('sortOrder')
    .optional({ values: 'falsy' })
    .isIn(['ASC', 'DESC', 'asc', 'desc'])
    .withMessage('sortOrder must be ASC or DESC.'),
  query('page')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
];

module.exports = {
  readingBodyValidation,
  readingIdValidation,
  readingsQueryValidation,
  isValidDateString,
};
