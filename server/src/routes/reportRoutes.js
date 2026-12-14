const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const { reportDateValidation } = require('../validators/reportValidator');

const router = express.Router();

router.use(authenticate);

router.get('/daily', reportDateValidation, validateRequest, reportController.getDailyReport);
router.get(
  '/month-to-date',
  reportDateValidation,
  validateRequest,
  reportController.getMonthToDateReport
);
router.get('/monthly', reportDateValidation, validateRequest, reportController.getMonthlyReport);

module.exports = router;
