const { query } = require('express-validator');
const { isValidDateString } = require('./readingValidator');

const reportDateValidation = [
  query('date')
    .notEmpty()
    .withMessage('Please provide a date in YYYY-MM-DD format.')
    .custom((value) => {
      if (!isValidDateString(value)) {
        throw new Error('Please provide a valid date in YYYY-MM-DD format.');
      }
      return true;
    }),
];

module.exports = {
  reportDateValidation,
};
