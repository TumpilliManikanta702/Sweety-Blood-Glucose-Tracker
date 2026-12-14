const express = require('express');
const readingController = require('../controllers/readingController');
const { authenticate } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const {
  readingBodyValidation,
  readingIdValidation,
  readingsQueryValidation,
} = require('../validators/readingValidator');

const router = express.Router();

router.use(authenticate);

router.post('/', readingBodyValidation, validateRequest, readingController.createReading);
router.get('/', readingsQueryValidation, validateRequest, readingController.getReadings);
router.get('/:id', readingIdValidation, validateRequest, readingController.getReadingById);
router.put(
  '/:id',
  readingIdValidation,
  readingBodyValidation,
  validateRequest,
  readingController.updateReading
);
router.delete('/:id', readingIdValidation, validateRequest, readingController.deleteReading);

module.exports = router;
